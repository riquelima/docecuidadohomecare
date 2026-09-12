/** B13 - Fase 3 (Batch 4) - namespace `termoLgpd` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    termoLgpd: {
      dataEmissao: '15/07/2026',
      profissionalNome: 'Aline Ferreira dos Santos',
      profissionalCpf: '321.654.987-00',
      empresaRazaoSocial: 'Doce Cuidado Home Care Assistência Domiciliar Ltda',
      empresaCnpj: '12.345.678/0001-90',
      signatarios: [
        { nome: 'Aline Ferreira dos Santos', papel: 'Titular dos Dados' },
        { nome: 'Doce Cuidado Home Care', papel: 'Controladora dos Dados' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'termoLgpd', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'termoLgpd', campo: 'profissionalNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'termoLgpd', campo: 'profissionalCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'termoLgpd', campo: 'empresaRazaoSocial', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'termoLgpd', campo: 'empresaCnpj', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'termoLgpd', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
