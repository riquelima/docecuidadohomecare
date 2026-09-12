/// <reference path="../pb_data/types.d.ts" />
// Migration 140 — renomeia o template LEGADO (collection `templates`, id
// `gdvwuobqvu9jrag`, o único "Contrato" ainda publicado/em uso real após a
// exclusão do órfão na migration 139) de "Contrato de Prestação de Serviços
// — Particular" para "Contrato Particular de Prestação de Serviços".
//
// ATENÇÃO — mudança coordenada, não é só dado: o `nome` deste registro é
// usado como CHAVE DE BUSCA EXATA em produção (`nome = "..." && ativo =
// true`) por `gerarDocumentoViaSdp` (`geracao-consumidor/index.js`), chamado
// a partir de:
//   - apps/web/src/components/ContratoViewModal.jsx:28 (NOME_TEMPLATE_CONTRATO)
//   - apps/web/src/lib/workflowEngine/workflowExecutor.js:1183 (NOME_TEMPLATE_CONTRATO)
// Essas 2 constantes (+ a descrição em workflowDefinitions.js:1124, só texto)
// foram atualizadas para o novo nome NA MESMA ENTREGA que esta migration —
// nunca aplicar esta migration sem esse código atualizado junto (e vice-versa),
// sob risco de quebrar a geração de contrato ("Modelo não encontrado ou inativo").
migrate((app) => {
  const ID = 'gdvwuobqvu9jrag';
  const NOME_ANTIGO = 'Contrato de Prestação de Serviços — Particular';
  const NOME_NOVO = 'Contrato Particular de Prestação de Serviços';

  let tpl;
  try { tpl = app.findRecordById('templates', ID); } catch (e) { tpl = null; }
  if (!tpl) {
    console.log(`[140-rename] template "${ID}" não encontrado em "templates" — nada a fazer.`);
    return;
  }

  const nomeAtual = tpl.get('nome');
  if (nomeAtual !== NOME_ANTIGO) {
    console.log(`[140-rename] nome atual é "${nomeAtual}" (esperado "${NOME_ANTIGO}") — não alterado, estado já mudou.`);
    return;
  }

  tpl.set('nome', NOME_NOVO);
  app.save(tpl);
  console.log(`[140-rename] template "${ID}": nome "${NOME_ANTIGO}" -> "${NOME_NOVO}".`);
}, (app) => {
  const ID = 'gdvwuobqvu9jrag';
  const NOME_ANTIGO = 'Contrato de Prestação de Serviços — Particular';
  let tpl;
  try { tpl = app.findRecordById('templates', ID); } catch (e) { tpl = null; }
  if (!tpl) return;
  tpl.set('nome', NOME_ANTIGO);
  app.save(tpl);
  console.log(`[140-rename][down] template "${ID}": nome revertido para "${NOME_ANTIGO}".`);
});
