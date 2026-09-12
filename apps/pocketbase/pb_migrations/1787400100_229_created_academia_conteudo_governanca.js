/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════
// Migration 229 — Academia: assets audiovisuais e governança de conteúdo
// ═══════════════════════════════════════════════════════════════════════════
//
// ACADEMIA-001 (2026-08-21). Complemento da migration 228 — enquanto aquela
// cobre o CONSUMO (progresso do aluno), esta cobre a ADMINISTRAÇÃO do
// conteúdo, que precisa mudar em tempo de execução sem exigir deploy:
//
//   • academia_assets          — vídeo/material: metadados + arquivo em storage
//   • academia_conteudo_status — ciclo de vida e revisão por conteúdo do catálogo
//
// POR QUE O VÍDEO NÃO VAI PARA O BANCO COMO BINÁRIO: o requisito explícito é
// "banco = metadados, storage = arquivo, academia = player". O campo `file`
// do PocketBase já É storage em disco (`pb_data/storage`), servido por URL
// própria — o registro guarda só a referência, thumbnail, duração e versão.
// Um vídeo hospedado fora (URL externa) também é suportado por `url_externa`,
// para quando a empresa preferir CDN/YouTube não listado: nesse caso o campo
// `arquivo` fica vazio e o player usa a URL. Nenhum dos dois caminhos coloca
// binário em coluna de banco.
//
// POR QUE STATUS DE CONTEÚDO É TABELA, SE O CATÁLOGO É CÓDIGO: o texto da
// aula é versionado em git (ADR-ACAD-001), mas PUBLICAR, DESPUBLICAR,
// ARQUIVAR e MARCAR COMO DESATUALIZADO são decisões operacionais do
// administrador do treinamento — precisam valer imediatamente, sem release.
// Esta collection guarda apenas o ESTADO de cada `conteudo_id` do catálogo
// (override), nunca o conteúdo em si. Ausência de linha = estado padrão
// declarado no próprio catálogo. É o mesmo princípio de configuração
// dinâmica sobre estrutura estática já usado pelo Configuration Engine.
//
// RASTREABILIDADE FUNCIONALIDADE → CONTEÚDO (detecção de desatualizado):
// `features_afetadas` guarda os Feature IDs estáveis que a aula ensina
// (ex.: ["financeiro.competencias"]). Quando uma funcionalidade muda, o
// administrador marca a feature e o sistema lista os conteúdos relacionados
// para revisão — a rastreabilidade exigida existe sem automação sofisticada.
migrate((app) => {
  const REGRA_AUTENTICADO = "@request.auth.id != ''";
  const REGRA_ADMIN       = "@request.auth.id != '' && @request.auth.role = 'admin'";

  const campoId = (id) => ({
    autogeneratePattern: '[a-z0-9]{15}', hidden: false, id, max: 15, min: 15,
    name: 'id', pattern: '^[a-z0-9]+$', presentable: false, primaryKey: true,
    required: true, system: true, type: 'text',
  });
  const txt = (id, name, opts = {}) => ({ hidden: false, id, name, type: 'text', required: !!opts.required, presentable: !!opts.presentable, system: false, autogeneratePattern: '', max: opts.max || 0, min: 0, pattern: '' });
  const num = (id, name, opts = {}) => ({ hidden: false, id, name, type: 'number', required: false, presentable: false, system: false, max: opts.max ?? null, min: opts.min ?? null, onlyInt: !!opts.onlyInt });
  const sel = (id, name, values, required = true) => ({ hidden: false, id, name, type: 'select', required, presentable: false, system: false, maxSelect: 1, values });
  const dt  = (id, name) => ({ hidden: false, id, name, type: 'date', required: false, presentable: false, system: false, max: '', min: '' });
  const jsn = (id, name) => ({ hidden: false, id, name, type: 'json', required: false, presentable: false, system: false, maxSize: 2000000 });
  const bool= (id, name) => ({ hidden: false, id, name, type: 'bool', required: false, presentable: false, system: false });
  const auto = (pref) => ([
    { hidden: false, id: `autodate_${pref}_c`, name: 'created', type: 'autodate', onCreate: true, onUpdate: false, presentable: false, system: false },
    { hidden: false, id: `autodate_${pref}_u`, name: 'updated', type: 'autodate', onCreate: true, onUpdate: true,  presentable: false, system: false },
  ]);

  // ── 1) academia_assets ────────────────────────────────────────────────────
  // Leitura: qualquer autenticado (o aluno precisa assistir). Escrita: admin
  // (quem produz/publica o material institucional).
  const assets = new Collection({
    name: 'academia_assets', type: 'base', system: false, id: 'pbc_acad_assets',
    listRule: REGRA_AUTENTICADO, viewRule: REGRA_AUTENTICADO,
    createRule: REGRA_ADMIN, updateRule: REGRA_ADMIN, deleteRule: REGRA_ADMIN,
    indexes: [
      'CREATE UNIQUE INDEX `idx_acad_asset_codigo_versao` ON `academia_assets` (`codigo`,`versao`)',
      'CREATE INDEX `idx_acad_asset_conteudo` ON `academia_assets` (`conteudo_id`)',
      'CREATE INDEX `idx_acad_asset_status` ON `academia_assets` (`status`)',
    ],
    fields: [
      campoId('text_acad_asset_id'),
      // `codigo` é o ID estável do vídeo/material no catálogo (ex.: "VIDEO-FIN-003").
      txt('text_acad_asset_codigo', 'codigo', { required: true, presentable: true, max: 60 }),
      txt('text_acad_asset_titulo', 'titulo', { required: true, presentable: true, max: 200 }),
      txt('text_acad_asset_descricao', 'descricao', { max: 1000 }),
      sel('sel_acad_asset_tipo', 'tipo', ['video', 'material', 'screenshot', 'audio']),
      // Aula/curso a que pertence (ID estável do catálogo em código).
      txt('text_acad_asset_conteudo', 'conteudo_id', { max: 80 }),
      // Arquivo em storage (nunca binário em coluna comum) OU URL externa.
      { hidden: false, id: 'file_acad_asset_arquivo', name: 'arquivo', type: 'file', required: false, presentable: false, system: false, maxSelect: 1, maxSize: 524288000, mimeTypes: [], protected: false, thumbs: [] },
      { hidden: false, id: 'file_acad_asset_thumb', name: 'thumbnail', type: 'file', required: false, presentable: false, system: false, maxSelect: 1, maxSize: 5242880, mimeTypes: ['image/png', 'image/jpeg', 'image/webp'], protected: false, thumbs: ['320x180'] },
      txt('text_acad_asset_url', 'url_externa', { max: 500 }),
      num('num_acad_asset_duracao', 'duracao_segundos', { min: 0, onlyInt: true }),
      num('num_acad_asset_tamanho', 'tamanho_bytes', { min: 0, onlyInt: true }),
      num('num_acad_asset_versao', 'versao', { min: 1, onlyInt: true }),
      // READY_FOR_RECORDING: roteiro pronto, gravação ainda não produzida —
      // estado real e honesto enquanto a produção audiovisual não acontece.
      sel('sel_acad_asset_status', 'status', ['ready_for_recording', 'em_producao', 'publicado', 'arquivado']),
      txt('text_acad_asset_por', 'publicado_por', { max: 120 }),
      dt('date_acad_asset_publicado', 'publicado_em'),
      ...auto('acad_asset'),
    ],
  });
  app.save(assets);

  // ── 2) academia_conteudo_status ───────────────────────────────────────────
  const status = new Collection({
    name: 'academia_conteudo_status', type: 'base', system: false, id: 'pbc_acad_cont_status',
    listRule: REGRA_AUTENTICADO, viewRule: REGRA_AUTENTICADO,
    createRule: REGRA_ADMIN, updateRule: REGRA_ADMIN, deleteRule: REGRA_ADMIN,
    indexes: [
      'CREATE UNIQUE INDEX `idx_acad_status_conteudo` ON `academia_conteudo_status` (`conteudo_id`)',
      'CREATE INDEX `idx_acad_status_estado` ON `academia_conteudo_status` (`status`)',
      'CREATE INDEX `idx_acad_status_revisao` ON `academia_conteudo_status` (`revisao_necessaria`)',
    ],
    fields: [
      campoId('text_acad_cs_id'),
      txt('text_acad_cs_conteudo', 'conteudo_id', { required: true, presentable: true, max: 80 }),
      sel('sel_acad_cs_tipo', 'tipo_conteudo', ['trilha', 'curso', 'aula', 'avaliacao', 'exercicio', 'video']),
      sel('sel_acad_cs_status', 'status', ['draft', 'review', 'published', 'outdated', 'archived']),
      bool('bool_acad_cs_revisao', 'revisao_necessaria'),
      txt('text_acad_cs_motivo', 'motivo_revisao', { max: 1000 }),
      // Feature IDs estáveis que este conteúdo ensina — base da detecção de
      // conteúdo desatualizado quando a funcionalidade muda.
      jsn('json_acad_cs_features', 'features_afetadas'),
      txt('text_acad_cs_versao', 'versao_conteudo', { max: 40 }),
      txt('text_acad_cs_por', 'atualizado_por', { max: 120 }),
      dt('date_acad_cs_revisado', 'revisado_em'),
      ...auto('acad_cs'),
    ],
  });
  app.save(status);

  console.log('[229] Academia: academia_assets (storage + metadados, nunca binário em coluna) e academia_conteudo_status (ciclo de vida/revisão por conteúdo) criadas.');
}, (app) => {
  ['academia_conteudo_status', 'academia_assets'].forEach((nome) => {
    try { app.delete(app.findCollectionByNameOrId(nome)); } catch (e) { /* idempotente */ }
  });
});
