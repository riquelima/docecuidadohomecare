/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-003 — Jornada Comercial Guiada, Bloco 1 (Fundação de dados) — v2.
//
// Ajustes solicitados pelo usuário após validação conceitual do Bloco 1
// (2026-07-11), preparando a plataforma "para os próximos anos". Migration
// separada (não edita 090-094) — segue a convenção já estabelecida no
// projeto de nunca alterar uma migration já escrita, só empilhar a próxima.
// Nenhuma UI é tocada aqui — Bloco 1 permanece exclusivamente fundação de
// dados, como o usuário reforçou.
//
// 1. visitas_tecnicas: tipo_visita, resultado_visita, latitude, longitude
//    (geo prepara roteirização/comprovação de presença futura).
// 2. estudos_comerciais: avaliacao_tecnica_concluida (bool) — gatilho que os
//    workflows do Bloco 5 vão ler para liberar a Proposta automaticamente —
//    + data_conclusao + avaliado_por.
// 3. propostas.status_comercial: ciclo de vida PRÓPRIO da Proposta,
//    independente do catálogo de status do Lead (`leads_catalogos`) — a
//    Proposta não deve depender exclusivamente dele.
// 4. contratos.status_contratual: mesmo conceito, ciclo de vida próprio do
//    Contrato.
// 5. origem_execucao — padrão arquitetural (workflow_id/origem_execucao/
//    executado_por/executado_em) agora oficial para todo módulo futuro da
//    plataforma. Enum ampliado em TODAS as collections que já o possuem
//    (visitas_tecnicas, estudos_comerciais, propostas, contratos) para
//    evitar migrations futuras: manual | workflow | isa | api | importacao
//    (substitui "sistema" por "workflow", mais preciso — accionamento por
//    workflow_id já é o campo irmão que identifica QUAL automação rodou).
migrate((app) => {
  const NOVO_ENUM_ORIGEM = ["manual", "workflow", "isa", "api", "importacao"];

  const ampliarEnumOrigem = (nomeCollection, nomeCampo) => {
    const collection = app.findCollectionByNameOrId(nomeCollection);
    const campo = collection.fields.getByName(nomeCampo);
    if (!campo) {
      console.log(`[095] Campo '${nomeCampo}' não encontrado em '${nomeCollection}', ignorando.`);
      return;
    }
    campo.values = NOVO_ENUM_ORIGEM;
    app.save(collection);
    console.log(`[095] Enum '${nomeCampo}' ampliado em '${nomeCollection}'.`);
  };

  // ── 1. visitas_tecnicas ────────────────────────────────────────────────────
  {
    const collection = app.findCollectionByNameOrId("visitas_tecnicas");
    const existentes = new Set(collection.fields.map(f => f.name));
    const novoCampo = (def) => existentes.has(def.name) ? null : def;

    const campos = [
      novoCampo({
        "id": "select_vt_tipo_visita", "name": "tipo_visita", "type": "select",
        "required": false, "presentable": true, "system": false, "hidden": false,
        "maxSelect": 1, "values": ["inicial", "retorno", "supervisao", "comercial", "emergencial"],
      }),
      novoCampo({
        "id": "select_vt_resultado", "name": "resultado_visita", "type": "select",
        "required": false, "presentable": true, "system": false, "hidden": false,
        "maxSelect": 1, "values": ["apto", "apto_com_ressalvas", "reavaliar", "nao_apto"],
      }),
      novoCampo({
        "id": "num_vt_latitude", "name": "latitude", "type": "number",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "onlyInt": false, "min": null, "max": null,
      }),
      novoCampo({
        "id": "num_vt_longitude", "name": "longitude", "type": "number",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "onlyInt": false, "min": null, "max": null,
      }),
    ].filter(Boolean);

    campos.forEach(campo => collection.fields.add(new Field(campo)));
    app.save(collection);
    console.log(`[095] visitas_tecnicas expandida com ${campos.length} campo(s).`);
  }

  // ── 2. estudos_comerciais — gatilho de conclusão da Avaliação Técnica ─────
  {
    const collection = app.findCollectionByNameOrId("estudos_comerciais");
    const existentes = new Set(collection.fields.map(f => f.name));
    const novoCampo = (def) => existentes.has(def.name) ? null : def;

    const campos = [
      novoCampo({
        "id": "bool_ec_at_concluida", "name": "avaliacao_tecnica_concluida", "type": "bool",
        "required": false, "presentable": true, "system": false, "hidden": false,
      }),
      novoCampo({
        "id": "date_ec_at_conclusao", "name": "avaliacao_tecnica_data_conclusao", "type": "date",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "max": "", "min": "",
      }),
      novoCampo({
        "id": "text_ec_at_avaliado_por", "name": "avaliacao_tecnica_avaliado_por", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
      }),
    ].filter(Boolean);

    campos.forEach(campo => collection.fields.add(new Field(campo)));
    app.save(collection);
    console.log(`[095] estudos_comerciais expandida com ${campos.length} campo(s).`);
  }

  // ── 3. propostas — ciclo de vida próprio ──────────────────────────────────
  {
    const collection = app.findCollectionByNameOrId("propostas");
    if (!collection.fields.getByName("status_comercial")) {
      collection.fields.add(new Field({
        "id": "select_pr_status_comercial", "name": "status_comercial", "type": "select",
        "required": false, "presentable": true, "system": false, "hidden": false,
        "maxSelect": 1, "values": ["em_elaboracao", "gerada", "enviada", "em_negociacao", "aprovada", "reprovada", "cancelada"],
      }));
      app.save(collection);
      console.log("[095] propostas.status_comercial criado.");
    }
  }

  // ── 4. contratos — ciclo de vida próprio ──────────────────────────────────
  {
    const collection = app.findCollectionByNameOrId("pbc_contratos");
    if (!collection.fields.getByName("status_contratual")) {
      collection.fields.add(new Field({
        "id": "select_ct_status_contratual", "name": "status_contratual", "type": "select",
        "required": false, "presentable": true, "system": false, "hidden": false,
        "maxSelect": 1, "values": ["em_elaboracao", "gerado", "enviado", "aguardando_assinatura", "assinado", "ativo", "encerrado", "cancelado"],
      }));
      app.save(collection);
      console.log("[095] contratos.status_contratual criado.");
    }
  }

  // ── 5. Ampliar enum origem_execucao em todas as collections que já o têm ──
  ampliarEnumOrigem("visitas_tecnicas", "origem_execucao");
  ampliarEnumOrigem("estudos_comerciais", "avaliacao_tecnica_origem_execucao");
  ampliarEnumOrigem("propostas", "origem_execucao");
  ampliarEnumOrigem("pbc_contratos", "origem_execucao");

  console.log("[095] ✓ Ajustes do Bloco 1 v2 aplicados.");
}, (app) => {
  const remover = (nomeCollection, campos) => {
    try {
      const collection = app.findCollectionByNameOrId(nomeCollection);
      campos.forEach(nome => { try { collection.fields.removeByName(nome); } catch (e) {} });
      app.save(collection);
    } catch (e) {}
  };

  remover("visitas_tecnicas", ["tipo_visita", "resultado_visita", "latitude", "longitude"]);
  remover("estudos_comerciais", ["avaliacao_tecnica_concluida", "avaliacao_tecnica_data_conclusao", "avaliacao_tecnica_avaliado_por"]);
  remover("propostas", ["status_comercial"]);
  remover("pbc_contratos", ["status_contratual"]);

  // Reverter enum de origem_execucao para o vocabulário original (melhor
  // esforço — se algum registro já usa "workflow"/"api"/"importacao", a
  // gravação desses registros passará a falhar validação, o que é esperado
  // num rollback).
  const restaurarEnum = (nomeCollection, nomeCampo) => {
    try {
      const collection = app.findCollectionByNameOrId(nomeCollection);
      const campo = collection.fields.getByName(nomeCampo);
      if (campo) { campo.values = ["manual", "sistema", "isa"]; app.save(collection); }
    } catch (e) {}
  };
  restaurarEnum("visitas_tecnicas", "origem_execucao");
  restaurarEnum("estudos_comerciais", "avaliacao_tecnica_origem_execucao");
  restaurarEnum("propostas", "origem_execucao");
  restaurarEnum("pbc_contratos", "origem_execucao");
});
