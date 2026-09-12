/**
 * B13 · Piloto — contexto de teste para a CONVERSÃO ASSISTIDA da Ordem de
 * Serviço. Como no piloto da Declaração, o conversor preserva os
 * namespaces já existentes no legado (profissional.*, paciente.*,
 * contrato.*, responsavel.*) em vez de um namespace único por template.
 */
export function contextoDeTeste() {
  return {
    profissional: {
      nome: 'Camila Rocha',
      funcao: 'Cuidadora',
      telefone: '(16) 99222-3344',
    },
    paciente: {
      nome: 'Antonio Souza Lima',
      endereco: 'Rua das Acácias, 240',
      bairro: 'Jardim Paulista',
      cidade: 'Ribeirão Preto/SP',
      diagnostico: 'Sequela de AVC isquêmico, hemiparesia à direita',
    },
    contrato: {
      cargaHoraria: '12 horas',
      dataInicio: '2026-08-01',
    },
    responsavel: {
      nome: 'Marina Souza Lima',
      telefone: '(16) 99123-4567',
    },
    ordemServico: {
      telefoneCoordenacao: '(16) 3333-4455',
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'profissional', campo: 'nome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'profissional', campo: 'funcao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'profissional', campo: 'telefone', tipo: 'telefone', cardinalidade: 'escalar' },
  { namespace: 'paciente', campo: 'nome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'paciente', campo: 'endereco', tipo: 'endereco', cardinalidade: 'escalar' },
  { namespace: 'paciente', campo: 'bairro', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'paciente', campo: 'cidade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'paciente', campo: 'diagnostico', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'cargaHoraria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contrato', campo: 'dataInicio', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'responsavel', campo: 'nome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'responsavel', campo: 'telefone', tipo: 'telefone', cardinalidade: 'escalar' },
  { namespace: 'ordemServico', campo: 'telefoneCoordenacao', tipo: 'telefone', cardinalidade: 'escalar' },
]);
