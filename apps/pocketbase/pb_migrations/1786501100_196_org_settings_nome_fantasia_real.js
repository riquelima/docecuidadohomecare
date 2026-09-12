/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-013 — campanha "pipeline documental premium em ambiente principal"
// (13/08/2026). CAUSA RAIZ do vazamento de "Salutis Care OS" no CORPO e no
// HISTÓRICO DE REVISÕES da Proposta Comercial (verificado nos PDFs reais
// exportados pela produção, rodadas 10/11/12 de teste do PO):
//
// O placeholder `{{empresa.nome}}` do documento resolve, corretamente, a
// partir da MARCA documental (`resolverMarcaDocumental` → CompanyTheme →
// `organization_settings.trade_name`). O código está certo e fail-closed —
// o DADO é que estava errado: `trade_name` (Nome Fantasia) da organização
// estava preenchido com "Salutis Care OS", que é o nome do PRODUTO
// (plataforma), não o nome fantasia da empresa operadora. Regra do PO
// (comando único, §11): "Salutis Care OS" NÃO pode aparecer em conteúdo
// institucional, cabeçalho, rodapé, autor, histórico, assinatura ou
// metadados visíveis de documento.
//
// Valor correto: "Doce Cuidado Home Care" — nome fantasia real da operação
// (consistente com o domínio institucional docecuidadohomecare.com.br já
// cadastrado nesta mesma linha de organization_settings, com o e-mail
// comercial@docecuidadohomecare.com.br e com todo o material de marca do
// repositório: logo_doce_cuidado_*.png, contexts da migração B13 etc.).
//
// Idempotência por COMPARAÇÃO DE VALOR (lição das migrations 193/194):
// só corrige quando o valor atual é exatamente o nome do produto — se o
// usuário já corrigiu manualmente (ou personalizar depois), esta migration
// nunca sobrescreve.
migrate((app) => {
  const NOME_PRODUTO = 'Salutis Care OS';
  const NOME_FANTASIA_REAL = 'Doce Cuidado Home Care';

  const linhas = arrayOf(new DynamicModel({ id: '', trade_name: '' }));
  app.db().newQuery('SELECT id, trade_name FROM organization_settings').all(linhas);

  let n = 0;
  for (const org of linhas) {
    if (org.trade_name !== NOME_PRODUTO) continue; // idempotente / já correto
    app.db().newQuery('UPDATE organization_settings SET trade_name = {:novo} WHERE id = {:id}')
      .bind({ novo: NOME_FANTASIA_REAL, id: org.id }).execute();
    n += 1;
  }
  console.log(`[196] ${n} organização(ões) com Nome Fantasia corrigido (produto → nome real).`);
}, (app) => {
  // Rollback simétrico: restaura o valor anterior APENAS onde esta migration
  // atuou (onde hoje está o nome fantasia real que ela gravou).
  const NOME_PRODUTO = 'Salutis Care OS';
  const NOME_FANTASIA_REAL = 'Doce Cuidado Home Care';

  const linhas = arrayOf(new DynamicModel({ id: '', trade_name: '' }));
  app.db().newQuery('SELECT id, trade_name FROM organization_settings').all(linhas);
  for (const org of linhas) {
    if (org.trade_name !== NOME_FANTASIA_REAL) continue;
    app.db().newQuery('UPDATE organization_settings SET trade_name = {:antigo} WHERE id = {:id}')
      .bind({ antigo: NOME_PRODUTO, id: org.id }).execute();
  }
});
