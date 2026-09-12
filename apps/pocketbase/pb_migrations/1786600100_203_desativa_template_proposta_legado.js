/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-014 — desativação controlada do template legado da Proposta.
//
// §5 do comando do PO: os templates antigos não são excluídos. Eles são
// ARQUIVADOS, depois que os premium já estão publicados (migration 202,
// aplicada antes desta por ordem de timestamp). O histórico e a
// rastreabilidade permanecem íntegros: o registro continua no banco, com
// suas versões, apenas fora do estado `publicado`.
//
// POR QUE ARQUIVAR EM VEZ DE DEIXAR CONVIVENDO:
//
//   Enquanto o legado continuar `publicado`, ele continua alcançável — e um
//   defeito no caminho novo se manifesta como "o documento saiu, só que com
//   o layout velho", que é indistinguível de sucesso para quem não está
//   comparando pixel. Foi exatamente assim que três dos quatro call-sites da
//   Proposta passaram a emitir um documento estruturalmente diferente com o
//   mesmo `codigo_template_sdp`, sem ninguém notar. O resolvedor premium
//   (`documentos-premium/resolucao.js`) já recusa qualquer fallback; esta
//   migration fecha a porta também no dado.
//
// Os documentos JÁ GERADOS que apontam para `proposta-comercial` continuam
// legíveis: `documentos_gerados` guarda o conteúdo e o snapshot da emissão,
// não uma referência viva ao template. Arquivar o template não altera
// nenhum documento histórico.
//
// Idempotência por VALOR: só escreve quando o estado ainda é `publicado`.

migrate((app) => {
  const CODIGO_LEGADO = 'proposta-comercial';
  const ESTADO_ALVO = 'arquivado';

  let registro;
  try {
    registro = app.findFirstRecordByFilter('sdp_templates', 'codigo = {:c}', { c: CODIGO_LEGADO });
  } catch (e) {
    console.log('[203] template legado ausente — nada a desativar.');
    return null;
  }

  if (registro.get('estado') === ESTADO_ALVO) {
    console.log('[203] template legado já está arquivado — nada a fazer.');
    return null;
  }

  // Guarda de segurança: não desativa o legado se os premium não estiverem
  // publicados. Sem isto, uma aplicação parcial das migrations deixaria o
  // sistema sem NENHUM template de proposta ativo, e a falha apareceria
  // tarde, no momento da emissão, em vez de aqui.
  const premium = ['proposta-completa-premium', 'proposta-simplificada-premium'];
  for (const codigo of premium) {
    let ativo = null;
    try {
      ativo = app.findFirstRecordByFilter('sdp_templates', 'codigo = {:c}', { c: codigo });
    } catch (e) {
      ativo = null;
    }
    if (!ativo || ativo.get('estado') !== 'publicado') {
      throw new Error(`[203] abortado: o template premium "${codigo}" não está publicado. `
        + 'Aplique a migration 202 antes desta — o legado não é desativado sem substituto ativo.');
    }
  }

  registro.set('estado', ESTADO_ALVO);
  registro.set('atualizado_em', new Date().toISOString());
  app.save(registro);
  console.log(`[203] template legado "${CODIGO_LEGADO}" arquivado (id ${registro.id}).`);
  return null;
}, (app) => {
  const CODIGO_LEGADO = 'proposta-comercial';
  let registro;
  try {
    registro = app.findFirstRecordByFilter('sdp_templates', 'codigo = {:c}', { c: CODIGO_LEGADO });
  } catch (e) {
    console.log('[203][down] template legado ausente.');
    return null;
  }
  if (registro.get('estado') !== 'arquivado') {
    console.log('[203][down] template legado não está arquivado — nada a reverter.');
    return null;
  }
  registro.set('estado', 'publicado');
  app.save(registro);
  console.log('[203][down] template legado reativado.');
  return null;
});
