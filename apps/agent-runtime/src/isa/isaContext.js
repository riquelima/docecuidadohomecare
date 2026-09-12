// isaContext.js — Missao 011 (ISA Foundation), etapa 4/8: CONTEXT.
//
// Resolve REFERENCIAS de contexto (ponteiros, docs/ai/CONTEXT-FOUNDATION.md
// §3-4) — nunca CARREGA o conteudo dos arquivos. O mecanismo de heranca
// documental (`GLOBAL -> SALUTIS -> DOMAINS -> AGENTS`) e, por desenho
// congelado desde a Missao 005 e reconfirmado em
// `docs/ai/CONTEXT-ARCHITECTURE.md` §6, "convencao de leitura para
// humanos, nao resolucao automatica em runtime". Este modulo formaliza a
// MESMA convencao em codigo (a ISA sabe QUAIS documentos se aplicam a uma
// solicitacao, para fins de auditoria/observabilidade — nunca os le,
// nunca duplica o conteudo deles aqui).
//
// Dividido em duas funcoes deliberadamente (nao uma so), para refletir a
// ordem real do pipeline (enunciado: CONTEXT vem ANTES de ROUTING): a
// camada GLOBAL/SALUTIS e sempre resolvivel (nao depende de saber o
// dominio ainda); a camada de DOMINIO so pode ser preenchida DEPOIS que o
// Routing (etapa 6) determina o(s) dominio(s) — por isso
// `resolverContextoDominio` e chamada de dentro de isaCore.js apos o
// roteamento, nunca antes.
export const CONTEXTO_BASE = Object.freeze({
  global: 'context/GLOBAL/README.md',
  salutis: 'context/SALUTIS/README.md',
  agenteIsa: 'context/AGENTS/ISA.md',
});

/** Ponteiro de contexto por dominio logico da ISA — espelha
 *  `context/DOMAINS/*.md` (Missao 005) e `AGENT-REGISTRY.md` Parte 2. */
export const CONTEXTO_POR_DOMINIO = Object.freeze({
  CRM: { doc: 'context/DOMAINS/CRM.md', agente: 'context/AGENTS/ICRM.md' },
  PATIENTS: { doc: 'context/DOMAINS/PACIENTES-ASSISTENCIAL.md', agente: 'context/AGENTS/IPAD.md' },
  CONTRACTS: { doc: 'context/DOMAINS/CONTRATOS.md', agente: 'context/AGENTS/ICON.md' },
  DOCUMENTS: { doc: 'context/DOMAINS/DOCUMENTOS.md', agente: 'context/AGENTS/IDOC.md' },
  SCALE: { doc: 'context/DOMAINS/ESCALAS.md', agente: 'context/AGENTS/IESC.md' },
  OPERATIONS: { doc: 'context/DOMAINS/COBERTURA.md', agente: 'context/AGENTS/IOPS.md' },
  FINANCE: { doc: 'context/DOMAINS/FINANCEIRO.md', agente: 'context/AGENTS/IFIN.md' },
});

/**
 * Camada GLOBAL/SALUTIS — sempre a mesma, independente de qualquer coisa
 * resolvida antes (identidade, intencao). Nunca lanca.
 */
export function resolverContextoBase() {
  return Object.freeze({ ...CONTEXTO_BASE });
}

/**
 * Camada de DOMINIO/AGENTE — chamada apos o Routing (etapa 6) determinar
 * quais dominios se aplicam. `dominios` e um array de chaves de
 * `CONTEXTO_POR_DOMINIO` (ex.: ['SCALE', 'OPERATIONS']). Dominio
 * desconhecido (fora do mapa — ex.: um dominio UNSUPPORTED como
 * MARKETING) e simplesmente omitido do resultado — "nao carregar contexto
 * desnecessario" (enunciado secao 5) inclui nao inventar um ponteiro para
 * algo que nao tem contexto de dominio ISA (frentes corporativas nao sao
 * dominio de ISA — AGENT-HIERARCHY.md §3).
 */
export function resolverContextoDominio(dominios = []) {
  const resultado = {};
  for (const dominio of dominios) {
    if (CONTEXTO_POR_DOMINIO[dominio]) {
      resultado[dominio] = CONTEXTO_POR_DOMINIO[dominio];
    }
  }
  return Object.freeze(resultado);
}

/** Junta as duas camadas num unico envelope de contexto para o
 *  audit/response final — nunca duplica: cada campo aponta para UM
 *  documento, nunca copia o conteudo dele. */
export function montarEnvelopeContexto(dominios = []) {
  return Object.freeze({
    base: resolverContextoBase(),
    dominio: resolverContextoDominio(dominios),
  });
}
