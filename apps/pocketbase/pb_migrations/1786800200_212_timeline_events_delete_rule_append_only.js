/// <reference path="../pb_data/types.d.ts" />
// BLOCKER-002 (26/08/2026, MASTER NIGHT SHIFT): a migration
// 1786140000_176_fix_rbac_classe_s_go_live.js corrigiu `timeline_events.updateRule`
// para `null` (imutabilidade real, restrita a _superusers), citando o achado
// GO-LIVE-READINESS-001 de que uma regra por papel `admin` de aplicação
// ("@request.auth.role = 'admin'") NÃO produz imutabilidade real — permite
// que qualquer usuário de aplicação com papel admin ainda dê o comando.
// A mesma correção não foi aplicada a `deleteRule`, que permaneceu como
// "@request.auth.role = 'admin'" — ou seja, qualquer usuário de aplicação
// com papel admin ainda podia excluir registros da auditoria universal
// (`timeline_events`), quebrando a propriedade append-only que a própria
// migration 176 já declarava como objetivo ("auditoria imutável de fato").
// Esta migration aplica à `deleteRule` exatamente o mesmo raciocínio já
// usado para `updateRule` em 176: `null` é o único valor que restringe a
// ação a superusuários (nenhuma regra de aplicação é avaliada). Nenhuma
// outra regra de `timeline_events` é alterada aqui — `updateRule` já está
// `null` desde a migration 176 e não é tocado por esta migration.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("timeline_events")

  // update collection data
  unmarshal({
    "deleteRule": null
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("timeline_events")

  // update collection data
  unmarshal({
    "deleteRule": "@request.auth.role = 'admin'"
  }, collection)

  return app.save(collection)
})
