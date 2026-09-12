// whatsappProvider.js — Missao 013 (IWA + WhatsApp), secao 1: PROVIDER
// DISCOVERY.
//
// Fronteira EXCLUSIVA com o provider real — nenhum outro modulo desta
// missao conhece o formato de payload do Meta/WhatsApp Business Platform.
// `whatsappChannelAdapter.js` so fala com FUNCOES DESTE ARQUIVO; trocar de
// provider (ex.: migrar de Cloud API direta para um BSP como 360dialog)
// significa reescrever ESTE arquivo, nunca o adapter nem a ISA
// (enunciado: "não acoplar a ISA ao provider" — aqui aplicado tambem ao
// adapter de canal, um nivel abaixo).
//
// DECISAO DE PROVIDER (ver docs/ai/WHATSAPP-PROVIDER-DECISION.md para a
// analise completa e fontes): **WhatsApp Business Platform, Cloud API
// oficial da Meta, acesso direto** (nao um BSP terceiro) — decisao de
// produto ja registrada em `ROADMAP_OFICIAL.md` ("Integração WhatsApp
// Business", "Templates homologados"), termos que correspondem
// exatamente ao vocabulario da Cloud API oficial (mensagens de sessao vs.
// templates aprovados pela Meta). Toda a forma de payload abaixo e
// **CONFIRMADO** por pesquisa desta missao contra a documentacao oficial
// da Meta e fontes tecnicas corroborantes (ver fontes no documento acima)
// — nunca inventada.
//
// Nenhuma chamada de rede real acontece nos testes desta missao (nenhuma
// credencial real existe neste ambiente) — `fetchImpl` e sempre
// injetavel, e o default (`globalThis.fetch`) so e usado fora de teste.
import { createHmac, timingSafeEqual } from 'node:crypto';

export class WhatsAppPayloadError extends Error {
  constructor(motivo) {
    super(motivo);
    this.name = 'WhatsAppPayloadError';
  }
}

export const TIPOS_PAYLOAD_WEBHOOK = Object.freeze({
  MENSAGENS: 'MENSAGENS',
  STATUS: 'STATUS',
  VAZIO: 'VAZIO',
});

export const CLASSIFICACAO_ERRO_ENVIO = Object.freeze({
  PERMANENTE: 'PERMANENTE',
  TRANSITORIO: 'TRANSITORIO',
});

// CONFIRMADO (pesquisa desta missao) — subconjunto de codigos de erro da
// Graph API relevantes para classificacao de retry. Lista NAO exaustiva
// por desenho (extensivel por dado, mesmo racional de `isaIntent.js`) —
// qualquer codigo nao listado cai no default de `classificarErroEnvio`
// (ver abaixo), nunca lanca por codigo desconhecido.
const CODIGOS_ERRO_PERMANENTE = Object.freeze([
  131030, // destinatario nao esta na lista permitida (ex.: numero de teste)/numero invalido
  131031, // janela de atendimento de 24h expirada — precisa de template, nao de retry
  132000, // parametro de template invalido/nao corresponde ao aprovado
  132001, // template nao existe/nao aprovado
]);
const CODIGOS_ERRO_TRANSITORIO = Object.freeze([
  130429, // rate limit da propria Graph API
  131053, // rate limiting de infraestrutura do provider (ASN-based, relatado em incidentes reais)
  1, // erro generico da API — Meta recomenda retry com backoff
]);

/**
 * Verifica o handshake GET de assinatura de webhook (CONFIRMADO — fluxo
 * documentado pela Meta): `hub.mode` precisa ser `'subscribe'` e
 * `hub.verify_token` precisa bater com o token configurado no ambiente
 * (nunca um default). Retorna o `hub.challenge` BRUTO para eco — a Meta
 * exige o valor cru, nunca um JSON envolvendo-o (fonte: pesquisa desta
 * missao, "respondendo com {hub.challenge: ...} vai falhar").
 */
export function verificarDesafioWebhook(query, verifyTokenEsperado) {
  const modo = query && query['hub.mode'];
  const token = query && query['hub.verify_token'];
  const desafio = query && query['hub.challenge'];
  if (modo !== 'subscribe' || !token || !verifyTokenEsperado) {
    return { valido: false };
  }
  const bufToken = Buffer.from(String(token));
  const bufEsperado = Buffer.from(String(verifyTokenEsperado));
  const bate = bufToken.length === bufEsperado.length && timingSafeEqual(bufToken, bufEsperado);
  return bate ? { valido: true, challenge: desafio } : { valido: false };
}

/**
 * Verifica a assinatura `X-Hub-Signature-256` (CONFIRMADO): HMAC-SHA256
 * do CORPO BRUTO da requisicao, chaveado pelo App Secret, comparado em
 * tempo constante. `corpoBruto` precisa ser a string/Buffer EXATA
 * recebida (nunca o objeto ja parseado — reserializar JSON pode produzir
 * bytes diferentes e quebrar a verificacao, erro comum documentado por
 * multiplas fontes desta pesquisa).
 */
