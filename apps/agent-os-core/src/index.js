// index.js — barrel do agent-os-core (Missao 005; estendido na Missao 016
// — Agent Identity Foundation — com a fabrica de fundacao, o catalogo de
// credenciais e a primitiva de contexto de execucao, alem do metadado
// `recebeIdentidade`/`obterTool` do Tool Registry).
export {
  NIVEIS_AUTONOMIA, ORDEM_AUTONOMIA, CAMADAS_AGENTE,
  registrarAgente, obterAgente, listarAgentes, definirAtivo, _resetParaTeste as _resetAgentesParaTeste,
} from './agentRegistry.js';

export {
  ACOES, definirEscopo, podeAgente, exigirPermissao, PermissaoNegadaError,
} from './permissionModel.js';

export { protegerCliente } from './clientGuard.js';

export {
  registrarTool, chamarTool, listarToolsDoAgente, obterTool, _resetParaTeste as _resetToolsParaTeste,
} from './toolRegistry.js';

export { autorizarExecucaoAutomatica, autorizado, PolicyDenyError } from './policyLayer.js';

export {
  executarAcaoDeAgente, TimeoutError, _resetCacheIdempotenciaParaTeste,
  criarIdempotencyStoreMemoria, definirIdempotencyStore, obterIdempotencyStoreAtual,
  // Missao 042 (Gate 2 — ISA Audit -> Direct Write): ActionAuditSink
  // injetavel, mesmo padrao do IdempotencyStore acima.
  criarActionAuditSinkMemoria, definirActionAuditSink, obterActionAuditSinkAtual,
  _resetActionAuditParaTeste,
} from './salutisAgentAdapter.js';

export {
  ESTADOS_APROVACAO, solicitarAprovacao, obterAprovacao, decidirAprovacao,
  consumirAprovacao, listarAprovacoesPendentes, _resetParaTeste as _resetAprovacoesParaTeste,
  definirMirrorPersistente as definirMirrorPersistenteApproval,
} from './approvalLayer.js';

export { criarMirrorApproval, upsertApproval, listarApprovalsPersistidos } from './approvalStore.js';

// Missao 016 (Agent Identity Foundation).
export { criarFundacaoAgente } from './agentFoundationFactory.js';

export {
  registrarContaTecnica, obterContaTecnica, listarContasTecnicas, statusContaTecnica,
  _resetContasParaTeste,
} from './agentCredentials.js';

export { executarComoAgente, obterAgenteAtual } from './agentExecutionContext.js';

// Missao 041, Frente A (Domain Write Idempotency) — convencao de
// construcao de `idempotencyKey` para escritas de dominio (amarra
// ator+capability+alvo+fingerprint do payload). Nao substitui nem altera
// `executarAcaoDeAgente`/`IdempotencyStore` acima — a chave que produz e
// destinada a ser passada, sem modificacao, como o `idempotencyKey`
// desses mecanismos ja existentes (Missao 030).
export {
  construirIdempotencyKeyEscrita, gerarFingerprintPayload,
  DomainWriteIdempotencyError, LIMITE_TAMANHO_CHAVE,
} from './domainWriteIdempotency.js';
