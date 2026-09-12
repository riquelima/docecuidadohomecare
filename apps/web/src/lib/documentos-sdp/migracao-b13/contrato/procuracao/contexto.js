/** B13 · Fase 3 (Batch 1) — namespace `procuracao` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    procuracao: {
      outorganteNome: 'Marina Souza Lima',
      outorganteRg: '34.567.890-1',
      outorganteCpf: '123.456.789-00',
      outorganteEndereco: 'Rua das Acácias, 210, Ribeirão Preto/SP',
      pacienteNome: 'Antonio Souza Lima',
      signatarios: [
        { nome: 'Marina Souza Lima', papel: 'Outorgante' },
        { papel: 'Testemunha 1' },
        { papel: 'Testemunha 2' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'procuracao', campo: 'outorganteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'procuracao', campo: 'outorganteRg', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'procuracao', campo: 'outorganteCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'procuracao', campo: 'outorganteEndereco', tipo: 'endereco', cardinalidade: 'escalar' },
  { namespace: 'procuracao', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'procuracao', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
