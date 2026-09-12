/**
 * documentGenerationService.js — camada de aplicação de geração de documentos
 * (Sprint B1 · B-04, Wizard "Gerar Documento" · Plano Técnico revisado —
 * "Estratégia de concorrência" e "Responsabilidades finais do
 * DocumentGenerationService")
 *
 * Único ponto autorizado, para o Wizard da Central de Documentos, a chamar
 * `gerarDocumentoViaSdp`. Fluxo: Wizard → documentGenerationService →
 * gerarDocumentoViaSdp. Responsabilidades (conforme já aprovadas): validação,
 * autorização, idempotência, auditoria da geração, chamada a
 * `gerarDocumentoViaSdp`. Nenhum componente de UI deve importar
 * `gerarDocumentoViaSdp` diretamente.
 *
 * IMPORTANTE — divergência consciente em relação ao desenho de idempotência
 * originalmente aprovado (revisão "Estratégia de concorrência"): aquele
 * desenho previa uma chave determinística (origem + template + hash do
 * contexto mapeado) garantida por um índice único em `documentos_gerados`
 * (restrição de unicidade atômica no mecanismo de persistência). Ao
 * implementar este artefato, confirmei que:
 *
 *   1. Não existe hoje nenhum campo indexado dedicado a essa chave em
 *      `documentos_gerados` (ver migration
 *      `1782200001_020_created_documentos_gerados.js` — campos: id,
 *      template_id, titulo, conteudo_gerado, dados_snapshot, status,
 *      paciente_id, profissional_id, contrato_id, versao, created, updated).
 *      Criar esse campo com restrição de unicidade exige uma MIGRATION nova
 *      em `apps/pocketbase/pb_migrations/` — uma alteração ESTRUTURAL de
 *      banco de dados. Não criei essa migration nesta entrega: é uma
 *      dependência técnica real, mas que precisa ser identificada,
 *      justificada e aprovada antes de ser implementada (conforme
 *      instrução vigente para este ciclo), não decidida unilateralmente
 *      numa entrega de camada de aplicação.
 *   2. Calcular o "hash do contexto mapeado" do desenho original exigiria
 *      reproduzir aqui os mesmos passos de `gerarDocumentoViaSdp`
 *      (`montarContextoDocumental` + `mapper` + resolução de `extras`) só
 *      para obter o hash ANTES de chamar essa função — o que duplicaria a
 *      lógica de construção de contexto já implementada lá dentro.
 *
 * Por isso, esta entrega implementa uma verificação de idempotência
 * SIMPLIFICADA e de MELHOR ESFORÇO (não atômica): consulta se já existe um
 * `documentos_gerados` para a mesma origem (`contrato_id`) + mesmo template
 * (por nome), via `docsGerados.listarPaginado` (DAL já existente).
 *
 * SDP CUTOVER FINAL — Etapa 3 (2026-07-22): a comparação de nome deixou de
 * usar `expand.template_id.nome` (relation para a collection legada
 * `templates`, hoje eliminada como fonte de categorização/consulta em
 * `gerarDocumentoViaSdp`) — passou a comparar diretamente
 * `template_nome_snapshot`, campo já gravado em toda geração desde a
 * migration 021, sem precisar de nenhum `expand`.
 *
 * LIMITAÇÃO CONHECIDA E NÃO RESOLVIDA (RT-09 permanece parcialmente aberto):
 *   - Sem o índice único (item 1 acima), duas requisições verdadeiramente
 *     simultâneas ainda podem, em tese, resultar em dois documentos — a
 *     janela de corrida entre "consultar" e "criar" não é eliminada, só
 *     reduzida. A garantia atômica de RT-09 só existe após a migration ser
 *     aprovada e aplicada.
 *   - Para `propostaId`: `documentos_gerados` NÃO possui nenhum campo
 *     `proposta_id` (confirmado na mesma migration — o relacionamento com
 *     Proposta nunca foi persistido como coluna própria). Não há, hoje,
 *     nenhum campo pelo qual verificar idempotência para o caminho de
 *     Proposta. Ver TODO no código abaixo.
 */

import pb from '@/lib/pocketbaseClient';
import { gerarDocumentoViaSdp } from '@/lib/documentos-sdp/geracao-consumidor/index.js';
import { ROUTE_ROLES } from '@/lib/roles.js';
import { docsGerados } from './documentosService.js';

