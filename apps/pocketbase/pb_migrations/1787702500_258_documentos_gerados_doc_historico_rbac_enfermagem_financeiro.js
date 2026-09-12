/// <reference path="../pb_data/types.d.ts" />
//
// Migration 258 — SDP-016 P0-1 (autorizado pelo PO, 02/09/2026).
//
// CONTEXTO: FRENTE A do SDP-016 revalidou (contra o código real, não uma
// suposição) o gap de RBAC de `documentos_gerados`/`doc_historico` para os
// papéis `enfermagem` e `financeiro` — hoje (após as migrations 251/254)
// `createRule` de ambas as collections é
// `admin||coordenacao||rh || (comercial && categoria_documento='proposta'
// && profissional_id='')` — nem `enfermagem` nem `financeiro` conseguem
// criar NENHUM documento gerado, mesmo os que o próprio Wizard já permite
// que eles preencham na UI (`GerarDocumentoWizard.jsx`, origens Paciente e
// Financeiro).
//
// ESCOPO desta migration — SOMENTE:
//   documentos_gerados.createRule
//   doc_historico.createRule
//   documentos_gerados.listRule / documentos_gerados.viewRule (exceção
//     ESTREITA, só para o par financeiro + recibo-pagamento-prestador —
//     ver §3 abaixo)
//   doc_historico.listRule / doc_historico.viewRule (mesma exceção,
//     via documento_id.*)
// Nada mais é tocado: nenhuma outra collection, nenhuma outra regra
// (updateRule/deleteRule permanecem exatamente como estão — sem evidência
// de necessidade, por decisão explícita do escopo desta entrega), nenhuma
// permissão de admin/coordenacao/rh/comercial ou do RBAC Premium é
// alterada.
//
// ── 1) ENFERMAGEM — createRule ──────────────────────────────────────────
// 16 códigos de origem Paciente confirmados em `matriz-geracao.js`
// (`sourceType = SOURCE_TYPE.PACIENTE`, FASE 2 SDP-PO-013) — a MESMA lista
// que `GerarDocumentoWizard.jsx` já usa via
// `listarCodigosImplementados(SOURCE_TYPE.PACIENTE)`. Confirmado em
// `geracao-consumidor/index.js`/`GerarDocumentoWizard.jsx` (linha ~2215):
// na origem "Paciente" do Wizard, `paciente_id` é SEMPRE o próprio registro
// selecionado — nunca opcional nesse caminho. Exigir `paciente_id != ''`
// na regra é o que distingue "Enfermagem gerando via origem Paciente real"
// de "qualquer papel gerando o mesmo código em branco" (os 16 têm
// `disponivelEmBranco: true` — em branco, `paciente_id` fica vazio por
// desenho) — mesmo padrão de dupla trava já usado pela migration 254
// (papel + código + campo de vínculo não-vazio).
//
// ── 2) FINANCEIRO — createRule (dois grupos, confirmados no Wizard) ────
// 7 códigos de `sourceType = SOURCE_TYPE.FINANCEIRO` — `reembolso`
// (`categoria` Registry = 'recibo', mas `sourceType = BLANK` por decisão
// de produto de 31/08/2026) fica DE FORA por definição.
//   Grupo A (6 códigos, vínculo via Recebimento OU Contrato):
//     demonstrativo-financeiro, cobranca, prestacao-contas — `paciente_id`
//     sempre presente (`recebimentos_clientes.paciente_id` é campo
//     obrigatório no schema); nota-debito, fatura-servicos,
//     recibo-pagamento — `contrato_id` sempre presente (o próprio Contrato
//     selecionado, nunca nulo nesse caminho). `paciente_id != '' ||
//     contrato_id != ''` cobre os 6 com segurança (confirmado campo a
//     campo contra o schema real e contra `GerarDocumentoWizard.jsx`,
//     bloco `origemTipo === ORIGEM.FINANCEIRO`).
//   Grupo B (1 código, `recibo-pagamento-prestador`): a origem é o
//     Pagamento (`historico_pagamentos`) — o Profissional é dado
//     RELACIONADO resolvido via `historico_pagamentos.cuidadora_id`
//     (campo obrigatório no schema), nunca origem Profissional. Este
//     código NUNCA recebe `paciente_id` (comentário explícito no próprio
//     Wizard: "pagamento é por cuidadora/mês, não por paciente
//     atendido") — só `profissional_id != ''`.
//
// ── 3) LEITURA — exceção estreita (achado do diagnóstico da FRENTE A) ──
// `recibo-pagamento-prestador` grava `profissional_id != ''`. A
// `listRule`/`viewRule` vigente (migration 251) já EXCLUI
// financeiro/comercial/enfermagem de listar/ver qualquer documento com
// `profissional_id != ''` — sem esta exceção, `financeiro` ganharia
// `createRule` para este código mas nunca conseguiria listar/ver o próprio
// documento gerado. A exceção abaixo é DELIBERADAMENTE estreita: só
// `financeiro` + só `codigo_template_sdp = 'recibo-pagamento-prestador'`
// + só quando `profissional_id != ''` — nunca uma abertura genérica
// `financeiro && profissional_id != ''` (isso daria a financeiro acesso a
// QUALQUER documento vinculado a qualquer Profissional, de qualquer
// origem — não é o que foi pedido nem o que o diagnóstico recomendou).
// `comercial`/`enfermagem` NÃO recebem esta exceção — nenhum dos dois tem
// `createRule` para este código, então não precisam de leitura dele.
//
// Compatibilidade: 100% preservada para todo o resto do sistema — as
// regras de admin/coordenacao/rh, o RBAC de `comercial` (migration 254) e
// o RBAC Premium (que não toca estas duas collections) permanecem
// exatamente como estão. `updateRule`/`deleteRule` não são tocados (sem
// evidência de necessidade — fora do escopo desta entrega).