export function verificarAssinaturaWebhook(corpoBruto, headerAssinatura, appSecret) {
  if (!headerAssinatura || typeof headerAssinatura !== 'string' || !headerAssinatura.startsWith('sha256=')) {
    return false;
  }
  if (!appSecret) return false;
  const assinaturaRecebida = headerAssinatura.slice('sha256='.length);
  const assinaturaCalculada = createHmac('sha256', appSecret).update(corpoBruto, 'utf8').digest('hex');
  const bufRecebida = Buffer.from(assinaturaRecebida, 'hex');
  const bufCalculada = Buffer.from(assinaturaCalculada, 'hex');
  return bufRecebida.length === bufCalculada.length && timingSafeEqual(bufRecebida, bufCalculada);
}

/**
 * Interpreta um payload de webhook JA PARSEADO (JSON) na forma
 * `object → entry[] → changes[] → value` (CONFIRMADO). Distingue
 * mensagens de entrada (`value.messages`) de atualizacoes de status de
 * entrega (`value.statuses`) — os dois nunca sao tratados da mesma forma
 * pelo adapter (uma atualizacao de status NAO e uma mensagem de usuario e
 * nunca deve ser roteada para a ISA). Nunca lanca para payload
 * estruturalmente ausente (`object` errado) — devolve `VAZIO`; lanca
 * `WhatsAppPayloadError` apenas quando `messages`/`statuses` existem mas
 * estao malformados (fail-closed sobre dado inconsistente, nunca sobre
 * ausencia de dado).
 */
export function interpretarPayloadWebhook(payload) {
  if (!payload || payload.object !== 'whatsapp_business_account' || !Array.isArray(payload.entry)) {
    return { tipo: TIPOS_PAYLOAD_WEBHOOK.VAZIO };
  }

  const mensagens = [];
  const statuses = [];
  let metadata = null;
  let contatos = [];

  for (const entrada of payload.entry) {
    for (const mudanca of entrada.changes || []) {
      const valor = mudanca.value || {};
      if (valor.metadata) metadata = valor.metadata;
      if (Array.isArray(valor.contacts)) contatos = contatos.concat(valor.contacts);
      if (Array.isArray(valor.messages)) {
        for (const m of valor.messages) {
          if (!m || !m.from || !m.id || !m.type) {
            throw new WhatsAppPayloadError('whatsappProvider.interpretarPayloadWebhook: mensagem malformada (from/id/type ausente)');
          }
          mensagens.push(m);
        }
      }
      if (Array.isArray(valor.statuses)) {
        for (const s of valor.statuses) {
          if (!s || !s.id || !s.status) {
            throw new WhatsAppPayloadError('whatsappProvider.interpretarPayloadWebhook: status malformado (id/status ausente)');
          }
          statuses.push(s);
        }
      }
    }
  }

  if (mensagens.length > 0) {
    return { tipo: TIPOS_PAYLOAD_WEBHOOK.MENSAGENS, mensagens, metadata, contatos };
  }
  if (statuses.length > 0) {
    return { tipo: TIPOS_PAYLOAD_WEBHOOK.STATUS, statuses, metadata };
  }
  return { tipo: TIPOS_PAYLOAD_WEBHOOK.VAZIO };
}

/**
 * Extrai o texto/anexo de UMA mensagem WhatsApp ja identificada por
 * `interpretarPayloadWebhook`. Mensagens de midia (`type` != 'text')
 * nunca tem o conteudo baixado aqui (ver `baixarMidia` — chamada
 * separada, sob demanda, nunca automatica no caminho de ingest — decisao
 * registrada em `WHATSAPP-INBOUND.md`) — apenas o ponteiro
 * `{mediaId, mimeType, tipo}` e extraido, para o envelope omnichannel
 * (`attachments`, Missao 012).
 */
export function extrairConteudoMensagem(mensagem) {
  if (mensagem.type === 'text') {
    const corpo = mensagem.text && typeof mensagem.text.body === 'string' ? mensagem.text.body : '';
    return { texto: corpo, anexos: [] };
  }
  const campoMidia = mensagem[mensagem.type];
  if (campoMidia && campoMidia.id) {
    return {
      texto: '',
      anexos: [{ tipo: mensagem.type, mediaId: campoMidia.id, mimeType: campoMidia.mime_type || null, baixado: false }],
    };
  }
  // Tipo reconhecido pela Meta mas sem payload de midia esperado (ex.:
  // 'button'/'interactive'/'reaction') — tratado como mensagem vazia de
  // texto, nunca lanca (o enunciado pede tratamento explicito de
  // "mensagens vazias", nao rejeicao de tipos nao mapeados).
  return { texto: '', anexos: [] };
}

