// index.js — barrel da camada de canal (Missao 012, Omnichannel
// Foundation). Espelha o barrel `isa/index.js` (Missao 011): reexporta
// tudo que e API publica desta camada, nada mais.
export {
  CANAIS_SUPORTADOS,
  ChannelValidationError,
  classificarIdentidadeCanal,
  verificarDuplicata,
  normalizarEntradaCanal,
  paraIsaIngress,
  _resetParaTeste as _resetContractParaTeste,
} from './channelContract.js';

export {
  AdapterInvalidoError,
  validarAdapter,
  criarAdapter,
} from './channelAdapter.js';

export {
  criarAdapterApi,
  iniciarServidorApi,
  criarRateLimiter,
} from './apiChannelAdapter.js';

export {
  montarChaveSessao,
  obterSessao,
  atualizarSessao,
  listarSessoes,
  _resetParaTeste as _resetSessaoParaTeste,
} from './channelSession.js';

export {
  STATUS_SAIDA,
  consolidarRespostaCanal,
  respostaRecusadaNoCanal,
} from './channelResponse.js';

export {
  EVENTOS_AUDITORIA_CANAL,
  registrarAuditoriaCanal,
  obterAuditoriaCanal,
  listarAuditoriasCanalPorCorrelationId,
  listarAuditoriasCanal,
  _resetParaTeste as _resetAuditoriaCanalParaTeste,
} from './channelAudit.js';
