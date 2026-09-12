// rateLimitStore.js — Missao 030 (Operational State Foundation, enunciado
// secao 6/11). Limitador de janela fixa PERSISTENTE e COMPARTILHAVEL entre
// instancias, sobre `pb.collection('rate_limit_state')` (migration 238) —
// alternativa OPT-IN ao limitador em memoria (`apiChannelAdapter.js::
// criarRateLimiter`, Missao 012, que continua o DEFAULT inalterado em
// TODOS os adaptadores de canal). Nunca usado a menos que
// `config.rateLimiter` seja explicitamente injetado.
//
// Mecanismo (EMPIRICAMENTE validado contra um PocketBase 0.38.0 REAL,
// mesma disciplina de `pocketbaseIdempotencyStore.js`):
//   1) PRIMEIRA requisicao de uma janela: `create({chave, janela_inicio,
//      contagem:1})`. O indice UNICO em (chave, janela_inicio) da
//      migration 238 garante que, entre N instancias tentando criar a
//      MESMA linha ao mesmo tempo, exatamente UMA cria com sucesso — as
//      demais recebem `validation_not_unique` e caem no passo 2.
//   2) Requisicoes SEGUINTES da MESMA janela: `update(id, {"contagem+":
//      1})` — modificador NATIVO do PocketBase (`+`), que vira
//      `UPDATE ... SET contagem = contagem + 1` no proprio SQLite, nunca
//      um read-modify-write de aplicacao. Isto e o que impede duas
//      instancias com memoria de processo distinta de juntas
//      contornarem o limite (enunciado secao 6) — o contador vive no
//      banco, nunca em nenhuma das duas.
//
// LIMITE CONHECIDO (documentado, nunca escondido — mesma honestidade de
// `RATE-LIMIT-PERSISTENCE.md`): a checagem "contagem >= limite" ainda le
// o valor ANTES do incremento atomico, entao ha uma janela de corrida
// estreita em que N chamadas simultaneas no limiar exato do limite podem,
// no pior caso, ultrapassar o limite em poucas unidades. Isto e uma
// caracteristica aceita de limitadores de janela fixa simples (mesmo
// principio ja documentado no cabecalho de `isaNluRateLimiter.js`:
// "nao implementar otimizacao prematura complexa") — nunca um requisito
// de exclusao mutua perfeita, ao contrario da idempotencia (onde a
// unicidade e ABSOLUTA, sem excecao, via `idempotency_keys`).
export const COLLECTION_RATE_LIMIT_STATE = 'rate_limit_state';

function escaparAspas(valor) {
  return String(valor).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function inicioDaJanela(janelaMs) {
  return new Date(Math.floor(Date.now() / janelaMs) * janelaMs).toISOString();
}

async function buscarEstado(pb, chave, janelaInicio) {
  try {
    return await pb.collection(COLLECTION_RATE_LIMIT_STATE).getFirstListItem(
      `chave = "${escaparAspas(chave)}" && janela_inicio = "${escaparAspas(janelaInicio)}"`
    );
  } catch (erro) {
    if (erro && erro.status === 404) return null;
    throw erro;
  }
}

/**
 * Cria um limitador de janela fixa PERSISTENTE. Mesma interface (`permitir`
 * assincrono retornando boolean) que o limitador em memoria — os 3 pontos
 * de chamada (`apiChannelAdapter.js`/`isaConversationalApi.js`/
 * `whatsappChannelAdapter.js`) ja usam `await rateLimiter.permitir(chave)`,
 * entao a troca e transparente para o chamador.
 *
 * @param {object} pb - cliente PocketBase autenticado como `agente:isa`.
 * @param {{ limite?: number, janelaMs?: number }} opts
 */
export function criarRateLimiterPersistente(pb, { limite = 60, janelaMs = 60_000 } = {}) {
  return {
    async permitir(chave) {
      const janelaInicio = inicioDaJanela(janelaMs);
      try {
        await pb.collection(COLLECTION_RATE_LIMIT_STATE).create({ chave, janela_inicio: janelaInicio, contagem: 1 });
        return true; // primeira requisicao da janela — sempre permitida (limite sempre >= 1).
      } catch (erro) {
        const violacaoUnicidade = erro && erro.status === 400;
        if (!violacaoUnicidade) throw erro;
        // Perdeu a corrida de criacao — outra instancia/chamada ja criou a
        // linha desta (chave, janela) primeiro. Segue para o incremento.
      }
      const existente = await buscarEstado(pb, chave, janelaInicio);
      if (!existente) {
        // Nao deveria acontecer (a violacao de unicidade prova que a linha
        // existe) — mas nunca assume: fail-closed (nega) em vez de lancar
        // um erro que derrubaria o canal por uma corrida rara de leitura.
        return false;
      }
      if (existente.contagem >= limite) return false;
      await pb.collection(COLLECTION_RATE_LIMIT_STATE).update(existente.id, { 'contagem+': 1 });
      return true;
    },
  };
}
