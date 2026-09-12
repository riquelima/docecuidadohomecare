// isaNluAdapter.js — Missao 023 (ISA NLU Foundation). Estendido de forma
// ADITIVA na Missao 024 (Real LLM Provider) para capturar observabilidade
// (provider/modelo/latencia/tentativas/tokens) sem nunca registrar
// conteudo de mensagem/resposta.
//
// Orquestra: provider ativo (isaNluProviderRegistry) -> validacao fail-closed
// (isaNluValidator) -> StructuredRequest ou estado de fallback deterministico.
//
// PRINCIPIO ABSOLUTO desta missao: este modulo APENAS interpreta e retorna
// dado estruturado. NUNCA invoca agente, tool, workflow ou qualquer acao.
// Quem decide o que fazer com o resultado e sempre o ISA Decision Engine
// (isaDecisionEngine.js), a jusante, fora deste arquivo.
//
// Missao 024 — forma de retorno de `provider.interpretar(...)` (contrato
// ADITIVO, nunca quebra os providers de teste da Missao 023, que devolvem
// o bruto diretamente):
//   - forma LEGADA (Missao 023): o valor devolvido E o output bruto
//     ({intent, entities, ...}).
//   - forma NOVA (Missao 024, providers reais): um envelope
//     `{resultado: <outputBruto>, metricas?: {provider, modelo,
//     latenciaMs, tentativas, tokensEntrada, tokensSaida}}` — reconhecido
//     pela presenca da chave `resultado` (nenhum output bruto legitimo de
//     StructuredRequest usa esse nome de campo). `metricas` e OBSERVABILIDADE
//     PURA (contadores/identificadores), nunca conteudo de mensagem/prompt/
//     resposta (enunciado secao 9).
import { obterProviderAtivo } from './isaNluProviderRegistry.js';
import { validarStructuredRequest } from './isaNluValidator.js';

function extrairBrutoEMetricas(respostaProvider) {
  const ehEnvelope = respostaProvider !== null
    && typeof respostaProvider === 'object'
    && !Array.isArray(respostaProvider)
    && Object.prototype.hasOwnProperty.call(respostaProvider, 'resultado');
  if (!ehEnvelope) {
    return { bruto: respostaProvider, metricas: null };
  }
  return {
    bruto: respostaProvider.resultado,
    metricas: respostaProvider.metricas ? Object.freeze({ ...respostaProvider.metricas }) : null,
  };
}

export const ESTADOS_NLU = Object.freeze({
  OK: 'OK',
  INDISPONIVEL: 'INDISPONIVEL',
  FALHA: 'FALHA',
  INVALIDO: 'INVALIDO',
});

// comTimeout: se timeoutMs nao for informado, a promessa original e retornada
// sem nenhum wrapper (nunca inventa um timeout implicito nao pedido).
function comTimeout(promessa, timeoutMs) {
  if (!timeoutMs) return promessa;
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`isaNluAdapter: timeout apos ${timeoutMs}ms`)), timeoutMs);
  });
  return Promise.race([promessa, timeoutPromise]).finally(() => clearTimeout(timer));
}

// interpretarMensagem: unico ponto de entrada deste modulo.
//
// Contrato de retorno (sempre um dos 4 estados de ESTADOS_NLU):
//   OK          -> { estado, structuredRequest, camposRemovidos, camposProibidosPresentes }
//   INDISPONIVEL-> { estado, motivo }                       (nenhum provider ativo — estado
//                                                             SEGURO e ESPERADO, nunca um erro)
//   FALHA       -> { estado, motivo }                       (provider lancou excecao/timeout)
//   INVALIDO    -> { estado, motivo, camposInvalidos }       (validarStructuredRequest rejeitou)
//
// Em NENHUM desses 4 casos este modulo executa qualquer tool/agente/workflow —
// o chamador (isaCore.js) e quem decide: em OK com clarificationNeeded=false,
// os campos do structuredRequest alimentam intencao/entidades/operacoes; em
// qualquer outro estado, o chamador usa o fallback deterministico ja calculado
// pelos classificadores lexicos existentes (secao 6 do enunciado — "nunca
// executar por aproximacao").
export async function interpretarMensagem({ mensagem, contexto = {}, correlationId, timeoutMs } = {}) {
  const provider = obterProviderAtivo();
  if (!provider) {
    return {
      estado: ESTADOS_NLU.INDISPONIVEL,
      motivo: 'nenhum provider de NLU ativo — fallback deterministico aplicado pelo chamador',
      provider: null,
      metricas: null,
    };
  }

  let bruto;
  let metricas;
  try {
    const respostaProvider = await comTimeout(provider.interpretar({ mensagem, contexto }), timeoutMs);
    ({ bruto, metricas } = extrairBrutoEMetricas(respostaProvider));
  } catch (erro) {
    return {
      estado: ESTADOS_NLU.FALHA,
      motivo: `provider '${provider.id}' falhou: ${erro && erro.message ? erro.message : String(erro)}`,
      provider: provider.id,
      metricas: null,
    };
  }

  const resultado = validarStructuredRequest(bruto, { correlationId });
  if (!resultado.valido) {
    return {
      estado: ESTADOS_NLU.INVALIDO,
      motivo: resultado.motivo,
      camposInvalidos: resultado.camposInvalidos || [],
      provider: provider.id,
      metricas,
    };
  }

  return {
    estado: ESTADOS_NLU.OK,
    structuredRequest: resultado.structuredRequest,
    camposRemovidos: resultado.camposRemovidos || [],
    camposProibidosPresentes: resultado.camposProibidosPresentes || [],
    provider: provider.id,
    metricas,
  };
}
