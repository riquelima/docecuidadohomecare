/**
 * B13 · Piloto — contexto de teste para a CONVERSÃO ASSISTIDA da Declaração.
 * Diferente dos pilotos de re-autoria (1 namespace de negócio por template),
 * o conversor preserva os namespaces JÁ EXISTENTES no legado (paciente.*,
 * contrato.*, empresa.*, documento.*) — achado do piloto: são namespaces
 * potencialmente REUTILIZÁVEIS entre os 56 templates, ao contrário do
 * padrão ad-hoc de namespace único usado na re-autoria manual.
 */
export function contextoDeTeste() {
  return {
    paciente: {
      nome: 'Antonio Souza Lima',
      cpf: '987.654.321-00',
      endereco: 'Rua das Acácias, 240 — Ribeirão Preto/SP',
      cidade: 'Ribeirão Preto/SP',
    },
    contrato: {
      tipoServico: 'Cuidador 12h diurno',
      cargaHoraria: '12 horas/dia',
      numero: '2026/0142',
      dataInicio: '2026-08-01',
      dataFim: '2027-07-31',
      valorMensal: 4800,
    },
    documento: {
      dataEmissaoExtenso: '14 de julho de 2026',
    },
    declaracaoPrestacaoServicos: {
      representanteEmpresa: 'Carla Mendes (Sócia-Administradora)',
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'paciente', campo: 'nome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'paciente', campo: 'cpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'paciente', campo: 'endereco', tipo: 'endereco', cardinalidade: 'escalar' },
  { namespace: 'paciente', campo: 'cidade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'tipoServico', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'cargaHoraria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'dataInicio', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'dataFim', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'valorMensal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'documento', campo: 'dataEmissaoExtenso', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'declaracaoPrestacaoServicos', campo: 'representanteEmpresa', tipo: 'texto', cardinalidade: 'escalar' },
]);
