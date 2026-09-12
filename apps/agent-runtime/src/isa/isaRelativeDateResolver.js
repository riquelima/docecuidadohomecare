/**
 * isaRelativeDateResolver.js
 *
 * Missao 052-G — Resolucao REAL de datas relativas ("hoje"/"amanha"/"ontem")
 * na mensagem do usuario, para o campo `dataStr` (formato 'YYYY-MM-DD')
 * consumido pelo workflow PATIENT_SCALE_COVERAGE_CHAIN (isaPatientScaleFlow.js,
 * iescAgent.js, iopsAgent.js).
 *
 * ORIGEM DO PROBLEMA (relatorio 052-F, secao 6): `isaConversationalApi.js`
 * fazia, incondicionalmente quando `dataStr` estava ausente:
 *
 *   entradaWorkflow.dataStr = new Date().toISOString().slice(0, 10);
 *
 * Isso (a) ignorava completamente o texto da mensagem — "amanha"/"ontem"
 * nunca eram lidos — e (b) usava UTC "acidentalmente" (a base de
 * `toISOString()`), que pode divergir do dia calendario real da operacao
 * (Home Care, Brasil) em ate 3 horas por dia (ver secao TIMEZONE abaixo).
 *
 * ESCOPO DESTA MISSAO (052-G): resolver DETERMINISTICAMENTE, SEM LLM/NLU,
 * as expressoes "hoje", "amanha" e "ontem" (case-insensitive, com
 * pontuacao/acentuacao ao redor) e datas absolutas escritas diretamente no
 * texto (DD/MM/AAAA ou AAAA-MM-DD). Qualquer outra expressao de data
 * ("proxima segunda-feira", "daqui a 3 dias", horarios naturais, meses por
 * extenso etc.) fica FORA do escopo — ver docs/ai (relatorio 052-G) para a
 * lista completa de nao-fazeres.
 *
 * NAO reutiliza nem altera `extrairReferenciaDeTexto` (isaEntityResolution.js):
 * este modulo faz sua PROPRIA leitura, isolada e independente, do texto cru
 * da mensagem (`envelopeCanal.message`), especificamente para datas. Isso
 * evita qualquer interacao com o bug de fusao gulosa de referencias
 * (identificador de paciente + numero) documentado no relatorio 052-F —
 * esse bug continua existindo e continua fora do escopo (ver secao 5 do
 * enunciado 052-G), mas nao afeta a resolucao de data porque esta nunca
 * passa por `extrairReferenciaDeTexto`.
 */

/**
 * TIMEZONE — decisao explicita e documentada (enunciado 052-G, secao 4).
 *
 * Verificado nesta missao:
 *   - O processo Node do agent-runtime NAO tem `TZ` definido no ambiente
 *     (`process.env.TZ === undefined`), portanto `Intl`/`Date` locais do
 *     processo resolvem para UTC por padrao neste runtime.
 *   - O PocketBase real armazena `data`/`data_referencia` como STRING
 *     'YYYY-MM-DD' pura (comparacao textual exata em iescAgent.js/
 *     iopsAgent.js), sem qualquer conversao de fuso — ou seja, o
 *     PocketBase nao impoe fuso algum; quem decide o "dia" e quem produz
 *     a string.
 *   - Nao existe, em nenhum lugar do repositorio (`docs/ai`, `.env`,
 *     migrations, codigo), qualquer configuracao explicita de timezone
 *     operacional.
 *
 * Decisao: a operacao (Doce Cuidado / Salutis Care OS) e uma empresa de
 * Home Care brasileira; turnos ("diurno"/"noturno"), escalas e coberturas
 * sao conceitos de DIA CALENDARIO LOCAL do Brasil, nao de UTC. Usar UTC
 * "acidentalmente" (como o codigo anterior fazia) pode colocar "hoje" um
 * dia ADIANTADO do dia real no Brasil sempre que o horario UTC already
 * virou a meia-noite mas ainda nao e meia-noite no Brasil (janela de
 * 21:00-23:59 no horario de Brasilia, todos os dias).
 *
 * Portanto este modulo fixa explicitamente o timezone operacional como
 * `America/Sao_Paulo` (UTC-3, sem horario de verao desde 2019 — nao ha
 * ambiguidade de "hora que se repete" a tratar). Isso e feito via
 * `Intl.DateTimeFormat` (nao depende de `TZ` do processo), portanto e
 * deterministico e correto em qualquer ambiente (CI, producao, container),
 * independentemente do timezone do SO/processo Node.
 */
export const TIMEZONE_OPERACIONAL = 'America/Sao_Paulo';

