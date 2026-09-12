/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-001 — Catálogos configuráveis do CRM (Origem/Temperatura/Status
// do Pipeline). "Melhoria obrigatória #3": estes valores NÃO podem ficar
// hardcoded no código nem no schema — mesmo princípio já usado em
// `tipos_atendimento` (Motor de Escalas, migration 024): uma collection
// única, com fallback estático em caso de falha de leitura (ver
// `useLeadCatalogos.js`).
//
// Uma única collection (`leads_catalogos`, campo `tipo`) para os 3
// catálogos, em vez de 3 collections separadas — decisão deliberada para
// não multiplicar collections triviais (mesmo padrão de simplicidade já
// usado no projeto); `tipo` é o único campo com valores fixos aqui, porque
// é a taxonomia estrutural dos PRÓPRIOS catálogos (não o conteúdo
// configurável em si).
migrate((app) => {
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "leads_catalogos",
    "type": "base",
    "system": false,
    "id": "pbc_leads_cat",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_lc_tipo_codigo` ON `leads_catalogos` (`tipo`,`codigo`)",
      "CREATE INDEX `idx_lc_ativo` ON `leads_catalogos` (`ativo`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_lc_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "select_lc_tipo", "name": "tipo", "type": "select", "required": true, "presentable": false, "system": false, "maxSelect": 1, "values": ["origem", "temperatura", "status"] },
      { "hidden": false, "id": "text_lc_codigo", "name": "codigo", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_lc_nome", "name": "nome", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_lc_cor", "name": "cor", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "num_lc_ordem", "name": "ordem", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true },
      { "hidden": false, "id": "bool_lc_ativo", "name": "ativo", "type": "bool", "required": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_lc_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_lc_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("leads_catalogos já existe"); return; } throw e; }

  // ── Seeds — catálogo oficial inicial (todos editáveis depois via UI) ──────
  const seeds = [
    // Origem
    { tipo: 'origem', codigo: 'google',     nome: 'Google',      ordem: 1,  cor: '#4285F4' },
    { tipo: 'origem', codigo: 'instagram',  nome: 'Instagram',   ordem: 2,  cor: '#E1306C' },
    { tipo: 'origem', codigo: 'facebook',   nome: 'Facebook',    ordem: 3,  cor: '#1877F2' },
    { tipo: 'origem', codigo: 'whatsapp',   nome: 'WhatsApp',    ordem: 4,  cor: '#25D366' },
    { tipo: 'origem', codigo: 'telefone',   nome: 'Telefone',    ordem: 5,  cor: '#6B7280' },
    { tipo: 'origem', codigo: 'site',       nome: 'Site',        ordem: 6,  cor: '#0EA5E9' },
    { tipo: 'origem', codigo: 'indicacao',  nome: 'Indicação',   ordem: 7,  cor: '#10B981' },
    { tipo: 'origem', codigo: 'hospital',   nome: 'Hospital',    ordem: 8,  cor: '#EF4444' },
    { tipo: 'origem', codigo: 'medico',     nome: 'Médico',      ordem: 9,  cor: '#8B5CF6' },
    { tipo: 'origem', codigo: 'parceiro',   nome: 'Parceiro',    ordem: 10, cor: '#F59E0B' },
    { tipo: 'origem', codigo: 'outro',      nome: 'Outro',       ordem: 99, cor: '#6B7280' },
    // Temperatura — "apenas para acompanhamento, nunca regra automática"
    { tipo: 'temperatura', codigo: 'frio',    nome: 'Frio',    ordem: 1, cor: '#60A5FA' },
    { tipo: 'temperatura', codigo: 'morno',   nome: 'Morno',   ordem: 2, cor: '#FBBF24' },
    { tipo: 'temperatura', codigo: 'quente',  nome: 'Quente',  ordem: 3, cor: '#F87171' },
    { tipo: 'temperatura', codigo: 'fechado', nome: 'Fechado', ordem: 4, cor: '#34D399' },
    { tipo: 'temperatura', codigo: 'perdido', nome: 'Perdido', ordem: 5, cor: '#9CA3AF' },
    // Status — Pipeline Oficial (ordem = ordem do funil)
    { tipo: 'status', codigo: 'novo_lead',        nome: 'Novo Lead',        ordem: 1,  cor: '#94A3B8' },
    { tipo: 'status', codigo: 'contato_inicial',  nome: 'Contato Inicial',  ordem: 2,  cor: '#60A5FA' },
    { tipo: 'status', codigo: 'em_atendimento',   nome: 'Em Atendimento',   ordem: 3,  cor: '#38BDF8' },
    { tipo: 'status', codigo: 'pre_triagem',      nome: 'Pré-Triagem',      ordem: 4,  cor: '#818CF8' },
    { tipo: 'status', codigo: 'qualificado',      nome: 'Qualificado',      ordem: 5,  cor: '#A78BFA' },
    { tipo: 'status', codigo: 'estudo_comercial', nome: 'Estudo Comercial', ordem: 6,  cor: '#C084FC' },
    { tipo: 'status', codigo: 'proposta_enviada', nome: 'Proposta Enviada',ordem: 7,  cor: '#F472B6' },
    { tipo: 'status', codigo: 'negociacao',       nome: 'Negociação',       ordem: 8,  cor: '#FB923C' },
    { tipo: 'status', codigo: 'ganho',            nome: 'Ganho',            ordem: 9,  cor: '#34D399' },
    { tipo: 'status', codigo: 'perdido',          nome: 'Perdido',          ordem: 10, cor: '#F87171' },
    { tipo: 'status', codigo: 'cancelado',        nome: 'Cancelado',        ordem: 11, cor: '#9CA3AF' },
  ];

  const col = app.findCollectionByNameOrId("leads_catalogos");
  seeds.forEach(s => {
    try {
      app.findFirstRecordByFilter("leads_catalogos", `tipo = "${s.tipo}" && codigo = "${s.codigo}"`);
      // já existe — não duplica
    } catch (e) {
      const r = new Record(col);
      r.set("tipo", s.tipo); r.set("codigo", s.codigo); r.set("nome", s.nome);
      r.set("ordem", s.ordem); r.set("cor", s.cor); r.set("ativo", true);
      app.save(r);
    }
  });
  console.log("[038-leads_catalogos] seeds inseridos.");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_leads_cat")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
