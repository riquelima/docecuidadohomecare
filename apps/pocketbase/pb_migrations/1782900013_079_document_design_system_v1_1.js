/// <reference path="../pb_data/types.d.ts" />
// Migration 079 — Document Design System v1.1 aplicado ao layout real do app
//
// Contexto: o Document Studio já tinha um CSS premium (migration 078,
// classes .doc-id-bar / .sec-header / .field-grid / .badge-* / .signature-grid
// etc.) gravado em pbc_doc_layouts.css_custom e usado pelo conteúdo real dos
// templates (ex.: "Ata de Reunião", DOC-ADM-001). Esse CSS é diferente do
// protótipo document-design-system.css (docs/design/), que foi validado fora
// do app com WeasyPrint — motor que suporta @page/paginação real, o que o
// pipeline de export do app (html2canvas + jsPDF, em documentExportService.js)
// NÃO suporta: ele tira uma única imagem do documento inteiro e fatia em
// páginas, sem cabeçalho/rodapé repetido por página.
//
// Em vez de introduzir um TERCEIRO sistema de CSS concorrente, esta migration
// REESTILIZA as classes que os templates já usam (mesma nomenclatura da
// migration 078), aplicando a paleta e o refino editorial do Design System
// v1.1 (navy #1B3C6F / teal #48B0AB / dourado institucional #A98547).
// Nenhum conteúdo de template é alterado — apenas o CSS por trás dele.
//
// Pré-requisito: migrations 068, 077, 078 (layout padrão + campos expandidos
// + classes premium originais).