const FORMATADOR_YMD = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE_OPERACIONAL,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Origens possiveis do dataStr resolvido — para auditoria/trace, nunca para logica de negocio downstream. */
export const ORIGEM_DATA = Object.freeze({
  ABSOLUTA_TEXTO: 'ABSOLUTA_TEXTO',
  RELATIVA_HOJE: 'RELATIVA_HOJE',
  RELATIVA_AMANHA: 'RELATIVA_AMANHA',
  RELATIVA_ONTEM: 'RELATIVA_ONTEM',
  FALLBACK_HOJE: 'FALLBACK_HOJE',
});

/**
 * Formata um instante (`Date`) como 'YYYY-MM-DD' no timezone operacional
 * (America/Sao_Paulo), usando `Intl.DateTimeFormat('en-CA', ...)` que ja
 * produz saida no formato ISO (AAAA-MM-DD) diretamente.
 */
function formatarYmdNoTimezoneOperacional(instante) {
  return FORMATADOR_YMD.format(instante);
}

/**
 * Soma (ou subtrai) `deltaDias` dias inteiros a uma string 'YYYY-MM-DD',
 * em aritmetica de calendario pura (meio-dia UTC para nunca cruzar limite
 * de DST/timezone durante a soma — o resultado e sempre um dia-calendario
 * exato, sem depender de fuso na aritmetica em si; o fuso ja foi aplicado
 * antes, ao obter o 'hoje' local via `formatarYmdNoTimezoneOperacional`).
 */
function somarDiasYmd(ymd, deltaDias) {
  const [ano, mes, dia] = ymd.split('-').map(Number);
  const base = new Date(Date.UTC(ano, mes - 1, dia, 12, 0, 0));
  base.setUTCDate(base.getUTCDate() + deltaDias);
  const anoR = String(base.getUTCFullYear()).padStart(4, '0');
  const mesR = String(base.getUTCMonth() + 1).padStart(2, '0');
  const diaR = String(base.getUTCDate()).padStart(2, '0');
  return `${anoR}-${mesR}-${diaR}`;
}

/**
 * Verifica se um ano/mes/dia formam uma data de calendario real (rejeita
 * 31/04, 29/02 em ano nao-bissexto etc.) — usado para nunca aceitar como
 * "data absoluta" um numero que apenas PARECE uma data.
 */
