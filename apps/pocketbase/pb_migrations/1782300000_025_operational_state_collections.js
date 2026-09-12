/// <reference path="../pb_data/types.d.ts" />
/**
 * Migration: 025 — Motor de Estado Operacional
 * Sprint M3 — OperationalStateEngine
 *
 * Cria 5 coleções de catálogos de estado parametrizáveis:
 *   estados_paciente          — 9 estados (Ativo, Suspenso, Hospitalizado, …, Óbito)
 *   estados_contrato          — 5 estados (Ativo, Suspenso, Em Renovação, Encerrado, Cancelado)
 *   estados_plano_assistencial— 4 estados (Vigente, Em Revisão, Suspenso, Expirado)
 *   estados_escala            — 6 estados (Normal, Suspensa, Parcial, Cobertura, Exceção, Extra)
 *   estados_atendimento       — 6 estados (Previsto, Confirmado, Em andamento, Finalizado, …)
 *
 * Adiciona campos em coleções existentes:
 *   pacientes            → estado_operacional (text, default 'ativo')
 *   planos_assistenciais → estado_plano (text, default 'vigente')
 *
 * Migra registros existentes:
 *   pacientes com estado_operacional vazio → 'ativo'
 *   planos_assistenciais com estado_plano vazio → 'vigente'
 *
 * NENHUMA regra hardcoded — toda lógica de permissão está nos campos
 * permite_* de cada registro do catálogo.
 */

// ── Campos base compartilhados ────────────────────────────────────────────────
const camposBase = (prefix) => [
  {
    "hidden": false, "id": `text_${prefix}_nome`, "name": "nome",
    "type": "text", "required": true, "presentable": true,
    "autogeneratePattern": "", "max": 200, "min": 1, "pattern": ""
  },
  {
    "hidden": false, "id": `text_${prefix}_codigo`, "name": "codigo",
    "type": "text", "required": true, "presentable": false,
    "autogeneratePattern": "", "max": 50, "min": 1, "pattern": "^[a-zA-Z0-9_-]+$"
  },
  {
    "hidden": false, "id": `text_${prefix}_descricao`, "name": "descricao",
    "type": "text", "required": false, "presentable": false,
    "autogeneratePattern": "", "max": 500, "min": 0, "pattern": ""
  },
  {
    "hidden": false, "id": `bool_${prefix}_ativo`, "name": "ativo",
    "type": "bool", "required": false
  },
  {
    "hidden": false, "id": `text_${prefix}_cor`, "name": "cor",
    "type": "text", "required": false,
    "autogeneratePattern": "", "max": 20, "min": 0, "pattern": ""
  },
  {
    "hidden": false, "id": `text_${prefix}_icone`, "name": "icone",
    "type": "text", "required": false,
    "autogeneratePattern": "", "max": 50, "min": 0, "pattern": ""
  },
  {
    "hidden": false, "id": `text_${prefix}_obs`, "name": "observacoes",
    "type": "text", "required": false,
    "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
  },
];

// ── Campo bool de permissão ───────────────────────────────────────────────────
const campoBool = (prefix, name) => ({
  "hidden": false, "id": `bool_${prefix}_${name}`, "name": name,
  "type": "bool", "required": false
});

// ── Regras de acesso padrão ───────────────────────────────────────────────────
const RULES = {
  "createRule": "@request.auth.id != ''",
  "deleteRule": "@request.auth.id != ''",
  "listRule":   "@request.auth.id != ''",
  "viewRule":   "@request.auth.id != ''",
  "updateRule": "@request.auth.id != ''",
};

