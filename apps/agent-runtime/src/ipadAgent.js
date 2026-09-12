// ipadAgent.js — Missao 018 (IPAD Foundation).
//
// Nucleo puro (testavel sem PocketBase real) do IPAD — mesmo racional de
// `iopsAgent.js`/`iescAgent.js`/`iconAgent.js`: nunca importa Services
// diretamente; tudo chega por injecao de dependencia (`servicos`), passado
// pelo bootstrap (`ipadIndex.js`) ou por um teste (fake).
//
// DOMAIN CONTRACT (enunciado, secoes 4/5/6):
//   INPUT      -> { identidade, pacienteId } ou { identidade, criterio }
//   PROCESSING -> Policy/Permission ja aconteceram ANTES desta funcao ser
//                 chamada (Tool Registry/Policy Layer, agent-os-core,
//                 disparados por `executarAcaoDeAgente`); esta funcao
//                 aplica a camada de autorizacao de ENTIDADE
//                 (`ipadAuthorization.js`) e delega a leitura ao Service
//                 real (`servicos.pacientes`/`servicos.documentoVinculos`),
//                 nunca ao PocketBase diretamente.
//   OUTPUT     -> resultado ESTRUTURADO ({ ok, estado, ... }) — nunca
//                 lanca por regra de negocio/nao encontrado/nao autorizado
//                 (mesma filosofia de toda a fundacao ISA).
//
// READ-ONLY (enunciado, secao 2 — "Autonomia inicial: LOW, READ-ONLY").
// Nenhuma funcao aqui escreve nada, nem como stub — `servicos.pacientes`
// injetado por este agente so precisa expor `buscarPorId` e (desde a
// Missao 052-D, `localizarPacientePorCodigo`) `listar` (nunca
// `criar`/`atualizar`/`inativar`/`deletar`, mesmo esses existindo no
// Service real `pacientesService.js` para outras partes do sistema).
import { autorizarAcessoPaciente } from './ipadAuthorization.js';

export const ACTOR_ID = 'agente:ipad';

export const ESTADOS_IPAD = Object.freeze({
  OK: 'OK',
  NAO_ENCONTRADO: 'NAO_ENCONTRADO',
  // Missao 052-D (Patient Entity Resolution) — estado defensivo: com
  // `pacientes.codigo` unico (indice real, Missao 052-C), este estado so
  // e alcancavel por um bug do indice/checagem; mesmo assim NUNCA se
  // escolhe o primeiro resultado silenciosamente (mesma regra ja
  // aplicada a `ESTADOS_ICRM.AMBIGUO`, `icrmAgent.js::localizarLead`).
  AMBIGUO: 'AMBIGUO',
  ACESSO_NEGADO: 'ACESSO_NEGADO',
  IDENTIDADE_OBRIGATORIA: 'IDENTIDADE_OBRIGATORIA',
  CRITERIO_AUSENTE: 'CRITERIO_AUSENTE',
  SEM_VINCULOS: 'SEM_VINCULOS',
  VINCULOS_ENCONTRADOS: 'VINCULOS_ENCONTRADOS',
  ERRO: 'ERRO',
});

/**
 * Resumo NAO-SENSIVEL de um paciente (enunciado secao 4/12 — least
 * privilege mesmo apos autorizacao concedida). Deliberadamente EXCLUI
 * `diagnostico` (dado de saude, LGPD), CPF/telefone/e-mail do responsavel
 * e todo campo financeiro (`valor_*`, `tipo_cobranca`, etc.) — nenhuma
 * tool generica de consulta devolve esses campos; ver
 * `docs/ai/IPAD-SECURITY.md` §3 para a lista completa e a decisao de
 * nao expor uma tool de dado clinico/financeiro nesta missao.
 */
function resumirPaciente(p) {
  return Object.freeze({
    id: p.id,
    nome: p.nome,
    status: p.status,
    tipoAtendimento: p.tipo_atendimento || null,
  });
}

/**
 * Busca um paciente por id e aplica a autorizacao de entidade — funcao
 * compartilhada por todas as tools de "um paciente so" abaixo. Nunca
 * lanca.
 */
