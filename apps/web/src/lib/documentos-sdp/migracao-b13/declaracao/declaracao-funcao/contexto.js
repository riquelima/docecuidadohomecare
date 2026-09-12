/** B13 - Fase 3 (Batch 4) - namespace `declaracaoFuncao` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    declaracaoFuncao: {
      profissionalNome: 'Fabiana Rocha Teixeira',
      profissionalCpf: '234.567.891-00',
      profissionalFuncao: 'Cuidadora de Idosos',
      dataInicio: '01/03/2025',
      finalidade: 'comprovação de vínculo de prestação de serviços junto à instituição financeira',
      dataEmissao: '15/07/2026',
      cidade: 'Ribeirão Preto/SP',
      signatarios: [{ nome: 'Empresa Exemplo Serviços Ltda', papel: 'Representante Legal — CNPJ: 00.000.000/0001-91' }],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'declaracaoFuncao', campo: 'profissionalNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'declaracaoFuncao', campo: 'profissionalCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'declaracaoFuncao', campo: 'profissionalFuncao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'declaracaoFuncao', campo: 'dataInicio', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'declaracaoFuncao', campo: 'finalidade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'declaracaoFuncao', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'declaracaoFuncao', campo: 'cidade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'declaracaoFuncao', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
