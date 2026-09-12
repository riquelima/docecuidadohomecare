/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-014 — grafia da razão social no documento.
//
// Decisão do PO de 15/08/2026 (6ª rodada): a razão social passa a ser escrita
// "GWF Gestão e Intermediação de Cuidadores Ltda", sem o hífen depois da
// sigla.
//
// A correção é no CADASTRO, não no renderizador. Tratar isso no documento
// seria um `replace` sobre o nome da empresa dentro de um template — o tipo
// de remendo que, meses depois, ninguém sabe explicar e que diverge do que a
// tela de Configurações mostra.
//
// IDEMPOTENTE E CONSERVADORA: só troca se o valor for exatamente o anterior.
// Se o PO já tiver corrigido pela interface, ou escrito outra coisa, a
// migration não encosta.

const ANTES = 'GWF - Gestão e Intermediação de Cuidadores Ltda';
const DEPOIS = 'GWF Gestão e Intermediação de Cuidadores Ltda';

migrate((app) => {
  let registro = null;
  try {
    registro = app.findFirstRecordByFilter('organization_settings', 'slug = {:s}', { s: 'main' });
  } catch (e) {
    registro = null;
  }
  if (!registro) {
    console.log('[207] registro main ausente — nada a corrigir.');
    return;
  }

  const atual = String(registro.get('name') || '').trim();
  if (atual !== ANTES) {
    console.log(`[207] razão social não corresponde ao valor anterior ("${atual}") — preservada.`);
    return;
  }

  registro.set('name', DEPOIS);
  app.save(registro);
  console.log(`[207] razão social atualizada para "${DEPOIS}".`);
}, (app) => {
  try {
    const registro = app.findFirstRecordByFilter('organization_settings', 'slug = {:s}', { s: 'main' });
    if (String(registro.get('name') || '').trim() !== DEPOIS) return;
    registro.set('name', ANTES);
    app.save(registro);
    console.log('[207][down] razão social revertida.');
  } catch (e) {
    console.log('[207][down] nada a desfazer: ' + e);
  }
});