async function buscarEAutorizar(identidade, pacienteId, servicos) {
  if (!pacienteId) {
    return { ok: false, estado: ESTADOS_IPAD.CRITERIO_AUSENTE, motivo: 'pacienteId obrigatorio' };
  }
  let paciente;
  try {
    paciente = await servicos.pacientes.buscarPorId(pacienteId);
  } catch (erro) {
    // PocketBase real lanca 404 como excecao (getOne) — traduzido para
    // estado explicito, nunca propagado como excecao ao chamador da tool.
    return { ok: false, estado: ESTADOS_IPAD.NAO_ENCONTRADO, motivo: 'paciente inexistente ou inacessivel' };
  }
  if (!paciente) {
    return { ok: false, estado: ESTADOS_IPAD.NAO_ENCONTRADO };
  }
  const autorizacao = autorizarAcessoPaciente(identidade, paciente);
  if (!autorizacao.permitido) {
    return { ok: false, estado: ESTADOS_IPAD.ACESSO_NEGADO, motivo: autorizacao.motivo };
  }
  return { ok: true, estado: ESTADOS_IPAD.OK, paciente, nivelAcesso: autorizacao.nivel };
}

/** Tool 1 — "consultar paciente" (enunciado, secao 5). */
export async function consultarPaciente({ identidade, pacienteId } = {}, { servicos } = {}) {
  const base = await buscarEAutorizar(identidade, pacienteId, servicos);
  if (!base.ok) return base;
  return Object.freeze({ ok: true, estado: ESTADOS_IPAD.OK, paciente: resumirPaciente(base.paciente), nivelAcesso: base.nivelAcesso });
}

/**
 * Tool 2 — "localizar paciente" (enunciado, secao 5). DISCOVERY (Missao
 * 018): ao contrario de `contratos` (que tem `numero`, um identificador
 * nao-pessoal e presentable — `iconAgent.js::localizarContratos`),
 * `pacientes` NAO tem nenhum identificador seguro para busca alem do
 * proprio `id` — `nome`/CPF/telefone sao exatamente os identificadores
 * que o enunciado proibe usar para liberar dado. Por isso esta tool
 * ACEITA SOMENTE `pacienteId` ja resolvido — uma restricao deliberada,
 * documentada, nao um "localizar" incompleto por descuido.
 */
export async function localizarPaciente({ identidade, criterio = {} } = {}, { servicos } = {}) {
  const { pacienteId, codigo } = criterio;
  // Missao 052-D: `codigo` e uma via de busca alternativa a `pacienteId`
  // ja resolvido — MESMO padrao de `icrmAgent.js::localizarLead`
  // (aceita `codigo` OU `leadId` na mesma tool, nunca duas tools
  // paralelas para a mesma entidade+operacao — ver
  // `toolRegistry.js::registrarTool`, que exige `operation` unico por
  // `(agentId, entity)`; `isaEntityResolution.js` sempre forca
  // `operacoesDetectadas: ['LOCALIZAR']`, entao so PODE existir uma tool
  // registrada em `(IPAD, PACIENTE, LOCALIZAR)` — ver
  // `localizarPacientePorCodigo` abaixo para o racional completo).
  // Delegada para uma funcao nomeada propria (nao apenas um `if` inline)
  // para satisfazer o enunciado da Missao 052-D ("implementar
  // localizarPacientePorCodigo()") com uma unidade testável e citável
  // isoladamente, mesmo sem uma segunda entrada no Tool Registry.
  if (codigo !== undefined) {
    return localizarPacientePorCodigo({ identidade, criterio: { codigo } }, { servicos });
  }
  if (!pacienteId) {
    return Object.freeze({ ok: false, estado: ESTADOS_IPAD.CRITERIO_AUSENTE, motivo: 'informe pacienteId ou codigo — IPAD nunca localiza por nome/telefone/CPF/texto (enunciado secao 4)' });
  }
  const identidadeConfirmada = identidade && identidade.status === 'CONFIRMADO';
  if (!identidadeConfirmada) {
    return Object.freeze({ ok: false, estado: ESTADOS_IPAD.IDENTIDADE_OBRIGATORIA, motivo: 'identidade confirmada obrigatoria para localizar paciente' });
  }
  const interno = Boolean(identidade.tipoReconhecido) && ['colaborador', 'sistema'].includes(identidade.tipo);
  const ehProprio = identidade.tipo === 'paciente' && identidade.id === pacienteId;
  if (!interno && !ehProprio) {
    return Object.freeze({ ok: false, estado: ESTADOS_IPAD.ACESSO_NEGADO, motivo: 'consulta de paciente de terceiro negada' });
  }
  const base = await buscarEAutorizar(identidade, pacienteId, servicos);
  if (!base.ok) return base;
  return Object.freeze({ ok: true, estado: ESTADOS_IPAD.OK, paciente: resumirPaciente(base.paciente), nivelAcesso: base.nivelAcesso });
}

