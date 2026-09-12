/**
 * Recibo v1.0 — módulo de contexto (namespace `recibo`).
 *
 * Função PURA: recebe os dados de um recibo já coletados por quem chama
 * (formulário, integração, fixture de homologação) e devolve o namespace
 * `recibo.*` no formato exigido pelos placeholders de `template.js`. Nenhum
 * acesso a banco, nenhum conhecimento de empresa — mesmo desenho de
 * `montarContextoAta`/`montarContextoContrato`/`montarContextoProposta`/
 * `montarContextoPad`.
 */
export function montarContextoRecibo(dadosRecibo = {}) {
  const d = dadosRecibo;
  return {
    recibo: {
      numero: d.numero ?? null,
      dataEmissao: d.dataEmissao ?? null,
      referenteA: d.referenteA ?? null,
      competencia: d.competencia ?? null,

      pagadorNome: d.pagadorNome ?? null,
      pagadorDocumento: d.pagadorDocumento ?? null,

      itens: d.itens ?? [],
      valorTotal: d.valorTotal ?? null,
      valorExtenso: d.valorExtenso ?? null,

      signatarios: d.signatarios ?? [],
    },
  };
}

/** Manifesto do namespace `recibo` para o catálogo de placeholders (10 §2) — validado no registro do template (09 §3.3). */
export const CATALOGO_RECIBO = Object.freeze([
  { namespace: 'recibo', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'recibo', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'recibo', campo: 'referenteA', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'recibo', campo: 'competencia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'recibo', campo: 'pagadorNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'recibo', campo: 'pagadorDocumento', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'recibo', campo: 'itens', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'recibo', campo: 'valorTotal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'recibo', campo: 'valorExtenso', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'recibo', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
