/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-006 §6.2 — Catálogo de Modelos de Objetivo do Atendimento (Fase 2,
// Proposta Comercial). Uma ÚNICA collection nova (decisão do PO, checkpoint
// de migrations): cada linha é UMA VERSÃO de um objetivo. Versionamento por
// linhagem (codigo + versao, self-relation `modelo_origem_id`) — o MESMO
// padrão já usado e aprovado em `estudos_comerciais_simulacoes` (migration
// 106, "Cenário Comercial": versao + data_versao + motivo_versao +
// cenario_origem_id). Reaproveitar esse padrão evita uma segunda collection
// de histórico (ao contrário de `sdp_templates`/`sdp_template_versoes`, que
// é o padrão de UM registro mutável + collection de histórico separada):
// aqui, "alterações de redação exigem nova versão" (SDP-PO-005 REV01 §7) é
// satisfeito criando uma NOVA LINHA (nova versão), nunca sobrescrevendo a
// antiga — a versão anterior nunca é apagada fisicamente (SDP-PO-006 §5.2),
// só deixa de estar `publicado`.
//
// `codigo` é ESTÁVEL por FAMÍLIA de objetivo (ex.: "SUPERVISAO_ROTINA") e se
// repete entre versões da mesma família — por isso o índice único é
// (`codigo`,`versao`), não `codigo` sozinho.
//
// REVISÃO (checkpoint 1, ajustes obrigatórios do PO — 2026-08-10):
// 1. `tipo_conteudo` (texto_publicado | complemento_estruturado) — campo
//    EXPLÍCITO que substitui qualquer inferência oculta a partir de
//    `codigo`. Os 8 objetivos padronizados usam `texto_publicado`;
//    `OUTRO_ESTRUTURADO` usa `complemento_estruturado`. `texto_singular`/
//    `texto_plural` passam a ser `required:false` no schema porque sua
//    obrigatoriedade é CONDICIONAL ao tipo (enforcement real em
//    `pb_hooks/objetivo-atendimento-integridade.pb.js`, fail-closed):
//    `texto_publicado` exige `texto_singular` não vazio; `complemento_estruturado`
//    exige AMBOS vazios (nada de texto fictício, espaço ou marcador —
//    o conteúdo real vem do Complemento validado no Lead, composto em tempo
//    de emissão, fora desta migration).
// 2. Variantes plurais aprovadas publicadas para os 8 objetivos padronizados
//    (marcador `{{pacientes}}`, motor de interpolação fica para fase
//    posterior — não iniciado aqui). `OUTRO_ESTRUTURADO` não tem plural
//    fixo por desenho (o Complemento do Lead é que se adequa à quantidade
//    de pacientes).
migrate((app) => {
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "modelos_objetivo_atendimento",
    "type": "base",
    "system": false,
    "id": "pbc_modelos_objetivo",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_modobj_codigo_versao` ON `modelos_objetivo_atendimento` (`codigo`,`versao`)",
      "CREATE INDEX `idx_modobj_status` ON `modelos_objetivo_atendimento` (`status`)",
      "CREATE INDEX `idx_modobj_codigo` ON `modelos_objetivo_atendimento` (`codigo`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_modobj_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      // Identidade estável da FAMÍLIA de objetivo (SDP-PO-006 §6.2).
      { "hidden": false, "id": "text_modobj_codigo", "name": "codigo", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_modobj_titulo", "name": "titulo", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },

      // Textos-base publicados (SDP-PO-005 REV01 §4/§5). `required:false` no
      // SCHEMA porque a obrigatoriedade é CONDICIONAL a `tipo_conteudo` —
      // ver comentário de cabeçalho e `pb_hooks/objetivo-atendimento-integridade.pb.js`
      // (enforcement real, fail-closed). Os 8 modelos `texto_publicado` têm
      // singular+plural aprovados (seed abaixo); `OUTRO_ESTRUTURADO`
      // (`complemento_estruturado`) fica com ambos vazios de propósito.
      { "hidden": false, "id": "text_modobj_singular", "name": "texto_singular", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_modobj_plural", "name": "texto_plural", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },

      // Tipo de conteúdo — EXPLÍCITO (checkpoint 1 do PO: "não usar... regra
      // oculta baseada apenas no código"). Determina se `texto_singular`/
      // `texto_plural` são a fonte do conteúdo (`texto_publicado`) ou se o
      // conteúdo real vem do Complemento do Lead (`complemento_estruturado`).
      { "hidden": false, "id": "select_modobj_tipo_conteudo", "name": "tipo_conteudo", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["texto_publicado", "complemento_estruturado"] },

      // Estados funcionais exatos do SDP-PO-006 §6.2 (vocabulário PRÓPRIO
      // desta collection — distinto de `sdp_templates.estado`, que usa
      // "arquivado"; aqui o termo aprovado é "inativo"). Enforcement de
      // "só 1 versão `publicado` por família" (combo mostra só a vigente) é
      // feito por `pb_hooks/objetivo-atendimento-integridade.pb.js`.
      { "hidden": false, "id": "select_modobj_status", "name": "status", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["rascunho", "publicado", "inativo"] },

      { "hidden": false, "id": "num_modobj_versao", "name": "versao", "type": "number", "required": true, "presentable": true, "system": false, "max": null, "min": 1, "onlyInt": true },
      { "hidden": false, "id": "num_modobj_ordem", "name": "ordem", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": 0, "onlyInt": true },

      // Aplicação por modalidade (SDP-PO-006 §6.2: "Simplificada, Completa
      // ou em ambas") — dois booleans em vez de select múltiplo: mais simples
      // de indexar/filtrar e suficiente para 2 modalidades fixas.
      { "hidden": false, "id": "bool_modobj_aplic_simpl", "name": "aplicavel_simplificada", "type": "bool", "required": false, "presentable": false, "system": false },
      { "hidden": false, "id": "bool_modobj_aplic_compl", "name": "aplicavel_completa", "type": "bool", "required": false, "presentable": false, "system": false },

      // `modelo_origem_id` (self-relation) NÃO entra aqui — ver comentário
      // logo após `app.save(collection)` abaixo: uma relation não pode
      // apontar para o `collectionId` da própria collection ainda sendo
      // criada nesta mesma chamada (o `id` só é reconhecido pelo app depois
      // do primeiro `save`). Mesmo padrão de linhagem de
      // `estudos_comerciais_simulacoes` (migration 106), aplicado em duas
      // etapas por ser criação nova (lá, a collection já existia).
      { "hidden": false, "id": "text_modobj_motivo_versao", "name": "motivo_versao", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 500, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_modobj_data_versao", "name": "data_versao", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },

      // Autoria/auditoria (SDP-PO-006 §6.2: "autoria e datas de criação,
      // publicação e alteração").
      { "hidden": false, "id": "text_modobj_criado_por", "name": "criado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_modobj_publicado_por", "name": "publicado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_modobj_publicado_em", "name": "publicado_em", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "text_modobj_atualizado_por", "name": "atualizado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },

      { "hidden": false, "id": "autodate_modobj_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_modobj_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });

  try { app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("[183] modelos_objetivo_atendimento já existe"); return; } throw e; }

  // Self-relation de linhagem (`modelo_origem_id`) adicionada SÓ APÓS o save
  // inicial — precisa do `collection.id` já reconhecido pelo app (idêntico
  // ao padrão de `estudos_comerciais_simulacoes`/migration 106, adaptado
  // para criação nova em vez de expansão de collection existente).
  if (!collection.fields.getByName("modelo_origem_id")) {
    collection.fields.add(new Field({
      "hidden": false, "id": "rel_modobj_origem", "name": "modelo_origem_id", "type": "relation",
      "required": false, "presentable": false, "system": false, "cascadeDelete": false,
      "collectionId": collection.id, "maxSelect": 1, "minSelect": 0, "displayFields": [],
    }));
    app.save(collection);
  }

  // ── Seeds — catálogo inicial oficial (SDP-PO-005 REV01 §4, SDP-PO-006 §6.2) ──
  // Textos reproduzidos EXATAMENTE como aprovados — nenhuma paráfrase.
  // Variantes plurais aprovadas no checkpoint 1 (2026-08-10), marcador
  // `{{pacientes}}`.
  const seeds = [
    { codigo: 'SUPERVISAO_ROTINA', titulo: 'Supervisão e apoio à rotina', ordem: 1, tipo_conteudo: 'texto_publicado',
      texto_singular: '{{paciente}} necessita de supervisão ao longo do dia, apoio nas atividades da rotina, auxílio em deslocamentos seguros, organização dos horários de medicação e companhia. A família busca continuidade, tranquilidade e comunicação próxima durante o atendimento.',
      texto_plural: '{{pacientes}} necessitam de supervisão ao longo do dia, apoio nas atividades da rotina, auxílio em deslocamentos seguros, organização dos horários de medicação e companhia. A família busca continuidade, tranquilidade e comunicação próxima durante o atendimento.' },
    { codigo: 'COMPANHIA_SEGURANCA', titulo: 'Companhia e segurança', ordem: 2, tipo_conteudo: 'texto_publicado',
      texto_singular: '{{paciente}} necessita de companhia, supervisão preventiva e apoio para realizar sua rotina com mais segurança e tranquilidade. A família busca presença atenta, estímulo à autonomia e comunicação próxima durante o atendimento.',
      texto_plural: '{{pacientes}} necessitam de companhia, supervisão preventiva e apoio para realizar suas rotinas com mais segurança e tranquilidade. A família busca presença atenta, estímulo à autonomia e comunicação próxima durante o atendimento.' },
    { codigo: 'MOBILIDADE_REDUZIDA', titulo: 'Apoio à mobilidade reduzida', ordem: 3, tipo_conteudo: 'texto_publicado',
      texto_singular: '{{paciente}} necessita de auxílio nos deslocamentos, transferências e atividades da rotina, com atenção à prevenção de quedas e ao conforto. A família busca um atendimento seguro, contínuo e adequado às limitações de mobilidade apresentadas.',
      texto_plural: '{{pacientes}} necessitam de auxílio nos deslocamentos, transferências e atividades da rotina, com atenção à prevenção de quedas e ao conforto. A família busca um atendimento seguro, contínuo e adequado às limitações de mobilidade apresentadas.' },
    { codigo: 'PESSOA_ACAMADA', titulo: 'Assistência à pessoa acamada', ordem: 4, tipo_conteudo: 'texto_publicado',
      texto_singular: '{{paciente}} necessita de apoio contínuo nas atividades diárias, higiene, conforto, posicionamento e alimentação, conforme as orientações assistenciais aplicáveis. A família busca segurança, regularidade dos cuidados e acompanhamento próximo da rotina.',
      texto_plural: '{{pacientes}} necessitam de apoio contínuo nas atividades diárias, higiene, conforto, posicionamento e alimentação, conforme as orientações assistenciais aplicáveis. A família busca segurança, regularidade dos cuidados e acompanhamento próximo das rotinas.' },
    { codigo: 'DECLINIO_COGNITIVO', titulo: 'Apoio em Alzheimer ou declínio cognitivo', ordem: 5, tipo_conteudo: 'texto_publicado',
      texto_singular: '{{paciente}} necessita de supervisão contínua, rotina organizada, apoio nas atividades diárias e acompanhamento atento às alterações cognitivas e comportamentais. A família busca segurança, acolhimento e comunicação próxima durante o atendimento.',
      texto_plural: '{{pacientes}} necessitam de supervisão contínua, rotinas organizadas, apoio nas atividades diárias e acompanhamento atento às alterações cognitivas e comportamentais. A família busca segurança, acolhimento e comunicação próxima durante o atendimento.' },
    { codigo: 'POS_OPERATORIO', titulo: 'Recuperação e pós-operatório', ordem: 6, tipo_conteudo: 'texto_publicado',
      texto_singular: '{{paciente}} necessita de apoio temporário durante o período de recuperação, com auxílio nas atividades da rotina, mobilidade segura e cumprimento das orientações assistenciais. A família busca tranquilidade e acompanhamento responsável até a retomada da autonomia.',
      texto_plural: '{{pacientes}} necessitam de apoio temporário durante seus períodos de recuperação, com auxílio nas atividades da rotina, mobilidade segura e cumprimento das orientações assistenciais. A família busca tranquilidade e acompanhamento responsável até que recuperem sua autonomia.' },
    { codigo: 'MEDICACAO_ROTINA', titulo: 'Organização da rotina e medicação', ordem: 7, tipo_conteudo: 'texto_publicado',
      texto_singular: '{{paciente}} necessita de acompanhamento da rotina, organização dos horários de medicação conforme prescrição, apoio nas atividades diárias e observação de intercorrências. A família busca continuidade, segurança e comunicação próxima com a equipe.',
      texto_plural: '{{pacientes}} necessitam de acompanhamento das rotinas, organização dos horários de medicação conforme as prescrições, apoio nas atividades diárias e observação de intercorrências. A família busca continuidade, segurança e comunicação próxima com a equipe.' },
    { codigo: 'COBERTURA_FAMILIAR', titulo: 'Apoio à família e cobertura de cuidados', ordem: 8, tipo_conteudo: 'texto_publicado',
      texto_singular: '{{paciente}} necessita de acompanhamento durante os períodos em que a família não pode estar presente, com continuidade dos cuidados, supervisão da rotina e apoio nas atividades diárias. A família busca uma retaguarda segura, confiável e bem comunicada.',
      texto_plural: '{{pacientes}} necessitam de acompanhamento durante os períodos em que a família não pode estar presente, com continuidade dos cuidados, supervisão das rotinas e apoio nas atividades diárias. A família busca uma retaguarda segura, confiável e bem comunicada.' },
    // OUTRO_ESTRUTURADO — `complemento_estruturado`: SEM texto-base fixo e
    // SEM marcador (checkpoint 1 do PO: "não usar texto fictício, espaço,
    // marcador ou regra oculta"). texto_singular/texto_plural ficam
    // literalmente vazios; o conteúdo real (nome dos pacientes + complemento
    // validado do Lead) é composto em tempo de emissão pela aplicação —
    // fora do escopo desta migration.
    { codigo: 'OUTRO_ESTRUTURADO', titulo: 'Outro objetivo', ordem: 9, tipo_conteudo: 'complemento_estruturado',
      texto_singular: '', texto_plural: '' },
  ];

  const col = app.findCollectionByNameOrId("modelos_objetivo_atendimento");
  const agora = new Date().toISOString().slice(0, 10);
  seeds.forEach((s) => {
    try {
      app.findFirstRecordByFilter("modelos_objetivo_atendimento", `codigo = "${s.codigo}" && versao = 1`);
      // já existe — não duplica (idempotente)
    } catch (e) {
      const r = new Record(col);
      r.set("codigo", s.codigo);
      r.set("titulo", s.titulo);
      r.set("texto_singular", s.texto_singular);
      r.set("texto_plural", s.texto_plural || "");
      r.set("tipo_conteudo", s.tipo_conteudo);
      r.set("status", "publicado");
      r.set("versao", 1);
      r.set("ordem", s.ordem);
      r.set("aplicavel_simplificada", true);
      r.set("aplicavel_completa", true);
      r.set("criado_por", "seed_migration_183");
      r.set("publicado_por", "seed_migration_183");
      r.set("publicado_em", agora);
      app.save(r);
    }
  });
  console.log("[183] modelos_objetivo_atendimento: 9 modelos iniciais publicados (seed idempotente).");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_modelos_objetivo")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
});
