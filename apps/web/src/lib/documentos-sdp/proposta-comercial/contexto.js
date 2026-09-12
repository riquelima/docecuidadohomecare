/**
 * Proposta Comercial v1.0 — módulo de contexto (namespace `proposta`).
 *
 * Função PURA: recebe os dados de uma proposta já coletados por quem chama
 * (formulário, integração, fixture de homologação) e devolve o namespace
 * `proposta.*` no formato exigido pelos placeholders de `template.js`.
 * Nenhum acesso a banco, nenhum conhecimento de empresa — mesmo desenho de
 * `montarContextoAta`/`montarContextoContrato`.
 */
export function montarContextoProposta(dadosProposta = {}) {
  const d = dadosProposta;
  return {
    proposta: {
      numeroProposta: d.numeroProposta ?? null,
      clienteNome: d.clienteNome ?? null,
      pacienteNome: d.pacienteNome ?? null,
      dataEmissao: d.dataEmissao ?? null,
      validade: d.validade ?? null,

      tipoAtendimento: d.tipoAtendimento ?? null,
      inicioPrevisto: d.inicioPrevisto ?? null,

      itens: d.itens ?? [],

      formaPrecificacao: d.formaPrecificacao ?? null,
      valorMensal: d.valorMensal ?? null,
      valorPorPeriodo: d.valorPorPeriodo ?? null,

      responsavelFinanceiroNome: d.responsavelFinanceiroNome ?? null,
      responsavelFinanceiroTelefone: d.responsavelFinanceiroTelefone ?? null,
      responsavelFinanceiroEmail: d.responsavelFinanceiroEmail ?? null,

      observacoes: d.observacoes ?? null,

      signatarios: d.signatarios ?? [],
    },
  };
}

/** Manifesto do namespace `proposta` para o catálogo de placeholders (10 §2) — validado no registro do template (09 §3.3). */
export const CATALOGO_PROPOSTA = Object.freeze([
  { namespace: 'proposta', campo: 'numeroProposta', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'clienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'validade', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'tipoAtendimento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'inicioPrevisto', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'itens', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'proposta', campo: 'formaPrecificacao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'valorMensal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'valorPorPeriodo', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'responsavelFinanceiroNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'responsavelFinanceiroTelefone', tipo: 'telefone', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'responsavelFinanceiroEmail', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'observacoes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'proposta', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