migrate((app) => {

  const CSS_V1_1 = `

/* ═══ DOCUMENT DESIGN SYSTEM v1.1 (Migration 079) ═══════════════════════════
   Reestiliza as classes já existentes no conteúdo dos templates (migration
   078) com a paleta e a hierarquia editorial oficiais. Fontes disponíveis
   nativamente no Windows (ambiente de renderização real do navegador do
   usuário) — sem dependência de fontes externas.
   ═══════════════════════════════════════════════════════════════════════ */

body{ font-family:'Segoe UI','Helvetica Neue',Arial,sans-serif; color:#232A35; }

/* ─── Tabelas (base) — cabeçalho navy, zebra suave, bordas sem preto ────── */
table{ border-radius:4px; overflow:hidden; }
th{ background:#1B3C6F !important; color:#ffffff !important; font-weight:700; border:1px solid #1B3C6F !important; }
td{ border:1px solid #D7DCE3 !important; }
tr:nth-child(even) td{ background:#F7F8FA !important; }

/* ─── Barra de identificação do documento ────────────────────────────────── */
.doc-id-bar{ background:#F7F8FA; border:1px solid #D7DCE3; border-radius:6px; margin-bottom:24px; overflow:hidden; }
.doc-id-header{ background:linear-gradient(90deg,#1B3C6F 0%,#0F2645 100%); padding:8px 16px; display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #A98547; }
.doc-id-header-label{ color:#ffffff; font-size:10px; text-transform:uppercase; letter-spacing:1px; font-weight:700; }
.doc-id-header-code{ color:#E8C889; font-size:12px; font-weight:600; }
.doc-id-bar-row{ display:flex; flex-wrap:wrap; }
.doc-id-cell{ flex:1; min-width:110px; padding:8px 14px; border-right:1px solid #D7DCE3; background:#ffffff; }
.doc-id-cell:last-child{ border-right:none; }
.doc-id-label{ color:#5B6472; text-transform:uppercase; font-size:10px; font-weight:700; display:block; margin-bottom:3px; letter-spacing:.3px; }
.doc-id-value{ color:#1B3C6F; font-weight:700; font-size:13px; display:block; font-family:Georgia,'Times New Roman',serif; }

/* ─── Título do documento ─────────────────────────────────────────────────── */
.doc-title-block{ text-align:center; margin:0 0 28px; padding:24px; background:linear-gradient(135deg,#1B3C6F 0%,#0F2645 100%); color:#ffffff; border-radius:8px; border-left:6px solid #A98547; }
.doc-title-main{ font-family:Georgia,'Times New Roman',serif; font-size:23px; font-weight:700; letter-spacing:2px; margin:0 0 6px; color:#ffffff; }
.doc-title-sub{ font-size:14px; opacity:.88; margin:0; font-weight:400; color:#ffffff; font-style:italic; }

/* ─── Cabeçalho de seção — faixa navy/dourado, igual ao Design System ──── */
.sec-header{ display:flex; align-items:center; gap:10px; margin:26px 0 14px; padding:10px 14px; background:linear-gradient(90deg,#1B3C6F 0%,#0F2645 100%); border-radius:5px; border-bottom:none; }
.sec-num{ background:#A98547; color:#0F2645; width:26px; height:26px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; flex-shrink:0; font-family:Georgia,'Times New Roman',serif; }
.sec-title{ font-family:Georgia,'Times New Roman',serif; font-size:13px; font-weight:700; color:#ffffff; text-transform:uppercase; letter-spacing:.8px; }
.sec-accent{ font-size:11px; color:rgba(255,255,255,.75); margin-left:auto; font-style:italic; }

/* ─── Grid de campos ──────────────────────────────────────────────────────── */
.field-grid{ display:grid; grid-template-columns:repeat(auto-fill,minmax(190px,1fr)); gap:10px; margin-bottom:16px; }
.field-item{ padding:10px 14px; background:#F7F8FA; border:1px solid #D7DCE3; border-radius:6px; }
.field-label{ font-size:10px; font-weight:700; color:#5B6472; text-transform:uppercase; letter-spacing:.4px; display:block; margin-bottom:4px; }
.field-value{ font-size:13px; color:#232A35; font-weight:500; min-height:18px; border-bottom:1px dashed #A98547; padding-bottom:2px; }

/* ─── Badges — paleta semântica dessaturada ─────────────────────────────── */
.badge{ display:inline-block; padding:2px 10px; border-radius:12px; font-size:11px; font-weight:600; }
.badge-realizada,.badge-concluido,.badge-vigente,.badge-presente{ background:#EAF8EF; color:#16A34A; border:1px solid #BBF7D0; }
.badge-planejada,.badge-convocado{ background:#E9F3FA; color:#0B6FA8; border:1px solid #BFDBFE; }
.badge-pendente,.badge-ausente{ background:#F6EFE1; color:#7C6234; border:1px solid #A98547; }
.badge-cancelada,.badge-substituido{ background:#F7F8FA; color:#5B6472; border:1px solid #D7DCE3; }
.badge-alta,.badge-alto{ background:#FBEAE8; color:#C0392B; border:1px solid #F5C6C0; }
.badge-media,.badge-medio{ background:#FBF2E3; color:#B7791F; border:1px solid #F0DDB0; }
.badge-baixa,.badge-baixo{ background:#EAF8EF; color:#16A34A; border:1px solid #BBF7D0; }

/* ─── Áreas de texto livre ────────────────────────────────────────────────── */
.freetext-area{ min-height:80px; padding:12px 14px; border:1px solid #D7DCE3; border-radius:6px; background:#ffffff; font-size:13px; line-height:1.7; color:#232A35; margin-bottom:8px; }

/* ─── Bloco de encerramento ───────────────────────────────────────────────── */
.closing-block{ background:#F6EFE1; border-left:4px solid #A98547; padding:18px 22px; margin:20px 0; border-radius:0 8px 8px 0; font-style:italic; color:#5B6472; font-size:13px; line-height:1.8; }

/* ─── Próxima reunião ─────────────────────────────────────────────────────── */
.next-meeting-box{ background:linear-gradient(135deg,#EAF6F5 0%,#F6EFE1 100%); border:1px solid #A98547; border-radius:8px; padding:18px 22px; margin:8px 0 20px; }

/* ─── Grid de assinaturas ─────────────────────────────────────────────────── */
.signature-grid{ display:flex; flex-wrap:wrap; gap:18px; margin:24px 0; }
.signature-card{ flex:1; min-width:160px; max-width:220px; text-align:center; padding:16px 12px 12px; border:1px solid #D7DCE3; border-radius:8px; background:#F7F8FA; }
.signature-space{ height:52px; border-bottom:1px solid #232A35; margin:0 8px 8px; }
.signature-name-text{ font-weight:700; font-size:12px; color:#1B3C6F; }
.signature-role-text{ font-size:11px; color:#5B6472; margin-top:2px; }
.signature-date-text{ font-size:10px; color:#9aa3ad; margin-top:4px; }

/* ─── Tabela de histórico ─────────────────────────────────────────────────── */
.history-table th{ background:#0F2645 !important; }

/* ─── Rodapé do documento ─────────────────────────────────────────────────── */
.doc-footer-note{ margin-top:24px; padding:12px 16px; background:#E8EEF6; border:1px solid #1B3C6F; border-left:4px solid #A98547; border-radius:6px; font-size:11px; color:#5B6472; }

/* ─── Impressão ───────────────────────────────────────────────────────────── */
@media print{
  .sec-header{ page-break-after:avoid; break-after:avoid; }
  .signature-grid{ page-break-inside:avoid; break-inside:avoid; }
  .doc-id-bar{ page-break-after:avoid; break-after:avoid; }
  tr{ page-break-inside:avoid; break-inside:avoid; }
  @page{ margin:18mm; }
}`;

  try {
    const layouts = app.findRecordsByFilter("pbc_doc_layouts", `padrao = true`, "", 1, 0);
    if (layouts && layouts.length > 0) {
      const layout = layouts[0];
      const cssAtual = layout.getString("css_custom") || "";
      layout.set("css_custom", cssAtual + "\n" + CSS_V1_1);
      app.save(layout);
      console.log("[079] ✓ Document Design System v1.1 aplicado ao layout padrão (classes existentes reestilizadas, nenhum conteúdo alterado).");
    } else {
      console.warn("[079] ⚠ Layout padrão não encontrado — CSS v1.1 não aplicado.");
    }
  } catch (e) {
    console.error("[079] Erro ao atualizar CSS do layout:", e.message);
  }

}, (app) => {
  console.log("[079] Rollback executado — restaure manualmente via versão anterior do css_custom se necessário.");
});
