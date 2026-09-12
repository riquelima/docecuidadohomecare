/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════
// Migration 230 — Academia: hardening de segurança e integridade
// ═══════════════════════════════════════════════════════════════════════════
//
// ACAD-SEC (2026-08-28). Correções apuradas na AUDITORIA PÓS-IMPLEMENTAÇÃO da
// Academia, todas reproduzidas com requisições reais contra o PocketBase, não
// deduzidas do código.
//
// Por que em migration NOVA e não editando a 228/229: renomear ou reeditar
// migration já aplicada faz o PocketBase tentar reaplicá-la e falhar
// ("The model id is invalid or already exists"). Confirmado em base limpa.
// Migration nova é a única forma segura de evoluir um schema já em uso.
//
// ── ACAD-SEC-002 (ALTA) · doação de registro ──────────────────────────────
// `updateRule` era `usuario_id = @request.auth.id`. O PocketBase avalia a
// regra contra o registro ARMAZENADO — o valor NOVO de `usuario_id` não era
// restringido. Reproduzido:
//
//   A1 PATCH /academia_progresso/<próprio>  { usuario_id: A2 }  -> HTTP 200
//   A2 passa a ver o registro; A1 recebe 404.
//
// Consequência real: A1 conclui 102 aulas e transfere as linhas para A2. A2
// aparece 100% no painel da equipe e vira elegível a certificado sem ter
// aberto uma aula — sem ser notificado e sem meio de perceber. O inverso
// (sabotagem, empurrando `nao_iniciado`) vale igualmente.
//
// A correção precisa aceitar o payload REAL do app, que sempre reenvia
// `usuario_id` (ver `academiaService.progresso.salvar`). Por isso a cláusula
// é "não veio no corpo OU veio igual ao próprio" — a forma mais curta
// (`:isset = false` sozinha) bloqueia também o caminho normal e quebra a
// gravação de progresso. As três variantes foram testadas em coleção
// temporária no PB 0.38 antes de escrever esta migration.
//
// ── ACAD-SEC-003 (MÉDIA) · certificado revogado nunca reemitido ───────────
// `idx_acad_cert_vigente` era UNIQUE (usuario_id, trilha_id, versao_catalogo)
// sem filtro. Revogar um certificado (por erro administrativo, ou depois de o
// aluno realmente concluir a trilha) tornava a reemissão impossível até que
// alguém subisse `VERSAO_CATALOGO` — uma constante global, que vale para todo
// mundo. Índice único PARCIAL resolve: só há um certificado VIGENTE por
// (usuário, trilha, versão); revogados e expirados não ocupam a vaga.
//
// ── ACAD-SEC-004 (MÉDIA) · binário de vídeo público ──────────────────────
// `academia_assets.arquivo` era `protected: false`. Reproduzido: o REGISTRO
// exigia autenticação (404 para anônimo), mas o ARQUIVO não —
// `GET /api/files/academia_assets/<id>/<arquivo>.mp4` devolvia 200 para
// anônimo. Qualquer autenticado lia id + nome e montava uma URL permanente,
// pública, para conteúdo que mostra telas reais e procedimentos internos.
// `protected: true` exige token de arquivo; o serviço passa a pedi-lo
// (`academiaService.assets.urlDoAsset`). A thumbnail continua pública — é uma
// miniatura de capa, não conteúdo.
//
// ── ACAD-PERF-001 (MÉDIA) · full scan no painel da equipe ────────────────
// `EXPLAIN QUERY PLAN` sobre a consulta real de `progresso.listarDaEquipe`:
//   SCAN academia_progresso + USE TEMP B-TREE FOR ORDER BY
// É a única consulta que lê as linhas de TODOS os alunos (~102 por pessoa), e
// filtra por `trilha_id`, que não era indexado, ordenando por `updated`.
// `idx_acad_prog_curso` (curso_id) nunca é filtro em consulta alguma — é
// substituído por um índice composto que cobre filtro e ordenação.
//
// ── ACAD-DATA-001 (BAIXA) · chave obrigatória sem `max` ──────────────────
// `matriculas.trilha_id`, `progresso.conteudo_id` e `tentativas.avaliacao_id`
// são obrigatórios e não declaravam `max`, caindo no teto padrão de 5000 —
// 62× mais frouxo que as cópias informativas dos mesmos IDs, que têm max 80.
//
// Nenhuma collection fora da Academia é tocada por esta migration.
migrate((app) => {
  const REGRA_DONO_OU_ADMIN = "@request.auth.id != '' && (usuario_id = @request.auth.id || @request.auth.role = 'admin')";

  // Dono E, quando `usuario_id` vier no corpo, ele precisa continuar sendo o
  // próprio — impede transferir a posse do registro para outra conta.
  const REGRA_DONO_SEM_DOACAO =
    "@request.auth.id != '' && usuario_id = @request.auth.id"
    + " && (@request.body.usuario_id:isset = false || @request.body.usuario_id = @request.auth.id)";

  // ── ACAD-SEC-002 ────────────────────────────────────────────────────────
  ['academia_matriculas', 'academia_progresso'].forEach((nome) => {
    const col = app.findCollectionByNameOrId(nome);
    col.updateRule = REGRA_DONO_SEM_DOACAO;
    app.save(col);
  });

  // ── ACAD-SEC-003 ────────────────────────────────────────────────────────
  const certs = app.findCollectionByNameOrId('academia_certificados');
  certs.indexes = certs.indexes
    .filter((ix) => !String(ix).includes('idx_acad_cert_vigente'))
    .concat([
      'CREATE UNIQUE INDEX `idx_acad_cert_vigente` ON `academia_certificados` '
      + '(`usuario_id`,`trilha_id`,`versao_catalogo`) WHERE `status` = \'vigente\'',
    ]);
  app.save(certs);

  // ── ACAD-SEC-004 ────────────────────────────────────────────────────────
  const assets = app.findCollectionByNameOrId('academia_assets');
  const campoArquivo = assets.fields.getByName('arquivo');
  if (campoArquivo) {
    campoArquivo.protected = true;
    app.save(assets);
  }

  // ── ACAD-PERF-001 ───────────────────────────────────────────────────────
  const prog = app.findCollectionByNameOrId('academia_progresso');
  prog.indexes = prog.indexes
    .filter((ix) => !String(ix).includes('idx_acad_prog_curso'))
    .concat([
      'CREATE INDEX `idx_acad_prog_trilha` ON `academia_progresso` (`trilha_id`,`updated`)',
    ]);

  // ── ACAD-DATA-001 (parte de progresso) ─────────────────────────────────
  const campoConteudo = prog.fields.getByName('conteudo_id');
  if (campoConteudo) campoConteudo.max = 80;
  app.save(prog);

  // ── ACAD-DATA-001 (matrículas e tentativas) ────────────────────────────
  const mat = app.findCollectionByNameOrId('academia_matriculas');
  const campoTrilha = mat.fields.getByName('trilha_id');
  if (campoTrilha) { campoTrilha.max = 80; app.save(mat); }

  const tent = app.findCollectionByNameOrId('academia_avaliacao_tentativas');
  const campoAval = tent.fields.getByName('avaliacao_id');
  if (campoAval) { campoAval.max = 80; app.save(tent); }

  console.log('[230] Academia hardening: doação de registro bloqueada (SEC-002), '
    + 'reemissão após revogação liberada (SEC-003), binário de vídeo protegido (SEC-004), '
    + 'índice de trilha no progresso (PERF-001), limites de chave (DATA-001).');
}, (app) => {
  // Reversão: volta ao estado da 228/229. Não destrói dado algum.
  const REGRA_DONO = "@request.auth.id != '' && usuario_id = @request.auth.id";

  ['academia_matriculas', 'academia_progresso'].forEach((nome) => {
    const col = app.findCollectionByNameOrId(nome);
    col.updateRule = REGRA_DONO;
    app.save(col);
  });

  const certs = app.findCollectionByNameOrId('academia_certificados');
  certs.indexes = certs.indexes
    .filter((ix) => !String(ix).includes('idx_acad_cert_vigente'))
    .concat(['CREATE UNIQUE INDEX `idx_acad_cert_vigente` ON `academia_certificados` (`usuario_id`,`trilha_id`,`versao_catalogo`)']);
  app.save(certs);

  const assets = app.findCollectionByNameOrId('academia_assets');
  const campoArquivo = assets.fields.getByName('arquivo');
  if (campoArquivo) { campoArquivo.protected = false; app.save(assets); }

  const prog = app.findCollectionByNameOrId('academia_progresso');
  prog.indexes = prog.indexes
    .filter((ix) => !String(ix).includes('idx_acad_prog_trilha'))
    .concat(['CREATE INDEX `idx_acad_prog_curso` ON `academia_progresso` (`curso_id`)']);
  app.save(prog);

  console.log('[230] revertida — regras e índices da Academia de volta ao estado da 228/229.');
});
