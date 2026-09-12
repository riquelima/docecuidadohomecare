/// <reference path="../pb_data/types.d.ts" />
/**
 * Migration: 024 — Motor de Escalas Configurável
 * Sprint M1 — Motor de Escalas
 *
 * Cria 4 collections para parametrização completa do Motor de Escalas:
 *   turnos               — catálogo de turnos (Diurno 12h, Noturno 12h, Integral 24h, etc.)
 *   tipos_atendimento    — catálogo de tipos de atendimento (Diurno Todos os Dias, Seg-Sex, etc.)
 *   tipos_escala         — catálogo de tipos de escala (12x36, 24x24, Fixo, Rotativo, etc.)
 *   regras_escala        — regras que ligam tipo_atendimento × tipo_escala × turnos
 *
 * Seeds incluídos: mapeamento completo de todos os valores hardcoded atuais.
 * Após esta migration, o EscalaEngine pode operar 100% a partir do banco.
 *
 * CAMPOS PADRÃO em todas as collections de configuração:
 *   nome, codigo, descricao, ativo, ordem, cor, icone, observacoes
 *
 * CAMPOS ADICIONAIS em tipos_escala e regras_escala:
 *   versao, vigencia_inicio, vigencia_fim  (auditoria e histórico)
 */

// ── Campos padrão reutilizados em todas as collections ────────────────────────
const camposPadrao = (prefix) => [
  {
    "hidden": false, "id": `text_${prefix}_nome`, "name": "nome",
    "type": "text", "required": true, "presentable": true,
    "autogeneratePattern": "", "max": 200, "min": 1, "pattern": ""
  },
  {
    "hidden": false, "id": `text_${prefix}_codigo`, "name": "codigo",
    "type": "text", "required": true, "presentable": false,
    "autogeneratePattern": "", "max": 100, "min": 1, "pattern": "^[a-zA-Z0-9_-]+$"
  },
  {
    "hidden": false, "id": `text_${prefix}_descricao`, "name": "descricao",
    "type": "text", "required": false, "presentable": false,
    "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
  },
  {
    "hidden": false, "id": `bool_${prefix}_ativo`, "name": "ativo",
    "type": "bool", "required": false
  },
  {
    "hidden": false, "id": `number_${prefix}_ordem`, "name": "ordem",
    "type": "number", "required": false, "onlyInt": true, "min": 0, "max": 9999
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

// ── Campos de versionamento (tipos_escala e regras_escala) ────────────────────
const camposVersao = (prefix) => [
  {
    "hidden": false, "id": `text_${prefix}_versao`, "name": "versao",
    "type": "text", "required": false,
    "autogeneratePattern": "", "max": 20, "min": 0, "pattern": ""
  },
  {
    "hidden": false, "id": `date_${prefix}_vig_ini`, "name": "vigencia_inicio",
    "type": "date", "required": false, "max": "", "min": ""
  },
  {
    "hidden": false, "id": `date_${prefix}_vig_fim`, "name": "vigencia_fim",
    "type": "date", "required": false, "max": "", "min": ""
  },
];

migrate((app) => {

  // ══════════════════════════════════════════════════════════════════════════════
  // 1. COLLECTION: turnos
  // ══════════════════════════════════════════════════════════════════════════════
  const colTurnos = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "turnos",
    "type": "base",
    "system": false,
    "id": "pbc_turnos",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_turnos_codigo` ON `turnos` (`codigo`)",
      "CREATE INDEX `idx_turnos_ativo` ON `turnos` (`ativo`)",
      "CREATE INDEX `idx_turnos_ordem` ON `turnos` (`ordem`)"
    ],
    "fields": [
      ...camposPadrao("tur"),
      {
        "hidden": false, "id": "text_tur_tipo", "name": "tipo",
        "type": "select", "required": false,
        "values": ["diurno", "noturno", "integral", "personalizado"],
        "maxSelect": 1
      },
      {
        "hidden": false, "id": "text_tur_hi", "name": "hora_inicio",
        "type": "text", "required": false,
        "autogeneratePattern": "", "max": 5, "min": 0, "pattern": "^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$"
      },
      {
        "hidden": false, "id": "text_tur_hf", "name": "hora_fim",
        "type": "text", "required": false,
        "autogeneratePattern": "", "max": 5, "min": 0, "pattern": ""
      },
      {
        "hidden": false, "id": "number_tur_dur", "name": "duracao_horas",
        "type": "number", "required": false, "onlyInt": false, "min": 0, "max": 24
      },
      {
        "hidden": false, "id": "text_tur_permite", "name": "permite_fracionamento",
        "type": "bool", "required": false
      },
    ]
  });
  app.save(colTurnos);
  console.log("[024-motor] turnos: collection criada.");

  // ══════════════════════════════════════════════════════════════════════════════
  // 2. COLLECTION: tipos_atendimento
  // ══════════════════════════════════════════════════════════════════════════════
  const colTA = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "tipos_atendimento",
    "type": "base",
    "system": false,
    "id": "pbc_tipos_atend",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ta_codigo` ON `tipos_atendimento` (`codigo`)",
      "CREATE INDEX `idx_ta_ativo` ON `tipos_atendimento` (`ativo`)",
      "CREATE INDEX `idx_ta_ordem` ON `tipos_atendimento` (`ordem`)"
    ],
    "fields": [
      ...camposPadrao("ta"),
      {
        "hidden": false, "id": "bool_ta_personaliz", "name": "permite_personalizacao",
        "type": "bool", "required": false
      },
      {
        // dias_semana: array JSON de chaves ['seg','ter','qua','qui','sex','sab','dom']
        "hidden": false, "id": "json_ta_dias", "name": "dias_semana",
        "type": "json", "required": false, "maxSize": 1024
      },
      {
        // turnos_ids: relation[] para a collection turnos
        "hidden": false, "id": "rel_ta_turnos", "name": "turnos_ids",
        "type": "relation", "required": false,
        "collectionId": colTurnos.id,
        "cascadeDelete": false, "maxSelect": 10, "minSelect": 0, "displayFields": []
      },
    ]
  });
  app.save(colTA);
  console.log("[024-motor] tipos_atendimento: collection criada.");

  // ══════════════════════════════════════════════════════════════════════════════
  // 3. COLLECTION: tipos_escala
  // ══════════════════════════════════════════════════════════════════════════════
  const colTE = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "tipos_escala",
    "type": "base",
    "system": false,
    "id": "pbc_tipos_escala",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_te_codigo` ON `tipos_escala` (`codigo`)",
      "CREATE INDEX `idx_te_ativo` ON `tipos_escala` (`ativo`)",
      "CREATE INDEX `idx_te_ordem` ON `tipos_escala` (`ordem`)"
    ],
    "fields": [
      ...camposPadrao("te"),
      ...camposVersao("te"),
      {
        "hidden": false, "id": "sel_te_rep", "name": "repeticao",
        "type": "select", "required": false,
        "values": ["rotativo", "fixo", "24x24", "24x48", "5x2", "6x1", "personalizado"],
        "maxSelect": 1
      },
      {
        "hidden": false, "id": "number_te_dtrab", "name": "dias_trabalho",
        "type": "number", "required": false, "onlyInt": true, "min": 0, "max": 365
      },
      {
        "hidden": false, "id": "number_te_ddes", "name": "dias_descanso",
        "type": "number", "required": false, "onlyInt": true, "min": 0, "max": 365
      },
      {
        "hidden": false, "id": "number_te_horas", "name": "horas_turno",
        "type": "number", "required": false, "onlyInt": false, "min": 0, "max": 24
      },
      {
        "hidden": false, "id": "json_te_regras", "name": "regras_extras",
        "type": "json", "required": false, "maxSize": 4096
      },
    ]
  });
  app.save(colTE);
  console.log("[024-motor] tipos_escala: collection criada.");

  // ══════════════════════════════════════════════════════════════════════════════
  // 4. COLLECTION: regras_escala
  // ══════════════════════════════════════════════════════════════════════════════
  const colRE = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "regras_escala",
    "type": "base",
    "system": false,
    "id": "pbc_regras_escala",
    "indexes": [
      "CREATE INDEX `idx_re_ta` ON `regras_escala` (`tipo_atendimento_id`)",
      "CREATE INDEX `idx_re_te` ON `regras_escala` (`tipo_escala_id`)",
      "CREATE INDEX `idx_re_ativo` ON `regras_escala` (`ativo`)",
      "CREATE INDEX `idx_re_prioridade` ON `regras_escala` (`prioridade`)"
    ],
    "fields": [
      ...camposPadrao("re"),
      ...camposVersao("re"),
      {
        "hidden": false, "id": "rel_re_ta", "name": "tipo_atendimento_id",
        "type": "relation", "required": false,
        "collectionId": colTA.id,
        "cascadeDelete": false, "maxSelect": 1, "minSelect": 0, "displayFields": []
      },
      {
        "hidden": false, "id": "rel_re_te", "name": "tipo_escala_id",
        "type": "relation", "required": false,
        "collectionId": colTE.id,
        "cascadeDelete": false, "maxSelect": 1, "minSelect": 0, "displayFields": []
      },
      {
        "hidden": false, "id": "rel_re_turnos", "name": "turnos_ids",
        "type": "relation", "required": false,
        "collectionId": colTurnos.id,
        "cascadeDelete": false, "maxSelect": 10, "minSelect": 0, "displayFields": []
      },
      {
        "hidden": false, "id": "json_re_dias", "name": "dias_semana",
        "type": "json", "required": false, "maxSize": 1024
      },
      {
        "hidden": false, "id": "number_re_min", "name": "min_profissionais",
        "type": "number", "required": false, "onlyInt": true, "min": 0, "max": 100
      },
      {
        "hidden": false, "id": "number_re_max", "name": "max_profissionais",
        "type": "number", "required": false, "onlyInt": true, "min": 0, "max": 100
      },
      {
        "hidden": false, "id": "bool_re_cob", "name": "cobertura_obrigatoria",
        "type": "bool", "required": false
      },
      {
        "hidden": false, "id": "number_re_prio", "name": "prioridade",
        "type": "number", "required": false, "onlyInt": true, "min": 0, "max": 999
      },
    ]
  });
  app.save(colRE);
  console.log("[024-motor] regras_escala: collection criada.");

  // ══════════════════════════════════════════════════════════════════════════════
  // SEEDS — TURNOS
  // Mapeamento dos turnos implícitos no sistema atual para registros explícitos.
  // ══════════════════════════════════════════════════════════════════════════════
  const seedsTurnos = [
    { codigo: 'diurno_12h',   nome: 'Diurno 12h',     tipo: 'diurno',       hora_inicio: '07:00', hora_fim: '19:00', duracao_horas: 12, ordem: 1,  cor: '#F59E0B', icone: 'Sun',     descricao: 'Turno diurno de 12 horas (07h às 19h). Padrão 12x36.',          ativo: true },
    { codigo: 'noturno_12h',  nome: 'Noturno 12h',    tipo: 'noturno',      hora_inicio: '19:00', hora_fim: '07:00', duracao_horas: 12, ordem: 2,  cor: '#3B82F6', icone: 'Moon',    descricao: 'Turno noturno de 12 horas (19h às 07h). Padrão 12x36.',         ativo: true },
    { codigo: 'integral_24h', nome: 'Integral 24h',   tipo: 'integral',     hora_inicio: '07:00', hora_fim: '07:00', duracao_horas: 24, ordem: 3,  cor: '#8B5CF6', icone: 'Clock',   descricao: 'Turno integral de 24 horas. Usado em escala 24x24 e 24x48.',    ativo: true },
    { codigo: 'manha_6h',     nome: 'Manhã 6h',       tipo: 'diurno',       hora_inicio: '06:00', hora_fim: '12:00', duracao_horas: 6,  ordem: 4,  cor: '#F97316', icone: 'Sunrise', descricao: 'Turno de manhã de 6 horas. Cobertura parcial.',                 ativo: true },
    { codigo: 'tarde_6h',     nome: 'Tarde 6h',       tipo: 'diurno',       hora_inicio: '12:00', hora_fim: '18:00', duracao_horas: 6,  ordem: 5,  cor: '#EF4444', icone: 'Sunset',  descricao: 'Turno de tarde de 6 horas. Cobertura parcial.',                 ativo: true },
    { codigo: 'noite_6h',     nome: 'Noite 6h',       tipo: 'noturno',      hora_inicio: '00:00', hora_fim: '06:00', duracao_horas: 6,  ordem: 6,  cor: '#6366F1', icone: 'Stars',   descricao: 'Turno de madrugada de 6 horas.',                               ativo: true },
    { codigo: 'personalizado',nome: 'Personalizado',   tipo: 'personalizado',hora_inicio: '',      hora_fim: '',      duracao_horas: 0,  ordem: 99, cor: '#6B7280', icone: 'Settings',descricao: 'Turno com horário personalizado, definido caso a caso.',         ativo: true },
  ];

  const turnoIds = {};
  for (const s of seedsTurnos) {
    try {
      const rec = app.findRecordsByFilter("turnos", `codigo = "${s.codigo}"`, "", 1, 0);
      if (rec && rec.length > 0) { turnoIds[s.codigo] = rec[0].id; continue; }
    } catch (_) {}
    try {
      const r = new Record(colTurnos);
      r.set("nome", s.nome); r.set("codigo", s.codigo); r.set("descricao", s.descricao);
      r.set("ativo", s.ativo); r.set("ordem", s.ordem); r.set("cor", s.cor);
      r.set("icone", s.icone); r.set("tipo", s.tipo);
      r.set("hora_inicio", s.hora_inicio); r.set("hora_fim", s.hora_fim);
      r.set("duracao_horas", s.duracao_horas); r.set("observacoes", "");
      app.save(r);
      turnoIds[s.codigo] = r.id;
    } catch (e) { console.error(`[024-motor] seed turno '${s.codigo}':`, e.message); }
  }
  console.log("[024-motor] turnos: seeds inseridos.", Object.keys(turnoIds));

  // ══════════════════════════════════════════════════════════════════════════════
  // SEEDS — TIPOS DE ESCALA
  // ══════════════════════════════════════════════════════════════════════════════
  const seedsEscala = [
    { codigo: '12x36',       nome: '12x36',          repeticao: 'rotativo',    dias_trabalho: 1, dias_descanso: 1, horas_turno: 12, ordem: 1, cor: '#10B981', icone: 'RefreshCw', descricao: 'Trabalha 12h, folga 36h. Padrão para cuidadoras diurnas e noturnas.' },
    { codigo: '24x24',       nome: '24x24',          repeticao: '24x24',       dias_trabalho: 1, dias_descanso: 1, horas_turno: 24, ordem: 2, cor: '#8B5CF6', icone: 'Clock',     descricao: 'Trabalha 24h, folga 24h. Uma cuidadora por dia cobre o dia inteiro.' },
    { codigo: '24x48',       nome: '24x48',          repeticao: '24x48',       dias_trabalho: 1, dias_descanso: 2, horas_turno: 24, ordem: 3, cor: '#6366F1', icone: 'Clock',     descricao: 'Trabalha 24h, folga 48h. Escala em trio.' },
    { codigo: '5x2',         nome: 'Segunda a Sexta',repeticao: '5x2',         dias_trabalho: 5, dias_descanso: 2, horas_turno: 8,  ordem: 4, cor: '#F59E0B', icone: 'Briefcase', descricao: 'Trabalha 5 dias, folga 2 (fins de semana).' },
    { codigo: '6x1',         nome: '6x1',            repeticao: '6x1',         dias_trabalho: 6, dias_descanso: 1, horas_turno: 8,  ordem: 5, cor: '#EF4444', icone: 'Calendar',  descricao: 'Trabalha 6 dias, folga 1. Intensivo semanal.' },
    { codigo: 'rotativo',    nome: 'Rotativo',       repeticao: 'rotativo',    dias_trabalho: 0, dias_descanso: 0, horas_turno: 12, ordem: 6, cor: '#3B82F6', icone: 'Repeat',    descricao: 'Escala rotativa genérica. Intervalo configurado pela equipe.' },
    { codigo: 'fixo',        nome: 'Fixo por Dia',   repeticao: 'fixo',        dias_trabalho: 0, dias_descanso: 0, horas_turno: 12, ordem: 7, cor: '#F97316', icone: 'Pin',       descricao: 'Profissional fixo em dias específicos da semana. Sem rotatividade.' },
    { codigo: 'personalizado',nome: 'Personalizado', repeticao: 'personalizado',dias_trabalho:0, dias_descanso: 0, horas_turno: 0,  ordem: 99,cor: '#6B7280', icone: 'Settings',  descricao: 'Escala definida manualmente pela coordenação.' },
  ];

  const escalaIds = {};
  for (const s of seedsEscala) {
    try {
      const r = new Record(colTE);
      r.set("nome", s.nome); r.set("codigo", s.codigo); r.set("descricao", s.descricao);
      r.set("ativo", true); r.set("ordem", s.ordem); r.set("cor", s.cor);
      r.set("icone", s.icone); r.set("repeticao", s.repeticao);
      r.set("dias_trabalho", s.dias_trabalho); r.set("dias_descanso", s.dias_descanso);
      r.set("horas_turno", s.horas_turno); r.set("observacoes", "");
      r.set("versao", "1.0"); r.set("vigencia_inicio", ""); r.set("vigencia_fim", "");
      app.save(r);
      escalaIds[s.codigo] = r.id;
    } catch (e) { console.error(`[024-motor] seed tipo_escala '${s.codigo}':`, e.message); }
  }
  console.log("[024-motor] tipos_escala: seeds inseridos.");

  // ══════════════════════════════════════════════════════════════════════════════
  // SEEDS — TIPOS DE ATENDIMENTO
  // Mapeamento completo de TODOS os valores hardcoded de TIPOS_ATENDIMENTO e
  // MODALIDADES_ATENDIMENTO (legado) para registros no banco.
  // ══════════════════════════════════════════════════════════════════════════════
  const TODOS = ['seg','ter','qua','qui','sex','sab','dom'];
  const SEG_SEX = ['seg','ter','qua','qui','sex'];
  const FDS = ['sab','dom'];

  const seedsTA = [
    // ── Tipos oficiais (campo tipo_atendimento) ────────────────────────────────
    { codigo:'diurno_todos_dias',  nome:'Diurno Todos os Dias',         dias:TODOS,             turnos:['diurno_12h'],              ordem:1,  cor:'#F59E0B', icone:'Sun',       permite:false, descricao:'Diurno de 12h todos os dias da semana (12x36 diurno).' },
    { codigo:'noturno_todos_dias', nome:'Noturno Todos os Dias',        dias:TODOS,             turnos:['noturno_12h'],             ordem:2,  cor:'#3B82F6', icone:'Moon',      permite:false, descricao:'Noturno de 12h todos os dias da semana (12x36 noturno).' },
    { codigo:'24_horas',           nome:'24 Horas',                     dias:TODOS,             turnos:['diurno_12h','noturno_12h'],ordem:3,  cor:'#8B5CF6', icone:'Clock',     permite:false, descricao:'Cobertura 24h diária: diurno + noturno todos os dias.' },
    { codigo:'seg_sex',            nome:'Segunda a Sexta',              dias:SEG_SEX,           turnos:['diurno_12h'],              ordem:4,  cor:'#10B981', icone:'Briefcase', permite:false, descricao:'Diurno de segunda a sexta-feira.' },
    { codigo:'fins_semana',        nome:'Apenas Finais de Semana',      dias:FDS,               turnos:['diurno_12h','noturno_12h'],ordem:5,  cor:'#EC4899', icone:'Calendar',  permite:false, descricao:'Atendimento somente nos fins de semana.' },
    { codigo:'12x36_diurno',       nome:'12x36 Diurno',                 dias:TODOS,             turnos:['diurno_12h'],              ordem:6,  cor:'#F59E0B', icone:'Sun',       permite:false, descricao:'Escala 12x36 para o turno diurno. Cuidadoras se alternam a cada dia.' },
    { codigo:'12x36_noturno',      nome:'12x36 Noturno',                dias:TODOS,             turnos:['noturno_12h'],             ordem:7,  cor:'#3B82F6', icone:'Moon',      permite:false, descricao:'Escala 12x36 para o turno noturno. Cuidadoras se alternam a cada dia.' },
    { codigo:'3_dias',             nome:'3 Dias por Semana',            dias:['seg','qua','sex'],turnos:['diurno_12h'],             ordem:8,  cor:'#6366F1', icone:'Calendar',  permite:false, descricao:'Atendimento em 3 dias alternados por semana (Seg, Qua, Sex).' },
    { codigo:'4_dias',             nome:'4 Dias por Semana',            dias:['seg','ter','qui','sex'],turnos:['diurno_12h'],       ordem:9,  cor:'#6366F1', icone:'Calendar',  permite:false, descricao:'Atendimento em 4 dias por semana.' },
    { codigo:'5_dias',             nome:'5 Dias por Semana',            dias:SEG_SEX,           turnos:['diurno_12h'],              ordem:10, cor:'#6366F1', icone:'Calendar',  permite:false, descricao:'Atendimento de segunda a sexta-feira (5 dias).' },
    { codigo:'avulsos',            nome:'Plantões Avulsos',             dias:[],                turnos:['diurno_12h'],              ordem:11, cor:'#EF4444', icone:'Zap',       permite:true,  descricao:'Plantões pontuais sem grade semanal fixa. Geração manual.' },
    { codigo:'personalizado',      nome:'Personalizado',                dias:[],                turnos:[],                          ordem:12, cor:'#6B7280', icone:'Settings',  permite:true,  descricao:'Grade configurada manualmente dia a dia na ficha do paciente.' },
    // ── Tipos legados (campo modalidade_atendimento — retrocompatibilidade) ───
    { codigo:'diurno_diario',      nome:'Diurno Diário (legado)',       dias:TODOS,             turnos:['diurno_12h'],              ordem:51, cor:'#F59E0B', icone:'Sun',       permite:false, descricao:'[Legado] Diurno 12h todos os dias. Use "Diurno Todos os Dias".',  legado:true },
    { codigo:'noturno_diario',     nome:'Noturno Diário (legado)',      dias:TODOS,             turnos:['noturno_12h'],             ordem:52, cor:'#3B82F6', icone:'Moon',      permite:false, descricao:'[Legado] Use "Noturno Todos os Dias".',                          legado:true },
    { codigo:'24h_diario',         nome:'24h Diário (legado)',          dias:TODOS,             turnos:['diurno_12h','noturno_12h'],ordem:53, cor:'#8B5CF6', icone:'Clock',     permite:false, descricao:'[Legado] Use "24 Horas".',                                       legado:true },
    { codigo:'diurno_seg_sex',     nome:'Diurno Seg-Sex (legado)',      dias:SEG_SEX,           turnos:['diurno_12h'],              ordem:54, cor:'#10B981', icone:'Briefcase', permite:false, descricao:'[Legado] Use "Segunda a Sexta".',                                legado:true },
    { codigo:'noturno_seg_sex',    nome:'Noturno Seg-Sex (legado)',     dias:SEG_SEX,           turnos:['noturno_12h'],             ordem:55, cor:'#3B82F6', icone:'Briefcase', permite:false, descricao:'[Legado] Noturno de segunda a sexta.',                           legado:true },
    { codigo:'24h_seg_sex',        nome:'24h Seg-Sex (legado)',         dias:SEG_SEX,           turnos:['diurno_12h','noturno_12h'],ordem:56, cor:'#8B5CF6', icone:'Briefcase', permite:false, descricao:'[Legado] 24h de segunda a sexta.',                               legado:true },
    { codigo:'fins_de_semana',     nome:'Fins de Semana (legado)',      dias:FDS,               turnos:['diurno_12h','noturno_12h'],ordem:57, cor:'#EC4899', icone:'Calendar',  permite:false, descricao:'[Legado] Use "Apenas Finais de Semana".',                        legado:true },
    { codigo:'apenas_sabados',     nome:'Apenas Sábados (legado)',      dias:['sab'],           turnos:['diurno_12h','noturno_12h'],ordem:58, cor:'#EC4899', icone:'Calendar',  permite:false, descricao:'[Legado] Atendimento somente aos sábados.',                      legado:true },
    { codigo:'apenas_domingos',    nome:'Apenas Domingos (legado)',     dias:['dom'],           turnos:['diurno_12h','noturno_12h'],ordem:59, cor:'#EC4899', icone:'Calendar',  permite:false, descricao:'[Legado] Atendimento somente aos domingos.',                     legado:true },
  ];

  for (const s of seedsTA) {
    try {
      const turnosRelIds = (s.turnos || []).map(cod => turnoIds[cod]).filter(Boolean);
      const r = new Record(colTA);
      r.set("nome", s.nome); r.set("codigo", s.codigo); r.set("descricao", s.descricao);
      r.set("ativo", !s.legado); r.set("ordem", s.ordem); r.set("cor", s.cor);
      r.set("icone", s.icone); r.set("permite_personalizacao", !!s.permite);
      r.set("dias_semana", s.dias);
      r.set("turnos_ids", turnosRelIds);
      r.set("observacoes", s.legado ? 'Registro legado — mantido para retrocompatibilidade' : '');
      app.save(r);
    } catch (e) { console.error(`[024-motor] seed tipo_atend '${s.codigo}':`, e.message); }
  }
  console.log("[024-motor] tipos_atendimento: seeds inseridos.");

  // ══════════════════════════════════════════════════════════════════════════════
  // SEEDS — REGRAS DE ESCALA
  // Codificam as regras implícitas do motor atual.
  // ══════════════════════════════════════════════════════════════════════════════
  const regrasSeed = [
    { codigo: 're_diurno_12x36',  nome: 'Diurno Todos os Dias → 12x36', ta: 'diurno_todos_dias', te: '12x36',  turnos: ['diurno_12h'],              min: 2, max: 4, cob: true,  prio: 10 },
    { codigo: 're_noturno_12x36', nome: 'Noturno Todos os Dias → 12x36', ta: 'noturno_todos_dias',te: '12x36', turnos: ['noturno_12h'],             min: 2, max: 4, cob: true,  prio: 10 },
    { codigo: 're_24h_24x24',     nome: '24 Horas → 24x24',             ta: '24_horas',          te: '24x24', turnos: ['integral_24h'],            min: 2, max: 6, cob: true,  prio: 10 },
    { codigo: 're_24h_12x36',     nome: '24 Horas → 12x36 combinado',   ta: '24_horas',          te: '12x36', turnos: ['diurno_12h','noturno_12h'],min: 4, max: 8, cob: true,  prio: 20 },
    { codigo: 're_segsx_fixo',    nome: 'Seg-Sex → Fixo',               ta: 'seg_sex',           te: 'fixo',  turnos: ['diurno_12h'],              min: 1, max: 2, cob: true,  prio: 10 },
    { codigo: 're_fds',           nome: 'Fins de Semana → Rotativo',    ta: 'fins_semana',        te: 'rotativo',turnos:['diurno_12h','noturno_12h'],min:1, max: 4, cob: false, prio: 10 },
    { codigo: 're_12x36d',        nome: '12x36 Diurno → 12x36',         ta: '12x36_diurno',      te: '12x36', turnos: ['diurno_12h'],              min: 2, max: 4, cob: true,  prio: 10 },
    { codigo: 're_12x36n',        nome: '12x36 Noturno → 12x36',        ta: '12x36_noturno',     te: '12x36', turnos: ['noturno_12h'],             min: 2, max: 4, cob: true,  prio: 10 },
    { codigo: 're_avulso',        nome: 'Avulso → Personalizado',       ta: 'avulsos',           te: 'personalizado',turnos:['diurno_12h'],        min: 1, max: 2, cob: false, prio: 50 },
    { codigo: 're_personalizado', nome: 'Personalizado → Personalizado', ta: 'personalizado',     te: 'personalizado',turnos:[],                   min: 1, max: 99,cob: false, prio: 50 },
  ];

  // Lookup rápido por codigo de tipo_atendimento
  const taMap = {};
  const teMap = {};
  try {
    const allTA = app.findRecordsByFilter("tipos_atendimento", "id != ''", "ordem", 500, 0);
    allTA.forEach(r => { taMap[r.getString("codigo")] = r.id; });
    const allTE = app.findRecordsByFilter("tipos_escala", "id != ''", "ordem", 500, 0);
    allTE.forEach(r => { teMap[r.getString("codigo")] = r.id; });
  } catch (e) { console.warn("[024-motor] lookup TA/TE:", e.message); }

  for (const s of regrasSeed) {
    try {
      const turnosRelIds = (s.turnos || []).map(cod => turnoIds[cod]).filter(Boolean);
      const r = new Record(colRE);
      r.set("nome", s.nome); r.set("codigo", s.codigo); r.set("descricao", s.nome);
      r.set("ativo", true); r.set("ordem", s.prio); r.set("cor", "#6B7280"); r.set("icone", "Rule");
      r.set("tipo_atendimento_id", taMap[s.ta] || "");
      r.set("tipo_escala_id", teMap[s.te] || "");
      r.set("turnos_ids", turnosRelIds);
      r.set("dias_semana", []);
      r.set("min_profissionais", s.min); r.set("max_profissionais", s.max);
      r.set("cobertura_obrigatoria", s.cob); r.set("prioridade", s.prio);
      r.set("versao", "1.0"); r.set("vigencia_inicio", ""); r.set("vigencia_fim", "");
      r.set("observacoes", "");
      app.save(r);
    } catch (e) { console.error(`[024-motor] seed regra '${s.codigo}':`, e.message); }
  }
  console.log("[024-motor] regras_escala: seeds inseridos.");
  console.log("[024-motor] Migration 024 concluída com sucesso.");

}, (app) => {
  // Rollback
  for (const col of ["regras_escala", "tipos_atendimento", "tipos_escala", "turnos"]) {
    try { const c = app.findCollectionByNameOrId(col); app.delete(c); } catch (_) {}
  }
  console.log("[024-motor] Rollback concluído.");
});
