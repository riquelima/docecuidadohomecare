// iconAgent.js — Missao 015 (ICON Foundation).
//
// Nucleo puro (testavel sem PocketBase real) do ICON — mesmo racional de
// `iopsAgent.js`/`iescAgent.js`: nunca importa Services/Engines
// diretamente; tudo chega por injecao de dependencia (`servicos`), passado
// pelo bootstrap (`iconIndex.js`) ou por um teste (fake). Isto e o que
// permite testar toda a logica de autorizacao/estado sem nenhuma rede.
//
// DOMAIN CONTRACT (enunciado, secao 3):
//   INPUT      -> { identidade, contratoId } ou { identidade, criterio }
//   PROCESSING -> Policy/Permission ja aconteceram ANTES desta funcao ser
//                 chamada (Tool Registry/Policy Layer, agent-os-core,
//                 disparados por `executarAcaoDeAgente`); esta funcao
//                 aplica a camada de autorizacao de ENTIDADE
//                 (`iconAuthorization.js`) e delega a leitura ao
//                 Service/Document API real (`servicos.contratos`/
//                 `servicos.contratoDocumento`), nunca ao PocketBase
//                 diretamente.
//   OUTPUT     -> resultado ESTRUTURADO ({ ok, estado, ... }) — nunca
//                 lanca por regra de negocio/nao encontrado/nao autorizado
//                 (mesma filosofia de toda a fundacao ISA: nao-execucao e
//                 um ESTADO, nunca uma excecao).
//
// Nenhuma tool aqui ESCREVE nada — enunciado secao 8 ("nesta missao o ICON
// podera SOMENTE consultar/localizar/analisar estado/retornar informacoes
// autorizadas"). Nenhuma funcao de geracao/envio/assinatura/cancelamento
// existe neste arquivo, nem como stub.
import { autorizarAcessoContrato } from './iconAuthorization.js';

export const ACTOR_ID = 'agente:icon';

export const ESTADOS_ICON = Object.freeze({
  OK: 'OK',
  NAO_ENCONTRADO: 'NAO_ENCONTRADO',
  AMBIGUO: 'AMBIGUO',
  ACESSO_NEGADO: 'ACESSO_NEGADO',
  IDENTIDADE_OBRIGATORIA: 'IDENTIDADE_OBRIGATORIA',
  CRITERIO_AUSENTE: 'CRITERIO_AUSENTE',
  SEM_DOCUMENTO_VIVO: 'SEM_DOCUMENTO_VIVO',
  PENDENCIAS_ENCONTRADAS: 'PENDENCIAS_ENCONTRADAS',
  SEM_PENDENCIAS: 'SEM_PENDENCIAS',
  ERRO: 'ERRO',
});

function resumirContrato(c) {
  return Object.freeze({
    id: c.id,
    numero: c.numero || null,
    status: c.status,
    vigenciaInicio: c.vigencia_inicio || null,
    vigenciaFim: c.vigencia_fim || null,
    pacienteId: c.paciente_id,
  });
}

/**
 * Busca um contrato por id e aplica a autorizacao de entidade — funcao
 * compartilhada por todas as tools de "um contrato so" abaixo (consulta,
 * estado, vigencia, pendencias documentais). Nunca lanca.
 */
async function buscarEAutorizar(identidade, contratoId, servicos) {
  if (!contratoId) {
    return { ok: false, estado: ESTADOS_ICON.CRITERIO_AUSENTE, motivo: 'contratoId obrigatorio' };
  }
  let contrato;
  try {
    contrato = await servicos.contratos.buscarPorId(contratoId);
  } catch (erro) {
    // PocketBase real lanca 404 como excecao (getOne) — traduzido para
    // estado explicito, nunca propagado como excecao ao chamador da tool.
    return { ok: false, estado: ESTADOS_ICON.NAO_ENCONTRADO, motivo: 'contrato inexistente ou inacessivel' };
  }
  if (!contrato) {
    return { ok: false, estado: ESTADOS_ICON.NAO_ENCONTRADO };
  }
  const autorizacao = autorizarAcessoContrato(identidade, contrato);
  if (!autorizacao.permitido) {
    return { ok: false, estado: ESTADOS_ICON.ACESSO_NEGADO, motivo: autorizacao.motivo };
  }
  return { ok: true, estado: ESTADOS_ICON.OK, contrato, nivelAcesso: autorizacao.nivel };
}

