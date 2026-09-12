/** B13 · Fase 3 (Batch 1) — namespace `aditivoContratual` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    aditivoContratual: {
      numero: '2026/0142',
      dataInicioContratoOriginal: '2026-08-01',
      responsavelNome: 'Marina Souza Lima',
      responsavelCpf: '123.456.789-00',
      pacienteNome: 'Antonio Souza Lima',
      pacienteCpf: '987.654.321-00',
      pacienteCidade: 'Ribeirão Preto/SP',
      alteracoesDescricao: 'Alteração da carga horária de 12h diurnas para 24h (regime revezamento), a partir da competência 09/2026.',
      signatarios: [
        { nome: 'Marina Souza Lima', papel: 'Contratante' },
        { papel: 'empresa' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'aditivoContratual', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'aditivoContratual', campo: 'dataInicioContratoOriginal', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'aditivoContratual', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'aditivoContratual', campo: 'responsavelCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'aditivoContratual', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'aditivoContratual', campo: 'pacienteCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'aditivoContratual', campo: 'pacienteCidade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'aditivoContratual', campo: 'alteracoesDescricao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'aditivoContratual', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
