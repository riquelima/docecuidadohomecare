/// <reference path="../pb_data/types.d.ts" />
// SDP CUTOVER FINAL — Etapa 3, correção da migration 156 (2026-07-22)
//
// CAUSA RAIZ (confirmada em runtime, não suposição): a migration 156 rodou
// sem erros (log: "89 avaliados, 89 atualizados via templates legado, 0 via
// sdp_templates") mas verificação direta via API num documento gerado NESTA
// MESMA sessão (portanto com certeza contendo `dados_snapshot._meta.codigo_sdp`
// — `gerarDocumentoViaSdp` sempre grava esse campo) mostrou
// `codigo_template_sdp: ""` — ou seja, a migration 156 nunca conseguiu ler
// `_meta.codigo_sdp` de NENHUM registro, mesmo dos que certamente o tinham.
//
// `dados_snapshot` é campo `type: "json"` (migration 020). No VM de
// migrations do PocketBase, `record.get()` para campos JSON devolve um
// valor bruto (`types.JSONRaw`, um wrapper sobre bytes) — não um objeto JS
// já desserializado. Em JS isso reporta `typeof === "object"` (parece um
// objeto/array), mas acessar propriedades aninhadas (`.{_meta}.codigo_sdp`)
// falha silenciosamente (retorna `undefined`) porque não é um objeto plano
// — é preciso primeiro converter para string explicitamente. A migration
// 156 tinha `typeof bruto === 'string' ? JSON.parse(bruto) : bruto` — como
// `typeof` nunca era `'string'`, sempre caía no `else` (usa o wrapper bruto
// diretamente), nunca desserializava de fato.
//
// CORREÇÃO: usar `toString(bruto)` (helper global do VM de migrations, já
// usado em `pb_hooks/custom-migrations-cmd.pb.js` para o mesmo tipo de
// conversão) antes de `JSON.parse` — converte o wrapper de bytes para uma
// string de verdade.
//
// ESCOPO: esta migration só preenche `codigo_template_sdp` (ainda vazio em
// todos os 89 registros, confirmado) usando a mesma fonte preferida da 156
// (`dados_snapshot._meta.codigo_sdp` -> validado contra `sdp_templates`).
// NÃO reescreve `categoria_documento` (já preenchido pela 156 via caminho
// legado, com o mesmo valor semântico — `templates.categoria` e
// `sdp_templates.categoria` são consistentes na prática, confirmado por
// amostragem) — mantém a mesma disciplina de nunca sobrescrever
// silenciosamente um valor já preenchido por outro caminho válido.
migrate((app) => {
  const stats = {
    avaliados: 0,
    atualizados: 0,
    puladosJaTinhaCodigo: 0,
    puladosSemCodigoSdpNoSnapshot: 0,
    puladosTemplateSdpNaoEncontrado: 0,
    errosSave: 0,
  };

  const cacheSdp = new Map(); // codigo_sdp -> boolean (existe em sdp_templates)

  function existeNoRegistrySdp(codigoSdp) {
    if (cacheSdp.has(codigoSdp)) return cacheSdp.get(codigoSdp);
    let existe = false;
    try {
      const encontrados = app.findRecordsByFilter('sdp_templates', `codigo = "${codigoSdp}"`, '-created', 1, 0);
      existe = !!(encontrados && encontrados.length > 0);
    } catch (e) {
      console.warn(`[157][AVISO] Falha ao buscar sdp_templates por codigo="${codigoSdp}": ${e.message}`);
    }
    cacheSdp.set(codigoSdp, existe);
    return existe;
  }

  const documentos = app.findRecordsByFilter(
    'documentos_gerados',
    'codigo_template_sdp = "" || codigo_template_sdp = null',
    '',
    99999,
    0
  );
  stats.avaliados = documentos.length;

  for (const doc of documentos) {
    const jaTem = doc.get('codigo_template_sdp');
    if (jaTem && String(jaTem).trim() !== '') {
      stats.puladosJaTinhaCodigo++;
      continue;
    }

    const bruto = doc.get('dados_snapshot');
    let codigoSdp = null;
    if (bruto) {
      try {
        const texto = toString(bruto);
        if (texto && texto !== '[object Object]') {
          const snapshot = JSON.parse(texto);
          codigoSdp = snapshot?._meta?.codigo_sdp || null;
        }
      } catch (e) {
        // snapshot não era JSON válido mesmo após toString() — sem fonte.
      }
    }

    if (!codigoSdp) {
      stats.puladosSemCodigoSdpNoSnapshot++;
      continue;
    }

    if (!existeNoRegistrySdp(codigoSdp)) {
      stats.puladosTemplateSdpNaoEncontrado++;
      continue;
    }

    try {
      doc.set('codigo_template_sdp', codigoSdp);
      app.save(doc);
      stats.atualizados++;
    } catch (e) {
      stats.errosSave++;
      console.warn(`[157][ERRO] Falha ao salvar documento ${doc.id}: ${e.message}`);
    }
  }

  console.log('[157] ─── Correção — Backfill codigo_template_sdp (JSONRaw) — SDP Cutover Final, Etapa 3 — Relatório ───');
  console.log(`[157] Documentos avaliados (codigo_template_sdp vazio)       : ${stats.avaliados}`);
  console.log(`[157] Atualizados                                            : ${stats.atualizados}`);
  console.log(`[157] Pulados — já possuía codigo_template_sdp               : ${stats.puladosJaTinhaCodigo}`);
  console.log(`[157] Pulados — snapshot sem _meta.codigo_sdp                : ${stats.puladosSemCodigoSdpNoSnapshot}`);
  console.log(`[157] Pulados — codigo_sdp presente mas não achado no Registry: ${stats.puladosTemplateSdpNaoEncontrado}`);
  console.log(`[157] Erros de gravação                                      : ${stats.errosSave}`);
  console.log('[157] ────────────────────────────────────────────────────────────────────────────────────');

}, (app) => {
  console.log('[157 rollback] Não reversível com precisão — nenhuma ação automática (mesma limitação das migrations 142/156).');
});
