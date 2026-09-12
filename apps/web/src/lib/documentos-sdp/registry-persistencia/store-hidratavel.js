/**
 * documentos-sdp/registry-persistencia · store-hidratavel.js
 *
 * B13 — Migração do Legado + Cutover. Wiring de implantação do Template
 * Registry sobre PocketBase (09_TEMPLATE_REGISTRY.md, nota: "uma
 * implementação real... é responsabilidade de wiring de implantação, fora
 * do escopo" dos blocos B8–B12). Este módulo vive FORA de `lib/sdp/`
 * (SC-ARQ-02 · CT-04) — é consumidor externo, nunca módulo interno.
 *
 * Implementa, de forma independente, a MESMA porta de persistência
 * documentada por `sdp/platform/template-registry/store-memoria.js`
 * (obter/inserir/atualizar/snapshot/remover/listar) — não importa esse
 * arquivo (importação de `sdp/platform/*` por código externo é violação de
 * CT-04); reimplementa o contrato publicamente documentado, exatamente como
 * a própria SDP prevê ("o Registry depende apenas desta INTERFACE — nunca
 * de um cliente de banco concreto").
 *
 * Este store é o NÚCLEO SÍNCRONO em memória usado por
 * `criarTemplateRegistry({ store })` (fábrica reexportada pela fachada desde
 * o B13 — ver `sdp/index.js`). A persistência real em PocketBase é
 * responsabilidade de `pocketbase-adapter.js` + `index.js` (write-through
 * após cada mutação síncrona bem-sucedida + hidratação no boot).
 */

function clonar(valor) {
  return valor === undefined ? undefined : JSON.parse(JSON.stringify(valor));
}

/** Cria um store em memória isolado — mesmo contrato de `store-memoria.js` da SDP. */
export function criarStoreHidratavel() {
  const registros = new Map();

  return Object.freeze({
    obter(id) {
      const registro = registros.get(id);
      return registro ? clonar(registro) : null;
    },
    inserir(id, registro) {
      if (registros.has(id)) throw new Error(`store-hidratavel: registro já existe (${id})`);
      registros.set(id, clonar(registro));
    },
    atualizar(id, registro) {
      if (!registros.has(id)) throw new Error(`store-hidratavel: registro inexistente (${id})`);
      registros.set(id, clonar(registro));
    },
    snapshot(id) {
      if (!registros.has(id)) throw new Error(`store-hidratavel: registro inexistente para snapshot (${id})`);
      return true;
    },
    remover(id) {
      registros.delete(id);
    },
    listar() {
      return [...registros.values()].map(clonar);
    },
    /** Extensão exclusiva deste wiring (fora do contrato da SDP): inserção direta de um registro JÁ VALIDADO no passado, usada só pela hidratação a partir do PocketBase — nunca pelo Registry em si. */
    _hidratarRegistroBruto(id, registro) {
      registros.set(id, clonar(registro));
    },
  });
}
