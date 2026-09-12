/// <reference path="../pb_data/types.d.ts" />
// Migration 113 — MOLDURA DE GOVERNANÇA PREMIUM em TODOS os templates.
// Decisão do product owner (2026-07-13): todos os documentos herdam o padrão
// corporativo. O que é UNIVERSAL entra aqui para os 56 templates do seed:
//   (a) Barra de identificação (.doc-idbar) — versão/classificação/
//       responsável/emissão — no TOPO de cada template que ainda não a tem;
//   (b) Histórico de Revisões (.doc-table--revisoes) — no FIM de cada um.
// O que é ESPECÍFICO por biblioteca (encerramentos jurídicos, blocos de
// assinatura próprios, tabelas de domínio) NÃO é tocado — redesenho profundo
// por biblioteca acontece template a template, com homologação, tendo a
// Ata v3 (mig 112) como referência (PADRAO_TEMPLATE_CORPORATIVO.md).
// Idempotente pelos marcadores data-ds3 (a Ata v3 já os tem e é pulada).
migrate((app) => {
  let aplicados = 0, pulados = 0;
  const registros = app.findRecordsByFilter("templates", "id != ''", "-created", 500, 0);
  if (!registros || registros.length === 0) {
    console.log("[113] Nenhum template encontrado — rode a migration 107 (repair) antes.");
    return;
  }
  for (const r of registros) {
    try {
      const conteudo = r.get("conteudo") || "";
      const nome = r.get("nome") || "Documento";
      const temIdbar = conteudo.includes('data-ds3="idbar"');
      const temRevisoes = conteudo.includes('data-ds3="revisoes"');
      if (temIdbar && temRevisoes) { pulados++; continue; }

      const idbar = `<div class="doc-idbar" data-ds3="idbar">
  <div class="doc-idbar__cell"><span class="doc-idbar__label">Documento</span><span class="doc-idbar__value">${nome}</span></div>
  <div class="doc-idbar__cell"><span class="doc-idbar__label">Versão</span><span class="doc-idbar__value">1.0</span></div>
  <div class="doc-idbar__cell"><span class="doc-idbar__label">Classificação</span><span class="doc-idbar__value">Uso Interno</span></div>
  <div class="doc-idbar__cell"><span class="doc-idbar__label">Responsável</span><span class="doc-idbar__value">{{SISTEMA.USUARIO_ATUAL}}</span></div>
  <div class="doc-idbar__cell"><span class="doc-idbar__label">Emissão</span><span class="doc-idbar__value">{{DATA.HOJE_EXTENSO}}</span></div>
</div>\n`;

      const revisoes = `\n<div class="doc-section" data-ds3="revisoes">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">✦</span><span class="doc-section__band-title">Histórico de Revisões</span></div></div>
<table class="doc-table doc-table--revisoes">
  <thead><tr><th style="width:12%">Versão</th><th style="width:20%">Data</th><th style="width:28%">Responsável</th><th>Alteração</th></tr></thead>
  <tbody>
    <tr><td>1.0</td><td>{{DATA.HOJE}}</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>Emissão inicial</td></tr>
  </tbody>
</table>
</div>`;

      let novo = conteudo;
      if (!temIdbar) {
        // Barra entra logo APÓS o título/subtítulo quando existem (preserva a
        // abertura editorial); senão, no topo absoluto.
        const m = /^([\s\S]*?<\/h1>\s*(?:<p class="doc-subtitle">[\s\S]*?<\/p>\s*)?)/i.exec(novo);
        novo = m && m[1] ? novo.slice(0, m[1].length) + "\n" + idbar + novo.slice(m[1].length) : idbar + novo;
      }
      if (!temRevisoes) novo = novo + revisoes;

      r.set("conteudo", novo);
      app.save(r);
      aplicados++;
    } catch (e) {
      console.log("[113] Falha em '" + (r.get("nome") || r.id) + "': " + e);
    }
  }
  console.log("[113] Moldura de governança: " + aplicados + " templates atualizados, " + pulados + " já conformes.");
}, (app) => { /* down: remoção manual pelos marcadores data-ds3 se necessário */ });