// ── Autorização (D-10 / ADR-014) ─────────────────────────────────────────
//
// Reaproveita a mesma lista de papéis já usada pelas rotas onde Contrato e
// Proposta são geridos (`ROUTE_ROLES['/contratos']` === `ROUTE_ROLES['/propostas']`
// === ['admin', 'coordenacao', 'comercial']) — quem já pode acessar um
// Contrato/Proposta hoje já pode, na prática, gerar o documento
// correspondente via `ContratoViewModal`/`PropostaViewModal` (consumidores
// sancionados do B13). Nenhuma lista nova criada; nenhuma regra duplicada.
const PAPEIS_AUTORIZADOS_GERACAO = ROUTE_ROLES['/contratos'];

// FASE 1 (origem Profissional, SDP-PO-013 2026-08-31) — documentos
// vinculados a uma Profissional (RH/disciplinar: Advertência, Suspensão,
// Avaliação etc.) usam um conjunto de papéis MAIS RESTRITO que
// Contrato/Proposta, nunca o mesmo `PAPEIS_AUTORIZADOS_GERACAO` acima
// (que inclui `comercial` — Comercial não deve gerar documento de RH sobre
// uma cuidadora). Reaproveita a MESMA composição já usada pela
// consolidação do módulo Anexos para conteúdo vinculado a cuidadora
// (`ROUTE_ROLES['/documentos-central/anexos']`, migration 166) — nunca uma
// lista nova inventada; mesmo princípio de segurança já aprovado.
const PAPEIS_AUTORIZADOS_GERACAO_PROFISSIONAL = ROUTE_ROLES['/documentos-central/anexos'];

// FASE 2 (origem Paciente, SDP-PO-013 2026-08-31) — os 16 documentos
// clínicos/assistenciais vinculados a um Paciente (Checklist Assistencial,
// Evolução de Enfermagem, Plano Terapêutico etc.) usam o MESMO conjunto de
// papéis já aprovado para o módulo assistencial existente
// (`ROUTE_ROLES['/plano-assistencial']` === `ROUTE_ROLES['/eventos-assistenciais']`
// === ['admin', 'coordenacao', 'enfermagem']) — reaproveitado tal como está,
// nenhuma lista nova inventada. Deliberadamente MAIS RESTRITO que
// Contrato/Proposta (sem `comercial`) e DIFERENTE do de Profissional (sem
// papéis de RH) — dado clínico de paciente não é acessível a Comercial nem
// gerido pelo mesmo fluxo de RH.
const PAPEIS_AUTORIZADOS_GERACAO_PACIENTE = ROUTE_ROLES['/plano-assistencial'];

// FASE 3 (origem Financeiro, SDP-PO-013 2026-08-31) — os 7 documentos
// financeiros implementados (Demonstrativo Financeiro, Recibo de Pagamento
// ao Prestador, Cobrança, Prestação de Contas, Nota de Débito, Recibo de
// Pagamento, Fatura de Serviços) usam o MESMO conjunto de papéis já
// aprovado para as telas reais do módulo Financeiro
// (`ROUTE_ROLES['/recebimentos']` === `ROUTE_ROLES['/pagamentos']` ===
// ['admin', 'financeiro', 'coordenacao']) — reaproveitado tal como está,
// nenhuma lista nova inventada. Deliberadamente DIFERENTE do de
// Profissional (sem papéis de RH) e do de Paciente (sem `enfermagem`) — o
// fato de um documento ter origem Financeiro NUNCA concede acesso a
// documentos restritos a Profissional/Paciente, e vice-versa (regra
// explícita do PO — ver "SEGURANÇA" no comando da Fase 3).
const PAPEIS_AUTORIZADOS_GERACAO_FINANCEIRO = ROUTE_ROLES['/recebimentos'];

/**
 * @param {string} role
 * @param {Object} [contexto]
 * @param {boolean} [contexto.profissionalId] - quando truthy (e nem
 *   `origemPaciente` nem `origemFinanceiro` forem true), aplica o conjunto
 *   de papéis mais restrito de Profissional em vez do padrão de
 *   Contrato/Proposta (ver comentário de
 *   `PAPEIS_AUTORIZADOS_GERACAO_PROFISSIONAL`).
 * @param {boolean} [contexto.origemPaciente] - discriminador EXPLÍCITO
 *   (nunca inferido de `pacienteId` truthy — ver comentário de
 *   `validarParametros` sobre por que isso importa) de que a origem
 *   PRIMÁRIA desta geração é Paciente (FASE 2). Quando true, aplica
 *   `PAPEIS_AUTORIZADOS_GERACAO_PACIENTE`, mesmo que `profissionalId`
 *   também venha como dado relacional (checklist-assistencial/
 *   evolucao-enfermagem).
 * @param {boolean} [contexto.origemFinanceiro] - discriminador EXPLÍCITO
 *   (FASE 3) equivalente a `origemPaciente`, para os 7 documentos
 *   financeiros implementados — a origem PRIMÁRIA é Financeiro mesmo
 *   quando `contratoId`/`pacienteId`/`profissionalId` também vierem como
 *   dado RELACIONAL resolvido a partir do registro financeiro selecionado
 *   (ex.: Recibo de Pagamento ao Prestador resolve `profissionalId` a
 *   partir do Pagamento — teria caído em
 *   `PAPEIS_AUTORIZADOS_GERACAO_PROFISSIONAL`, papéis de RH, sem este
 *   discriminador checado ANTES do fallback de `profissionalId`).
 */
