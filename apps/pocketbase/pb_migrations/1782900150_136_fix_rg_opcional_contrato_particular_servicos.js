/// <reference path="../pb_data/types.d.ts" />
// Migration 136 — BUG-003 (homologação B15, 2026-07-17): torna o campo RG do
// responsável opcional na árvore JÁ PERSISTIDA do template
// `contrato-particular-servicos` (collection `sdp_templates`).
//
// CAUSA RAIZ: o template marcava RG como `obrigatorio: true`, mas os dois
// consumidores reais (ContratoViewModal.jsx "Gerar PDF/Word" e
// workflowExecutor.js na ativação automática de contrato) SEMPRE enviam
// `responsavelRg: ''` — não existe hoje campo de RG no cadastro de
// responsável/cliente (decisão anterior do PO, documentada no código-fonte
// desses dois arquivos). Resultado: TODO contrato, mesmo com os demais
// dados completos, falhava com ERR_PLACEHOLDER_NAO_RESOLVIDO ao gerar via
// SDP — confirmado em produção (Contrato CT-16072026-002, 2026-07-17).
//
// Este é apenas o backfill do DADO já persistido (a árvore da migration de
// seed, batch 1) — o código-fonte do template
// (`documentos-sdp/migracao-b13/contrato/contrato-particular-servicos/
// template.js`) já foi corrigido na mesma sessão; esta migration alinha o
// registro do Registry que já está no banco, sem o qual o código-fonte
// corrigido não teria efeito nenhum (o Registry hidrata a partir da
// collection, não do arquivo-fonte).
//
// Regra de negócio (temporária, registrar em DECISOES_PENDENTES.md): RG
// fica em branco e a linha correspondente é omitida no documento (ver
// correção em engine/render/renderers/html.js) até existir uma fonte real
// de dado de RG no domínio — quando isso acontecer, reavaliar se o campo
// volta a ser obrigatório.
migrate((app) => {
  const CODIGO = 'contrato-particular-servicos';
  let rec;
  try {
    rec = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO}"`);
  } catch (e) {
    rec = null;
  }
  if (!rec) {
    console.log(`[136-rg-opcional] Template "${CODIGO}" não encontrado em sdp_templates — nada a fazer.`);
    return;
  }

  const arvoreRaw = rec.get('arvore');
  if (!arvoreRaw) {
    console.log('[136-rg-opcional] arvore ausente — nada a fazer.');
    return;
  }

  // NOTA (mesma causa raiz das migrations 134/135): no JSVM do PocketBase,
  // `rec.get(campoJson)` retorna um wrapper Go cujo acesso direto a
  // propriedades/Object.keys() expõe a representação em bytes, não o objeto
  // decodificado — `Array.isArray(arvore.filhos)` chega a retornar `false`
  // mesmo com dado presente. O wrapper expõe um método `.string()` que
  // devolve o JSON real como texto; usamos isso para obter um objeto JS
  // plano e confiável via JSON.parse.
  let arvore;
  try {
    arvore = JSON.parse(arvoreRaw.string());
  } catch (e) {
    console.log('[136-rg-opcional] falha ao decodificar arvore via .string():', e.message);
    return;
  }
  if (!arvore || typeof arvore !== 'object') {
    console.log('[136-rg-opcional] arvore em formato inesperado após decodificação — nada a fazer.');
    return;
  }

  let alterado = false;
  function visitar(no) {
    if (!no || typeof no !== 'object') return;
    if (no.tipo === 'Field' && no.props && no.props.rotulo === 'RG' && no.props.obrigatorio === true) {
      no.props.obrigatorio = false;
      alterado = true;
    }
    if (Array.isArray(no.filhos)) {
      for (const filho of no.filhos) visitar(filho);
    }
  }
  for (const filho of (arvore.filhos ?? [])) visitar(filho);

  if (!alterado) {
    console.log('[136-rg-opcional] Campo RG já opcional (ou não encontrado na árvore) — nada a fazer.');
    return;
  }

  rec.set('arvore', arvore);
  app.save(rec);
  console.log(`[136-rg-opcional] Template "${CODIGO}": campo RG marcado como opcional (obrigatorio: false).`);
}, (app) => {
  const CODIGO = 'contrato-particular-servicos';
  try {
    const rec = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO}"`);
    const arvoreRaw = rec.get('arvore');
    const arvore = arvoreRaw ? JSON.parse(arvoreRaw.string()) : null;
    if (arvore && typeof arvore === 'object') {
      (function visitar(no) {
        if (!no || typeof no !== 'object') return;
        if (no.tipo === 'Field' && no.props && no.props.rotulo === 'RG') {
          no.props.obrigatorio = true;
        }
        if (Array.isArray(no.filhos)) {
          for (const filho of no.filhos) visitar(filho);
        }
      })({ filhos: arvore.filhos });
      rec.set('arvore', arvore);
      app.save(rec);
      console.log('[136-rg-opcional rollback] RG revertido para obrigatorio: true.');
    }
  } catch (e) {
    console.log('[136-rg-opcional rollback]', e.message);
  }
});
