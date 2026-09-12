// icrmAgent.js — Missao 019 (ICRM Foundation).
//
// Nucleo puro (testavel sem PocketBase real) do ICRM — mesmo racional de
// `iconAgent.js`/`ipadAgent.js`: nunca importa Services diretamente; tudo
// chega por injecao de dependencia (`servicos`), passado pelo bootstrap
// (`icrmIndex.js`) ou por um teste (fake).
//
// DOMAIN CONTRACT (enunciado, secoes 4/5):
//   INPUT      -> { identidade, leadId|estudoComercialId|propostaId } ou
//                 { identidade, criterio } (localizarLead) ou
//                 { identidade, tipoEntidade, entidadeId } (historico)
//   PROCESSING -> Policy/Permission ja aconteceram ANTES desta funcao ser
//                 chamada (Tool Registry/Policy Layer, agent-os-core,
//                 disparados por `executarAcaoDeAgente`); esta funcao
//                 aplica a camada de autorizacao de ENTIDADE
//                 (`icrmAuthorization.js`) e delega a leitura ao Service
//                 real (`servicos.leads`/`servicos.estudosComerciais`/
//                 `servicos.propostas`/`servicos.timeline`), nunca ao
//                 PocketBase diretamente.
//   OUTPUT     -> resultado ESTRUTURADO ({ ok, estado, ... }) — nunca
//                 lanca por regra de negocio/nao encontrado/nao autorizado
//                 (mesma filosofia de toda a fundacao ISA).
//
// READ-ONLY (enunciado, secao 5 — "Primeiro estagio deve ser somente
// READ"). Nenhuma funcao aqui escreve nada, nem como stub — os Services
// injetados so precisam expor as funcoes de LEITURA ja existentes
// (`buscarPorId`/`listar`), nunca `criar`/`atualizar`/`mudarStatus`/
// `excluir`, mesmo essas existindo nos Services reais para outras partes
// do sistema (enunciado secao 12 — "nao alterar lead; nao alterar
// cliente").
import { autorizarAcessoComercial } from './icrmAuthorization.js';

export const ACTOR_ID = 'agente:icrm';

export const ESTADOS_ICRM = Object.freeze({
  OK: 'OK',
  NAO_ENCONTRADO: 'NAO_ENCONTRADO',
  AMBIGUO: 'AMBIGUO',
  ACESSO_NEGADO: 'ACESSO_NEGADO',
  IDENTIDADE_OBRIGATORIA: 'IDENTIDADE_OBRIGATORIA',
  CRITERIO_AUSENTE: 'CRITERIO_AUSENTE',
  TIPO_ENTIDADE_INVALIDO: 'TIPO_ENTIDADE_INVALIDO',
  SEM_HISTORICO: 'SEM_HISTORICO',
  HISTORICO_ENCONTRADO: 'HISTORICO_ENCONTRADO',
  // Missao 041, Frente B (Primeira Escrita Governada) — estado de NEGOCIO
  // distinto (nunca ERRO tecnico): `leadService.js::atualizarLead` ja
  // aplica a regra EPIC-CRM-002 ("lead congelado/GANHO nao aceita
  // alteracoes") e devolve o codigo LD008 — traduzido aqui para um estado
  // explicito, nunca mascarado como falha tecnica.
  LEAD_CONGELADO: 'LEAD_CONGELADO',
  ERRO: 'ERRO',
});

// Mapa tipoEntidade (contrato interno do ICRM) -> nome real da collection
// (necessario para `timelineService.listarPorEntidade`, que espera o nome
// da collection, mesmo padrao ja usado por
// `documentoVinculosService.listarPorEntidade('pacientes', id)` no IPAD).
const COLECAO_POR_TIPO = Object.freeze({
  lead: 'leads',
  estudo_comercial: 'estudos_comerciais',
  proposta: 'propostas',
});

