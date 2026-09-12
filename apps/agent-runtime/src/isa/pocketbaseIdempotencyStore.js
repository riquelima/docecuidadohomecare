// pocketbaseIdempotencyStore.js — Missao 030 (Operational State Foundation,
// RT-001/enunciado secao 5). Implementacao REAL, persistente e
// cross-instance do `IdempotencyStore` injetavel de
// `agent-os-core/salutisAgentAdapter.js` (Missao 030) — collection
// `idempotency_keys` (migration 237). Opt-in: o default em memoria
// (`criarIdempotencyStoreMemoria`, agent-os-core) continua sendo usado por
// qualquer bootstrap que nao chame `definirIdempotencyStore(...)` —
// nenhuma mudanca de comportamento nao configurada.
//
// GARANTIA DE ATOMICIDADE ENTRE PROCESSOS (docs/ai/IDEMPOTENCY-PERSISTENCE.md
// tem a analise completa): `has(chave)` NAO e uma leitura pura — ela
// TENTA reivindicar a chave via `create()` contra o indice UNICO em
// `cache_key` (migration 237). So UM processo/instancia consegue criar o
// registro `IN_PROGRESS`; qualquer outro recebe erro de violacao de
// unicidade do PROPRIO BANCO (nunca uma corrida resolvida em memoria de
// aplicacao) e, por isso, NUNCA executa a acao de novo — a garantia mais
// importante desta camada (evitar duplicar uma acao ja em andamento) fica
// assegurada mesmo no caso mais estreito de corrida (duas instancias
// chamando ao mesmo milissegundo).
//
// CLAIM STALE (limitacao conhecida, documentada — nao escondida): se o
// processo que reivindicou a chave falhar/crashar ANTES de chamar
// `set()` (que so acontece no caminho de SUCESSO de
// `executarAcaoDeAgente` — mesmo comportamento ja existente no cache em
// memoria, que tambem nunca cacheia uma falha), a reivindicacao ficaria
// presa em `IN_PROGRESS` para sempre sem um mecanismo de expiracao. Por
// isso, uma reivindicacao mais velha que `CLAIM_STALE_MS` e tratada como
// ABANDONADA e pode ser reclamada por um novo chamador (mesmo padrao
// documentado publicamente por sistemas de idempotency-key equivalentes —
// nunca um lock indefinido).
//
// SEPARACAO BUSINESS DATA x OPERATIONAL STATE (enunciado secao 2): o
// campo persistido `resultado` NUNCA inclui o `dados` BRUTO (o payload de
// negocio que uma tool devolveria — pode conter PII, ex.: nome/CPF de
// paciente) — apenas o envelope de controle. Ver
// docs/ai/IDEMPOTENCY-PERSISTENCE.md.
//
// ISA-055, Frente R (Idempotencia) — CORRECAO: o comentario original
// desta secao (Missao 030) dizia "como hoje toda acao e LOW/read-only, o
// chamador pode sempre re-consultar a tool de leitura diretamente com
// seguranca" — verdade quando escrito, FALSO desde a Missao 045 (primeira
// escrita real roteavel por linguagem natural,
// `icrm.atualizarObservacoesLead`). Sem correcao, um cache HIT (replay
// idempotente, mesmo processo apos restart ou outra instancia) de uma
// ESCRITA perderia `dados` por completo — e `isaResultModel.js::
// classificarDominio` trata `dados` ausente como "sem resultado de
// dominio para classificar" -> `BUSINESS_OUTCOME.FAILED`, mascarando uma
// escrita que na verdade teve SUCESSO (ou uma falha de dominio legitima
// tratada como falha TECNICA generica) so porque foi deduplicada.
// Correcao (mesma disciplina de extracao por ALLOWLIST fechada ja
// aplicada em `isaResultModel.js::extrairCamposSeguros` e
// `isaWorkflowEngine.js::resultadoMetadataDe`, ISA-055 Frentes N/O): esta
// camada agora persiste tambem `classificacaoDominio` — SOMENTE os campos
// `ok`/`estado`/`motivo` de `dados` (a mesma convencao ICRM/ICON/IPAD que
// `classificarDominio` ja le em producao), NUNCA o payload de negocio
// inteiro (nome/CPF/lead/contrato permanecem de fora, exatamente como
// antes). `get()` reconstroi um `dados` MINIMO a partir dessa
// classificacao segura — suficiente para `classificarDominio`/
// `classificarNegocio` funcionarem corretamente sobre um resultado
// deduplicado, sem jamais reintroduzir o payload bruto.
const COLLECTION = 'idempotency_keys';
const CLAIM_STALE_MS_DEFAULT = 30_000;

// Allowlist FECHADA (nunca por simetria/extensao silenciosa — mesmo
// racional de `isaEntityResolution.js::RESOLVEDORES`): so estes 3 campos
// de `dados` sao seguros o bastante para persistir na camada de
// idempotencia, pois sao METADADOS DE CLASSIFICACAO (a mesma convencao
// que `isaResultModel.js::classificarDominio` ja usa para ler QUALQUER
// resultado ao vivo), nunca o payload de negocio em si.
function extrairClassificacaoDominioSegura(dados) {
  if (dados === undefined || dados === null || typeof dados !== 'object') return null;
  const seguro = {};
  if (dados.ok !== undefined) seguro.ok = dados.ok;
  if (dados.estado !== undefined && dados.estado !== null) seguro.estado = dados.estado;
  if (dados.motivo !== undefined && dados.motivo !== null) seguro.motivo = dados.motivo;
  return Object.freeze(seguro);
}