function ehDataDeCalendarioValida(ano, mes, dia) {
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return false;
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

/**
 * Procura, no texto cru da mensagem, uma data ABSOLUTA explicita nos
 * formatos DD/MM/AAAA ou AAAA-MM-DD.
 *
 * SEGURANCA (enunciado 052-G, secao 12): os regexes exigem separadores
 * (`/` ou `-`) nas posicoes exatas de uma data E validam o resultado como
 * data de calendario real. Isso deliberadamente NAO casa com:
 *   - codigos de paciente ("PAC-00001" — 3 letras, nao digitos, antes do
 *     hifen; e o grupo apos o hifen tem 5 digitos, nao 2/4);
 *   - CPF ("123.456.789-01" — separador `.`, nao `/` ou `-` nos grupos
 *     relevantes; e grupamento 3-3-3-2, nao 2-2-4 nem 4-2-2);
 *   - telefone ("(11) 98765-4321", "11987654321" — sem separadores `/`
 *     compativeis com DD/MM/AAAA e sem formar AAAA-MM-DD valido);
 *   - numeros isolados quaisquer (nenhum separador de data presente).
 * Retorna `null` quando nada e encontrado — nunca um "palpite".
 */
function extrairDataAbsolutaDoTexto(texto) {
  const matchBr = texto.match(/\b(\d{2})\/(\d{2})\/(\d{4})\b/);
  if (matchBr) {
    const dia = Number(matchBr[1]);
    const mes = Number(matchBr[2]);
    const ano = Number(matchBr[3]);
    if (ehDataDeCalendarioValida(ano, mes, dia)) {
      return `${String(ano).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    }
  }
  const matchIso = texto.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (matchIso) {
    const ano = Number(matchIso[1]);
    const mes = Number(matchIso[2]);
    const dia = Number(matchIso[3]);
    if (ehDataDeCalendarioValida(ano, mes, dia)) {
      return matchIso[0];
    }
  }
  return null;
}

/**
 * Procura, no texto cru da mensagem, as expressoes relativas "hoje",
 * "amanha" (com ou sem acento — tolerancia a texto digitado sem acentuar)
 * ou "ontem", case-insensitive, delimitadas por fronteira de palavra
 * (portanto tolera pontuacao ao redor: "amanha.", "amanha,", "\"amanha\"",
 * "para amanha", "de amanha" — o `\b` ja ignora tudo isso).
 *
 * Quando mais de uma expressao aparece na mesma mensagem (caso de uso nao
 * esperado, mas tratado deterministicamente): a PRIMEIRA ocorrencia no
 * texto vence — nunca uma seria arbitraria.
 */
function extrairExpressaoRelativaDoTexto(texto) {
  // NOTA TECNICA: `\b` do JavaScript e definido apenas sobre
  // caracteres ASCII de palavra (`\w` = [A-Za-z0-9_]) — 'aã' NAO e
  // um caractere de palavra para o motor de regex, entao um `\b` logo
  // apos 'amanhã' falhava silenciosamente (nenhum dos dois lados da
  // fronteira e \w). Por isso usamos aqui lookaround Unicode-aware
  // (`\p{L}`/`\p{N}`, flag `u`) em vez de `\b`, que reconhece
  // corretamente letras acentuadas como parte de uma "palavra".
  const regex = /(?<![\p{L}\p{N}_])(hoje|amanh[aã]|ontem)(?![\p{L}\p{N}_])/iu;
  const match = texto.match(regex);
  if (!match) return null;
  const termo = match[1].toLowerCase();
  if (termo === 'hoje') return 'HOJE';
  if (termo === 'ontem') return 'ONTEM';
  return 'AMANHA'; // 'amanha' ou 'amanhã'
}

/**
 * Funcao principal exportada. Determina o `dataStr` ('YYYY-MM-DD') a
 * partir do texto cru da mensagem do usuario, seguindo a precedencia
 * definida no enunciado 052-G, secao 3:
 *
 *   Caso A — data absoluta encontrada no texto -> usa-a diretamente (nunca
 *            reinterpreta como relativa).
 *   Caso B — expressao relativa (hoje/amanha/ontem) encontrada -> resolve
 *            para data absoluta no timezone operacional.
 *   Caso C — nenhuma das anteriores -> fallback explicito e documentado
 *            para "hoje" (mesma politica pre-existente antes da 052-G,
 *            porem agora calculada no timezone operacional correto, nao
 *            mais em UTC "acidental", e agora produzida por este UNICO
 *            modulo deterministico em vez de uma linha solta e
 *            desacoplada do texto).
 *
 * @param {string} mensagem texto cru da mensagem do usuario (pode ser '').
 * @param {{ agora?: Date }} [opcoes] `agora` e injetavel para testes
 *   deterministicos; default `new Date()` (instante real de execucao).
 * @returns {{ dataStr: string, origem: string }}
 */
export function resolverDataStrDaMensagem(mensagem, opcoes = {}) {
  const agora = opcoes.agora instanceof Date ? opcoes.agora : new Date();
  const texto = typeof mensagem === 'string' ? mensagem : '';

  const dataAbsoluta = extrairDataAbsolutaDoTexto(texto);
  if (dataAbsoluta) {
    return { dataStr: dataAbsoluta, origem: ORIGEM_DATA.ABSOLUTA_TEXTO };
  }

  const hojeYmd = formatarYmdNoTimezoneOperacional(agora);
  const expressaoRelativa = extrairExpressaoRelativaDoTexto(texto);

  if (expressaoRelativa === 'HOJE') {
    return { dataStr: hojeYmd, origem: ORIGEM_DATA.RELATIVA_HOJE };
  }
  if (expressaoRelativa === 'AMANHA') {
    return { dataStr: somarDiasYmd(hojeYmd, 1), origem: ORIGEM_DATA.RELATIVA_AMANHA };
  }
  if (expressaoRelativa === 'ONTEM') {
    return { dataStr: somarDiasYmd(hojeYmd, -1), origem: ORIGEM_DATA.RELATIVA_ONTEM };
  }

  // Caso C — fallback explicito (NUNCA confundir com interpretacao de
  // "amanha": chega aqui SOMENTE quando nenhuma data absoluta e nenhuma
  // expressao relativa foi encontrada no texto).
  return { dataStr: hojeYmd, origem: ORIGEM_DATA.FALLBACK_HOJE };
}

// Exportados para teste unitario direto das funcoes internas (052-G,
// secao 6/7) — nunca reimportados por outro modulo de producao alem
// deste arquivo; a API publica do modulo e apenas `resolverDataStrDaMensagem`.
export const _internos = {
  extrairDataAbsolutaDoTexto,
  extrairExpressaoRelativaDoTexto,
  formatarYmdNoTimezoneOperacional,
  somarDiasYmd,
  ehDataDeCalendarioValida,
};