/**
 * Resumo NAO-SENSIVEL de um lead. Deliberadamente EXCLUI `telefone`,
 * `whatsapp`, `email` (contato pessoal — LGPD), `observacoes`/`tags`
 * (texto livre) e `timeline` (historico bruto — ver
 * `consultarHistoricoComercial`, que devolve apenas uma contagem, nunca o
 * conteudo). `nome`/`codigo` sao mantidos — mesmo racional de
 * `ipadAgent.js::resumirPaciente` manter `nome` (identificacao do proprio
 * registro apos autorizacao ja concedida, nao um criterio de busca).
 */
function resumirLead(l) {
  return Object.freeze({
    id: l.id,
    codigo: l.codigo,
    nome: l.nome,
    status: l.status,
    temperatura: l.temperatura || null,
    origem: l.origem || null,
    estudoComercialId: l.estudo_comercial_id || null,
  });
}

/**
 * Resumo NAO-SENSIVEL de um estudo comercial. Deliberadamente EXCLUI
 * `avaliacao_inicial` (JSON proximo de dado de saude), `plano_assistencial_
 * estudo`/`simulacoes`/`pricing_atual`/`memoria_calculo` (financeiro/
 * calculo interno), `lead_referencia`/`responsavel_referencia` (snapshot
 * JSON com dado pessoal), `paciente_nome_referencia` (nome de paciente) e
 * `documentos`/`observacoes` (texto livre).
 */
function resumirEstudoComercial(e) {
  return Object.freeze({
    id: e.id,
    numeroEstudo: e.numero_estudo,
    versao: e.versao,
    vigente: Boolean(e.vigente),
    status: e.status,
    origem: e.origem || null,
    cidade: e.cidade || null,
  });
}

/**
 * Resumo NAO-SENSIVEL de uma proposta. Deliberadamente EXCLUI `valor_total`
 * (financeiro), `cliente`/`paciente` (campos de TEXTO livre com nome —
 * distintos de `paciente_id`, a relation real usada so para autorizacao),
 * `observacoes` e `criado_por`. `contratoId` e mantido DELIBERADAMENTE —
 * e o mecanismo de encadeamento multi-dominio futuro (enunciado secao 7,
 * ICRM->ICON->IDOC), nao uma cadeia implementada nesta missao.
 */
function resumirProposta(p) {
  return Object.freeze({
    id: p.id,
    numeroProposta: p.numero_proposta || null,
    status: p.status,
    dataEmissao: p.data_emissao || null,
    validade: p.validade || null,
    versao: p.versao || null,
    estudoComercialId: p.estudo_comercial_id || null,
    contratoId: p.contrato_id || null,
  });
}

/**
 * Busca uma entidade comercial por id e aplica a autorizacao de entidade —
 * funcao compartilhada por todas as tools de "uma entidade so" abaixo.
 * Nunca lanca.
 */
async function buscarEAutorizar(identidade, tipoEntidade, entidadeId, buscarPorId, motivoNaoEncontrado) {
  if (!entidadeId) {
    return { ok: false, estado: ESTADOS_ICRM.CRITERIO_AUSENTE, motivo: `${tipoEntidade}Id obrigatorio` };
  }
  let entidade;
  try {
    entidade = await buscarPorId(entidadeId);
  } catch (erro) {
    // PocketBase real lanca 404 como excecao (getOne) — traduzido para
    // estado explicito, nunca propagado como excecao ao chamador da tool.
    return { ok: false, estado: ESTADOS_ICRM.NAO_ENCONTRADO, motivo: motivoNaoEncontrado };
  }
  if (!entidade) {
    return { ok: false, estado: ESTADOS_ICRM.NAO_ENCONTRADO };
  }
  const autorizacao = autorizarAcessoComercial(identidade, entidade, tipoEntidade);
  if (!autorizacao.permitido) {
    return { ok: false, estado: ESTADOS_ICRM.ACESSO_NEGADO, motivo: autorizacao.motivo };
  }
  return { ok: true, estado: ESTADOS_ICRM.OK, entidade, nivelAcesso: autorizacao.nivel };
}

