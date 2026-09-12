/// <reference path="../pb_data/types.d.ts" />
// Migration 084 — TASK-CRM-008 (padronização documental: Ata/Proposta/Contrato).
//
// documentContextBuilder.js hardcodava o namespace EMPRESA quase todo vazio
// (só nome/razao_social preenchidos) e NUNCA consultava organization_settings
// (migration 065), mesmo essa collection já existindo com o schema certo.
// Corrigido no código (documentContextBuilder.js) nesta mesma sprint — esta
// migration faz a outra metade: preenche o registro 'main' com os dados reais
// da empresa (fonte: Cartão CNPJ, ver memória 'dados-oficiais-empresa') e
// adiciona 2 campos que faltavam no schema para o bloco de assinatura da
// CONTRATADA no Contrato (responsavel_legal, cpf_responsavel_legal) + site.
//
// Idempotente: só adiciona campos que ainda não existem; upsert do registro
// 'main' por slug.
migrate((app) => {
  const collection = app.findCollectionByNameOrId('organization_settings');

  const camposExistentes = new Set(collection.fields.map(f => f.name));
  const novoCampo = (def) => {
    if (camposExistentes.has(def.name)) {
      console.log(`[084-org-settings] Campo '${def.name}' já existe, ignorando.`);
      return null;
    }
    return def;
  };

  const campos = [
    novoCampo({
      "id": "text_org_site", "name": "site", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "min": 0, "max": 200, "pattern": "",
    }),
    novoCampo({
      "id": "text_org_resp_legal", "name": "responsavel_legal", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "min": 0, "max": 200, "pattern": "",
    }),
    novoCampo({
      "id": "text_org_cpf_resp_legal", "name": "cpf_responsavel_legal", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "min": 0, "max": 20, "pattern": "",
    }),
  ].filter(Boolean);

  if (campos.length > 0) {
    campos.forEach(campo => collection.fields.add(new Field(campo)));
    app.save(collection);
  }

  // Upsert do registro 'main' com os dados reais (Cartão CNPJ, emitido 21/04/2026).
  let rec;
  try {
    rec = app.findFirstRecordByFilter('organization_settings', 'slug = "main"');
  } catch (e) {
    rec = null;
  }
  if (!rec) {
    console.log('[084-org-settings] Registro "main" não encontrado — nada a preencher (migration 065 deveria tê-lo criado).');
    return;
  }

  rec.set('name', 'GWF INTERMEDIAÇÃO E GESTÃO DE CUIDADORES LTDA');
  rec.set('trade_name', 'Doce Cuidado Home Care');
  rec.set('document', '65.800.822/0001-00');
  rec.set('phone', '(16) 8125-8339');
  rec.set('email', 'comercial@docecuidadohomecare.com.br');
  rec.set('site', 'docecuidadohomecare.com.br');
  rec.set('address', {
    logradouro: 'R. Abrão Caixe, 430',
    complemento: 'Apto 138, Condomínio Itamaraty',
    bairro: 'Jardim Irajá',
    cidade: 'Ribeirão Preto',
    uf: 'SP',
    cep: '14020-630',
  });
  rec.set('responsavel_legal', 'Fernanda Eulália Pimentel Mansur');
  rec.set('cpf_responsavel_legal', '036.417.196-07');
  app.save(rec);
  console.log('[084-org-settings] Registro "main" atualizado com dados reais da empresa.');
}, (app) => {
  const collection = app.findCollectionByNameOrId('organization_settings');
  ['site', 'responsavel_legal', 'cpf_responsavel_legal'].forEach(nome => {
    collection.fields.removeByName(nome);
  });
  app.save(collection);
});
