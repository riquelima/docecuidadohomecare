/** B13 - Fase 3 (Batch 4) - namespace `oficio` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    oficio: {
      numero: 'OF-2026-027',
      ano: '2026',
      dataEmissao: '15/07/2026',
      destinatarioNome: 'Diretoria da Vigilância Sanitária Municipal',
      destinatarioCargo: 'Diretor(a) Técnico(a)',
      destinatarioInstituicao: 'Secretaria Municipal de Saúde de Ribeirão Preto',
      saudacaoDestinatario: 'Senhor(a) Diretor(a)',
      conteudo: 'solicitar a renovação da licença sanitária de funcionamento da empresa, cuja documentação segue anexa a este ofício.',
      telefoneContato: '(16) 3222-1188',
      emailContato: 'contato@docecuidado.com.br',
      signatarios: [{ nome: 'Empresa Exemplo Serviços Ltda', papel: 'Representante Legal — CNPJ: 00.000.000/0001-91' }],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'oficio', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'oficio', campo: 'ano', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'oficio', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'oficio', campo: 'destinatarioNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'oficio', campo: 'destinatarioCargo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'oficio', campo: 'destinatarioInstituicao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'oficio', campo: 'saudacaoDestinatario', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'oficio', campo: 'conteudo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'oficio', campo: 'telefoneContato', tipo: 'telefone', cardinalidade: 'escalar' },
  { namespace: 'oficio', campo: 'emailContato', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'oficio', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