/** Tool 1 — "consultarLead" (enunciado, secao 5). */
export async function consultarLead({ identidade, leadId } = {}, { servicos } = {}) {
  const base = await buscarEAutorizar(identidade, 'lead', leadId, servicos.leads.buscarPorId, 'lead inexistente ou inacessivel');
  if (!base.ok) return base;
  return Object.freeze({ ok: true, estado: ESTADOS_ICRM.OK, lead: resumirLead(base.entidade), nivelAcesso: base.nivelAcesso });
}

/**
 * Tool 2 — "localizarLead" (enunciado, secao 5). DISCOVERY (Missao 019):
 * `leads.codigo` e um identificador presentable e NAO-pessoal (mesmo papel
 * de `contratos.numero` em `iconAgent.js::localizarContratos`) — aceito
 * como criterio de busca. Como NENHUMA identidade externa tem vinculo
 * indexado a lead (ver `icrmAuthorization.js`, itens 1/2), esta tool e
 * restrita a identidade INTERNA sempre, independente do criterio usado —
 * uma restricao mais rigida que `localizarContratos` (que permite
 * pacienteId proprio), documentada aqui como deliberada, nao um
 * "localizar" incompleto por descuido.
 */
export async function localizarLead({ identidade, criterio = {} } = {}, { servicos } = {}) {
  const { codigo, leadId } = criterio;
  if (!codigo && !leadId) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.CRITERIO_AUSENTE, motivo: 'informe codigo ou leadId — ICRM nunca localiza lead por nome/telefone/e-mail/texto (enunciado secao 4)' });
  }
  const identidadeConfirmada = identidade && identidade.status === 'CONFIRMADO';
  if (!identidadeConfirmada) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.IDENTIDADE_OBRIGATORIA, motivo: 'identidade confirmada obrigatoria para localizar lead' });
  }
  const interno = Boolean(identidade.tipoReconhecido) && ['colaborador', 'sistema'].includes(identidade.tipo);
  if (!interno) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.ACESSO_NEGADO, motivo: 'lead sem vinculo indexado a identidade externa — localizacao restrita a identidade interna (ver docs/ai/ICRM-AUTHORIZATION.md)' });
  }
  if (leadId) {
    const base = await buscarEAutorizar(identidade, 'lead', leadId, servicos.leads.buscarPorId, 'lead inexistente ou inacessivel');
    if (!base.ok) return base;
    return Object.freeze({ ok: true, estado: ESTADOS_ICRM.OK, leads: Object.freeze([resumirLead(base.entidade)]) });
  }
  let encontrados;
  try {
    encontrados = await servicos.leads.listar({ filter: `codigo ~ "${codigo}"` });
  } catch (erro) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.ERRO, motivo: erro.message });
  }
  encontrados = encontrados || [];
  if (encontrados.length === 0) {
    return Object.freeze({ ok: true, estado: ESTADOS_ICRM.NAO_ENCONTRADO, leads: Object.freeze([]) });
  }
  const resumo = Object.freeze(encontrados.map(resumirLead));
  if (encontrados.length > 1) {
    return Object.freeze({ ok: true, estado: ESTADOS_ICRM.AMBIGUO, total: encontrados.length, leads: resumo });
  }
  return Object.freeze({ ok: true, estado: ESTADOS_ICRM.OK, leads: resumo });
}

