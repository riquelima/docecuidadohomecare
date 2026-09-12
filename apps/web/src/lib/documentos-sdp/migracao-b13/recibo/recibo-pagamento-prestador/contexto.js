/** B13 - Fase 3 (Batch 4) - namespace `reciboPagamentoPrestador` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    reciboPagamentoPrestador: {
      mesAno: 'Julho/2026',
      profissionalFuncao: 'Cuidador(a) de Idosos',
      pacienteNome: 'Iracema Bento Duarte',
      periodo: '01/07/2026 a 31/07/2026',
      quantidadePlantoes: '26',
      valor: 4680.00,
      valorPorExtenso: 'quatro mil, seiscentos e oitenta reais',
      profissionalNome: 'Rogério Almeida Cunha',
      profissionalCpf: '345.678.912-00',
      chavePix: '345.678.912-00 (CPF)',
      dataPagamento: '14/07/2026',
      signatarios: [{ nome: 'Rogério Almeida Cunha', papel: 'Prestador(a) — CPF: 345.678.912-00' }],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'reciboPagamentoPrestador', campo: 'mesAno', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamentoPrestador', campo: 'profissionalFuncao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamentoPrestador', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamentoPrestador', campo: 'periodo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamentoPrestador', campo: 'quantidadePlantoes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamentoPrestador', campo: 'valor', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamentoPrestador', campo: 'valorPorExtenso', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamentoPrestador', campo: 'profissionalNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamentoPrestador', campo: 'profissionalCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamentoPrestador', campo: 'chavePix', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamentoPrestador', campo: 'dataPagamento', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamentoPrestador', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
