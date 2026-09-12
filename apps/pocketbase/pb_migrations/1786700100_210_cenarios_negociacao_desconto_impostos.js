/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════════
// Migration 210 — Cenários: escolha do cliente na Negociação + Desconto/Impostos
// ═══════════════════════════════════════════════════════════════════════════════
//
// CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17). Aditiva pura —
// nenhum campo existente é removido/renomeado; nenhuma migration histórica é
// alterada (038→106 permanecem intocadas).
//
// 1. `escolhido_pelo_cliente` (bool) — sinalização EXPLÍCITA e PERSISTENTE do
//    cenário que o cliente escolheu durante a Negociação (missão §13-17).
//    Deliberadamente SEPARADO de `favorito` (★, mig 106 — palpite PRIVADO do
//    operador, R4.3: "jamais participa de decisão automática") e de
//    `status='selecionado'`/`'aprovado'` (mig 106 R2.1/R2.2 — IMUTÁVEL,
//    reservado para uma comunicação formal futura ao cliente / à decisão
//    final de vencedor). A missão exige que o cenário escolhido permaneça
//    EDITÁVEL durante a negociação (§17) — usar o status `selecionado`
//    (imutável por R2.2, "não alterar sem revisão formal") quebraria essa
//    regra já homologada. Este novo campo é um boolean simples, com a MESMA
//    mecânica de unicidade-por-EC já provada em `favorito` (nunca trava
//    edição, nunca decide nada sozinho) — reuso do padrão existente (missão
//    §4: "não duplicar arquitetura"), não uma máquina de estados nova.
// 2. `desconto_percentual` (number, 0-100) — desconto negociado no cenário.
//    Ativa o ponto de extensão já RESERVADO (e nunca implementado, por
//    instrução da EPIC-COM-002) em `pricingEngine/calculator.js`
//    (`TIPOS_AJUSTE_FUTUROS.DESCONTO`/`aplicarAjustesComerciais`). Modelo
//    percentual (não monetário) — mesma convenção já usada pelo único modelo
//    de ajuste percentual existente no sistema (`financialEngine.
//    calcImpostosEstimados`, aliquota em %) — evita duas regras de cálculo
//    diferentes (missão §18).
// 3. `imposto_percentual` (number, 0-100) — alíquota de imposto aplicada ao
//    cenário. Quando não informado explicitamente, a UI usa como fallback a
//    MESMA alíquota configurável já existente em `config_faturamento.
//    aliquota_imposto` (`financialEngine.resolverAliquotaImposto`, com o
//    fallback de 15% já documentado — FEW002) — reuso do padrão tributário
//    já adotado pelo sistema (missão §20), não uma segunda estrutura.
//
// 4. Backfill de nomenclatura (missão §5): títulos de cenários JÁ CRIADOS
//    fora do padrão oficial ("Cenário 2", "Cenário 3", "<título> — Alternativa",
//    "<título> — Alternativa 2"...) são renomeados para "Alternativa-1",
//    "Alternativa-2"... na ordem de criação, por Estudo Comercial. O Cenário
//    Base (sem `cenario_origem_id`, mais antigo) nunca é tocado — já nasce
//    "Cenário Base" desde o Bloco A. Apenas o campo `titulo` muda (cosmético;
//    identidade permanece `id`/`codigo`, nunca o nome — missão §6).
// ═══════════════════════════════════════════════════════════════════════════════

migrate((app) => {
  const c = app.findCollectionByNameOrId('estudos_comerciais_simulacoes');

  const addField = (def) => { if (!c.fields.getByName(def.name)) c.fields.add(new Field(def)); };

  addField({
    id: 'bool_ecsim_escolhido_cliente', name: 'escolhido_pelo_cliente', type: 'bool',
    required: false, presentable: false, system: false, hidden: false,
  });
  addField({
    id: 'num_ecsim_desconto_pct', name: 'desconto_percentual', type: 'number',
    required: false, presentable: false, system: false, hidden: false,
    max: 100, min: 0, onlyInt: false,
  });
  addField({
    id: 'num_ecsim_imposto_pct', name: 'imposto_percentual', type: 'number',
    required: false, presentable: false, system: false, hidden: false,
    max: 100, min: 0, onlyInt: false,
  });

  app.save(c);

  // ── Backfill de nomenclatura (não-fatal — nunca bloqueia o schema) ────────
  try {
    const todos = app.findRecordsByFilter('estudos_comerciais_simulacoes', "id != ''", 'created', 0, 0);
    const porEstudo = {};
    todos.forEach((r) => {
      const ec = r.getString('estudo_comercial_id');
      if (!ec) return;
      (porEstudo[ec] = porEstudo[ec] || []).push(r);
    });

    let renomeados = 0;
    Object.values(porEstudo).forEach((irmaos) => {
      // Mesmo critério de `encontrarCenarioBase` (simulacaoEngine): mais
      // antigo sem linhagem (`cenario_origem_id` vazio) = Base; fallback: o
      // primeiro da lista. Base nunca é renomeado.
      const semLinhagem = irmaos
        .filter((r) => !r.getString('cenario_origem_id'))
        .sort((a, b) => String(a.getString('created')).localeCompare(String(b.getString('created'))));
      const baseId = (semLinhagem[0] || irmaos[0])?.id;

      const variacoes = irmaos
        .filter((r) => r.id !== baseId)
        .sort((a, b) => String(a.getString('created')).localeCompare(String(b.getString('created'))));

      variacoes.forEach((r, i) => {
        const novoTitulo = `Alternativa-${i + 1}`;
        if (r.getString('titulo') !== novoTitulo) {
          r.set('titulo', novoTitulo);
          app.save(r);
          renomeados += 1;
        }
      });
    });
    console.log(`[210] Backfill de nomenclatura: ${renomeados} cenário(s) renomeado(s) para o padrão "Alternativa-N".`);
  } catch (e) {
    console.warn('[210] Backfill de nomenclatura não executado (não-fatal — títulos antigos permanecem legíveis, apenas fora do padrão novo): ' + e);
  }

  console.log('[210] Cenários: escolhido_pelo_cliente + desconto_percentual + imposto_percentual (aditivo) + backfill de nomenclatura.');
}, (app) => {
  // DOWN — remove os 3 campos aditivos. O backfill de nomenclatura (título
  // cosmético) NÃO é revertido — mesmo racional já adotado na migration 209
  // para o catálogo do Lead: a reversão do schema não tenta reconstruir um
  // dado textual histórico exato, apenas desfaz a mudança estrutural.
  const c = app.findCollectionByNameOrId('estudos_comerciais_simulacoes');
  ['bool_ecsim_escolhido_cliente', 'num_ecsim_desconto_pct', 'num_ecsim_imposto_pct']
    .forEach((id) => { try { c.fields.removeById(id); } catch (e) { /* idempotente */ } });
  app.save(c);
});
