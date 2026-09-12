/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-003 — Jornada Comercial Guiada, Bloco 1 (Fundação de dados) — ajuste final.
//
// Diretriz do usuário (2026-07-11): Visita Técnica registra o que foi
// ENCONTRADO no domicílio; Avaliação Técnica registra o que será
// NECESSÁRIO/PRESCRITO para o atendimento. São conceitos diferentes e devem
// ficar em campos separados (preserva histórico da visita e permite
// comparar observado x prescrito no futuro). `equipamentos_necessarios`
// (migration 090) já cobre o lado "equipamentos" da Visita; faltava o
// equivalente para insumos.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("visitas_tecnicas");
  if (!collection.fields.getByName("insumos_observados")) {
    collection.fields.add(new Field({
      "id": "text_vt_insumos_obs", "name": "insumos_observados", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }));
    app.save(collection);
    console.log("[096] visitas_tecnicas.insumos_observados criado.");
  } else {
    console.log("[096] Campo 'insumos_observados' já existe, ignorando.");
  }
}, (app) => {
  const collection = app.findCollectionByNameOrId("visitas_tecnicas");
  try { collection.fields.removeByName("insumos_observados"); } catch (e) {}
  app.save(collection);
});
