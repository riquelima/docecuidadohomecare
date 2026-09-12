/**
 * SDP · Template Registry — porta de persistência (implementação de referência EM MEMÓRIA)
 * Especificação congelada: 09_TEMPLATE_REGISTRY.md · Implementado no B8.
 *
 * O Registry (`index.js`) depende apenas desta INTERFACE — nunca de um
 * cliente de banco concreto (mesmo princípio de pureza já aplicado à Brand
 * Layer no B3: "o resolver é PURO; a leitura física é ligada na fachada").
 * Esta implementação de referência é usada por padrão pela fachada (B8) e
 * por toda a suíte de testes; uma implementação real sobre PocketBase
 * (collections `sdp_templates`/`sdp_template_versoes`, prefixo `sdp_` —
 * regra do README do esqueleto) é responsabilidade de wiring de implantação
 * (fora do escopo deste bloco — nenhum dado de produção é tocado no B8).
 *
 * Contrato da porta (consumido por `index.js`):
 *  - `obter(id)`      → registro (cópia) | null
 *  - `inserir(id, r)` → grava um registro NOVO; lança se `id` já existe
 *  - `atualizar(id,r)`→ sobrescreve um registro EXISTENTE; lança se ausente
 *  - `snapshot(id,e)` → PONTO DE FALHA ISOLADO (CT-09): em uma implementação
 *                       real, grava a entrada de histórico numa coleção/
 *                       tabela separada ANTES do registro vivo ser tocado.
 *                       Aqui apenas confirma que o registro existe — o
 *                       histórico em si já vem embutido no registro pelo
 *                       chamador (`index.js`), mas o MÉTODO existe para que
 *                       o invariante "snapshot antes de update" seja
 *                       verificável por teste com um store que o faz falhar.
 *  - `remover(id)`    → apaga (usado só para reverter uma inserção corrompida)
 *  - `listar()`       → todos os registros (cópias)
 *
 * Toda leitura/escrita retorna/aceita CÓPIAS estruturais (JSON round-trip) —
 * nenhum consumidor pode mutar o estado interno do store por referência.
 */

function clonar(valor) {
  return valor === undefined ? undefined : JSON.parse(JSON.stringify(valor));
}

/** Cria um store em memória isolado (cada chamada = estado próprio — sem singleton global implícito). */
export function criarStoreEmMemoria() {
  const registros = new Map();

  return Object.freeze({
    obter(id) {
      const registro = registros.get(id);
      return registro ? clonar(registro) : null;
    },
    inserir(id, registro) {
      if (registros.has(id)) throw new Error(`store-memoria: registro já existe (${id})`);
      registros.set(id, clonar(registro));
    },
    atualizar(id, registro) {
      if (!registros.has(id)) throw new Error(`store-memoria: registro inexistente (${id})`);
      registros.set(id, clonar(registro));
    },
    snapshot(id) {
      if (!registros.has(id)) throw new Error(`store-memoria: registro inexistente para snapshot (${id})`);
      return true;
    },
    remover(id) {
      registros.delete(id);
    },
    listar() {
      return [...registros.values()].map(clonar);
    },
  });
}