function autorizado(role, { profissionalId, origemPaciente, origemFinanceiro } = {}) {
  if (role === 'admin') return true;
  if (!role) return false;
  const papeis = origemFinanceiro === true
    ? PAPEIS_AUTORIZADOS_GERACAO_FINANCEIRO
    : origemPaciente === true
      ? PAPEIS_AUTORIZADOS_GERACAO_PACIENTE
      : profissionalId
        ? PAPEIS_AUTORIZADOS_GERACAO_PROFISSIONAL
        : PAPEIS_AUTORIZADOS_GERACAO;
  return (papeis || []).includes(role);
}

// ── Validação ──────────────────────────────────────────────────────────

function validarParametros({ contratoId, propostaId, profissionalId, pacienteId, origemPaciente, origemFinanceiro, codigoSdp, nomeTemplateLegado, emBranco }) {
  if (!codigoSdp) throw new Error('codigoSdp é obrigatório.');
  if (!nomeTemplateLegado) throw new Error('nomeTemplateLegado é obrigatório.');
  // FASE 3 (Financeiro) — mesmo princípio do bloco `origemPaciente` abaixo:
  // discriminador EXPLÍCITO, nunca inferido de qualquer id truthy. O
  // Registro "principal" de cada um dos 7 modelos financeiros implementados
  // varia por modelo (Recebimento, Pagamento ou Contrato — nunca uma regra
  // única "Financeiro → X", ver Matriz Central) — por isso aceita QUALQUER
  // combinação não-vazia de pacienteId/contratoId/profissionalId como dado
  // relacional resolvido pelo Wizard a partir do registro financeiro
  // selecionado, desde que não seja Proposta (Financeiro e Proposta são
  // origens diferentes, mesmo padrão de Paciente).
  if (origemFinanceiro === true) {
    if (propostaId) {
      throw new Error('Documento de Financeiro não pode ter propostaId — Financeiro e Proposta são origens diferentes.');
    }
    if (!pacienteId && !contratoId && !profissionalId) {
      throw new Error('Documento de Financeiro precisa de ao menos um vínculo real (paciente, contrato ou profissional) resolvido a partir do registro financeiro selecionado.');
    }
    return;
  }
  // FASE 2 (Paciente) — IMPORTANTE: o discriminador de origem é o flag
  // EXPLÍCITO `origemPaciente: true`, NUNCA a mera presença de `pacienteId`.
  // Achado real ao implementar esta Fase: a origem Contrato (Fase 0/EPIC-021)
  // JÁ envia `pacienteId` hoje — `registroSelecionado.paciente_id` — junto
  // de `contratoId`, sem NENHUMA relação com "a origem deste documento é o
  // Paciente". (Historicamente esse envio existia para alimentar o gate de
  // Estado Operacional em `gerarDocumentoViaSdp`; o gate foi removido no C26
  // pela decisão PD-03. O `pacienteId` continua sendo enviado como dado
  // RELACIONAL, que é o que o `context-builder` consome — a distinção de
  // origem abaixo nunca dependeu do gate e não muda.) Tratar `pacienteId`
  // truthy como sinal de
  // origem primária (versão inicial desta função, corrigida antes de
  // publicar) reclassificaria TODA geração de Contrato com paciente
  // vinculado sob as regras de autorização/idempotência de Paciente —
  // bloquearia `comercial` (autorizado para Contrato, não para Paciente) e
  // quebraria a idempotência de Contrato. `contratoId`/`profissionalId`
  // continuam podendo acompanhar `pacienteId` como dados RELACIONAIS quando
  // `origemPaciente === true` (ex.: relatorio-mensal-acompanhamento resolve
  // o contrato do paciente; checklist-assistencial exige o profissional do
  // plantão) — não competem como origem alternativa nesse caso.
  if (origemPaciente === true) {
    if (!pacienteId) throw new Error('pacienteId é obrigatório quando origemPaciente é true.');
    if (propostaId) {
      throw new Error('Documento de Paciente não pode ter propostaId — Paciente e Proposta são origens diferentes.');
    }
    return;
  }
  const origens = [contratoId, propostaId, profissionalId].filter(Boolean);
  // "Documento em Branco" (2026-07-24, decisão do usuário): emissão oficial
  // para preenchimento manual — por definição SEM vínculo de origem. O flag
  // precisa ser explícito (`emBranco: true`) E vir sem nenhuma origem — a
  // regra original ("exatamente uma origem") permanece intacta para todas as
  // chamadas normais; nada foi afrouxado silenciosamente.
  if (emBranco === true) {
    if (origens.length !== 0) {
      throw new Error('Documento em branco não pode ter origem vinculada (contratoId/propostaId/profissionalId).');
    }
    return;
  }
  if (origens.length !== 1) {
    throw new Error('Informe exatamente uma origem: contratoId, propostaId, profissionalId OU pacienteId.');
  }
}

