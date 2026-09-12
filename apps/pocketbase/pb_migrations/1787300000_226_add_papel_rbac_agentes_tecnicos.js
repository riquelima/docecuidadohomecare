/// <reference path="../pb_data/types.d.ts" />
//
// Missao 007 - Etapa 1 (Agent Identity / RBAC). Formaliza o papel RBAC
// `agente_sistema` (PD-13, docs/ai/DECISIONS.md Missao 005) SEM adicionar
// um novo valor ao enum `role` de `users` - decisao ja tomada e registrada
// na migration 217 (Missao 004): agentes de automacao vivem numa collection
// de auth ISOLADA (`agentes_tecnicos`), nunca misturados ao RBAC humano
// (`permissions.js`/`roles.js`/hook `sec-01-role-guard`). Essa isolacao JA
// e, na pratica, mais estrita que adicionar um 9o valor ao enum de `users`
// - reabrir esse caminho agora seria regressao, nao formalizacao.
//
// O que esta migration formaliza de fato: da um NOME literal e consultavel
// ao que ja era, implicitamente, o "9o papel" - um campo `papel_rbac`
// (select, valor unico "agente_sistema") e um campo `agent_id` (o mesmo id
// usado no Agent Registry em memoria, ex.: "IOPS"/"IESC") em
// `agentes_tecnicos`. ADITIVA: os campos booleanos `is_agente_iops`/
// `is_agente_iesc` (usados pelas API Rules reais desde as migrations
// 220/225) NAO sao removidos nem renomeados - reescrever todas as rules
// existentes para usar `agent_id` em vez do booleano dedicado teria um raio
// de impacto grande (todas as collections 219-225) por um ganho puramente
// cosmetico; os dois novos campos sao METADADO explicito, nao o mecanismo
// de enforcement em si (que continua sendo o booleano dedicado, testado
// desde a Missao 004).
//
// Backfill: as 2 contas tecnicas existentes (IOPS, IESC, migrations 218/223)
// recebem `papel_rbac="agente_sistema"` e o `agent_id` correspondente nesta
// mesma migration - nunca uma conta tecnica fica sem essa classificacao.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("agentes_tecnicos");

  if (!collection.fields.getByName("papel_rbac")) {
    collection.fields.add(new Field({
      "hidden": false,
      "id": "select_agtec_papel_rbac",
      "name": "papel_rbac",
      "type": "select",
      "required": true,
      "presentable": true,
      "system": false,
      "maxSelect": 1,
      "values": ["agente_sistema"],
    }));
    console.log("[226] Campo 'papel_rbac' adicionado a 'agentes_tecnicos'.");
  } else {
    console.log("[226] Campo 'papel_rbac' ja existe, ignorando.");
  }

  if (!collection.fields.getByName("agent_id")) {
    collection.fields.add(new Field({
      "hidden": false,
      "id": "text_agtec_agent_id",
      "name": "agent_id",
      "type": "text",
      "required": false,
      "presentable": true,
      "system": false,
      "autogeneratePattern": "",
      "max": 20,
      "min": 0,
      "pattern": "^[A-Z]{2,10}$",
    }));
    console.log("[226] Campo 'agent_id' adicionado a 'agentes_tecnicos'.");
  } else {
    console.log("[226] Campo 'agent_id' ja existe, ignorando.");
  }

  app.save(collection);

  // Backfill - idempotente (so seta se ainda nao setado).
  const backfill = [
    { is_flag: "is_agente_iops", agent_id: "IOPS" },
    { is_flag: "is_agente_iesc", agent_id: "IESC" },
  ];
  for (const { is_flag, agent_id } of backfill) {
    try {
      const rec = app.findFirstRecordByFilter("agentes_tecnicos", `${is_flag} = true`);
      let mudou = false;
      if (!rec.get("papel_rbac")) { rec.set("papel_rbac", "agente_sistema"); mudou = true; }
      if (!rec.get("agent_id")) { rec.set("agent_id", agent_id); mudou = true; }
      if (mudou) {
        app.save(rec);
        console.log(`[226] Backfill aplicado a conta tecnica ${agent_id} (papel_rbac=agente_sistema).`);
      }
    } catch (e) {
      console.log(`[226] Nenhuma conta tecnica encontrada com ${is_flag}=true - nada a fazer.`);
    }
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("agentes_tecnicos");
    collection.fields.removeByName("papel_rbac");
    collection.fields.removeByName("agent_id");
    app.save(collection);
  } catch (e) { console.warn("[226:down] " + e.message); }
});