/**
 * Tool 7 — "localizarPropostasPorLead" (Missao 035 — Workflow
 * Preconditions + Business Absence Semantics). NAO faz parte do
 * enunciado original da Missao 019 — adicionada para preencher uma
 * lacuna diagnosticada no "segundo erro real do piloto"
 * (docs/ai/PILOT-NOTES-034.md): nao havia NENHUMA forma de verificar,
 * de antemao, se um lead possui proposta antes de tentar um workflow que
 * exige `propostaId` — a unica forma de descobrir era tentar e falhar.
 *
 * NUNCA UMA CAPACIDADE NOVA DE FATO: `propostas: ['read']` ja esta no
 * escopo do ICRM desde a Missao 019 (`icrmScope.js`), e
 * `proposalsService.js::propostas.listar` (Service real, ja usado por
 * `apps/web`) ja aceita um `filter` arbitrario — esta tool so EXPOE, via
 * o Tool Registry, uma consulta que o Service ja suportava, exatamente
 * como `localizarLead`/`iconAgent.js::localizarContratos` ja fazem para
 * `codigo`/`numero`. Nenhuma collection nova, nenhum Service novo,
 * nenhuma elevacao de autonomia (permanece LOW/READ-ONLY).
 *
 * RESTRITA A IDENTIDADE INTERNA (mesma restricao de `localizarLead`,
 * mesmo motivo): `propostas.lead_id` e TEXTO livre, nao uma relation
 * indexada a nenhuma identidade externa (`icrmAuthorization.js`, item 3
 * do cabecalho — so `paciente_id` e um vinculo indexado e confiavel).
 * Uma identidade externa nunca teria, de forma legitima, um `leadId`
 * para consultar de qualquer forma (leads sao pre-clientes, sem canal de
 * autoatendimento nesta versao do sistema).
 */
export async function localizarPropostasPorLead({ identidade, leadId } = {}, { servicos } = {}) {
  if (!leadId) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.CRITERIO_AUSENTE, motivo: 'leadId obrigatorio' });
  }
  const identidadeConfirmada = identidade && identidade.status === 'CONFIRMADO';
  if (!identidadeConfirmada) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.IDENTIDADE_OBRIGATORIA, motivo: 'identidade confirmada obrigatoria para localizar proposta por lead' });
  }
  const interno = Boolean(identidade.tipoReconhecido) && ['colaborador', 'sistema'].includes(identidade.tipo);
  if (!interno) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.ACESSO_NEGADO, motivo: 'proposta-por-lead sem vinculo indexado a identidade externa — localizacao restrita a identidade interna (ver docs/ai/ICRM-AUTHORIZATION.md)' });
  }
  let encontradas;
  try {
    encontradas = await servicos.propostas.listar({ filter: `lead_id = "${leadId}"` });
  } catch (erro) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.ERRO, motivo: erro.message });
  }
  encontradas = encontradas || [];
  if (encontradas.length === 0) {
    // AUSENCIA DE NEGOCIO real (Missao 035) — este lead, de fato, ainda
    // nao tem proposta. Nunca um erro tecnico.
    return Object.freeze({ ok: true, estado: ESTADOS_ICRM.NAO_ENCONTRADO, propostas: Object.freeze([]) });
  }
  const resumo = Object.freeze(encontradas.map(resumirProposta));
  if (encontradas.length > 1) {
    return Object.freeze({ ok: true, estado: ESTADOS_ICRM.AMBIGUO, total: encontradas.length, propostas: resumo });
  }
  return Object.freeze({ ok: true, estado: ESTADOS_ICRM.OK, propostas: resumo });
}

