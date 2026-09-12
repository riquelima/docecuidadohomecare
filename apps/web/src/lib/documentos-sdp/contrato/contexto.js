/**
 * Contrato de Prestação de Serviços v1.0 — módulo de contexto (namespace `contrato`).
 *
 * Função PURA: recebe os dados de um contrato já coletados por quem chama
 * (formulário, integração, fixture de homologação) e devolve o namespace
 * `contrato.*` no formato exigido pelos placeholders de `template.js`. Nenhum
 * acesso a banco, nenhum conhecimento de empresa — mesmo desenho de
 * `montarContextoAta` (B10).
 */
export function montarContextoContrato(dadosContrato = {}) {
  const d = dadosContrato;
  return {
    contrato: {
      numero: d.numero ?? null,

      contratanteNome: d.contratanteNome ?? null,
      contratanteDocumento: d.contratanteDocumento ?? null,
      contratanteEndereco: d.contratanteEndereco ?? null,
      pacienteNome: d.pacienteNome ?? null,

      tipoServico: d.tipoServico ?? null,

      vigenciaInicio: d.vigenciaInicio ?? null,
      vigenciaFim: d.vigenciaFim ?? null,

      baseCalculo: d.baseCalculo ?? null,
      valor: d.valor ?? null,
      cicloCobranca: d.cicloCobranca ?? null,
      diaVencimento: d.diaVencimento ?? null,
      resumoFinanceiro: d.resumoFinanceiro ?? [],

      cargaHoraria: d.cargaHoraria ?? null,
      profissionalResponsavel: d.profissionalResponsavel ?? null,

      foro: d.foro ?? null,

      signatarios: d.signatarios ?? [],
      historicoRevisoes: d.historicoRevisoes ?? [],
    },
  };
}

/** Manifesto do namespace `contrato` para o catálogo de placeholders (10 §2) — validado no registro do template (09 §3.3). */
export const CATALOGO_CONTRATO = Object.freeze([
  { namespace: 'contrato', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'contratanteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'contratanteDocumento', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'contratanteEndereco', tipo: 'endereco', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'tipoServico', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'vigenciaInicio', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'vigenciaFim', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'baseCalculo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'valor', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'cicloCobranca', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'diaVencimento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'resumoFinanceiro', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'contrato', campo: 'cargaHoraria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'profissionalResponsavel', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'foro', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'contrato', campo: 'historicoRevisoes', tipo: 'texto', cardinalidade: 'array' },
]);