migrate((app) => {
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const RH    = "@request.auth.role = 'rh'";
  const COM   = "@request.auth.role = 'comercial'";
  const ENF   = "@request.auth.role = 'enfermagem'";
  const FIN   = "@request.auth.role = 'financeiro'";

  function or() {
    return "(" + Array.prototype.slice.call(arguments).join(" || ") + ")";
  }
  function and() {
    return "(" + Array.prototype.slice.call(arguments).join(" && ") + ")";
  }
  function authAnd(expr) {
    return AUTH + " && " + expr;
  }

  // 16 códigos de origem Paciente (matriz-geracao.js, SOURCE_TYPE.PACIENTE,
  // FASE 2 SDP-PO-013) — lista fechada, nunca um padrão/curinga.
  const CODIGOS_ENFERMAGEM = [
    'checklist-assistencial',
    'registro-intercorrencia',
    'comunicado-reinternacao',
    'relatorio-mensal-acompanhamento',
    'avaliacao-enfermagem',
    'relatorio-alta',
    'evolucao-enfermagem',
    'plano-terapeutico',
    'avaliacao-inicial-enfermagem',
    'registro-visita-tecnica',
    'plano-assistencial',
    'checklist-implantacao',
    'comunicacao-cliente',
    'registro-ocorrencia',
    'solicitacao-cobertura',
    'registro-visita-domiciliar',
  ];

  // 6 códigos Financeiro vinculados a Recebimento ou Contrato.
  const CODIGOS_FINANCEIRO_VINCULADO = [
    'demonstrativo-financeiro',
    'cobranca',
    'prestacao-contas',
    'nota-debito',
    'recibo-pagamento',
    'fatura-servicos',
  ];

  // 1 código Financeiro vinculado a Pagamento/Profissional — nunca a
  // Paciente/Contrato. `reembolso` fica FORA por definição (sourceType
  // BLANK, decisão de produto 31/08/2026 — não confundir com a categoria
  // Registry 'recibo', que ele compartilha com os 7 acima).
  const CODIGO_FINANCEIRO_PRESTADOR = 'recibo-pagamento-prestador';

  function listaCodigos(campo, codigos) {
    return "(" + codigos.map((c) => campo + " = '" + c + "'").join(" || ") + ")";
  }

  // ── documentos_gerados.createRule ───────────────────────────────────
  const colGerados = app.findCollectionByNameOrId('documentos_gerados');
  const createAntesGerados = String(colGerados.createRule);

  const comercialProposta = and(COM, "categoria_documento = 'proposta'", "profissional_id = ''");
  const enfermagemPaciente = and(
    ENF,
    listaCodigos('codigo_template_sdp', CODIGOS_ENFERMAGEM),
    "paciente_id != ''",
  );
  const financeiroVinculado = and(
    FIN,
    listaCodigos('codigo_template_sdp', CODIGOS_FINANCEIRO_VINCULADO),
    or("paciente_id != ''", "contrato_id != ''"),
  );
  const financeiroPrestador = and(
    FIN,
    "codigo_template_sdp = '" + CODIGO_FINANCEIRO_PRESTADOR + "'",
    "profissional_id != ''",
  );

  const BASE = or(ADMIN, COORD, RH);
  colGerados.createRule = authAnd(
    or(BASE, comercialProposta, enfermagemPaciente, financeiroVinculado, financeiroPrestador),
  );
  app.save(colGerados);

  // ── doc_historico.createRule (mesmas condições, via documento_id.*) ──
  const colHistorico = app.findCollectionByNameOrId('doc_historico');
  const createAntesHistorico = String(colHistorico.createRule);

  const comercialPropostaHist = and(COM, "documento_id.categoria_documento = 'proposta'", "documento_id.profissional_id = ''");
  const enfermagemPacienteHist = and(
    ENF,
    listaCodigos('documento_id.codigo_template_sdp', CODIGOS_ENFERMAGEM),
    "documento_id.paciente_id != ''",
  );
  const financeiroVinculadoHist = and(
    FIN,
    listaCodigos('documento_id.codigo_template_sdp', CODIGOS_FINANCEIRO_VINCULADO),
    or("documento_id.paciente_id != ''", "documento_id.contrato_id != ''"),
  );
  const financeiroPrestadorHist = and(
    FIN,
    "documento_id.codigo_template_sdp = '" + CODIGO_FINANCEIRO_PRESTADOR + "'",
    "documento_id.profissional_id != ''",
  );

  colHistorico.createRule = authAnd(
    or(BASE, comercialPropostaHist, enfermagemPacienteHist, financeiroVinculadoHist, financeiroPrestadorHist),
  );
  app.save(colHistorico);

  // ── documentos_gerados.listRule/viewRule — exceção estreita (§3) ────
  const listAntesGerados = String(colGerados.listRule);
  const excecaoPrestadorGerados = and(FIN, "codigo_template_sdp = '" + CODIGO_FINANCEIRO_PRESTADOR + "'", "profissional_id != ''");
  const LEITURA_CONDICIONAL = or(
    "@request.auth.role = 'financeiro'",
    "@request.auth.role = 'comercial'",
    "@request.auth.role = 'enfermagem'",
  );
  const novaLeituraGerados = authAnd(
    or(BASE, and("profissional_id = ''", LEITURA_CONDICIONAL), excecaoPrestadorGerados),
  );
  colGerados.listRule = novaLeituraGerados;
  colGerados.viewRule = novaLeituraGerados;
  app.save(colGerados);

  // ── doc_historico.listRule/viewRule — mesma exceção, via documento_id.* ──
  const listAntesHistorico = String(colHistorico.listRule);
  const excecaoPrestadorHistorico = and(
    FIN,
    "documento_id.codigo_template_sdp = '" + CODIGO_FINANCEIRO_PRESTADOR + "'",
    "documento_id.profissional_id != ''",
  );
  const novaLeituraHistorico = authAnd(
    or(BASE, and("documento_id.profissional_id = ''", LEITURA_CONDICIONAL), excecaoPrestadorHistorico),
  );
  colHistorico.listRule = novaLeituraHistorico;
  colHistorico.viewRule = novaLeituraHistorico;
  app.save(colHistorico);

  console.log('[258] ─── SDP-016 P0-1 — RBAC Enfermagem + Financeiro ──────────────────────');
  console.log('[258] documentos_gerados.createRule');
  console.log('[258]   ANTES:  ' + createAntesGerados);
  console.log('[258]   DEPOIS: ' + colGerados.createRule);
  console.log('[258] doc_historico.createRule');
  console.log('[258]   ANTES:  ' + createAntesHistorico);
  console.log('[258]   DEPOIS: ' + colHistorico.createRule);
  console.log('[258] documentos_gerados.listRule/viewRule');
  console.log('[258]   ANTES:  ' + listAntesGerados);
  console.log('[258]   DEPOIS: ' + colGerados.listRule);
  console.log('[258] doc_historico.listRule/viewRule');
  console.log('[258]   ANTES:  ' + listAntesHistorico);
  console.log('[258]   DEPOIS: ' + colHistorico.listRule);
  console.log('[258] updateRule/deleteRule de ambas as collections: inalterados.');
  console.log('[258] Nenhuma outra collection foi tocada. Nenhuma regra de');
  console.log('[258] admin/coordenacao/rh/comercial/Premium foi modificada.');
  console.log('[258] ──────────────────────────────────────────────────────────────────────');

}, (app) => {
  // DOWN: restaura exatamente o estado produzido pela migration 254 —
  // confirmado por 3 fontes independentes antes desta migration existir:
  // (1) o próprio código-fonte de 251/254, (2) leitura direta (somente
  // leitura) do `_collections` do banco real, (3) o log de bootstrap deste
  // PocketBase de teste descartável ao aplicar 251/254 do zero. As 3
  // fontes concordam caractere a caractere com os valores abaixo.
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const RH    = "@request.auth.role = 'rh'";
  const COM   = "@request.auth.role = 'comercial'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const ENF   = "@request.auth.role = 'enfermagem'";

  const CREATE_RULE_GERADOS_254 =
    AUTH + " && ((" + ADMIN + " || " + COORD + " || " + RH + ") || (" + COM + " && categoria_documento = 'proposta' && profissional_id = ''))";
  const CREATE_RULE_HISTORICO_254 =
    AUTH + " && ((" + ADMIN + " || " + COORD + " || " + RH + ") || (" + COM + " && documento_id.categoria_documento = 'proposta' && documento_id.profissional_id = ''))";
  const LEITURA_GERADOS_251 =
    AUTH + " && ((" + ADMIN + " || " + COORD + " || " + RH + ") || (profissional_id = '' && (" + FIN + " || " + COM + " || " + ENF + ")))";
  const LEITURA_HISTORICO_251 =
    AUTH + " && ((" + ADMIN + " || " + COORD + " || " + RH + ") || (documento_id.profissional_id = '' && (" + FIN + " || " + COM + " || " + ENF + ")))";

  try {
    const colGerados = app.findCollectionByNameOrId('documentos_gerados');
    colGerados.createRule = CREATE_RULE_GERADOS_254;
    colGerados.listRule = LEITURA_GERADOS_251;
    colGerados.viewRule = LEITURA_GERADOS_251;
    app.save(colGerados);
  } catch (e) {
    console.warn('[258] DOWN ERRO em documentos_gerados: ' + e.message);
  }

  try {
    const colHistorico = app.findCollectionByNameOrId('doc_historico');
    colHistorico.createRule = CREATE_RULE_HISTORICO_254;
    colHistorico.listRule = LEITURA_HISTORICO_251;
    colHistorico.viewRule = LEITURA_HISTORICO_251;
    app.save(colHistorico);
  } catch (e) {
    console.warn('[258] DOWN ERRO em doc_historico: ' + e.message);
  }

  console.log('[258] DOWN: createRule/listRule/viewRule de documentos_gerados/doc_historico revertidos ao estado pós-migration-254/251.');
});