// ── Idempotência (melhor esforço — ver limitações no cabeçalho) ─────────

/**
 * Verifica se já existe um documento gerado para a mesma origem + template.
 *
 * @param {Object} params
 * @param {string} [params.contratoId]
 * @param {string} [params.propostaId]
 * @param {string} [params.profissionalId]
 * @param {string} [params.pacienteId]
 * @param {boolean} [params.origemPaciente]
 * @param {boolean} [params.origemFinanceiro]
 * @param {string} params.nomeTemplateLegado
 * @returns {Promise<Object|null>}
 */
async function buscarDocumentoExistente({ contratoId, propostaId, profissionalId, origemPaciente, origemFinanceiro, nomeTemplateLegado }) {
  // origemFinanceiro (FASE 3, SDP-PO-013) — mesma decisão DELIBERADA de
  // `origemPaciente` logo abaixo: os 7 documentos financeiros implementados
  // são genuinamente repetíveis por natureza (uma Fatura de Serviços/Nota
  // de Débito/Recibo de Pagamento por COMPETÊNCIA/mês, não um documento
  // "final" único por contrato como um contrato assinado) — deduplicar por
  // "mesmo contrato/paciente + mesmo template" colapsaria incorretamente
  // documentos de meses distintos e legítimos num único "já existe".
  // Verificado ANTES do branch `contratoId` abaixo, pelo mesmo motivo que
  // `origemPaciente` é verificado antes: Nota de Débito/Fatura de
  // Serviços/Recibo de Pagamento sempre enviam `contratoId` como dado
  // relacional (ver `validarParametros`) e cairiam na checagem de
  // idempotência de Contrato sem este discriminador.
  if (origemFinanceiro === true) return null;

  // origemPaciente (FASE 2, SDP-PO-013) — MESMA decisão deliberada já tomada
  // para profissionalId (ver comentário abaixo): os 16 modelos desta origem
  // são documentos clínicos/assistenciais genuinamente repetíveis por
  // natureza (vários Checklists Assistenciais por turno, várias Evoluções de
  // Enfermagem, Registros de Intercorrência distintos ao longo do tempo) —
  // deduplicar por "mesmo paciente + mesmo template" colapsaria
  // incorretamente registros distintos e legítimos num único "já existe".
  // Discriminador EXPLÍCITO (`origemPaciente === true`), não a mera presença
  // de `pacienteId` — Contrato também envia `pacienteId` (tag-along para o
  // gate de OSE) e deve continuar usando a checagem de idempotência por
  // `contrato_id` abaixo, intocada (ver comentário de `validarParametros`).
  if (origemPaciente === true) return null;

  if (contratoId) {
    const { dados } = await docsGerados.listarPaginado(1, 5, {
      filter: `contrato_id = "${contratoId}"`,
      sort: '-created',
    });
    return dados.find((doc) => doc.template_nome_snapshot === nomeTemplateLegado) || null;
  }

  // TODO(propostaId · idempotência não verificável nesta entrega):
  // `documentos_gerados` não tem campo `proposta_id` (confirmado na
  // migration 020) — não há hoje nenhum campo pelo qual localizar um
  // documento já gerado para uma Proposta específica sem antes carregar e
  // desserializar `dados_snapshot` (mesmo problema já registrado para o
  // filtro por Origem em `documentCenterService.js`, AUD-001/D-001).
  // Pré-requisito real para resolver: um campo indexado próprio
  // (`proposta_id`) — dependeria de migration, fora do escopo desta
  // entrega. Até lá, chamadas com `propostaId` NÃO têm proteção de
  // idempotência (nem best-effort, nem atômica) — sempre geram um novo
  // documento.
  if (propostaId) return null;

  // profissionalId (FASE 1, SDP-PO-013) — decisão DELIBERADA, diferente do
  // TODO acima: `documentos_gerados` TEM o campo `profissional_id` (a
  // idempotência SERIA tecnicamente viável), mas os 8 modelos desta origem
  // são documentos de RH genuinamente repetíveis por natureza — várias
  // Advertências ao longo do tempo, Avaliações periódicas, novas
  // Comunicações — deduplicar por "mesma profissional + mesmo template"
  // colapsaria incorretamente documentos distintos e legítimos num único
  // "já existe". Por isso `profissionalId` também não participa de
  // verificação de idempotência — cada chamada gera um novo documento,
  // por design (não uma limitação a resolver).
  if (profissionalId) return null;

  return null;
}

