// iwaSession.js — Missao 014, secao 5: SESSION.
//
// Estende `channelSession.js` (Missao 012, REUTILIZADO SEM ALTERACAO —
// `montarChaveSessao`/`atualizarSessao` continuam sendo a fonte do
// ponteiro de correlationId/dominio) com o MINIMO necessario para uma
// conversa multi-turno segura: uma JANELA curta e limitada de METADADOS
// de turnos anteriores (nunca o texto da mensagem, nunca um ID de registro
// transacional do Salutis Core) — para que uma mensagem de seguimento
// ("e sobre isso que perguntei antes") tenha, no maximo, contexto de
// ROTEAMENTO (que dominio(s) foram usados, qual foi o resultado), nunca
// conteudo de negocio.
//
// Por que nao mais que isso (TD-002, reafirmado — `SESSION-ARCHITECTURE.md`):
// `docs/ai/ISA-SPECIFICATION-V2.md` §7 continua bloqueando qualquer
// MEMORIA PERSISTENTE PROPRIA da ISA enquanto TD-002 (historico do
// WorkflowEngine so em memoria, `GOVERNANCE-FREEZE.md` §4) nao for
// resolvido. Este modulo NUNCA persiste em disco/collection, NUNCA
// sobrevive a um restart do processo, e NUNCA e lido por nenhuma etapa da
// ISA (Missao 011, inalterada) para decidir uma acao de negocio — e usado
// apenas pelo PROPRIO adaptador de canal para compor uma resposta mais
// contextual (ex.: "voce perguntou sobre X ha pouco") e para
// observabilidade. Se um dado precisar sobreviver a um restart ou
// influenciar uma decisao de negocio, ele DEVE vir de uma collection real
// do Salutis Core (Service/Engine), nunca deste modulo — esta e a
// separacao exigida pelo enunciado entre CONVERSATION CONTEXT e SALUTIS
// TRANSACTIONAL STATE.
//
// Isolamento por identidade/sessao: a chave usada aqui e SEMPRE a mesma
// `chaveSessao` de `channelSession.montarChaveSessao` (que ja incorpora
// tipo+id da identidade resolvida, ou o `sender` bruto na ausencia dela)
// — nunca uma chave global, nunca compartilhada entre remetentes
// diferentes, estruturalmente impossivel de vazar contexto entre
// conversas distintas.
const JANELA_MAXIMA_TURNOS = 10;

const janelas = new Map(); // chaveSessao -> array de turnos (mutavel internamente)

function agoraISO() {
  return new Date().toISOString();
}

/**
 * Registra um turno na janela de conversa da sessao. `dados` aceita
 * apenas `direcao` ('entrada'|'saida'), `dominio` (array de dominios
 * roteados) e `resultadoTipo` (ex.: 'CONFIRMADO'/'PENDENCIA'/'ERRO') —
 * qualquer outro campo e ignorado, mesma disciplina de
 * `channelSession.atualizarSessao` (nunca vira um deposito de conteudo).
 * A janela nunca ultrapassa `JANELA_MAXIMA_TURNOS` — turnos mais antigos
 * sao descartados (FIFO), nunca cresce sem limite.
 */
export function registrarTurno(chaveSessao, { direcao, dominio = [], resultadoTipo = null } = {}) {
  const turno = Object.freeze({
    direcao: direcao === 'saida' ? 'saida' : 'entrada',
    dominio: Object.freeze([...dominio]),
    resultadoTipo,
    timestamp: agoraISO(),
  });
  const atual = janelas.get(chaveSessao) || [];
  const proxima = [...atual, turno].slice(-JANELA_MAXIMA_TURNOS);
  janelas.set(chaveSessao, proxima);
  return Object.freeze([...proxima]);
}

/** Le a janela de conversa atual (copia congelada, nunca a referencia
 *  interna) — array vazio se a sessao nunca teve nenhum turno registrado. */
export function obterContextoConversa(chaveSessao) {
  return Object.freeze([...(janelas.get(chaveSessao) || [])]);
}

/** Uso exclusivo de teste — limpa todas as janelas em memoria. */
export function _resetParaTeste() {
  janelas.clear();
}

export { JANELA_MAXIMA_TURNOS };
