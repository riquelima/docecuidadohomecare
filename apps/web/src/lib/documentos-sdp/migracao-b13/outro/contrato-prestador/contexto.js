/** B13 - Fase 3 (Batch 4) - namespace `contratoPrestador` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    contratoPrestador: {
      profissionalNome: 'Silvana Aparecida Ramos',
      profissionalCpf: '456.789.123-00',
      profissionalFuncao: 'Técnico(a) de Enfermagem',
      dataEmissao: '15/07/2026',
      signatarios: [
        { nome: 'Silvana Aparecida Ramos', papel: 'Prestador(a) — CPF: 456.789.123-00' },
        { nome: 'Doce Cuidado Home Care', papel: 'Contratante — CNPJ: 00.000.000/0001-91' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'contratoPrestador', campo: 'profissionalNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'contratoPrestador', campo: 'profissionalCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'contratoPrestador', campo: 'profissionalFuncao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contratoPrestador', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'contratoPrestador', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
