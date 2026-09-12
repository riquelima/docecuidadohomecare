// index.js — barrel do canal WhatsApp/IWA (Missao 013). Espelha o barrel
// `isa/channel/index.js` (Missao 012): reexporta a API publica desta
// camada, nada mais.
export {
  IWA_AGENT_ID,
  IWA_ACTOR_ID,
  registrarIWA,
  sincronizarAtivo,
  autorizarExecucaoIwa,
} from './iwaFoundation.js';

export {
  WhatsAppPayloadError,
  TIPOS_PAYLOAD_WEBHOOK,
  CLASSIFICACAO_ERRO_ENVIO,
  verificarDesafioWebhook,
  verificarAssinaturaWebhook,
  interpretarPayloadWebhook,
  extrairConteudoMensagem,
  classificarErroEnvio,
  enviarMensagem,
  baixarMidia,
} from './whatsappProvider.js';

export {
  traduzirMensagemWhatsapp,
  criarAdapterWhatsapp,
} from './whatsappChannelAdapter.js';

// Missao 014 (WhatsApp Production Readiness + Identity) — adicoes ADITIVAS.
export {
  STATUS_IDENTIDADE_IWA,
  normalizarTelefone,
  resolverIdentidadeWhatsapp,
  buscarIdentidadePorTelefonePocketBase,
} from './iwaIdentity.js';

export {
  autorizarAcessoIwa,
  mensagemDeNegacaoIwa,
} from './iwaAuthorization.js';

export {
  ESTADOS_HANDOFF,
  PRIORIDADES_HANDOFF,
  STATUS_ALERTA,
  solicitarHandoff,
  atribuirHandoff,
  resolverHandoff,
  registrarResultadoAlerta,
  obterHandoff,
  listarHandoffs,
  derivarPrioridade,
} from './iwaHandoff.js';

// Missao 029 (P0 Hardening, RT-002) — dispatcher real de alerta de
// handoff, ADITIVO. Exportado aqui para uso por um futuro bootstrap real
// (nenhum existe ainda para WhatsApp — ver ARCHITECTURE-BASELINE-V1.md).
export {
  criarDispatcherAlertaHandoff,
  dispatcherAlertaDeEnv,
} from './iwaHandoffAlert.js';

export {
  JANELA_MAXIMA_TURNOS,
  registrarTurno,
  obterContextoConversa,
} from './iwaSession.js';
