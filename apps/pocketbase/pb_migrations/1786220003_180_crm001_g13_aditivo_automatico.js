/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 180 — GO-LIVE-BLOCKER-CRM-001 (fechamento de CRM-001/G13)
 *
 * G13, confirmado por leitura direta de código na Fase 4 do ADR-CRM-004
 * (Stress Test / Digital Twin) e reafirmado no Backlog Oficial Consolidado
 * §6: "usePlanoAssistencial.js (criação/versionamento/ativação do Plano
 * Assistencial) e PlanoAssistencialPage.jsx não têm nenhuma referência a
 * Aditivo" — hoje é possível alterar o escopo assistencial de um paciente
 * de contrato VIGENTE (`criarNovaVersao`/`salvarPlano`) sem qualquer vínculo
 * obrigatório com o módulo de Aditivo Contratual. Princípio 8 do
 * encerramento oficial do ADR-CRM-004: "Mudança pós-Contrato-vigente é
 * sempre via Aditivo, nunca edição direta do Contrato ou do que ele
 * formaliza" — hoje parcialmente violado, porque os dois sistemas (Plano
 * Assistencial operacional e Aditivo Contratual formal) são "desconectados".
 *
 * Esta migration é puramente aditiva: acrescenta o campo `plano_assistencial_id`
 * (relação opcional para `planos_assistenciais`) e `origem` (texto opcional,
 * "manual" ou "automatico") à collection `contrato_aditivos` já existente
 * (migration 083) — o campo que faltava para que o Aditivo formal possa,
 * pela primeira vez, referenciar estruturadamente qual versão do Plano
 * Assistencial o originou. Nenhum campo existente é alterado, nenhum dado é
 * apagado. `cascadeDelete: false` deliberado — o Aditivo é um registro
 * contratual/legal; não deve desaparecer se o Plano Assistencial que o
 * originou for excluído no futuro.
 *
 * Não cria nenhum mecanismo paralelo de aprovação/versionamento — reaproveita
 * integralmente o ciclo de vida já existente do Aditivo (rascunho → emitido
 * → assinado → vigente, `aditivosShared.js`), conforme decisão registrada no
 * Backlog Oficial §6 ("uso do caminho de Aditivo já existente, sem criar um
 * mecanismo paralelo").
 *
 * Achado adjacente (mandato pede para verificar janela de concorrência
 * relevante em G13, reaproveitando infraestrutura já existente em vez de
 * criar lock ad-hoc — CONCURRENCY-HARDENING-IMPLEMENTATION-001): duas
 * chamadas concorrentes de "Nova Versão de Plano" para o MESMO contrato
 * competem pela mesma leitura de `_planoVigente` (TOCTOU clássico, mesma
 * família de CONC-004/CONC-001/CONC-002/CONC-003) — sem proteção, ambas
 * poderiam criar uma versão "vigente" simultaneamente. Reaproveita
 * EXATAMENTE o mesmo mecanismo já certificado nesta mesma leva de correções
 * (índice único no banco como trava atômica) — desta vez um índice único
 * PARCIAL (`WHERE status='vigente'`), já que múltiplas linhas
 * `substituido`/`rascunho`/`encerrado` para o mesmo contrato são legítimas;
 * só pode haver UMA linha `vigente` por contrato a qualquer momento.
 */
migrate((app) => {
  const planosCollection = app.findCollectionByNameOrId("planos_assistenciais");
  const collection = app.findCollectionByNameOrId("contrato_aditivos");

  // Mesma API já usada e validada em migration 177 (col.addIndex) — índice
  // único PARCIAL (`optWhereExpr`): só há violação quando DUAS linhas do
  // MESMO contrato têm `status='vigente'` simultaneamente; linhas
  // `substituido`/`rascunho`/`encerrado` nunca colidem entre si.
  planosCollection.addIndex("idx_pa_contrato_vigente_unique", true, ["contrato_id"], "status = 'vigente'");
  app.save(planosCollection);

  if (!collection.fields.getByName("plano_assistencial_id")) {
    collection.fields.add(new Field({
      "hidden": false,
      "id": "relation_adit_plano",
      "name": "plano_assistencial_id",
      "presentable": false,
      "primaryKey": false,
      "required": false,
      "system": false,
      "type": "relation",
      "cascadeDelete": false,
      "collectionId": planosCollection.id,
      "displayFields": [],
      "maxSelect": 1,
      "minSelect": 0,
    }));
  }

  if (!collection.fields.getByName("origem")) {
    collection.fields.add(new Field({
      "hidden": false,
      "id": "text_adit_origem",
      "name": "origem",
      "presentable": false,
      "primaryKey": false,
      "required": false,
      "system": false,
      "type": "text",
      "autogeneratePattern": "",
      "max": 0,
      "min": 0,
      "pattern": "",
    }));
  }

  return app.save(collection);
}, (app) => {
  const planosCollection = app.findCollectionByNameOrId("planos_assistenciais");
  planosCollection.removeIndex("idx_pa_contrato_vigente_unique");
  app.save(planosCollection);

  const collection = app.findCollectionByNameOrId("contrato_aditivos");
  const campoPlano = collection.fields.getByName("plano_assistencial_id");
  if (campoPlano) collection.fields.remove(campoPlano.id);
  const campoOrigem = collection.fields.getByName("origem");
  if (campoOrigem) collection.fields.remove(campoOrigem.id);
  return app.save(collection);
});