/**
 * Tool 8 (NOVA — Missao 041, Frente B, PRIMEIRA ESCRITA GOVERNADA DA ISA).
 * "atualizarObservacoesLead" — atualiza SOMENTE o campo `observacoes` de
 * um lead ja existente. Reusa `leadService.js::atualizarLead` REAL (nunca
 * uma escrita nova/direta ao PocketBase) — que ja aplica, por conta
 * propria, a regra de negocio EPIC-CRM-002 ("lead congelado/GANHO nao
 * aceita alteracoes", codigo LD008) e ja publica timeline/eventBus.
 * Nenhuma logica de negocio duplicada aqui.
 *
 * AUTORIZACAO: reusa `buscarEAutorizar`/`autorizarAcessoComercial` — a
 * MESMA funcao usada por toda leitura de lead. Para `tipoEntidade:'lead'`
 * isso ja nega TODA identidade externa incondicionalmente (ver
 * `icrmAuthorization.js`, item 1 do cabecalho) — nenhuma checagem
 * adicional de "so interno" e necessaria aqui (seria logica duplicada).
 *
 * DELIBERADAMENTE NAO REGISTRADA com Tool Capability Model (intent/
 * entity/operation) em `icrmTools.js` — isso a mantem estruturalmente
 * INALCANCAVEL pelo roteamento generico de conversa real
 * (`isaToolSelection.js`/`isaOrchestration.js::invocarAgentes`), so
 * chamavel explicitamente (`chamarTool('ICRM','atualizarObservacoesLead',
 * ...)`/`executarAcaoDeAgente` direto). Ver comentario em `icrmTools.js`
 * para o racional completo — mesmo tratamento deliberado de
 * `isaCapabilityCatalog.js`/`isaAutonomyProfileModel.js` (nunca wired ao
 * caminho de decisao real de uma conversa ate uma decisao explicita de
 * produto, docs/ai/ISA-GOVERNED-WRITE.md).
 *
 * ROLLBACK (docs/ai/ISA-GOVERNED-WRITE.md §4, especifico deste caso, nao
 * um mecanismo universal): devolve `observacoesAnterior` no resultado —
 * nunca uma segunda escrita "corretiva" automatica. Desfazer e uma nova
 * chamada explicita desta mesma tool com o valor anterior.
 *
 * PROTECTED CLIENT ENFORCEMENT (Missao 042, Gate 3 — ver docs/ai/DECISIONS.md):
 * `leadService.js::atualizarLead` e generico (aceita qualquer `patch`) e usa
 * seu proprio cliente PocketBase interno — nunca `protegerClienteIcrm`/
 * `ICRM_ESCOPO` (`icrmScope.js`), que so consegue restringir COLLECTION+ACAO,
 * nunca campo. A garantia "somente observacoes" hoje existe UNICAMENTE
 * porque esta funcao monta um patch literal de um unico campo — nenhuma
 * camada abaixo (Service ou Client Guard) e capaz de impor isso. Corrigir
 * isso de verdade (fazer `leadService.js`/demais Services reusados por
 * ICRM/ICON/IPAD aceitarem um cliente injetado) e uma mudanca estrutural em
 * codigo compartilhado com o app web — fora do escopo deste gate sem
 * aprovacao explicita (ver DECISIONS.md, classificado DESIGN). `validarPatchPermitido`
 * abaixo e a menor trava possivel, so nesta funcao, sem tocar em nenhum
 * arquivo compartilhado: fail-closed contra uma edicao futura que amplie o
 * patch, nunca contra um risco que exista hoje.
 *
 * ATUALIZACAO (Missao 042, Gate 5 — ver docs/ai/DECISIONS.md #120): o 404 da primeira
 * tentativa de escrita real revelou que `leads.updateRule` nunca havia sido estendida para
 * o agente ICRM (so `listRule`/`viewRule`, migration 248) — a expansao de `icrmScope.js`
 * (Missao 041) nunca teve enforcement real no PocketBase. Corrigido pela migration
 * `1787701800_252_agent_icrm_write_rule_leads_observacoes.js`, que AGORA reforca
 * 'somente observacoes' tambem a nivel de banco (`@request.body.observacoes:isset = true`
 * + `@request.body.<campo>:isset = false` para todo outro campo real de `leads`) — validado
 * empiricamente contra um PocketBase 0.38.0 isolado (7 cenarios: ICRM+observacoes ALLOW,
 * ICRM+campo proibido DENY, ICRM+create DENY, ICRM+delete DENY, admin/comercial/coordenacao
 * update ALLOW). IMPORTANTE: a lista de campos negados naquela migration e um snapshot
 * MANUAL do schema — qualquer migration futura que adicione um campo a `leads` PRECISA
 * atualizar aquela lista tambem, ou a defesa de banco fica desatualizada (fail-closed para o
 * agente, nunca fail-open — mas ainda assim precisa de revisao humana). `validarPatchPermitido`
 * abaixo continua a fonte de verdade de qual campo e permitido — a migration 252 e defesa em
 * profundidade, nunca um substituto.
 */
