
// Categorias de despesa — fonte única usada na página, no modal e na migration
export const CATEGORIAS_DESPESA = {
  // Custos fixos estruturais
  aluguel:            'Aluguel',
  energia_eletrica:   'Energia Elétrica',
  agua:               'Água e Saneamento',
  internet_telefone:  'Internet e Telefone',
  iptu:               'IPTU',
  condominio:         'Condomínio',
  // Pessoal administrativo
  funcionario_admin:  'Funcionário Administrativo',
  pro_labore:         'Pró-Labore',
  contador:           'Contabilidade / Contador',
  // Operacional
  uniformes:          'Uniformes',
  transporte:         'Transporte',
  materiais_insumos:  'Materiais e Insumos',
  equipamentos:       'Equipamentos',
  manutencao:         'Manutenção',
  // Administrativo / fiscal
  administrativo:     'Administrativo Geral',
  impostos_taxas:     'Impostos e Taxas',
  seguros:            'Seguros',
  software_sistemas:  'Software e Sistemas',
  marketing:          'Marketing e Publicidade',
  juridico:           'Jurídico / Assessoria',
  // Outros
  outros:             'Outros'
};

// Grupos para exibição agrupada no select
export const GRUPOS_CATEGORIA = [
  {
    label: 'Custos Fixos',
    keys: ['aluguel', 'energia_eletrica', 'agua', 'internet_telefone', 'iptu', 'condominio']
  },
  {
    label: 'Pessoal Administrativo',
    keys: ['funcionario_admin', 'pro_labore', 'contador']
  },
  {
    label: 'Operacional',
    keys: ['uniformes', 'transporte', 'materiais_insumos', 'equipamentos', 'manutencao']
  },
  {
    label: 'Administrativo / Fiscal',
    keys: ['administrativo', 'impostos_taxas', 'seguros', 'software_sistemas', 'marketing', 'juridico']
  },
  {
    label: 'Outros',
    keys: ['outros']
  }
];