/**
 * "localizar paciente por codigo" (Missao 052-D — Patient Entity
 * Resolution). DISCOVERY (Missao 050D/051): ao contrario do que motivou
 * `localizarPaciente` (Missao 018) so aceitar `pacienteId` ja resolvido —
 * `pacientes` nao tinha, ate a Missao 052-A, NENHUM identificador seguro
 * e presentable para busca (so nome/CPF/telefone, sempre proibidos pelo
 * enunciado do IPAD). As Missoes 052-A/B/C criaram, popularam (57/57
 * pacientes reais) e indexaram de forma UNICA `pacientes.codigo`
 * (formato PAC-NNNNN) exatamente para preencher essa lacuna — o MESMO
 * papel que `leads.codigo` cumpre para `icrmAgent.js::localizarLead` e
 * `contratos.numero` para `iconAgent.js::localizarContratos`.
 *
 * BUSCA SEMPRE EXATA (`codigo = "..."`, NUNCA `~`/parcial — ao contrario
 * de `localizarLead`/`localizarContratos`, que usam `~` sobre um campo
 * SEM indice unico real): `pacientes.codigo` tem indice UNICO real
 * (Missao 052-C), entao igualdade exata e sempre suficiente e, ao mesmo
 * tempo, mais estrita — elimina qualquer chance de uma correspondencia
 * parcial acidental expor o paciente errado. `codigo` so chega aqui
 * depois de validado pelo formato `^PAC-\d{5}$`; um valor fora desse
 * formato (ex.: "PAC-1", "paciente123") nunca chega a consultar o banco
 * — devolve NAO_ENCONTRADO direto (nunca um erro tecnico distinto, que
 * vazaria a diferenca entre "formato invalido" e "nao existe").
 *
 * AUTORIZACAO: ZERO logica nova — delega 100% a `buscarEAutorizar`
 * (MESMA funcao ja usada por toda tool de "um paciente so" neste
 * arquivo), e SO DEPOIS de resolver `codigo -> pacienteId`. Encontrar o
 * codigo NUNCA e, por si so, autorizacao: um paciente buscando o codigo
 * de OUTRO paciente recebe ACESSO_NEGADO da MESMA forma que receberia
 * buscando o `pacienteId` diretamente (`ipadAuthorization.js::
 * autorizarAcessoPaciente`, regra "so o proprio registro") — a
 * separacao referencia -> resolucao -> autorizacao -> pacienteId e
 * preservada, nunca um bypass.
 *
 * AMBIGUO (defensivo): com o indice UNICO real (Missao 052-C), mais de
 * um resultado so e alcancavel por um bug de infraestrutura — mesmo
 * assim, NUNCA escolhe o primeiro. Ao contrario de `localizarLead`
 * (que devolve o resumo de TODOS os candidatos mesmo em AMBIGUO), aqui
 * o array `pacientes` volta VAZIO nesse estado: os candidatos ainda nao
 * passaram por `autorizarAcessoPaciente` (a checagem de unicidade
 * acontece ANTES da autorizacao de entidade), e `resumirPaciente` inclui
 * `nome` — expor nome de paciente sem autorizacao individual seria uma
 * regressao de privacidade pior do que a de LEAD (dado comercial, nao
 * clinico/pessoal). `total` ainda informa a contagem, para auditoria.
 */