/** Tool 1 — "consultar contratos" (enunciado, responsabilidade 1). */
export async function consultarContrato({ identidade, contratoId } = {}, { servicos } = {}) {
  const base = await buscarEAutorizar(identidade, contratoId, servicos);
  if (!base.ok) return base;
  return Object.freeze({ ok: true, estado: ESTADOS_ICON.OK, contrato: resumirContrato(base.contrato), nivelAcesso: base.nivelAcesso });
}

/**
 * Tool 2 — "localizar contratos" (responsabilidade 2). ACEITA SOMENTE
 * `numero` (numero do contrato, presentable/nao-sensivel) ou `pacienteId`
 * (id ja resolvido, nunca nome/CPF/telefone livre) como criterio — mesma
 * garantia central do enunciado secao 6 aplicada a busca, nao so a leitura
 * unitaria: procurar por identificador PESSOAL (nome/CPF/telefone) nunca e
 * um criterio aceito por este metodo.
 */
export async function localizarContratos({ identidade, criterio = {} } = {}, { servicos } = {}) {
  const { numero, pacienteId } = criterio;
  if (!numero && !pacienteId) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICON.CRITERIO_AUSENTE, motivo: 'informe numero ou pacienteId — ICON nunca busca por nome/CPF/telefone' });
  }
  const identidadeConfirmada = identidade && identidade.status === 'CONFIRMADO';
  if (!identidadeConfirmada) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICON.IDENTIDADE_OBRIGATORIA, motivo: 'identidade confirmada obrigatoria para localizar contratos' });
  }
  const interno = Boolean(identidade.tipoReconhecido) && ['colaborador', 'sistema'].includes(identidade.tipo);

  if (pacienteId) {
    const ehProprio = identidade.tipo === 'paciente' && identidade.id === pacienteId;
    if (!interno && !ehProprio) {
      return Object.freeze({ ok: false, estado: ESTADOS_ICON.ACESSO_NEGADO, motivo: 'consulta por pacienteId de terceiro negada' });
    }
  } else if (!interno) {
    // busca por numero de contrato (nao vinculada a um paciente especifico)
    // e restrita a identidade interna — evita "fishing" de numeros por
    // identidade externa.
    return Object.freeze({ ok: false, estado: ESTADOS_ICON.ACESSO_NEGADO, motivo: 'busca por numero restrita a identidade interna' });
  }

  const filtro = pacienteId ? `paciente_id = "${pacienteId}"` : `numero ~ "${numero}"`;
  let encontrados;
  try {
    encontrados = await servicos.contratos.listar({ filter: filtro });
  } catch (erro) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICON.ERRO, motivo: erro.message });
  }
  encontrados = encontrados || [];
  if (encontrados.length === 0) {
    return Object.freeze({ ok: true, estado: ESTADOS_ICON.NAO_ENCONTRADO, contratos: Object.freeze([]) });
  }
  const resumo = Object.freeze(encontrados.map(resumirContrato));
  // CORRECAO DE CAUSA RAIZ (Missao ISA-FECHAMENTO-POS-HARDENING, FRENTE 7
  // — "ambiguidade nunca escolhe"): ANTES desta correcao, o gate de
  // AMBIGUO so disparava quando a busca era por `numero` — uma busca por
  // `pacienteId` que encontrasse 2+ contratos do MESMO paciente devolvia
  // `estado: OK` com a lista inteira, como se fosse um resultado unico
  // valido. Isso e inconsistente com o proprio vocabulario `AMBIGUO` que
  // este mesmo metodo ja usa para o caso `numero`, e quebra qualquer
  // chamador (ex.: `isaEntityResolution.js::resolverContratoPorPacienteContextual`,
  // FRENTE 7) que precise de EXATAMENTE um contrato para prosseguir.
  // Nenhum teste existente (`iconAgent.test.js`) fixava o comportamento
  // antigo para `pacienteId` com 2+ resultados — nenhuma regressao real.
  if (encontrados.length > 1) {
    return Object.freeze({ ok: true, estado: ESTADOS_ICON.AMBIGUO, total: encontrados.length, contratos: resumo });
  }
  return Object.freeze({ ok: true, estado: ESTADOS_ICON.OK, contratos: resumo });
}