function escaparAspas(valor) {
  return String(valor).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/** `${agentId}::${tool}::${idempotencyKey}` — so os 2 primeiros segmentos importam aqui. */
function partesDeChave(chave) {
  const partes = String(chave).split('::');
  return { agentId: partes[0] || '', tool: partes[1] || '' };
}

function projetarResultado(registro) {
  if (!registro) return undefined;
  if (registro.status === 'IN_PROGRESS') {
    // Corrida legitima, ainda em andamento em outra instancia — nunca
    // fabrica um resultado; sinaliza a ambiguidade explicitamente.
    return Object.freeze({ ok: null, aindaEmAndamento: true, dadosDisponivel: false });
  }
  const resultado = registro.resultado || {};
  // ISA-055, Frente R — reconstroi um `dados` MINIMO (so ok/estado/motivo,
  // nunca o payload bruto) a partir da classificacao segura persistida por
  // `set()`, para que `isaResultModel.js::classificarDominio` classifique
  // corretamente um resultado deduplicado (replay) — sem isso, `dados`
  // ficaria ausente e QUALQUER replay de uma escrita seria misclassificado
  // como falha tecnica, mesmo quando a escrita original teve sucesso real.
  const dadosReconstruido = resultado.classificacaoDominio ? { ...resultado.classificacaoDominio } : undefined;
  return Object.freeze({
    ...resultado,
    ...(dadosReconstruido !== undefined ? { dados: dadosReconstruido } : {}),
    dadosDisponivel: false,
  });
}

/**
 * Cria o IdempotencyStore PocketBase-backed. `pb` — cliente autenticado
 * como `agente:isa` (mesma conta tecnica de `agent_isa_sessoes`,
 * `AGENT-AUDIT-PERSISTENCE.md`/`IDEMPOTENCY-PERSISTENCE.md`). `opts.claimStaleMs`
 * — default 30s, ver "CLAIM STALE" acima.
 */
export function criarIdempotencyStorePocketBase(pb, opts = {}) {
  const claimStaleMs = opts.claimStaleMs ?? CLAIM_STALE_MS_DEFAULT;

  async function buscarRegistro(chave) {
    try {
      return await pb.collection(COLLECTION).getFirstListItem(`cache_key = "${escaparAspas(chave)}"`);
    } catch (erro) {
      if (erro && erro.status === 404) return null;
      throw erro;
    }
  }

  return {
    async has(chave) {
      const { agentId, tool } = partesDeChave(chave);
      try {
        await pb.collection(COLLECTION).create({ cache_key: chave, agent_id: agentId, tool, status: 'IN_PROGRESS' });
        return false; // este chamador reivindicou a chave agora — deve executar.
      } catch (erro) {
        const violacaoUnicidade = erro && (erro.status === 400) &&
          erro.data && erro.data.data && erro.data.data.cache_key;
        if (!violacaoUnicidade) throw erro;

        const existente = await buscarRegistro(chave);
        if (!existente) return false; // corrida rara: sumiu entre o erro e a releitura — trata como livre.
        if (existente.status === 'COMPLETED') return true;

        const idadeMs = Date.now() - new Date(existente.updated).getTime();
        if (idadeMs > claimStaleMs) {
          // Reivindicacao anterior abandonada (processo morreu antes de
          // chamar set()) — reclama para este chamador.
          await pb.collection(COLLECTION).update(existente.id, { status: 'IN_PROGRESS' });
          return false;
        }
        return true; // ainda em andamento em outra instancia, dentro do prazo.
      }
    },

    async get(chave) {
      const registro = await buscarRegistro(chave);
      return projetarResultado(registro);
    },

    async set(chave, valor) {
      const resultadoSemDados = Object.freeze({
        ok: valor.ok,
        erro: valor.erro || null,
        correlationId: valor.correlationId || null,
        actorId: valor.actorId || null,
        tentativas: valor.tentativas ?? null,
        duracaoMs: valor.duracaoMs ?? null,
        // ISA-055, Frente R — ver comentario de topo do arquivo e de
        // `projetarResultado`/`extrairClassificacaoDominioSegura` acima.
        // `null` (nunca omitido) quando `valor.dados` nao e um objeto
        // classificavel (ex.: tool da convencao antiga sem estado/ok) —
        // `get()` trata isso como "sem classificacao extra para reconstruir".
        classificacaoDominio: extrairClassificacaoDominioSegura(valor.dados),
      });
      const existente = await buscarRegistro(chave);
      if (existente) {
        await pb.collection(COLLECTION).update(existente.id, { status: 'COMPLETED', resultado: resultadoSemDados });
        return;
      }
      // Chamador nunca passou por has() (uso direto do store) — cria e ja completa.
      const { agentId, tool } = partesDeChave(chave);
      await pb.collection(COLLECTION).create({ cache_key: chave, agent_id: agentId, tool, status: 'COMPLETED', resultado: resultadoSemDados });
    },
  };
}
