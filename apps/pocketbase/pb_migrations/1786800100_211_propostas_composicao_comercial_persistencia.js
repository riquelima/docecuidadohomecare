/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════
// Migration 211 — Propostas: persistência real da Composição Comercial
// (desconto/imposto do cenário vencedor)
// ═══════════════════════════════════════════════════════════════════════════
//
// CORREÇÃO 02 — CENÁRIO ESCOLHIDO → CONTRATO → FINANCEIRO (2026-08-18).
//
// ACHADO (auditoria da cadeia de dados, não uma regra nova): desde a
// CORREÇÃO 01 (2026-08-17, migration 210), `lib/commercialProjectionEngine
// /index.js` já declara `PROJECTION_VERSION = 3` e o contrato oficial
// `ScenarioProjection.campos` já inclui `desconto_percentual`,
// `imposto_percentual`, `subtotal_comercial`, `valor_desconto`,
// `subtotal_liquido_comercial`, `valor_imposto`, `valor_total_comercial`
// (ver cabeçalho do arquivo, "v3"). No aceite com vencedor (E2.1,
// `propostaVersioningService.js`, `Object.assign(dadosEditados,
// projecao.campos)`), esses 7 campos JÁ SÃO calculados e JÁ SÃO enviados no
// patch de `pb.collection('propostas').update(...)` — mas a collection
// `propostas` nunca ganhou os campos correspondentes no schema. O
// PocketBase ignora silenciosamente chaves desconhecidas em `.update()`
// (mesmo comportamento já documentado em
// `docs/governanca/historico/ARQUITETURA_CONTRATOS.md` §4 para o campo
// `data_fim` de `contratos`) — o valor é calculado corretamente, é
// enviado corretamente, mas NUNCA É GRAVADO no registro da Proposta.
//
// ESCOPO DESTA MIGRATION: aditiva pura, só completa o que o código já
// declara e já tenta persistir — não é uma regra de negócio nova, não
// altera Contrato nem Financeiro (nenhum campo é adicionado a `contratos`
// nem a `config_faturamento` nesta migration; ver o relatório final da
// missão CORREÇÃO 02 para a decisão explícita de NÃO propagar estes
// valores ao Contrato, registrada como pendência do PO).
//
// Nada hoje LÊ estes campos de volta de `propostas` (o documento e o modal
// de Negociação sempre recalculam ao vivo a partir do Cenário/snapshot —
// `resolverCenariosDaProposta.js`) — esta migration não muda nenhum
// comportamento visível; apenas faz o registro da Proposta refletir
// fielmente, para auditoria/histórico, a composição comercial que foi
// aceita no momento do aceite (mesmo racional de `decision_id`, mig 109).
migrate((app) => {
  const c = app.findCollectionByNameOrId('propostas');

  const addField = (def) => { if (!c.fields.getByName(def.name)) c.fields.add(new Field(def)); };

  addField({
    id: 'num_pr_desconto_pct', name: 'desconto_percentual', type: 'number',
    required: false, presentable: false, system: false, hidden: false,
    max: 100, min: 0, onlyInt: false,
  });
  addField({
    id: 'num_pr_imposto_pct', name: 'imposto_percentual', type: 'number',
    required: false, presentable: false, system: false, hidden: false,
    max: 100, min: 0, onlyInt: false,
  });
  addField({
    id: 'num_pr_subtotal_com', name: 'subtotal_comercial', type: 'number',
    required: false, presentable: false, system: false, hidden: false,
    max: null, min: null, onlyInt: false,
  });
  addField({
    id: 'num_pr_valor_desconto', name: 'valor_desconto', type: 'number',
    required: false, presentable: false, system: false, hidden: false,
    max: null, min: null, onlyInt: false,
  });
  addField({
    id: 'num_pr_subtotal_liq', name: 'subtotal_liquido_comercial', type: 'number',
    required: false, presentable: false, system: false, hidden: false,
    max: null, min: null, onlyInt: false,
  });
  addField({
    id: 'num_pr_valor_imposto', name: 'valor_imposto', type: 'number',
    required: false, presentable: false, system: false, hidden: false,
    max: null, min: null, onlyInt: false,
  });
  addField({
    id: 'num_pr_valor_total_com', name: 'valor_total_comercial', type: 'number',
    required: false, presentable: false, system: false, hidden: false,
    max: null, min: null, onlyInt: false,
  });

  app.save(c);
  console.log('[211] propostas: 7 campos aditivos de composição comercial (desconto/imposto/subtotais/total) — completa a persistência que projecao.campos (v3) já tentava gravar desde a migration 210.');
}, (app) => {
  const c = app.findCollectionByNameOrId('propostas');
  ['num_pr_desconto_pct', 'num_pr_imposto_pct', 'num_pr_subtotal_com', 'num_pr_valor_desconto',
   'num_pr_subtotal_liq', 'num_pr_valor_imposto', 'num_pr_valor_total_com']
    .forEach((id) => { try { c.fields.removeById(id); } catch (e) { /* idempotente */ } });
  app.save(c);
});