/** Tool 3 — "consultar estado" (responsabilidade 3). */
export async function consultarEstado({ identidade, contratoId } = {}, { servicos } = {}) {
  const base = await buscarEAutorizar(identidade, contratoId, servicos);
  if (!base.ok) return base;
  return Object.freeze({ ok: true, estado: ESTADOS_ICON.OK, status: base.contrato.status, contratoId: base.contrato.id });
}

/** Tool 4 — "consultar vigencia" (responsabilidade 4). */
export async function consultarVigencia({ identidade, contratoId } = {}, { servicos } = {}) {
  const base = await buscarEAutorizar(identidade, contratoId, servicos);
  if (!base.ok) return base;
  const { vigencia_inicio: inicio, vigencia_fim: fim, status } = base.contrato;
  const hoje = new Date().toISOString().slice(0, 10);
  const dentroDoPeriodo = Boolean(inicio) && inicio <= hoje && (!fim || fim >= hoje);
  return Object.freeze({
    ok: true,
    estado: ESTADOS_ICON.OK,
    contratoId: base.contrato.id,
    // Missao ISA-055, Frente K (Contratos — verbalizacao de vigencia):
    // `numero`/`status` sao aditivos (mesmos campos ja expostos por
    // `resumirContrato`/`consultarEstado`, nunca um dado novo/inventado —
    // ja existiam no registro cru `base.contrato`) — necessarios para
    // `isaResultModel.js::construirMensagemNegocioConfirmacao` poder
    // verbalizar o resultado real (antes desta missao, a ISA NUNCA dizia
    // em texto se um contrato estava vigente ou nao — a resposta caia no
    // fallback generico "N acao(oes) confirmada(s)" independente do
    // valor real de `vigente`, achado documentado em ISA-054/Frente H).
    numero: base.contrato.numero || null,
    status: base.contrato.status,
    vigenciaInicio: inicio || null,
    vigenciaFim: fim || null,
    vigente: status === 'vigente' && dentroDoPeriodo,
  });
}

/**
 * Tool 5 — "identificar pendencias documentais" (responsabilidade 5).
 * Reutiliza `contratoDocumentoService` real (SDP) — nunca reimplementa o
 * checklist/workflow de documento vivo. `servicos.contratoDocumento` deve
 * expor `{ buscarPorContrato, obterRevisao, checklistCompleto }` (mesma
 * forma do modulo real, `apps/web/src/services/contratoDocumentoService.js`).
 */
export async function consultarPendenciasDocumentais({ identidade, contratoId } = {}, { servicos } = {}) {
  const base = await buscarEAutorizar(identidade, contratoId, servicos);
  if (!base.ok) return base;

  let documento;
  try {
    documento = await servicos.contratoDocumento.buscarPorContrato(contratoId);
  } catch (erro) {
    return Object.freeze({ ok: false, estado: ESTADOS_ICON.ERRO, motivo: erro.message });
  }
  if (!documento) {
    return Object.freeze({ ok: true, estado: ESTADOS_ICON.SEM_DOCUMENTO_VIVO, contratoId });
  }
  const revisao = servicos.contratoDocumento.obterRevisao(documento);
  const completo = servicos.contratoDocumento.checklistCompleto(documento);
  const pendencias = Object.freeze(Object.entries(revisao.checklist).filter(([, marcado]) => marcado !== true).map(([item]) => item));
  return Object.freeze({
    ok: true,
    estado: completo ? ESTADOS_ICON.SEM_PENDENCIAS : ESTADOS_ICON.PENDENCIAS_ENCONTRADAS,
    contratoId,
    workflowStatus: documento.status || null,
    pendencias,
  });
}