// ── Auditoria da geração ─────────────────────────────────────────────────
//
// Não cria uma segunda trilha de `doc_historico` — `gerarDocumentoViaSdp`
// já grava um registro lá (mesma collection/shape do legado, ver seu
// próprio cabeçalho). Aqui, a auditoria consiste em (a) prefixar o `motivo`
// com a origem da chamada (Wizard da Central de Documentos), preservado no
// `doc_historico` já escrito por `gerarDocumentoViaSdp`, e (b) logar quando
// uma chamada é absorvida por um documento já existente (esse caso nunca
// chega a `gerarDocumentoViaSdp`, logo nunca gera sua própria entrada de
// histórico — o log abaixo é o único rastro desse evento nesta entrega).

/**
 * Gera um documento (Contrato, Proposta, Profissional ou Paciente) através
 * do único caminho autorizado — `gerarDocumentoViaSdp` — aplicando
 * autorização, validação e idempotência de melhor esforço antes de
 * chamá-lo.
 *
 * @param {Object} params - mesmo shape aceito por `gerarDocumentoViaSdp`
 *   (ver `geracao-consumidor/index.js`), mais nada.
 * @returns {Promise<Object>} documento (novo ou já existente — mesmo shape em ambos os casos)
 */
export async function gerarDocumento(params) {
  const { contratoId, propostaId, profissionalId, pacienteId, origemPaciente, origemFinanceiro, codigoSdp, nomeTemplateLegado, motivo, emBranco } = params;

  // 1. Autorização — Paciente, Profissional e Financeiro usam conjuntos de
  //    papéis mais restritos que Contrato/Proposta (ver `autorizado()` —
  //    `origemPaciente`/`origemFinanceiro` são flags EXPLÍCITOS do
  //    chamador, nunca inferidos de `pacienteId`/`contratoId`/
  //    `profissionalId` truthy, mesmo que esses ids também venham como
  //    dado relacional).
  const role = pb.authStore.model?.role;
  if (!autorizado(role, { profissionalId, origemPaciente, origemFinanceiro })) {
    throw new Error(
      `Acesso negado: o papel "${role || '(nenhum)'}" não tem permissão para gerar documentos.`
    );
  }

  // 2. Validação
  validarParametros({ contratoId, propostaId, profissionalId, pacienteId, origemPaciente, origemFinanceiro, codigoSdp, nomeTemplateLegado, emBranco });

  // 3. Idempotência (melhor esforço — ver limitações no cabeçalho do arquivo)
  //    Documento em branco: idempotência NÃO se aplica por definição — não
  //    há origem para deduplicar, e cada emissão em branco é intencionalmente
  //    um documento novo (ex.: imprimir 5 fichas para preencher à mão).
  const existente = emBranco === true
    ? null
    : await buscarDocumentoExistente({ contratoId, propostaId, profissionalId, origemPaciente, origemFinanceiro, nomeTemplateLegado });
  if (existente) {
    console.info(
      `[documentGenerationService] Geração absorvida por documento existente (idempotência) — ` +
      `documento ${existente.id}, contrato ${contratoId || '(n/a)'}, template "${nomeTemplateLegado}".`
    );
    return existente;
  }

  // 4. Geração — único ponto de chamada a gerarDocumentoViaSdp; motivo
  //    prefixado para rastreabilidade de origem no doc_historico já
  //    escrito por essa função.
  const motivoAuditado = `[Documentos — Wizard] ${motivo || 'Geração solicitada pelo usuário'}`;
  return gerarDocumentoViaSdp({ ...params, motivo: motivoAuditado });
}

export const documentGenerationService = {
  gerarDocumento,
};
