// index.js — barrel da fundacao ISA (Missao 011).
//
// Unico ponto de import publico esperado para consumidores futuros
// (ex.: um adaptador de canal real, numa missao futura, importaria
// `processarSolicitacao` daqui). Nenhum arquivo deste diretorio deve ser
// importado por caminho direto fora de `apps/agent-runtime` — mesma
// convencao ja em vigor para `agent-os-core/index.js`.
export { registrarISA, sincronizarAtivo, autorizarExecucaoIsa, ISA_AGENT_ID, ISA_ACTOR_ID } from './isaFoundation.js';

export { normalizarIngress, gerarCorrelationIdFallback, IngressValidationError, CANAIS_SUPORTADOS } from './isaIngress.js';

export { resolverIdentidade, STATUS_IDENTIDADE, TIPOS_ENTIDADE_CONHECIDOS } from './isaIdentity.js';

export { classificarIntencao, INTENCOES, CATALOGO_INTENCOES } from './isaIntent.js';

export {
  resolverContextoBase, resolverContextoDominio, montarEnvelopeContexto,
  CONTEXTO_BASE, CONTEXTO_POR_DOMINIO,
} from './isaContext.js';

export {
  rotear, ESTADOS_ROTEAMENTO, MAPA_DOMINIO_AGENTE, MAPA_PALAVRAS_DOMINIO,
} from './isaRouting.js';

export { invocarAgentes, STATUS_INVOCACAO } from './isaOrchestration.js';

export { consolidarResposta, TIPOS_RESPOSTA } from './isaResponse.js';

export {
  registrarAuditoria, obterAuditoria, listarAuditorias, _resetParaTeste as _resetAuditoriasParaTeste,
} from './isaAudit.js';

export { processarSolicitacao, ESTADOS_PROCESSAMENTO } from './isaCore.js';

// Missao 023 (ISA NLU Foundation) + Missao 024 (Real LLM Provider) —
// exportados a partir daqui para que um composition root real (ex.: um
// futuro servidor HTTP que hospeda `apiChannelAdapter.js`) possa ativar o
// NLU sem importar arquivo por caminho direto (mesma convencao do resto
// deste barrel).
export { interpretarMensagem, ESTADOS_NLU } from './isaNluAdapter.js';
export {
  NluProviderError, registrarProvider, definirProviderAtivo, obterProviderAtivo, listarProviders,
} from './isaNluProviderRegistry.js';
export { validarStructuredRequest } from './isaNluValidator.js';
export {
  CAMPOS_STRUCTURED_REQUEST, CAMPOS_PROIBIDOS, StructuredRequestError, criarStructuredRequestValidado,
} from './isaStructuredRequest.js';
export {
  PromptBoundaryError, PADROES_SEGREDO, validarSemSegredos, sanitizarInstrucaoUsuario, construirPrompt,
} from './isaNluPromptBoundary.js';
export { criarProviderAnthropic, MODELO_PADRAO as MODELO_ANTHROPIC_PADRAO } from './isaNluProviderAnthropic.js';
export { RateLimitExcedidoError, criarLimitadorTaxa, comLimiteDeTaxa } from './isaNluRateLimiter.js';
export {
  configurarProviderAnthropicSeDisponivel, NOME_VAR_API_KEY,
} from './isaNluBootstrap.js';

// Missao 025 (ISA Conversational Runtime + Session Real).
export {
  ESTADOS_SESSAO, TTL_PADRAO_MS, resolverSessao, registrarTurno, encerrarSessao, resetarSessao, obterSessaoDoDono,
} from './isaSession.js';
export { COLLECTION_ISA_SESSOES } from './isaSessionStore.js';
export {
  MAX_REFERENCIAS, extrairReferencias, mesclarReferencias, resolverArgsComContexto,
} from './isaConversationContext.js';
// Missao 053-D (Extensao da Memoria de Sessao) — historico estruturado
// por turno, aditivo, ainda nao integrado a isaCore.js.
export {
  MAX_TURNOS_MEMORIA, MAX_ENTIDADES_POR_TURNO, MAX_REFERENCIAS_POR_TURNO, MAX_PROVENANCE_POR_TURNO, MAX_BYTES_MEMORIA,
  criarMemoriaVazia, criarRegistroTurno, registrarTurnoNaMemoria, obterMemoriaDaSessao, obterUltimosTurnosDaMemoria, limparMemoriaDaSessao,
} from './isaConversationContext.js';
// Missao 053-D.1 (Persistencia Real da Memoria de Sessao) — camada
// PERSISTENTE separada da camada pura acima; ainda nao integrada a
// isaCore.js/isaConversationalApi.js (nenhum caminho de producao chama
// estas funcoes ainda — ver relatorio da 053-D.1).
export {
  carregarMemoriaConversacionalDaSessao, persistirMemoriaConversacionalNaSessao,
} from './isaConversationMemoryStore.js';
export {
  configurarClienteSessaoIsaSeDisponivel, NOME_VAR_EMAIL as NOME_VAR_EMAIL_SESSAO_ISA, NOME_VAR_PASSWORD as NOME_VAR_PASSWORD_SESSAO_ISA,
} from './isaSessionBootstrap.js';
export {
  criarAdapterConversacional, iniciarServidorApiConversacional,
} from './channel/isaConversationalApi.js';
