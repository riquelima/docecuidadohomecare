// channelAdapter.js — Missao 012 (Omnichannel Foundation), secao 2:
// CHANNEL ADAPTER (interface generica).
//
// Fluxo obrigatorio (enunciado): Channel Adapter -> Normalizer -> ISA.
// Este modulo define a FORMA que todo adaptador de canal deve ter — ele
// mesmo nao implementa nenhum canal (isso e `apiChannelAdapter.js`, e no
// futuro um IWA/Telegram/e-mail/etc). Nenhuma logica especifica de canal
// (ex.: parsing de payload do WhatsApp) pode viver dentro da ISA — sempre
// fica aqui, no adaptador, que so entrega um envelope ja no contrato
// comum (`channelContract.js`) para a ISA processar.
//
// Um adaptador e um objeto simples com:
//   canal        — um dos CANAIS_SUPORTADOS (channelContract.js).
//   autenticar   — (contextoRequisicao) => { autenticado: bool, motivo? }.
//                  Decide se a REQUISICAO em si (nao o remetente da
//                  mensagem — isso e isaIdentity, Missao 011) tem
//                  credencial valida para falar com este canal.
//   traduzirEntrada — (payloadBrutoDoCanal) => payload no formato aceito
//                  por `channelContract.normalizarEntradaCanal` (ainda
//                  NAO validado — a validacao acontece la).
//   formatarSaida — (respostaCanalConsolidada) => formato final especifico
//                  do canal (ex.: JSON HTTP, texto de mensagem, XML de
//                  webhook). Nunca decide CONTEUDO, so FORMATO.
//
// `criarAdapter` valida a forma minima (fail-closed: adaptador incompleto
// nunca e aceito silenciosamente) e devolve um objeto congelado.
export class AdapterInvalidoError extends Error {
  constructor(motivo) {
    super(motivo);
    this.name = 'AdapterInvalidoError';
  }
}

const METODOS_OBRIGATORIOS = Object.freeze(['autenticar', 'traduzirEntrada', 'formatarSaida']);

/**
 * Valida que `definicao` tem a forma minima de um adaptador de canal.
 * Nunca lanca por conteudo de negocio — apenas por FORMATO ausente
 * (funcao faltando, `canal` ausente/nao suportado).
 */
export function validarAdapter(definicao, canaisSuportados) {
  if (!definicao || typeof definicao !== 'object') {
    throw new AdapterInvalidoError('channelAdapter.validarAdapter: definicao de adaptador ausente ou invalida');
  }
  if (!definicao.canal || typeof definicao.canal !== 'string') {
    throw new AdapterInvalidoError('channelAdapter.validarAdapter: adaptador precisa declarar `canal`');
  }
  if (canaisSuportados && !canaisSuportados.includes(definicao.canal)) {
    throw new AdapterInvalidoError(`channelAdapter.validarAdapter: canal '${definicao.canal}' nao esta entre os suportados (${canaisSuportados.join(', ')})`);
  }
  const faltando = METODOS_OBRIGATORIOS.filter((m) => typeof definicao[m] !== 'function');
  if (faltando.length > 0) {
    throw new AdapterInvalidoError(`channelAdapter.validarAdapter: adaptador '${definicao.canal}' sem metodo(s) obrigatorio(s): ${faltando.join(', ')}`);
  }
  return true;
}

/**
 * Fabrica que valida e congela um adaptador. Todo adaptador REAL desta
 * missao (`apiChannelAdapter.js`) e construido por cima desta fabrica —
 * nunca monta um objeto solto por conta propria.
 */
export function criarAdapter(definicao, { canaisSuportados } = {}) {
  validarAdapter(definicao, canaisSuportados);
  return Object.freeze({ ...definicao });
}
