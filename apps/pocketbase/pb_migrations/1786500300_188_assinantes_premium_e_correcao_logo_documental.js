/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-012 — rodada de CORREÇÕES da auditoria do PO (itens 3 e 5).
//
// 1. ASSINANTES INSTITUCIONAIS PREMIUM (item 3): substitui o seed curto da
//    migration 186 pelo conteúdo exato aprovado — nome completo, cargo,
//    ATIVO DE ASSINATURA tratado e proporção (metadado de apresentação):
//      Fernanda Pimentel Mansur — Enfermeira | Diretora Técnica
//        → /branding/assinaturas/assinatura_fernanda_tratada.png
//      William Mansur — Diretor Comercial
//        → /branding/assinaturas/assinatura_william_tratada.png
//    As imagens aparecem em Preview, PDF e DOCX (word/media). A atualização
//    só substitui o seed ANTIGO da 186 (nomes curtos, sem ativo) — uma
//    lista já editada conscientemente pelo usuário não é tocada.
//
// 2. CORREÇÃO DO LOGO DOCUMENTAL (item 5): a primeira versão da migration
//    186 copiava automaticamente `logo` → `logo_documentos`. A regra
//    aprovada é NENHUM seed/fallback — o campo documental vazio permanece
//    vazio até configuração consciente. Esta migration LIMPA o valor de
//    `logo_documentos` que seja comprovadamente o seed automático (idêntico
//    ao `logo` da interface); um valor configurado de forma independente é
//    preservado.
//
// Leitura/escrita via SQL cru (DynamicModel) — causa raiz do JSVM
// documentada na migration 185. Idempotente.
migrate((app) => {
  const SEED_ANTIGO = JSON.stringify([
    { nome: 'Fernanda', papel: 'Enfermeira | Diretora Técnica' },
    { nome: 'William', papel: 'Diretor Comercial' },
  ]);
  const SEED_PREMIUM = JSON.stringify([
    {
      nome: 'Fernanda Pimentel Mansur',
      papel: 'Enfermeira | Diretora Técnica',
      assinatura: '/branding/assinaturas/assinatura_fernanda_tratada.png',
      proporcao: 1.335, // 964×722 (ativo real tratado — SHA-256 92fd3215…d35534)
    },
    {
      nome: 'William Mansur',
      papel: 'Diretor Comercial',
      assinatura: '/branding/assinaturas/assinatura_william_tratada.png',
      proporcao: 4.557, // 957×210 (ativo real tratado — SHA-256 36221ec9…a4ae19)
    },
  ]);

  const linhas = arrayOf(new DynamicModel({ id: '', logo: '', logo_documentos: '', assinantes_institucionais: '' }));
  app.db().newQuery(
    "SELECT id, COALESCE(logo, '') AS logo, COALESCE(logo_documentos, '') AS logo_documentos, "
    + "COALESCE(assinantes_institucionais, '') AS assinantes_institucionais FROM organization_settings",
  ).all(linhas);

  for (const l of linhas) {
    // 1. assinantes premium — substitui apenas o seed antigo da 186 (ou vazio)
    const atual = String(l.assinantes_institucionais || '').trim();
    let atualNormalizado = null;
    try { atualNormalizado = JSON.stringify(JSON.parse(atual)); } catch (e) { atualNormalizado = null; }
    const ehSeedAntigo = !atual || atual === 'null' || atual === '[]' || atualNormalizado === SEED_ANTIGO;
    if (ehSeedAntigo && atualNormalizado !== SEED_PREMIUM) {
      app.db().newQuery('UPDATE organization_settings SET assinantes_institucionais = {:v} WHERE id = {:id}')
        .bind({ v: SEED_PREMIUM, id: l.id }).execute();
      console.log(`[188] organization_settings ${l.id}: assinantes institucionais PREMIUM aplicados (Fernanda Pimentel Mansur / William Mansur, com ativos).`);
    }

    // 2. limpeza do seed automático indevido de logo_documentos
    const logoDoc = String(l.logo_documentos || '').trim();
    const logoPrincipal = String(l.logo || '').trim();
    if (logoDoc && logoDoc === logoPrincipal) {
      app.db().newQuery("UPDATE organization_settings SET logo_documentos = '' WHERE id = {:id}")
        .bind({ id: l.id }).execute();
      console.log(`[188] organization_settings ${l.id}: logo_documentos (seed automático idêntico ao Logo Principal) limpo — configuração consciente exigida.`);
    }
  }
}, (app) => {
  // down(): não restaura o seed antigo nem o seed de logo (estados
  // incorretos por definição da regra aprovada) — nada a desfazer com
  // segurança. Registrado para auditoria.
  console.log('[188] down(): sem reversão automática (o estado anterior era o defeito corrigido).');
});