/**
 * Classifica um erro de ENVIO (nao de webhook) como PERMANENTE (nunca
 * fazer retry — precisa de intervencao humana/mudanca de payload, ex.:
 * janela de 24h expirada, destinatario invalido) ou TRANSITORIO (retry
 * com backoff — rate limit, timeout, erro de rede/5xx). Mesmo racional de
 * `salutisAgentAdapter.js::ehErroPermanente` (Missao 007), aplicado aos
 * codigos de erro REAIS do provider em vez de tipos de excecao internos.
 * Codigo desconhecido -> TRANSITORIO por padrao (mais seguro tentar de
 * novo um numero limitado de vezes do que desistir de algo recuperavel).
 */
export function classificarErroEnvio(erro) {
  const codigo = erro && (erro.code ?? erro.codigo);
  if (CODIGOS_ERRO_PERMANENTE.includes(codigo)) return CLASSIFICACAO_ERRO_ENVIO.PERMANENTE;
  if (CODIGOS_ERRO_TRANSITORIO.includes(codigo)) return CLASSIFICACAO_ERRO_ENVIO.TRANSITORIO;
  return CLASSIFICACAO_ERRO_ENVIO.TRANSITORIO;
}

/**
 * Envia UMA mensagem via Graph API (CONFIRMADO: `POST
 * https://graph.facebook.com/v{apiVersion}/{phoneNumberId}/messages`,
 * `Authorization: Bearer {accessToken}`, corpo
 * `{messaging_product:'whatsapp', to, type, text:{body}}` para texto
 * livre, ou `{type:'template', template:{name, language, components}}`
 * fora da janela de 24h). `fetchImpl` e SEMPRE injetavel — nenhuma
 * chamada de rede real acontece em teste (nenhuma credencial existe neste
 * ambiente). Nunca lanca por falha de rede/provider — sempre devolve
 * `{ok, dados, erro}` (mesmo padrao de `executarAcaoDeAgente`,
 * `agent-os-core`).
 */
export async function enviarMensagem(corpoMensagem, config) {
  const { accessToken, phoneNumberId, apiVersion = 'v21.0', fetchImpl = globalThis.fetch } = config || {};
  if (!accessToken || !phoneNumberId) {
    throw new Error('whatsappProvider.enviarMensagem: config.accessToken e config.phoneNumberId sao obrigatorios');
  }
  const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;
  try {
    const resposta = await fetchImpl(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', ...corpoMensagem }),
    });
    const corpo = await resposta.json();
    if (!resposta.ok) {
      const erroProvider = (corpo && corpo.error) || { message: `HTTP ${resposta.status}` };
      return { ok: false, dados: null, erro: erroProvider, classificacao: classificarErroEnvio(erroProvider) };
    }
    return { ok: true, dados: corpo, erro: null, classificacao: null };
  } catch (erroRede) {
    return { ok: false, dados: null, erro: { message: erroRede.message }, classificacao: CLASSIFICACAO_ERRO_ENVIO.TRANSITORIO };
  }
}

/**
 * Baixa uma midia recebida — fluxo de DOIS PASSOS confirmado pela
 * pesquisa desta missao: (1) `GET /{mediaId}` com Bearer auth devolve uma
 * URL temporaria (expira em ~5 minutos); (2) `GET` autenticado nessa URL
 * devolve os bytes. NUNCA chamado automaticamente no caminho de ingest
 * (ver `extrairConteudoMensagem`) — disponivel para uma missao futura
 * decidir quando/se baixar (estrategia de armazenamento e retencao LGPD
 * ainda PENDENTE, ver `WHATSAPP-INBOUND.md`).
 */
export async function baixarMidia(mediaId, config) {
  const { accessToken, apiVersion = 'v21.0', fetchImpl = globalThis.fetch } = config || {};
  if (!accessToken) throw new Error('whatsappProvider.baixarMidia: config.accessToken e obrigatorio');
  const respostaMeta = await fetchImpl(`https://graph.facebook.com/${apiVersion}/${mediaId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const metaMidia = await respostaMeta.json();
  if (!respostaMeta.ok || !metaMidia.url) {
    return { ok: false, dados: null, erro: metaMidia.error || { message: 'falha ao obter URL de midia' } };
  }
  const respostaArquivo = await fetchImpl(metaMidia.url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!respostaArquivo.ok) {
    return { ok: false, dados: null, erro: { message: `falha ao baixar midia: HTTP ${respostaArquivo.status}` } };
  }
  const bytes = await respostaArquivo.arrayBuffer();
  return { ok: true, dados: { bytes, mimeType: metaMidia.mime_type || null }, erro: null };
}
