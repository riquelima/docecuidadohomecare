/// <reference path="../pb_data/types.d.ts" />
// Migration 120 — Correção de dados de implantação para a Brand Layer da SDP (B10).
//
// CONTEXTO (DDS-1 · B10 · Ata de Reunião v1.0): a Brand Layer da SDP
// (07_BRAND_LAYER.md · dds/brand-layer/index.js) é fail-closed por contrato
// (SC-ARQ-05): resolverCompanyTheme() exige trade_name, document (CNPJ) e
// logo preenchidos em organization_settings, sob pena de ERR_BRAND_INCOMPLETO.
//
// A migration 084 (organization_settings_dados_reais) já declarava os valores
// reais da empresa (trade_name, document, phone, email — fonte: Cartão CNPJ),
// mas o registro "main" em produção está com esses campos vazios (trade_name,
// document, phone, email) — só site/responsavel_legal/cpf_responsavel_legal
// persistiram. Esta migration RESTAURA exatamente os valores já homologados
// pela 084 (nenhum dado novo, nenhuma decisão de negócio nova) e ACRESCENTA
// apenas o campo que a 084 nunca preencheu: `logo` — como REFERÊNCIA de asset
// gerenciado (`/branding/doce-cuidado-logo.svg`, servido por apps/web/public/),
// nunca como data-URI embutido (anti-padrão explícito da própria SDP —
// SC-FUND-03, migs 077/085 citadas como anti-padrão em 02_DDS_STABILITY_CONTRACT.md).
//
// ESCOPO ESTRITO (autorização do PO, B10): dado de implantação (seed), zero
// alteração de schema, zero alteração da Brand Layer, zero exceção ou
// fallback novo no comportamento fail-closed da SDP — apenas completar os
// dados obrigatórios já especificados em 07_BRAND_LAYER.md §2 para a
// implantação atual (slug "main").
//
// Idempotente: só escreve campos que ainda estão vazios; não sobrescreve
// valores diferentes que um administrador tenha definido manualmente.
migrate((app) => {
  let rec;
  try {
    rec = app.findFirstRecordByFilter('organization_settings', 'slug = "main"');
  } catch (e) {
    rec = null;
  }
  if (!rec) {
    console.log('[120-brand-layer] Registro "main" não encontrado — nada a corrigir.');
    return;
  }

  const setSeVazio = (campo, valor) => {
    const atual = rec.get(campo);
    if (atual === '' || atual === null || atual === undefined) {
      rec.set(campo, valor);
      console.log(`[120-brand-layer] Campo '${campo}' preenchido.`);
    } else {
      console.log(`[120-brand-layer] Campo '${campo}' já preenchido ("${atual}") — mantido.`);
    }
  };

  // Valores já homologados pela migration 084 (restauração, não decisão nova).
  setSeVazio('trade_name', 'Doce Cuidado Home Care');
  setSeVazio('document', '65.800.822/0001-00');
  setSeVazio('phone', '(16) 8125-8339');
  setSeVazio('email', 'comercial@docecuidadohomecare.com.br');

  // Novo nesta migration: logo como referência de asset gerenciado (nunca data-URI).
  setSeVazio('logo', '/branding/doce-cuidado-logo.svg');

  app.save(rec);
  console.log('[120-brand-layer] organization_settings "main" — dados de implantação da Brand Layer completos.');
}, (app) => {
  // Rollback: reverte apenas o campo introduzido por esta migration (logo).
  // trade_name/document/phone/email já eram esperados pela migration 084 —
  // não revertemos para não reabrir a lacuna que esta migration corrige.
  try {
    const rec = app.findFirstRecordByFilter('organization_settings', 'slug = "main"');
    if (rec && rec.get('logo') === '/branding/doce-cuidado-logo.svg') {
      rec.set('logo', '');
      app.save(rec);
    }
  } catch (e) {
    console.log('[120-brand-layer rollback]', e.message);
  }
});
