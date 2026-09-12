/** B13 · Fase 3 (Batch 2) — namespace `cartaApresentacao` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    cartaApresentacao: {
      responsavelNome: 'Marina Souza Lima',
      pacienteNome: 'Antonio Souza Lima',
      telefoneContato: '(16) 3600-1234',
      emailContato: 'contato@docecuidado.com.br',
      siteContato: 'www.docecuidado.com.br',
      signatarios: [{ papel: 'empresa' }],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'cartaApresentacao', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'cartaApresentacao', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'cartaApresentacao', campo: 'telefoneContato', tipo: 'telefone', cardinalidade: 'escalar' },
  { namespace: 'cartaApresentacao', campo: 'emailContato', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'cartaApresentacao', campo: 'siteContato', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'cartaApresentacao', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