export const CAMPOS_PERMITIDOS_ATUALIZAR_LEAD = Object.freeze(['observacoes']);

export function validarPatchPermitido(patch, camposPermitidos) {
  const foraDoPermitido = Object.keys(patch).filter((campo) => !camposPermitidos.includes(campo));
  if (foraDoPermitido.length > 0) {
    throw new Error(`atualizarObservacoesLead: patch contem campo(s) fora do allowlist (${foraDoPermitido.join(', ')}) — escrita bloqueada`);
  }
}

export async function atualizarObservacoesLead({ identidade, leadId, observacoes } = {}, { servicos } = {}) {
  if (!leadId) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.CRITERIO_AUSENTE, motivo: 'leadId obrigatorio' });
  }
  if (typeof observacoes !== 'string') {
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.CRITERIO_AUSENTE, motivo: 'observacoes obrigatorio (string)' });
  }
  const base = await buscarEAutorizar(identidade, 'lead', leadId, servicos.leads.buscarPorId, 'lead inexistente ou inacessivel');
  if (!base.ok) return base;

  const observacoesAnterior = base.entidade.observacoes ?? null;
  let resultado;
  try {
    const patch = { observacoes };
    // Missao 042 (Gate 3): trava de ultimo nivel, fail-closed, ver
    // comentario de `validarPatchPermitido` acima — nunca deveria disparar
    // hoje (o literal acima ja e de um unico campo), mas garante que uma
    // edicao futura desta funcao que amplie `patch` falhe alto e cedo em
    // vez de escrever silenciosamente um campo fora do escopo pretendido.
    validarPatchPermitido(patch, CAMPOS_PERMITIDOS_ATUALIZAR_LEAD);
    resultado = await servicos.leads.atualizarLead(leadId, patch, identidade.id);
  } catch (erro) {
    // `atualizarLead` real ja captura seus proprios erros de IO
    // internamente (`comTratamentoDeErro`) e nunca deveria lancar — este
    // catch e so uma rede de seguranca fail-closed para um Service FAKE
    // de teste ou uma versao futura que lance, nunca mascarando como
    // sucesso.
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.ERRO, motivo: erro.message });
  }

  if (!resultado || resultado.ok !== true) {
    if (resultado?.erro?.codigo === 'LD008') {
      return Object.freeze({ ok: false, estado: ESTADOS_ICRM.LEAD_CONGELADO, motivo: resultado.erro.mensagem });
    }
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.ERRO, motivo: resultado?.erro?.mensagem || 'falha ao atualizar lead' });
  }

  return Object.freeze({
    ok: true,
    estado: ESTADOS_ICRM.OK,
    // `resumirLead` e o whitelist de leitura padrao (nunca inclui
    // `observacoes` — nenhuma tool de LEITURA precisava dele ate agora).
    // Para uma escrita, o valor novo do proprio campo escrito e o dado
    // mais relevante do resultado — exposto explicitamente aqui, nunca
    // adicionando `observacoes` ao whitelist geral (que outras tools de
    // leitura tambem usam e nao devem ganhar um campo novo sem
    // necessidade delas).
    lead: resumirLead(resultado.dados),
    observacoesAnterior,
    observacoesAtual: resultado.dados.observacoes ?? null,
    nivelAcesso: base.nivelAcesso,
  });
}

/** Tool 3 — "consultarStatusLead" (enunciado, secao 5). */
export async function consultarStatusLead({ identidade, leadId } = {}, { servicos } = {}) {
  const base = await buscarEAutorizar(identidade, 'lead', leadId, servicos.leads.buscarPorId, 'lead inexistente ou inacessivel');
  if (!base.ok) return base;
  return Object.freeze({ ok: true, estado: ESTADOS_ICRM.OK, leadId: base.entidade.id, status: base.entidade.status });
}

