/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════
// Migration 228 — Academia Institucional: progresso, avaliações e certificação
// ═══════════════════════════════════════════════════════════════════════════
//
// ACADEMIA-001 (2026-08-21). Fundação de dados do Módulo Institucional de
// Treinamento ("Academia Salutis Care OS").
//
// DECISÃO ARQUITETURAL (ADR-ACAD-001, ver docs/academia/ARQUITETURA.md): o CATÁLOGO de conteúdo (trilhas, cursos, módulos, aulas,
// exercícios, avaliações) vive em CÓDIGO (`apps/web/src/lib/academy/catalog/`),
// mesma família de `lib/menuConfig.js` e `lib/helpContent.js` — conteúdo
// estrutural, versionado em git, revisável em PR, com IDs estáveis. Só o que
// é POR USUÁRIO e não pode viver em código entra em collection:
//
//   • matrícula do usuário numa trilha        → academia_matriculas
//   • progresso por aula                      → academia_progresso
//   • tentativas de avaliação (nota/respostas)→ academia_avaliacao_tentativas
//   • certificados emitidos                   → academia_certificados
//
// Governança de conteúdo (status/publicação/revisão) e assets de vídeo ficam
// na migration 229 — separadas porque são domínio de ADMINISTRAÇÃO do
// conteúdo, não de consumo pelo aluno.
//
// ISOLAMENTO POR USUÁRIO (requisito de segurança): todas as 4 collections
// abaixo aplicam a MESMA regra de leitura — o usuário só enxerga os próprios
// registros; `admin` enxerga todos (necessário para o painel de progresso da
// equipe e para a emissão/auditoria de certificados). Escrita: sempre o
// próprio usuário (o app grava com `usuario_id` = usuário autenticado);
// exclusão restrita a `admin`, para que histórico de aprendizagem não seja
// apagado por engano — mesmo princípio já usado em `historico_pagamentos`.
//
// Nenhuma collection existente é alterada por esta migration.
migrate((app) => {
  const REGRA_DONO_OU_ADMIN = "@request.auth.id != '' && (usuario_id = @request.auth.id || @request.auth.role = 'admin')";
  const REGRA_DONO          = "@request.auth.id != '' && usuario_id = @request.auth.id";
  const REGRA_ADMIN         = "@request.auth.id != '' && @request.auth.role = 'admin'";

  const campoId = (id) => ({
    autogeneratePattern: '[a-z0-9]{15}', hidden: false, id, max: 15, min: 15,
    name: 'id', pattern: '^[a-z0-9]+$', presentable: false, primaryKey: true,
    required: true, system: true, type: 'text',
  });
  const txt  = (id, name, opts = {}) => ({ hidden: false, id, name, type: 'text', required: !!opts.required, presentable: !!opts.presentable, system: false, autogeneratePattern: '', max: opts.max || 0, min: 0, pattern: '' });
  const num  = (id, name, opts = {}) => ({ hidden: false, id, name, type: 'number', required: !!opts.required, presentable: false, system: false, max: opts.max ?? null, min: opts.min ?? null, onlyInt: !!opts.onlyInt });
  const sel  = (id, name, values, required = true) => ({ hidden: false, id, name, type: 'select', required, presentable: false, system: false, maxSelect: 1, values });
  const dt   = (id, name) => ({ hidden: false, id, name, type: 'date', required: false, presentable: false, system: false, max: '', min: '' });
  const jsn  = (id, name) => ({ hidden: false, id, name, type: 'json', required: false, presentable: false, system: false, maxSize: 2000000 });
  const bool = (id, name) => ({ hidden: false, id, name, type: 'bool', required: false, presentable: false, system: false });
  const auto = (pref) => ([
    { hidden: false, id: `autodate_${pref}_c`, name: 'created', type: 'autodate', onCreate: true,  onUpdate: false, presentable: false, system: false },
    { hidden: false, id: `autodate_${pref}_u`, name: 'updated', type: 'autodate', onCreate: true,  onUpdate: true,  presentable: false, system: false },
  ]);
  // Relation para `users` — resolvida pelo id real da collection de auth.
  const usersId = app.findCollectionByNameOrId('users').id;
  const relUsuario = (id) => ({
    hidden: false, id, name: 'usuario_id', type: 'relation', required: true,
    presentable: false, system: false, collectionId: usersId,
    cascadeDelete: false, maxSelect: 1, minSelect: 0,
  });

  // ── 1) academia_matriculas ────────────────────────────────────────────────
  // Uma linha por (usuário, trilha). A matrícula é o vínculo formal do
  // colaborador com uma trilha — é ela que aparece em "Minha Trilha" e que a
  // certificação consulta. `trilha_id` é o ID ESTÁVEL do catálogo em código
  // (ex.: "trilha.comercial"), não uma relation: o catálogo não é tabela.
  const matriculas = new Collection({
    name: 'academia_matriculas', type: 'base', system: false, id: 'pbc_acad_matriculas',
    listRule: REGRA_DONO_OU_ADMIN, viewRule: REGRA_DONO_OU_ADMIN,
    createRule: REGRA_DONO, updateRule: REGRA_DONO, deleteRule: REGRA_ADMIN,
    indexes: [
      'CREATE UNIQUE INDEX `idx_acad_matricula_unica` ON `academia_matriculas` (`usuario_id`,`trilha_id`)',
      'CREATE INDEX `idx_acad_matricula_status` ON `academia_matriculas` (`status`)',
    ],
    fields: [
      campoId('text_acad_mat_id'),
      relUsuario('rel_acad_mat_usuario'),
      txt('text_acad_mat_trilha', 'trilha_id', { required: true, presentable: true }),
      sel('sel_acad_mat_status', 'status', ['inscrito', 'em_andamento', 'concluida', 'abandonada']),
      sel('sel_acad_mat_origem', 'origem', ['auto_perfil', 'manual', 'admin'], false),
      dt('date_acad_mat_inicio', 'iniciada_em'),
      dt('date_acad_mat_conclusao', 'concluida_em'),
      txt('text_acad_mat_versao', 'versao_catalogo', { max: 40 }),
      ...auto('acad_mat'),
    ],
  });
  app.save(matriculas);

  // ── 2) academia_progresso ─────────────────────────────────────────────────
  // Uma linha por (usuário, conteúdo). `conteudo_id` é o ID estável da AULA
  // (ex.: "aula.onb.navegacao"); `tipo` distingue aula/exercício para permitir
  // que o exercício obrigatório seja exigido na certificação sem criar uma
  // segunda tabela. Progresso sobrevive a refresh e a troca de dispositivo
  // porque vive aqui, nunca em localStorage.
  const progresso = new Collection({
    name: 'academia_progresso', type: 'base', system: false, id: 'pbc_acad_progresso',
    listRule: REGRA_DONO_OU_ADMIN, viewRule: REGRA_DONO_OU_ADMIN,
    createRule: REGRA_DONO, updateRule: REGRA_DONO, deleteRule: REGRA_ADMIN,
    indexes: [
      'CREATE UNIQUE INDEX `idx_acad_prog_unico` ON `academia_progresso` (`usuario_id`,`conteudo_id`)',
      'CREATE INDEX `idx_acad_prog_curso` ON `academia_progresso` (`curso_id`)',
      'CREATE INDEX `idx_acad_prog_status` ON `academia_progresso` (`status`)',
    ],
    fields: [
      campoId('text_acad_prog_id'),
      relUsuario('rel_acad_prog_usuario'),
      txt('text_acad_prog_conteudo', 'conteudo_id', { required: true, presentable: true }),
      sel('sel_acad_prog_tipo', 'tipo', ['aula', 'exercicio', 'video', 'material']),
      txt('text_acad_prog_curso', 'curso_id', { max: 80 }),
      txt('text_acad_prog_trilha', 'trilha_id', { max: 80 }),
      sel('sel_acad_prog_status', 'status', ['nao_iniciado', 'em_andamento', 'concluido']),
      num('num_acad_prog_pct', 'percentual', { min: 0, max: 100, onlyInt: true }),
      num('num_acad_prog_seg', 'segundos_video', { min: 0, onlyInt: true }),
      dt('date_acad_prog_visita', 'ultima_visita_em'),
      dt('date_acad_prog_conclusao', 'concluido_em'),
      txt('text_acad_prog_versao', 'versao_conteudo', { max: 40 }),
      ...auto('acad_prog'),
    ],
  });
  app.save(progresso);

  // ── 3) academia_avaliacao_tentativas ──────────────────────────────────────
  // Histórico IMUTÁVEL de tentativas (nunca sobrescreve a anterior: cada
  // tentativa é uma linha nova, mesmo princípio de `historico_pagamentos` e
  // dos snapshots de Competência). `respostas` guarda o gabarito respondido
  // para auditoria da avaliação; `nota` e `aprovado` são o resultado já
  // calculado pelo assessmentEngine (fonte única da regra de correção).
  const tentativas = new Collection({
    name: 'academia_avaliacao_tentativas', type: 'base', system: false, id: 'pbc_acad_tentativas',
    listRule: REGRA_DONO_OU_ADMIN, viewRule: REGRA_DONO_OU_ADMIN,
    createRule: REGRA_DONO, updateRule: REGRA_ADMIN, deleteRule: REGRA_ADMIN,
    indexes: [
      'CREATE UNIQUE INDEX `idx_acad_tent_unica` ON `academia_avaliacao_tentativas` (`usuario_id`,`avaliacao_id`,`tentativa`)',
      'CREATE INDEX `idx_acad_tent_aprovado` ON `academia_avaliacao_tentativas` (`aprovado`)',
    ],
    fields: [
      campoId('text_acad_tent_id'),
      relUsuario('rel_acad_tent_usuario'),
      txt('text_acad_tent_avaliacao', 'avaliacao_id', { required: true, presentable: true }),
      txt('text_acad_tent_trilha', 'trilha_id', { max: 80 }),
      num('num_acad_tent_numero', 'tentativa', { min: 1, onlyInt: true, required: true }),
      num('num_acad_tent_nota', 'nota', { min: 0, max: 100 }),
      num('num_acad_tent_acertos', 'acertos', { min: 0, onlyInt: true }),
      num('num_acad_tent_total', 'total_questoes', { min: 0, onlyInt: true }),
      bool('bool_acad_tent_aprovado', 'aprovado'),
      jsn('json_acad_tent_respostas', 'respostas'),
      txt('text_acad_tent_versao', 'versao_avaliacao', { max: 40 }),
      dt('date_acad_tent_realizada', 'realizada_em'),
      ...auto('acad_tent'),
    ],
  });
  app.save(tentativas);

  // ── 4) academia_certificados ──────────────────────────────────────────────
  // Emitido apenas quando o certificationEngine confirma elegibilidade
  // (trilha concluída + avaliação aprovada + exercícios obrigatórios).
  // `codigo` é o identificador público do certificado (verificável);
  // `versao_catalogo` registra a versão do conteúdo estudado — sem isso não é
  // possível auditar, dois anos depois, O QUE foi certificado.
  const certificados = new Collection({
    name: 'academia_certificados', type: 'base', system: false, id: 'pbc_acad_certificados',
    listRule: REGRA_DONO_OU_ADMIN, viewRule: REGRA_DONO_OU_ADMIN,
    createRule: REGRA_DONO, updateRule: REGRA_ADMIN, deleteRule: REGRA_ADMIN,
    indexes: [
      'CREATE UNIQUE INDEX `idx_acad_cert_codigo` ON `academia_certificados` (`codigo`)',
      'CREATE UNIQUE INDEX `idx_acad_cert_vigente` ON `academia_certificados` (`usuario_id`,`trilha_id`,`versao_catalogo`)',
    ],
    fields: [
      campoId('text_acad_cert_id'),
      relUsuario('rel_acad_cert_usuario'),
      txt('text_acad_cert_codigo', 'codigo', { required: true, presentable: true, max: 60 }),
      txt('text_acad_cert_trilha', 'trilha_id', { required: true, max: 80 }),
      txt('text_acad_cert_trilha_titulo', 'trilha_titulo', { max: 160 }),
      txt('text_acad_cert_usuario_nome', 'usuario_nome', { max: 160 }),
      txt('text_acad_cert_perfil', 'perfil', { max: 40 }),
      num('num_acad_cert_nota', 'nota_final', { min: 0, max: 100 }),
      sel('sel_acad_cert_status', 'status', ['vigente', 'revogado', 'expirado']),
      txt('text_acad_cert_versao', 'versao_catalogo', { required: true, max: 40 }),
      dt('date_acad_cert_emitido', 'emitido_em'),
      dt('date_acad_cert_valido_ate', 'valido_ate'),
      jsn('json_acad_cert_evidencias', 'evidencias'),
      ...auto('acad_cert'),
    ],
  });
  app.save(certificados);

  console.log('[228] Academia: academia_matriculas, academia_progresso, academia_avaliacao_tentativas, academia_certificados criadas (isolamento por usuário; admin enxerga tudo).');
}, (app) => {
  ['academia_certificados', 'academia_avaliacao_tentativas', 'academia_progresso', 'academia_matriculas']
    .forEach((nome) => {
      try { app.delete(app.findCollectionByNameOrId(nome)); } catch (e) { /* idempotente */ }
    });
});
