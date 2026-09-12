/// <reference path="../pb_data/types.d.ts" />
// SDP CUTOVER FINAL — Etapa 3 (2026-07-22): Backfill de `categoria_documento`
// / `codigo_template_sdp` para documentos já existentes.
//
// Migração de DADOS — nenhuma alteração de schema (campos já criados na
// migration 155). Preenche os documentos existentes a partir de duas fontes,
// nesta ordem de preferência (nunca inventa dado novo, só promove o que já
// existe):
//
//   1. `dados_snapshot._meta.codigo_sdp` (gravado por `gerarDocumentoViaSdp`
//      desde o Cutover SDP) → busca o template em `sdp_templates` por
//      `codigo` → usa `categoria` de lá. Caminho preferido: é a MESMA fonte
//      que o write-path passa a usar a partir de agora (migration 155 +
//      atualização de `geracao-consumidor/index.js`).
//   2. Documentos sem `_meta.codigo_sdp` (gerados antes do Cutover SDP, pelo
//      motor legado `documentEngine/index.js`) → usam a relation legada
//      `template_id` (ainda presente no registro, nunca removida) → busca
//      `templates` por id → usa `categoria` de lá. Único uso remanescente de
//      `templates` neste projeto: leitura histórica, one-time, nesta
//      migration — nunca mais em runtime.
//
// Critério: só preenche quando `categoria_documento` estiver vazio E uma das
// duas fontes acima resolver um valor não-vazio — nunca sobrescreve um valor
// já preenchido, mesmo critério de não-substituição silenciosa já usado nas
// migrations 122/142. Documentos sem nenhuma das duas fontes (ex.:
// `dados_snapshot` ausente/corrompido e `template_id` vazio) permanecem sem
// categoria — a UI trata ausência como "—"/fora do filtro, nunca uma
// categoria simulada.
migrate((app) => {
  const stats = {
    avaliados: 0,
    atualizadosViaSdp: 0,
    atualizadosViaLegado: 0,
    puladosJaTinhaCategoria: 0,
    puladosSemFonte: 0,
    puladosTemplateSdpNaoEncontrado: 0,
    puladosTemplateLegadoNaoEncontrado: 0,
    errosSave: 0,
  };

  // Cache local para não repetir a mesma consulta a `sdp_templates`/`templates`
  // várias vezes quando muitos documentos compartilham o mesmo template.
  const cacheSdp = new Map();    // codigo_sdp -> { categoria } | null
  const cacheLegado = new Map(); // template_id -> { categoria } | null

  function resolverCategoriaSdp(codigoSdp) {
    if (cacheSdp.has(codigoSdp)) return cacheSdp.get(codigoSdp);
    let resultado = null;
    try {
      const encontrados = app.findRecordsByFilter(
        'sdp_templates',
        `codigo = "${codigoSdp}"`,
        '-created',
        1,
        0
      );
      if (encontrados && encontrados.length > 0) {
        resultado = { categoria: encontrados[0].get('categoria') || null };
      }
    } catch (e) {
      console.warn(`[156][AVISO] Falha ao buscar sdp_templates por codigo="${codigoSdp}": ${e.message}`);
    }
    cacheSdp.set(codigoSdp, resultado);
    return resultado;
  }

  function resolverCategoriaLegado(templateId) {
    if (cacheLegado.has(templateId)) return cacheLegado.get(templateId);
    let resultado = null;
    try {
      const tpl = app.findRecordById('templates', templateId);
      if (tpl) {
        resultado = { categoria: tpl.get('categoria') || null };
      }
    } catch (e) {
      // Registro legado pode ter sido excluído — não é erro de migração.
      resultado = null;
    }
    cacheLegado.set(templateId, resultado);
    return resultado;
  }

  const documentos = app.findRecordsByFilter(
    'documentos_gerados',
    'categoria_documento = "" || categoria_documento = null',
    '',
    99999,
    0
  );
  stats.avaliados = documentos.length;

  for (const doc of documentos) {
    const jaTem = doc.get('categoria_documento');
    if (jaTem && String(jaTem).trim() !== '') {
      stats.puladosJaTinhaCategoria++;
      continue;
    }

    // Fonte 1 (preferida): dados_snapshot._meta.codigo_sdp -> sdp_templates
    let codigoSdp = null;
    const bruto = doc.get('dados_snapshot');
    if (bruto) {
      try {
        const snapshot = typeof bruto === 'string' ? JSON.parse(bruto) : bruto;
        codigoSdp = snapshot?._meta?.codigo_sdp || null;
      } catch (e) {
        // snapshot inválido — segue para a fonte 2 (template_id legado)
      }
    }

    if (codigoSdp) {
      const achado = resolverCategoriaSdp(codigoSdp);
      if (achado && achado.categoria) {
        try {
          doc.set('categoria_documento', achado.categoria);
          doc.set('codigo_template_sdp', codigoSdp);
          app.save(doc);
          stats.atualizadosViaSdp++;
        } catch (e) {
          stats.errosSave++;
          console.warn(`[156][ERRO] Falha ao salvar documento ${doc.id} (via SDP): ${e.message}`);
        }
        continue;
      }
      stats.puladosTemplateSdpNaoEncontrado++;
      // segue para tentar a fonte 2 como último recurso, mesmo tendo codigo_sdp
    }

    // Fonte 2 (legado): template_id -> templates
    const templateIdLegado = doc.get('template_id');
    if (templateIdLegado) {
      const achado = resolverCategoriaLegado(templateIdLegado);
      if (achado && achado.categoria) {
        try {
          doc.set('categoria_documento', achado.categoria);
          app.save(doc);
          stats.atualizadosViaLegado++;
        } catch (e) {
          stats.errosSave++;
          console.warn(`[156][ERRO] Falha ao salvar documento ${doc.id} (via legado): ${e.message}`);
        }
        continue;
      }
      stats.puladosTemplateLegadoNaoEncontrado++;
      continue;
    }

    stats.puladosSemFonte++;
  }

  console.log('[156] ─── Backfill categoria_documento/codigo_template_sdp — SDP Cutover Final, Etapa 3 — Relatório ───');
  console.log(`[156] Documentos avaliados (categoria_documento vazio)      : ${stats.avaliados}`);
  console.log(`[156] Atualizados via sdp_templates (_meta.codigo_sdp)      : ${stats.atualizadosViaSdp}`);
  console.log(`[156] Atualizados via templates legado (template_id)        : ${stats.atualizadosViaLegado}`);
  console.log(`[156] Pulados — já possuía categoria_documento               : ${stats.puladosJaTinhaCategoria}`);
  console.log(`[156] Pulados — codigo_sdp presente mas template não achado  : ${stats.puladosTemplateSdpNaoEncontrado}`);
  console.log(`[156] Pulados — template_id presente mas não achado (legado) : ${stats.puladosTemplateLegadoNaoEncontrado}`);
  console.log(`[156] Pulados — nenhuma fonte disponível                     : ${stats.puladosSemFonte}`);
  console.log(`[156] Erros de gravação                                      : ${stats.errosSave}`);
  console.log('[156] ──────────────────────────────────────────────────────────────────────────────────');

}, (app) => {
  // DOWN — não reversível com precisão: mesma limitação já documentada nas
  // migrations 122/142 (não registramos quais linhas foram tocadas). Reverter
  // apagaria também qualquer `categoria_documento` legitimamente preenchido
  // depois desta migration pelo write-path atualizado — risco maior que não
  // reverter. Nenhuma ação automática.
  console.log('[156 rollback] Não reversível com precisão — nenhuma ação automática. Ver comentário no cabeçalho.');
});