migrate((app) => {

  // ══════════════════════════════════════════════════════════════════════════════
  // 1. COLLECTION: estados_paciente
  // ══════════════════════════════════════════════════════════════════════════════
  const colEP = new Collection({
    ...RULES,
    "name": "estados_paciente",
    "type": "base",
    "system": false,
    "id": "pbc_estados_paciente",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ep_codigo` ON `estados_paciente` (`codigo`)",
      "CREATE INDEX `idx_ep_ativo` ON `estados_paciente` (`ativo`)"
    ],
    "fields": [
      ...camposBase("ep"),
      campoBool("ep", "permite_gerar_escala"),
      campoBool("ep", "permite_documentos"),
      campoBool("ep", "permite_faturamento"),
      campoBool("ep", "permite_pagamentos"),
      campoBool("ep", "permite_alertas"),
    ]
  });
  app.save(colEP);
  console.log("[025-ose] estados_paciente: collection criada.");

  // ══════════════════════════════════════════════════════════════════════════════
  // 2. COLLECTION: estados_contrato
  // ══════════════════════════════════════════════════════════════════════════════
  const colEC = new Collection({
    ...RULES,
    "name": "estados_contrato",
    "type": "base",
    "system": false,
    "id": "pbc_estados_contrato",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ec_codigo` ON `estados_contrato` (`codigo`)",
    ],
    "fields": [
      ...camposBase("ec"),
      campoBool("ec", "permite_faturamento"),
      campoBool("ec", "permite_novos_atendimentos"),
      campoBool("ec", "permite_alteracoes"),
      campoBool("ec", "permite_consulta"),
    ]
  });
  app.save(colEC);
  console.log("[025-ose] estados_contrato: collection criada.");

  // ══════════════════════════════════════════════════════════════════════════════
  // 3. COLLECTION: estados_plano_assistencial
  // ══════════════════════════════════════════════════════════════════════════════
  const colEPA = new Collection({
    ...RULES,
    "name": "estados_plano_assistencial",
    "type": "base",
    "system": false,
    "id": "pbc_estados_plano",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_epa_codigo` ON `estados_plano_assistencial` (`codigo`)",
    ],
    "fields": [
      ...camposBase("epa"),
      campoBool("epa", "permite_gerar_escala"),
      campoBool("epa", "permite_alteracoes"),
      campoBool("epa", "permite_consulta"),
    ]
  });
  app.save(colEPA);
  console.log("[025-ose] estados_plano_assistencial: collection criada.");

  // ══════════════════════════════════════════════════════════════════════════════
  // 4. COLLECTION: estados_escala
  // ══════════════════════════════════════════════════════════════════════════════
  const colEE = new Collection({
    ...RULES,
    "name": "estados_escala",
    "type": "base",
    "system": false,
    "id": "pbc_estados_escala",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ee_codigo` ON `estados_escala` (`codigo`)",
    ],
    "fields": [
      ...camposBase("ee"),
      campoBool("ee", "permite_modificacao"),
      campoBool("ee", "permite_geracao_automatica"),
      campoBool("ee", "permite_cancelamento"),
    ]
  });
  app.save(colEE);
  console.log("[025-ose] estados_escala: collection criada.");

  // ══════════════════════════════════════════════════════════════════════════════
  // 5. COLLECTION: estados_atendimento
  // ══════════════════════════════════════════════════════════════════════════════
  const colEA = new Collection({
    ...RULES,
    "name": "estados_atendimento",
    "type": "base",
    "system": false,
    "id": "pbc_estados_atendimento",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ea_codigo` ON `estados_atendimento` (`codigo`)",
    ],
    "fields": [
      ...camposBase("ea"),
      campoBool("ea", "permite_edicao"),
      campoBool("ea", "permite_cancelamento"),
      campoBool("ea", "gera_cobranca"),
    ]
  });
  app.save(colEA);
  console.log("[025-ose] estados_atendimento: collection criada.");

  // ══════════════════════════════════════════════════════════════════════════════
  // 6. ADICIONAR CAMPO estado_operacional em pacientes
  // ══════════════════════════════════════════════════════════════════════════════
  try {
    const colPac = app.findCollectionByNameOrId("pacientes");
    const temCampo = colPac.fields.getByName("estado_operacional");
    if (!temCampo) {
      colPac.fields.add(new Field({
        "hidden": false, "id": "text_pac_estado_op", "name": "estado_operacional",
        "type": "text", "required": false, "presentable": false,
        "autogeneratePattern": "", "max": 50, "min": 0, "pattern": ""
      }));
      app.save(colPac);
      console.log("[025-ose] pacientes: campo estado_operacional adicionado.");
    } else {
      console.log("[025-ose] pacientes: campo estado_operacional já existe.");
    }
  } catch (e) {
    console.error("[025-ose] pacientes: erro ao adicionar campo —", e.message);
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // 7. ADICIONAR CAMPO estado_plano em planos_assistenciais
  // ══════════════════════════════════════════════════════════════════════════════
  try {
    const colPA = app.findCollectionByNameOrId("planos_assistenciais");
    const temCampo = colPA.fields.getByName("estado_plano");
    if (!temCampo) {
      colPA.fields.add(new Field({
        "hidden": false, "id": "text_pa_estado_plano", "name": "estado_plano",
        "type": "text", "required": false, "presentable": false,
        "autogeneratePattern": "", "max": 50, "min": 0, "pattern": ""
      }));
      app.save(colPA);
      console.log("[025-ose] planos_assistenciais: campo estado_plano adicionado.");
    } else {
      console.log("[025-ose] planos_assistenciais: campo estado_plano já existe.");
    }
  } catch (e) {
    console.warn("[025-ose] planos_assistenciais: não encontrada ou erro —", e.message);
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // SEEDS — ESTADOS DOS PACIENTES
  // Cada registro define quais operações são permitidas naquele estado.
  // Nenhuma regra está hardcoded no código — tudo vem daqui.
  // ══════════════════════════════════════════════════════════════════════════════
  const seedsEP = [
    {
      nome: 'Ativo', codigo: 'ativo', cor: '#22c55e', icone: 'circle-check',
      descricao: 'Atendimento em andamento normalmente. Estado padrão do sistema.',
      permite_gerar_escala: true, permite_documentos: true,
      permite_faturamento: true, permite_pagamentos: true, permite_alertas: true,
      observacoes: 'Estado padrão — aplicado automaticamente a todos os registros existentes.'
    },
    {
      nome: 'Suspenso', codigo: 'suspenso', cor: '#f59e0b', icone: 'pause-circle',
      descricao: 'Atendimento temporariamente suspenso — escala e faturamento pausados.',
      permite_gerar_escala: false, permite_documentos: true,
      permite_faturamento: false, permite_pagamentos: true, permite_alertas: true,
      observacoes: 'Reativar alterando para Ativo quando o atendimento retornar.'
    },
    {
      nome: 'Hospitalizado', codigo: 'hospitalizado', cor: '#ef4444', icone: 'hospital',
      descricao: 'Paciente em internação hospitalar — escala e faturamento suspensos.',
      permite_gerar_escala: false, permite_documentos: true,
      permite_faturamento: false, permite_pagamentos: true, permite_alertas: true,
      observacoes: 'O faturamento pode ser mantido conforme cláusula contratual — altere se necessário.'
    },
    {
      nome: 'Em Observação', codigo: 'em_observacao', cor: '#3b82f6', icone: 'eye',
      descricao: 'Paciente em observação clínica — todas as operações permitidas.',
      permite_gerar_escala: true, permite_documentos: true,
      permite_faturamento: true, permite_pagamentos: true, permite_alertas: true,
      observacoes: 'Não bloqueia operações — apenas sinalização de monitoramento.'
    },
    {
      nome: 'Alta Temporária', codigo: 'alta_temporaria', cor: '#8b5cf6', icone: 'clock',
      descricao: 'Paciente em alta temporária — retorno previsto. Escala suspensa.',
      permite_gerar_escala: false, permite_documentos: true,
      permite_faturamento: false, permite_pagamentos: true, permite_alertas: true,
      observacoes: 'Retorno esperado em breve — aguardar para reativar escala.'
    },
    {
      nome: 'Em Viagem', codigo: 'viagem', cor: '#06b6d4', icone: 'plane',
      descricao: 'Paciente temporariamente fora da cidade — escala e faturamento suspensos.',
      permite_gerar_escala: false, permite_documentos: true,
      permite_faturamento: false, permite_pagamentos: true, permite_alertas: true,
      observacoes: 'Escala suspensa durante a viagem. Reativar ao retorno.'
    },
    {
      nome: 'Família Assumiu', codigo: 'familia_assumiu', cor: '#f97316', icone: 'users',
      descricao: 'Família assumiu o cuidado temporariamente — sem cuidadora externa.',
      permite_gerar_escala: false, permite_documentos: true,
      permite_faturamento: false, permite_pagamentos: true, permite_alertas: false,
      observacoes: 'Escala e faturamento suspensos enquanto a família presta o cuidado.'
    },
    {
      nome: 'Encerrado', codigo: 'encerrado', cor: '#6b7280', icone: 'x-circle',
      descricao: 'Contrato encerrado — atendimento finalizado. Todas as operações bloqueadas.',
      permite_gerar_escala: false, permite_documentos: false,
      permite_faturamento: false, permite_pagamentos: false, permite_alertas: false,
      observacoes: 'Registro mantido para histórico. Nenhuma operação nova é permitida.'
    },
    {
      nome: 'Óbito', codigo: 'obito', cor: '#374151', icone: 'circle-x',
      descricao: 'Paciente falecido — registro mantido para histórico e auditoria.',
      permite_gerar_escala: false, permite_documentos: false,
      permite_faturamento: false, permite_pagamentos: false, permite_alertas: false,
      observacoes: 'Nenhuma operação permitida. Apenas consulta histórica.'
    },
  ];

  for (const s of seedsEP) {
    try {
      const r = new Record(colEP);
      r.set("nome", s.nome); r.set("codigo", s.codigo);
      r.set("descricao", s.descricao); r.set("ativo", true);
      r.set("cor", s.cor); r.set("icone", s.icone); r.set("observacoes", s.observacoes);
      r.set("permite_gerar_escala", s.permite_gerar_escala);
      r.set("permite_documentos", s.permite_documentos);
      r.set("permite_faturamento", s.permite_faturamento);
      r.set("permite_pagamentos", s.permite_pagamentos);
      r.set("permite_alertas", s.permite_alertas);
      app.save(r);
    } catch (e) { console.error(`[025-ose] seed estados_paciente '${s.codigo}':`, e.message); }
  }
  console.log("[025-ose] estados_paciente: seeds inseridos.");

  // ══════════════════════════════════════════════════════════════════════════════
  // SEEDS — ESTADOS DOS CONTRATOS
  // Mapeados com os mesmos códigos do campo status existente em contratos.
  // ══════════════════════════════════════════════════════════════════════════════
  const seedsEC = [
    {
      nome: 'Ativo', codigo: 'ativo', cor: '#22c55e', icone: 'file-check',
      descricao: 'Contrato vigente e operacional.',
      permite_faturamento: true, permite_novos_atendimentos: true,
      permite_alteracoes: true, permite_consulta: true,
      observacoes: 'Estado normal de um contrato em vigor.'
    },
    {
      nome: 'Suspenso', codigo: 'suspenso', cor: '#f59e0b', icone: 'file-pause',
      descricao: 'Contrato temporariamente suspenso — faturamento e novos atendimentos bloqueados.',
      permite_faturamento: false, permite_novos_atendimentos: false,
      permite_alteracoes: false, permite_consulta: true,
      observacoes: 'Regularize a situação financeira ou operacional antes de reativar.'
    },
    {
      nome: 'Em Renovação', codigo: 'em_renovacao', cor: '#3b82f6', icone: 'file-refresh',
      descricao: 'Contrato em processo de renovação — faturamento mantido, novas alocações suspensas.',
      permite_faturamento: true, permite_novos_atendimentos: false,
      permite_alteracoes: false, permite_consulta: true,
      observacoes: 'Aguardar assinatura do novo contrato.'
    },
    {
      nome: 'Encerrado', codigo: 'encerrado', cor: '#6b7280', icone: 'file-x',
      descricao: 'Contrato encerrado — apenas consulta histórica permitida.',
      permite_faturamento: false, permite_novos_atendimentos: false,
      permite_alteracoes: false, permite_consulta: true,
      observacoes: 'Encerramento formal do contrato. Dados mantidos para auditoria.'
    },
    {
      nome: 'Cancelado', codigo: 'cancelado', cor: '#ef4444', icone: 'file-ban',
      descricao: 'Contrato cancelado antes do encerramento natural.',
      permite_faturamento: false, permite_novos_atendimentos: false,
      permite_alteracoes: false, permite_consulta: true,
      observacoes: 'Cancelamento unilateral. Verificar pendências financeiras.'
    },
  ];

  for (const s of seedsEC) {
    try {
      const r = new Record(colEC);
      r.set("nome", s.nome); r.set("codigo", s.codigo);
      r.set("descricao", s.descricao); r.set("ativo", true);
      r.set("cor", s.cor); r.set("icone", s.icone); r.set("observacoes", s.observacoes);
      r.set("permite_faturamento", s.permite_faturamento);
      r.set("permite_novos_atendimentos", s.permite_novos_atendimentos);
      r.set("permite_alteracoes", s.permite_alteracoes);
      r.set("permite_consulta", s.permite_consulta);
      app.save(r);
    } catch (e) { console.error(`[025-ose] seed estados_contrato '${s.codigo}':`, e.message); }
  }
  console.log("[025-ose] estados_contrato: seeds inseridos.");

  // ══════════════════════════════════════════════════════════════════════════════
  // SEEDS — ESTADOS DO PLANO ASSISTENCIAL
  // ══════════════════════════════════════════════════════════════════════════════
  const seedsEPA = [
    {
      nome: 'Vigente', codigo: 'vigente', cor: '#22c55e', icone: 'clipboard-check',
      descricao: 'Plano Assistencial ativo dentro da vigência definida.',
      permite_gerar_escala: true, permite_alteracoes: true, permite_consulta: true,
      observacoes: 'Estado padrão de um Plano Assistencial aprovado.'
    },
    {
      nome: 'Em Revisão', codigo: 'em_revisao', cor: '#f59e0b', icone: 'clipboard-edit',
      descricao: 'Plano em processo de revisão — geração automática bloqueada até aprovação.',
      permite_gerar_escala: false, permite_alteracoes: true, permite_consulta: true,
      observacoes: 'Aguardar aprovação da equipe antes de gerar escala.'
    },
    {
      nome: 'Suspenso', codigo: 'suspenso', cor: '#ef4444', icone: 'clipboard-x',
      descricao: 'Plano temporariamente suspenso — geração e alterações bloqueadas.',
      permite_gerar_escala: false, permite_alteracoes: false, permite_consulta: true,
      observacoes: 'Reativar somente após liberação formal.'
    },
    {
      nome: 'Expirado', codigo: 'expirado', cor: '#6b7280', icone: 'clipboard-minus',
      descricao: 'Plano fora da vigência — geração automática bloqueada. Renovar o plano.',
      permite_gerar_escala: false, permite_alteracoes: false, permite_consulta: true,
      observacoes: 'Criar novo Plano Assistencial para continuar a geração de escala.'
    },
  ];

  for (const s of seedsEPA) {
    try {
      const r = new Record(colEPA);
      r.set("nome", s.nome); r.set("codigo", s.codigo);
      r.set("descricao", s.descricao); r.set("ativo", true);
      r.set("cor", s.cor); r.set("icone", s.icone); r.set("observacoes", s.observacoes);
      r.set("permite_gerar_escala", s.permite_gerar_escala);
      r.set("permite_alteracoes", s.permite_alteracoes);
      r.set("permite_consulta", s.permite_consulta);
      app.save(r);
    } catch (e) { console.error(`[025-ose] seed estados_plano '${s.codigo}':`, e.message); }
  }
  console.log("[025-ose] estados_plano_assistencial: seeds inseridos.");

  // ══════════════════════════════════════════════════════════════════════════════
  // SEEDS — ESTADOS DA ESCALA
  // ══════════════════════════════════════════════════════════════════════════════
  const seedsEE = [
    { nome: 'Normal',    codigo: 'normal',    cor: '#22c55e', icone: 'calendar-check',  descricao: 'Escala operando normalmente com cobertura completa.',          permite_modificacao: true,  permite_geracao_automatica: true,  permite_cancelamento: true },
    { nome: 'Suspensa',  codigo: 'suspensa',  cor: '#ef4444', icone: 'calendar-x',      descricao: 'Escala temporariamente suspensa — nenhuma geração automática.', permite_modificacao: false, permite_geracao_automatica: false, permite_cancelamento: true  },
    { nome: 'Parcial',   codigo: 'parcial',   cor: '#f59e0b', icone: 'calendar-alert',  descricao: 'Escala com cobertura parcial — alguns turnos sem cuidadora.',   permite_modificacao: true,  permite_geracao_automatica: true,  permite_cancelamento: true },
    { nome: 'Cobertura', codigo: 'cobertura', cor: '#3b82f6', icone: 'calendar-swap',   descricao: 'Escala em cobertura com cuidadora substituta.',                  permite_modificacao: true,  permite_geracao_automatica: false, permite_cancelamento: true },
    { nome: 'Exceção',   codigo: 'excecao',   cor: '#8b5cf6', icone: 'calendar-cog',    descricao: 'Escala com exceção ativa registrada pelo coordenador.',          permite_modificacao: true,  permite_geracao_automatica: false, permite_cancelamento: true },
    { nome: 'Extra',     codigo: 'extra',     cor: '#06b6d4', icone: 'calendar-plus',   descricao: 'Atendimento extra fora da escala padrão do paciente.',           permite_modificacao: true,  permite_geracao_automatica: false, permite_cancelamento: true },
  ];

  for (const s of seedsEE) {
    try {
      const r = new Record(colEE);
      r.set("nome", s.nome); r.set("codigo", s.codigo);
      r.set("descricao", s.descricao); r.set("ativo", true);
      r.set("cor", s.cor); r.set("icone", s.icone); r.set("observacoes", "");
      r.set("permite_modificacao", s.permite_modificacao);
      r.set("permite_geracao_automatica", s.permite_geracao_automatica);
      r.set("permite_cancelamento", s.permite_cancelamento);
      app.save(r);
    } catch (e) { console.error(`[025-ose] seed estados_escala '${s.codigo}':`, e.message); }
  }
  console.log("[025-ose] estados_escala: seeds inseridos.");

  // ══════════════════════════════════════════════════════════════════════════════
  // SEEDS — ESTADOS DO ATENDIMENTO
  // ══════════════════════════════════════════════════════════════════════════════
  const seedsEA = [
    { nome: 'Previsto',      codigo: 'previsto',      cor: '#94a3b8', icone: 'clock',          descricao: 'Atendimento gerado automaticamente — aguardando confirmação.',      permite_edicao: true,  permite_cancelamento: true,  gera_cobranca: false },
    { nome: 'Confirmado',    codigo: 'confirmado',    cor: '#3b82f6', icone: 'circle-check',   descricao: 'Atendimento confirmado pela coordenação.',                           permite_edicao: true,  permite_cancelamento: true,  gera_cobranca: false },
    { nome: 'Em andamento',  codigo: 'em_andamento',  cor: '#22c55e', icone: 'play-circle',    descricao: 'Cuidadora presente — atendimento em execução.',                       permite_edicao: false, permite_cancelamento: false, gera_cobranca: false },
    { nome: 'Finalizado',    codigo: 'finalizado',    cor: '#6b7280', icone: 'check-circle',   descricao: 'Atendimento concluído com sucesso.',                                  permite_edicao: false, permite_cancelamento: false, gera_cobranca: true  },
    { nome: 'Cancelado',     codigo: 'cancelado',     cor: '#ef4444', icone: 'x-circle',       descricao: 'Atendimento cancelado antes da realização.',                          permite_edicao: false, permite_cancelamento: false, gera_cobranca: false },
    { nome: 'Glosado',       codigo: 'glosado',       cor: '#f97316', icone: 'alert-circle',   descricao: 'Atendimento realizado mas não faturável — glosado pelo plano/cliente.',permite_edicao: true,  permite_cancelamento: false, gera_cobranca: false },
  ];

  for (const s of seedsEA) {
    try {
      const r = new Record(colEA);
      r.set("nome", s.nome); r.set("codigo", s.codigo);
      r.set("descricao", s.descricao); r.set("ativo", true);
      r.set("cor", s.cor); r.set("icone", s.icone); r.set("observacoes", "");
      r.set("permite_edicao", s.permite_edicao);
      r.set("permite_cancelamento", s.permite_cancelamento);
      r.set("gera_cobranca", s.gera_cobranca);
      app.save(r);
    } catch (e) { console.error(`[025-ose] seed estados_atendimento '${s.codigo}':`, e.message); }
  }
  console.log("[025-ose] estados_atendimento: seeds inseridos.");

  // ══════════════════════════════════════════════════════════════════════════════
  // MIGRAÇÃO DE DADOS EXISTENTES
  // Atribui estado_operacional = 'ativo' para todos os pacientes sem estado.
  // Retrocompatibilidade total — nenhuma informação perdida.
  // ══════════════════════════════════════════════════════════════════════════════
  let pacientesAtualizados = 0;
  try {
    const pacientesSemEstado = app.findRecordsByFilter(
      "pacientes",
      "estado_operacional = '' || estado_operacional = null",
      "",
      5000,
      0
    );
    for (const r of pacientesSemEstado) {
      r.set("estado_operacional", "ativo");
      app.save(r);
      pacientesAtualizados++;
    }
  } catch (e) {
    console.warn("[025-ose] migração pacientes:", e.message);
  }
  console.log(`[025-ose] pacientes: ${pacientesAtualizados} registros migrados → estado_operacional='ativo'.`);

  let planosAtualizados = 0;
  try {
    const planosSemEstado = app.findRecordsByFilter(
      "planos_assistenciais",
      "estado_plano = '' || estado_plano = null",
      "",
      5000,
      0
    );
    for (const r of planosSemEstado) {
      r.set("estado_plano", "vigente");
      app.save(r);
      planosAtualizados++;
    }
  } catch (e) {
    console.warn("[025-ose] migração planos_assistenciais:", e.message);
  }
  console.log(`[025-ose] planos_assistenciais: ${planosAtualizados} registros migrados → estado_plano='vigente'.`);

  console.log("[025-ose] Migration 025 concluída com sucesso.");

}, (app) => {
  // Rollback
  for (const col of [
    "estados_atendimento", "estados_escala", "estados_plano_assistencial",
    "estados_contrato", "estados_paciente"
  ]) {
    try {
      const c = app.findCollectionByNameOrId(col);
      app.delete(c);
      console.log(`[025-ose] rollback: ${col} removida.`);
    } catch (_) {}
  }
  // Nota: os campos adicionados em pacientes e planos_assistenciais NÃO são removidos
  // no rollback para evitar perda de dados em produção. Remover manualmente se necessário.
  console.log("[025-ose] rollback executado. Campos em pacientes/planos_assistenciais NÃO foram removidos.");
});
