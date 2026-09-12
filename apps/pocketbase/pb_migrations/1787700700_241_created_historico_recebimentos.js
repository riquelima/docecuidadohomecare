/// <reference path="../pb_data/types.d.ts" />
// SMART HEADER — CORREÇÃO DE ATUALIZAÇÃO FINANCEIRA (2026-08-29).
//
// Espelha `historico_pagamentos` (1781321844_002_created_historico_pagamentos.js)
// campo a campo, adaptado para o lado Recebimentos: até esta migration,
// `useRecebimentos.registrarRecebimento` só atualizava o registro agregado
// `recebimentos_clientes` (total_recebido/saldo_receber), sem nenhum
// lançamento individual com data — ao contrário de Pagamentos, que já tem
// esse ledger via `historico_pagamentos`/`data_pagamento`. Essa assimetria é
// a causa raiz confirmada de "Recebido Hoje" (Smart Header) não conseguir
// refletir corretamente recebimentos parciais contra registros não criados
// hoje (ver FinanceiroProvider.js).
//
// Deliberadamente SEM `competencia_id` (ao contrário do estado atual de
// `historico_pagamentos`, que ganhou esse campo em migration futura,
// 1782500002_027, como preparação para uma entidade Competência que ainda
// não existe) — fora do escopo desta missão, YAGNI: nenhum consumidor
// precisaria dele agora.
migrate((app) => {
  const recebimentos_clientesCollection = app.findCollectionByNameOrId("recebimentos_clientes");
  const pacientesCollection = app.findCollectionByNameOrId("pacientes");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "fields":     [
          {
                "autogeneratePattern": "[a-z0-9]{15}",
                "hidden": false,
                "id": "text3820194601",
                "max": 15,
                "min": 15,
                "name": "id",
                "pattern": "^[a-z0-9]+$",
                "presentable": false,
                "primaryKey": true,
                "required": true,
                "system": true,
                "type": "text"
          },
          {
                "hidden": false,
                "id": "relation5920481773",
                "name": "recebimento_id",
                "presentable": false,
                "primaryKey": false,
                "required": true,
                "system": false,
                "type": "relation",
                "cascadeDelete": false,
                "collectionId": recebimentos_clientesCollection.id,
                "displayFields": [],
                "maxSelect": 1,
                "minSelect": 0
          },
          {
                "hidden": false,
                "id": "relation8201947355",
                "name": "paciente_id",
                "presentable": false,
                "primaryKey": false,
                "required": true,
                "system": false,
                "type": "relation",
                "cascadeDelete": false,
                "collectionId": pacientesCollection.id,
                "displayFields": [],
                "maxSelect": 1,
                "minSelect": 0
          },
          {
                "hidden": false,
                "id": "text6483027195",
                "name": "mes",
                "presentable": false,
                "primaryKey": false,
                "required": true,
                "system": false,
                "type": "text",
                "autogeneratePattern": "",
                "max": 0,
                "min": 0,
                "pattern": ""
          },
          {
                "hidden": false,
                "id": "number1039485726",
                "name": "valor_recebimento",
                "presentable": false,
                "primaryKey": false,
                "required": true,
                "system": false,
                "type": "number",
                "max": null,
                "min": null,
                "onlyInt": false
          },
          {
                "hidden": false,
                "id": "date7264910385",
                "name": "data_recebimento",
                "presentable": false,
                "primaryKey": false,
                "required": true,
                "system": false,
                "type": "date",
                "max": "",
                "min": ""
          },
          {
                "hidden": false,
                "id": "select4857392016",
                "name": "metodo_recebimento",
                "presentable": false,
                "primaryKey": false,
                "required": false,
                "system": false,
                "type": "select",
                "maxSelect": 1,
                "values": [
                      "Dinheiro",
                      "Transferência",
                      "Cheque",
                      "Cartão"
                ]
          },
          {
                "hidden": false,
                "id": "text9174850362",
                "name": "observacoes",
                "presentable": false,
                "primaryKey": false,
                "required": false,
                "system": false,
                "type": "text",
                "autogeneratePattern": "",
                "max": 0,
                "min": 0,
                "pattern": ""
          },
          {
                "hidden": false,
                "id": "autodate2938471056",
                "name": "data_criacao",
                "presentable": false,
                "primaryKey": false,
                "required": false,
                "system": false,
                "type": "autodate",
                "onCreate": true,
                "onUpdate": false
          },
          {
                "hidden": false,
                "id": "autodate6047183925",
                "name": "created",
                "onCreate": true,
                "onUpdate": false,
                "presentable": false,
                "system": false,
                "type": "autodate"
          },
          {
                "hidden": false,
                "id": "autodate3195860472",
                "name": "updated",
                "onCreate": true,
                "onUpdate": true,
                "presentable": false,
                "system": false,
                "type": "autodate"
          }
    ],
    "id": "pbc_2851047693",
    "indexes": [],
    "listRule": "@request.auth.id != ''",
    "name": "historico_recebimentos",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''"
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("Collection already exists, skipping");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("pbc_2851047693");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