/**
 * Tool 4 — "consultarEstudoComercial" (enunciado, secao 5). Aceita somente
 * `estudoComercialId` ja resolvido — a pergunta "existe estudo comercial
 * para esse lead?" e respondida com o campo `estudoComercialId` ja
 * devolvido por `consultarLead` (relation real `leads.estudo_comercial_id`,
 * ver `icrmAuthorization.js` item 1), sem precisar de uma segunda forma de
 * busca/Service novo (enunciado: "nao inventar Services").
 */
export async function consultarEstudoComercial({ identidade, estudoComercialId } = {}, { servicos } = {}) {
  const base = await buscarEAutorizar(identidade, 'estudo_comercial', estudoComercialId, servicos.estudosComerciais.buscarPorId, 'estudo comercial inexistente ou inacessivel');
  if (!base.ok) return base;
  return Object.freeze({ ok: true, estado: ESTADOS_ICRM.OK, estudoComercial: resumirEstudoComercial(base.entidade), nivelAcesso: base.nivelAcesso });
}

/**
 * Tool 5 — "consultarProposta" (enunciado, secao 5). UNICA tool do ICRM
 * onde uma identidade EXTERNA (tipo 'paciente') pode alcancar PROPRIO —
 * ver `icrmAuthorization.js` item 3 (relation real `propostas.paciente_id`).
 */
export async function consultarProposta({ identidade, propostaId } = {}, { servicos } = {}) {
  const base = await buscarEAutorizar(identidade, 'proposta', propostaId, servicos.propostas.buscarPorId, 'proposta inexistente ou inacessivel');
  if (!base.ok) return base;
  return Object.freeze({ ok: true, estado: ESTADOS_ICRM.OK, proposta: resumirProposta(base.entidade), nivelAcesso: base.nivelAcesso });
}

/**
 * Tool 6 — "consultarHistoricoComercial" (enunciado, secao 5). Reutiliza
 * `timelineService.listarPorEntidade` real (mesmo Service "universal" ja
 * usado por outras partes do sistema) — mesmo racional de
 * `ipadAgent.js::consultarPendencias` reutilizar
 * `documentoVinculosService.listarPorEntidade`. A AUTORIZACAO E SEMPRE
 * VERIFICADA NA ENTIDADE SUBJACENTE PRIMEIRO (`buscarEAutorizar`) — nunca
 * lista eventos de timeline sem antes confirmar que a identidade pode ver
 * a entidade dona do historico; caso contrario, esta tool seria um canal
 * lateral para contornar `icrmAuthorization.js`. Devolve apenas uma
 * CONTAGEM (mesma decisao de least privilege de `consultarPendencias`),
 * nunca o conteudo textual dos eventos.
 */
export async function consultarHistoricoComercial({ identidade, tipoEntidade, entidadeId } = {}, { servicos } = {}) {
  if (!tipoEntidade || !COLECAO_POR_TIPO[tipoEntidade]) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.TIPO_ENTIDADE_INVALIDO, motivo: `tipoEntidade deve ser um de: ${Object.keys(COLECAO_POR_TIPO).join(', ')}` });
  }
  const buscarPorIdPorTipo = {
    lead: servicos.leads.buscarPorId,
    estudo_comercial: servicos.estudosComerciais.buscarPorId,
    proposta: servicos.propostas.buscarPorId,
  };
  const base = await buscarEAutorizar(identidade, tipoEntidade, entidadeId, buscarPorIdPorTipo[tipoEntidade], `${tipoEntidade} inexistente ou inacessivel`);
  if (!base.ok) return base;
  let eventos;
  try {
    eventos = await servicos.timeline.listarPorEntidade(COLECAO_POR_TIPO[tipoEntidade], entidadeId);
  } catch (erro) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICRM.ERRO, motivo: erro.message });
  }
  eventos = eventos || [];
  return Object.freeze({
    ok: true,
    estado: eventos.length ? ESTADOS_ICRM.HISTORICO_ENCONTRADO : ESTADOS_ICRM.SEM_HISTORICO,
    tipoEntidade,
    entidadeId,
    totalEventos: eventos.length,
  });
}