export async function localizarPacientePorCodigo({ identidade, criterio = {} } = {}, { servicos } = {}) {
  const { codigo } = criterio;
  if (!codigo) {
    return Object.freeze({ ok: false, estado: ESTADOS_IPAD.CRITERIO_AUSENTE, motivo: 'informe codigo — IPAD nunca localiza paciente por nome/CPF/telefone/texto (enunciado secao 4)' });
  }
  const identidadeConfirmada = identidade && identidade.status === 'CONFIRMADO';
  if (!identidadeConfirmada) {
    return Object.freeze({ ok: false, estado: ESTADOS_IPAD.IDENTIDADE_OBRIGATORIA, motivo: 'identidade confirmada obrigatoria para localizar paciente' });
  }
  if (!/^PAC-\d{5}$/.test(codigo)) {
    return Object.freeze({ ok: true, estado: ESTADOS_IPAD.NAO_ENCONTRADO, pacientes: Object.freeze([]) });
  }
  let encontrados;
  try {
    encontrados = await servicos.pacientes.listar({ filter: `codigo = "${codigo}"` });
  } catch (erro) {
    return Object.freeze({ ok: false, estado: ESTADOS_IPAD.ERRO, motivo: erro.message });
  }
  encontrados = encontrados || [];
  if (encontrados.length === 0) {
    return Object.freeze({ ok: true, estado: ESTADOS_IPAD.NAO_ENCONTRADO, pacientes: Object.freeze([]) });
  }
  if (encontrados.length > 1) {
    return Object.freeze({ ok: true, estado: ESTADOS_IPAD.AMBIGUO, total: encontrados.length, pacientes: Object.freeze([]) });
  }
  const base = await buscarEAutorizar(identidade, encontrados[0].id, servicos);
  if (!base.ok) return base;
  return Object.freeze({ ok: true, estado: ESTADOS_IPAD.OK, pacientes: Object.freeze([resumirPaciente(base.paciente)]), nivelAcesso: base.nivelAcesso });
}

/** Tool 3 — "consultar status do paciente" (enunciado, secao 5). */
export async function consultarStatusPaciente({ identidade, pacienteId } = {}, { servicos } = {}) {
  const base = await buscarEAutorizar(identidade, pacienteId, servicos);
  if (!base.ok) return base;
  return Object.freeze({ ok: true, estado: ESTADOS_IPAD.OK, pacienteId: base.paciente.id, status: base.paciente.status });
}

/**
 * Tool 4 — "consultar dados autorizados" (enunciado, secao 5). Mesmo
 * resumo nao-sensivel de `resumirPaciente`, acrescido de 3 campos
 * adicionais nao-clinicos/nao-financeiros (data de nascimento, numero e
 * status do contrato — ja presentes diretamente em `pacientes`, nao uma
 * segunda consulta a `contratos`, que e dominio do ICON). Continua
 * EXCLUINDO diagnostico/CPF/valores — ver `resumirPaciente` acima.
 */
export async function consultarDadosAutorizados({ identidade, pacienteId } = {}, { servicos } = {}) {
  const base = await buscarEAutorizar(identidade, pacienteId, servicos);
  if (!base.ok) return base;
  const p = base.paciente;
  const dados = Object.freeze({
    id: p.id,
    nome: p.nome,
    status: p.status,
    tipoAtendimento: p.tipo_atendimento || null,
    dataNascimento: p.data_nascimento || null,
    numeroContrato: p.numero_contrato || null,
    statusContrato: p.status_contrato || null,
  });
  return Object.freeze({ ok: true, estado: ESTADOS_IPAD.OK, dados, nivelAcesso: base.nivelAcesso });
}

/**
 * Tool 5 — "consultar pendencias" (enunciado, secao 5). DISCOVERY (Missao
 * 018): `pacientes` nao tem um conceito formal de "pendencia" (checklist)
 * como o Documento Vivo/SDP do ICON (`contratoDocumentoService.js`) — o
 * dado real mais proximo confirmado e o vinculo generico de documentos
 * (`documento_vinculos`, migration 060/166, `entidade_colecao =
 * "pacientes"`), reutilizado via `documentoVinculosService.listarPorEntidade`
 * (Service ja existente, nao reimplementado). Um conceito de "pendencia"
 * mais rico (ex.: checklist obrigatorio por tipo de atendimento) e
 * PENDENTE — nao inventado nesta missao.
 */
export async function consultarPendencias({ identidade, pacienteId } = {}, { servicos } = {}) {
  const base = await buscarEAutorizar(identidade, pacienteId, servicos);
  if (!base.ok) return base;
  let vinculos;
  try {
    vinculos = await servicos.documentoVinculos.listarPorEntidade('pacientes', pacienteId);
  } catch (erro) {
    return Object.freeze({ ok: false, estado: ESTADOS_IPAD.ERRO, motivo: erro.message });
  }
  vinculos = vinculos || [];
  return Object.freeze({
    ok: true,
    estado: vinculos.length ? ESTADOS_IPAD.VINCULOS_ENCONTRADOS : ESTADOS_IPAD.SEM_VINCULOS,
    pacienteId,
    totalDocumentosVinculados: vinculos.length,
  });
}
