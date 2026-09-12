/// <reference path="../pb_data/types.d.ts" />
// Migration 078 — Template Premium: Ata de Reunião v2.0 + CSS Premium no Layout
//
// Parte 1: Adiciona classes CSS premium ao css_custom do layout padrão.
//           Essas classes são herdadas por TODOS os documentos gerados.
//
// Parte 2: Substitui o conteúdo do template "Ata de Reunião" por versão
//           corporativa premium — 12 seções, 5W2H, riscos, assinaturas e
//           histórico de revisões.
//
// Pré-requisito: migration 077 (campos do layout expandidos para 1.000.000 chars).

migrate((app) => {

  // ══════════════════════════════════════════════════════════════════════════════
  // PARTE 1 — CSS PREMIUM (adiciona ao layout padrão)
  // Herdado por todos os documentos gerados pelo DocumentEngine.
  // ══════════════════════════════════════════════════════════════════════════════
  const CSS_PREMIUM = `

/* ═══ PREMIUM DOCUMENT STYLES v2.0 (Migration 078) ══════════════════════════ */

/* ─── Barra de identificação do documento ──────────────────────────────────── */
.doc-id-bar{background:#f8f9fa;border:1px solid #e5e7eb;border-radius:6px;margin-bottom:24px;overflow:hidden}
.doc-id-header{background:#1B4B8A;padding:7px 16px;display:flex;justify-content:space-between;align-items:center}
.doc-id-header-label{color:white;font-size:10px;text-transform:uppercase;letter-spacing:1px;font-weight:700}
.doc-id-header-code{color:#93c5fd;font-size:12px;font-weight:600}
.doc-id-bar-row{display:flex;flex-wrap:wrap}
.doc-id-cell{flex:1;min-width:110px;padding:8px 14px;border-right:1px solid #e5e7eb;background:white}
.doc-id-cell:last-child{border-right:none}
.doc-id-label{color:#6b7280;text-transform:uppercase;font-size:10px;font-weight:700;display:block;margin-bottom:3px}
.doc-id-value{color:#1B4B8A;font-weight:700;font-size:13px;display:block}

/* ─── Título do documento ───────────────────────────────────────────────────── */
.doc-title-block{text-align:center;margin:0 0 28px;padding:22px 24px;background:linear-gradient(135deg,#1B4B8A 0%,#163d6e 100%);color:white;border-radius:8px;border-left:6px solid #D4AF37}
.doc-title-main{font-size:22px;font-weight:800;letter-spacing:3px;margin:0 0 6px;color:white}
.doc-title-sub{font-size:14px;opacity:.85;margin:0;font-weight:400;color:white}

/* ─── Cabeçalho de seção ────────────────────────────────────────────────────── */
.sec-header{display:flex;align-items:center;gap:10px;margin:30px 0 14px;padding-bottom:8px;border-bottom:2px solid #1B4B8A}
.sec-num{background:#1B4B8A;color:white;width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0}
.sec-title{font-size:13px;font-weight:700;color:#1B4B8A;text-transform:uppercase;letter-spacing:.8px}
.sec-accent{font-size:11px;color:#6b7280;margin-left:auto;font-style:italic}

/* ─── Grid de campos ────────────────────────────────────────────────────────── */
.field-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;margin-bottom:16px}
.field-item{padding:10px 14px;background:#fafafa;border:1px solid #e5e7eb;border-radius:6px}
.field-label{font-size:10px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.4px;display:block;margin-bottom:4px}
.field-value{font-size:13px;color:#111827;font-weight:500;min-height:18px;border-bottom:1px dashed #d1d5db;padding-bottom:2px}

/* ─── Badges de status e prioridade ────────────────────────────────────────── */
.badge{display:inline-block;padding:2px 10px;border-radius:12px;font-size:11px;font-weight:600}
.badge-realizada,.badge-concluido,.badge-vigente,.badge-presente{background:#f0fdf4;color:#16a34a;border:1px solid #bbf7d0}
.badge-planejada,.badge-convocado{background:#eff6ff;color:#2563eb;border:1px solid #bfdbfe}
.badge-pendente,.badge-ausente{background:#fff7ed;color:#ea580c;border:1px solid #fed7aa}
.badge-cancelada,.badge-substituido{background:#f1f5f9;color:#64748b;border:1px solid #e2e8f0}
.badge-alta,.badge-alto{background:#fef2f2;color:#dc2626;border:1px solid #fecaca}
.badge-media,.badge-medio{background:#fffbeb;color:#d97706;border:1px solid #fde68a}
.badge-baixa,.badge-baixo{background:#f0fdf4;color:#16a34a;border:1px solid #bbf7d0}

/* ─── Áreas de texto livre ──────────────────────────────────────────────────── */
.freetext-area{min-height:80px;padding:12px 14px;border:1px solid #e5e7eb;border-radius:6px;background:white;font-size:13px;line-height:1.7;color:#374151;margin-bottom:8px}

/* ─── Bloco de encerramento ─────────────────────────────────────────────────── */
.closing-block{background:#f8f9fa;border-left:4px solid #2D9B6F;padding:18px 22px;margin:20px 0;border-radius:0 8px 8px 0;font-style:italic;color:#4b5563;font-size:13px;line-height:1.8}

/* ─── Próxima reunião ───────────────────────────────────────────────────────── */
.next-meeting-box{background:linear-gradient(135deg,#f0fdf4 0%,#dcfce7 100%);border:1px solid #86efac;border-radius:8px;padding:18px 22px;margin:8px 0 20px}

/* ─── Grid de assinaturas ───────────────────────────────────────────────────── */
.signature-grid{display:flex;flex-wrap:wrap;gap:18px;margin:24px 0}
.signature-card{flex:1;min-width:160px;max-width:220px;text-align:center;padding:16px 12px 12px;border:1px solid #e5e7eb;border-radius:8px;background:#fafafa}
.signature-space{height:52px;border-bottom:1px solid #374151;margin:0 8px 8px}
.signature-name-text{font-weight:600;font-size:12px;color:#1B4B8A}
.signature-role-text{font-size:11px;color:#6b7280;margin-top:2px}
.signature-date-text{font-size:10px;color:#9ca3af;margin-top:4px}

/* ─── Tabela de histórico ───────────────────────────────────────────────────── */
.history-table th{background:#374151}

/* ─── Rodapé do documento ───────────────────────────────────────────────────── */
.doc-footer-note{margin-top:24px;padding:12px 16px;background:#f0fdf4;border:1px solid #86efac;border-radius:6px;font-size:11px;color:#4b5563}

/* ─── Impressão ─────────────────────────────────────────────────────────────── */
@media print{
  .sec-header{page-break-after:avoid;break-after:avoid}
  .signature-grid{page-break-inside:avoid;break-inside:avoid}
  .doc-id-bar{page-break-after:avoid;break-after:avoid}
  tr{page-break-inside:avoid;break-inside:avoid}
  @page{margin:18mm}
}`;

  try {
    const layouts = app.findRecordsByFilter("pbc_doc_layouts", `padrao = true`, "", 1, 0);
    if (layouts && layouts.length > 0) {
      const layout = layouts[0];
      const cssAtual = layout.getString("css_custom") || "";
      layout.set("css_custom", cssAtual + "\n" + CSS_PREMIUM);
      app.save(layout);
      console.log("[078] ✓ CSS premium (v2.0) adicionado ao layout padrão.");
    } else {
      console.warn("[078] ⚠ Layout padrão não encontrado — CSS premium não aplicado.");
    }
  } catch (e) {
    console.error("[078] Erro ao atualizar CSS do layout:", e.message);
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // PARTE 2 — TEMPLATE ATA DE REUNIÃO PREMIUM v2.0
  //
  // COMPONENTES REUTILIZÁVEIS USADOS:
  //   .doc-id-bar         — Barra de identificação (código, versão, categoria)
  //   .doc-title-block    — Título premium com gradiente e acento dourado
  //   .sec-header         — Cabeçalho numerado de cada seção
  //   .field-grid         — Grade de campos (label + valor)
  //   .badge-*            — Badges de status e prioridade
  //   .freetext-area      — Área de texto livre
  //   .info-box           — Bloco informativo (layout base)
  //   .closing-block      — Bloco de encerramento em verde
  //   .next-meeting-box   — Caixa da próxima reunião em gradiente verde
  //   .signature-grid     — Grade de assinaturas
  //   .signature-card     — Card individual de assinatura
  //   .history-table      — Tabela de histórico de revisões
  //   .doc-footer-note    — Nota de rodapé do documento
  //   table / th / td     — Tabelas (definido no layout base)
  //
  // PLACEHOLDERS AUTO-RESOLVIDOS:
  //   {{EMPRESA.NOME}}             → empresa.nome (branding)
  //   {{EMPRESA.CNPJ}}             → empresa.cnpj
  //   {{EMPRESA.TELEFONE}}         → empresa.telefone
  //   {{EMPRESA.EMAIL}}            → empresa.email
  //   {{EMPRESA.ENDERECO}}         → empresa.endereco
  //   {{DATA.HOJE}}                → data.hoje (dd/mm/yyyy)
  //   {{DATA.HOJE_EXTENSO}}        → data.hoje_extenso (extenso pt-BR)
  //   {{DATA.ANO}}                 → data.ano (4 dígitos)
  //   {{SISTEMA.USUARIO_ATUAL}}    → sistema.usuario_atual (usuário logado)
  //
  // PLACEHOLDERS PREENCHIDOS NA GERAÇÃO (via contextosExtras):
  //   {{REUNIAO.TITULO}}, {{REUNIAO.NUMERO}}, {{REUNIAO.TIPO}},
  //   {{REUNIAO.DATA}}, {{REUNIAO.HORA_INICIO}}, {{REUNIAO.HORA_FIM}},
  //   {{REUNIAO.DURACAO}}, {{REUNIAO.LOCAL}}, {{REUNIAO.MODALIDADE}},
  //   {{REUNIAO.LINK}}, {{REUNIAO.FACILITADOR}}, {{REUNIAO.SECRETARIO}},
  //   {{REUNIAO.SOLICITANTE}}, {{REUNIAO.DEPARTAMENTO}}, {{REUNIAO.PROJETO}},
  //   {{REUNIAO.STATUS}}, {{REUNIAO.OBJETIVO}},
  //   {{PROXIMA_REUNIAO.DATA}}, {{PROXIMA_REUNIAO.HORA}},
  //   {{PROXIMA_REUNIAO.LOCAL}}, {{PROXIMA_REUNIAO.OBJETIVO}},
  //   {{PROXIMA_REUNIAO.RESPONSAVEL}}
  // ══════════════════════════════════════════════════════════════════════════════

  const CONTEUDO_ATA = `<div class="doc-id-bar">
  <div class="doc-id-header">
    <span class="doc-id-header-label">Doce Cuidado Home Care — Gestão Documental</span>
    <span class="doc-id-header-code">DOC-ADM-001 · Rev 2.0</span>
  </div>
  <div class="doc-id-bar-row">
    <div class="doc-id-cell"><span class="doc-id-label">Código</span><span class="doc-id-value">DOC-ADM-001</span></div>
    <div class="doc-id-cell"><span class="doc-id-label">Versão</span><span class="doc-id-value">2.0</span></div>
    <div class="doc-id-cell"><span class="doc-id-label">Categoria</span><span class="doc-id-value">Administrativo</span></div>
    <div class="doc-id-cell"><span class="doc-id-label">Classificação</span><span class="doc-id-value">Uso Interno</span></div>
    <div class="doc-id-cell"><span class="doc-id-label">Status</span><span class="doc-id-value">Modelo Oficial</span></div>
    <div class="doc-id-cell"><span class="doc-id-label">Responsável</span><span class="doc-id-value">{{SISTEMA.USUARIO_ATUAL}}</span></div>
    <div class="doc-id-cell"><span class="doc-id-label">Emissão</span><span class="doc-id-value">{{DATA.HOJE}}</span></div>
  </div>
</div>

<div class="doc-title-block">
  <h1 class="doc-title-main">ATA DE REUNIÃO</h1>
  <p class="doc-title-sub">{{REUNIAO.TITULO}}</p>
</div>

<!-- ═══ SEÇÃO 01 — IDENTIFICAÇÃO DA REUNIÃO ═══════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num">01</span>
  <span class="sec-title">Identificação da Reunião</span>
</div>
<div class="field-grid">
  <div class="field-item"><span class="field-label">Número da Reunião</span><div class="field-value">{{REUNIAO.NUMERO}}</div></div>
  <div class="field-item"><span class="field-label">Tipo de Reunião</span><div class="field-value">{{REUNIAO.TIPO}}</div></div>
  <div class="field-item"><span class="field-label">Data</span><div class="field-value">{{REUNIAO.DATA}}</div></div>
  <div class="field-item"><span class="field-label">Hora Início</span><div class="field-value">{{REUNIAO.HORA_INICIO}}</div></div>
  <div class="field-item"><span class="field-label">Hora Término</span><div class="field-value">{{REUNIAO.HORA_FIM}}</div></div>
  <div class="field-item"><span class="field-label">Duração Total</span><div class="field-value">{{REUNIAO.DURACAO}}</div></div>
  <div class="field-item"><span class="field-label">Local / Plataforma</span><div class="field-value">{{REUNIAO.LOCAL}}</div></div>
  <div class="field-item"><span class="field-label">Modalidade</span><div class="field-value">{{REUNIAO.MODALIDADE}}</div></div>
  <div class="field-item"><span class="field-label">Link (se online)</span><div class="field-value">{{REUNIAO.LINK}}</div></div>
  <div class="field-item"><span class="field-label">Facilitador</span><div class="field-value">{{REUNIAO.FACILITADOR}}</div></div>
  <div class="field-item"><span class="field-label">Secretário / Redator</span><div class="field-value">{{REUNIAO.SECRETARIO}}</div></div>
  <div class="field-item"><span class="field-label">Solicitante</span><div class="field-value">{{REUNIAO.SOLICITANTE}}</div></div>
  <div class="field-item"><span class="field-label">Departamento</span><div class="field-value">{{REUNIAO.DEPARTAMENTO}}</div></div>
  <div class="field-item"><span class="field-label">Projeto Relacionado</span><div class="field-value">{{REUNIAO.PROJETO}}</div></div>
  <div class="field-item"><span class="field-label">Status da Reunião</span><div class="field-value"><span class="badge badge-realizada">{{REUNIAO.STATUS}}</span></div></div>
</div>

<!-- ═══ SEÇÃO 02 — PARTICIPANTES ══════════════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num">02</span>
  <span class="sec-title">Participantes</span>
</div>
<table>
  <thead>
    <tr>
      <th style="width:36px">#</th>
      <th>Nome Completo</th>
      <th>Cargo / Função</th>
      <th>Empresa / Setor</th>
      <th>Contato</th>
      <th style="width:90px">Presença</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>1</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-presente">Presente</span></td></tr>
    <tr><td>2</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-presente">Presente</span></td></tr>
    <tr><td>3</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-presente">Presente</span></td></tr>
    <tr><td>4</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-pendente">Ausente</span></td></tr>
    <tr><td>5</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-convocado">Convocado</span></td></tr>
  </tbody>
</table>

<!-- ═══ SEÇÃO 03 — OBJETIVOS DA REUNIÃO ══════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num">03</span>
  <span class="sec-title">Objetivos da Reunião</span>
</div>
<div class="info-box freetext-area">{{REUNIAO.OBJETIVO}}</div>

<!-- ═══ SEÇÃO 04 — PAUTA ══════════════════════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num">04</span>
  <span class="sec-title">Pauta</span>
  <span class="sec-accent">Assuntos previstos para deliberação</span>
</div>
<table>
  <thead>
    <tr>
      <th style="width:40px">Item</th>
      <th>Assunto / Descrição</th>
      <th style="width:100px">Tempo Previsto</th>
      <th style="width:140px">Responsável</th>
      <th style="width:90px">Status</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>1</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-concluido">Concluído</span></td></tr>
    <tr><td>2</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-concluido">Concluído</span></td></tr>
    <tr><td>3</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-pendente">Pendente</span></td></tr>
    <tr><td>4</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-pendente">Pendente</span></td></tr>
  </tbody>
</table>

<!-- ═══ SEÇÃO 05 — DESENVOLVIMENTO ══════════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num">05</span>
  <span class="sec-title">Desenvolvimento</span>
  <span class="sec-accent">Registro detalhado das discussões e deliberações</span>
</div>
<div class="freetext-area" style="min-height:160px">
  <p><em>Registre aqui o desenvolvimento da reunião — debates, contribuições dos participantes, esclarecimentos e deliberações intermediárias. Este campo suporta texto rico, tabelas, listas e imagens.</em></p>
</div>

<!-- ═══ SEÇÃO 06 — DECISÕES TOMADAS ══════════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num">06</span>
  <span class="sec-title">Decisões Tomadas</span>
</div>
<table>
  <thead>
    <tr>
      <th style="width:60px">#</th>
      <th>Decisão</th>
      <th>Justificativa</th>
      <th style="width:140px">Responsável</th>
      <th style="width:140px">Resultado da Votação</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>D-001</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>Aprovado por unanimidade</td></tr>
    <tr><td>D-002</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td>D-003</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
  </tbody>
</table>

<!-- ═══ SEÇÃO 07 — PLANO DE AÇÃO (5W2H) ══════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num">07</span>
  <span class="sec-title">Plano de Ação</span>
  <span class="sec-accent">5W2H — O quê · Quem · Quando · Onde · Por quê · Como · Quanto</span>
</div>
<table>
  <thead>
    <tr>
      <th style="width:56px">ID</th>
      <th>Atividade (O quê)</th>
      <th style="width:130px">Responsável (Quem)</th>
      <th style="width:88px">Prazo (Quando)</th>
      <th style="width:76px">Prioridade</th>
      <th style="width:86px">Status</th>
      <th>Observações</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>A-001</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-alta">Alta</span></td><td><span class="badge badge-pendente">Pendente</span></td><td>&nbsp;</td></tr>
    <tr><td>A-002</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-media">Média</span></td><td><span class="badge badge-pendente">Pendente</span></td><td>&nbsp;</td></tr>
    <tr><td>A-003</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-baixa">Baixa</span></td><td><span class="badge badge-pendente">Pendente</span></td><td>&nbsp;</td></tr>
    <tr><td>A-004</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-media">Média</span></td><td><span class="badge badge-pendente">Pendente</span></td><td>&nbsp;</td></tr>
  </tbody>
</table>

<!-- ═══ SEÇÃO 08 — PENDÊNCIAS ════════════════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num">08</span>
  <span class="sec-title">Pendências</span>
</div>
<table>
  <thead>
    <tr>
      <th style="width:56px">#</th>
      <th>Pendência</th>
      <th style="width:140px">Responsável</th>
      <th style="width:88px">Prazo</th>
      <th style="width:76px">Impacto</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>P-001</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-alto">Alto</span></td></tr>
    <tr><td>P-002</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-medio">Médio</span></td></tr>
    <tr><td>P-003</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="badge badge-baixo">Baixo</span></td></tr>
  </tbody>
</table>

<!-- ═══ SEÇÃO 09 — RISCOS IDENTIFICADOS ══════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num">09</span>
  <span class="sec-title">Riscos Identificados</span>
</div>
<table>
  <thead>
    <tr>
      <th style="width:56px">#</th>
      <th>Risco Identificado</th>
      <th style="width:110px">Probabilidade</th>
      <th style="width:76px">Impacto</th>
      <th>Plano de Mitigação</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>R-001</td><td>&nbsp;</td><td><span class="badge badge-media">Média</span></td><td><span class="badge badge-alto">Alto</span></td><td>&nbsp;</td></tr>
    <tr><td>R-002</td><td>&nbsp;</td><td><span class="badge badge-baixa">Baixa</span></td><td><span class="badge badge-medio">Médio</span></td><td>&nbsp;</td></tr>
  </tbody>
</table>

<!-- ═══ SEÇÃO 10 — OBSERVAÇÕES GERAIS ════════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num">10</span>
  <span class="sec-title">Observações Gerais</span>
</div>
<div class="freetext-area">Registre aqui informações complementares, contextos relevantes ou esclarecimentos adicionais que não se enquadrem nas seções anteriores.</div>

<!-- ═══ SEÇÃO 11 — PRÓXIMA REUNIÃO ═══════════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num">11</span>
  <span class="sec-title">Próxima Reunião</span>
</div>
<div class="next-meeting-box">
  <div class="field-grid">
    <div class="field-item"><span class="field-label">Data</span><div class="field-value">{{PROXIMA_REUNIAO.DATA}}</div></div>
    <div class="field-item"><span class="field-label">Hora</span><div class="field-value">{{PROXIMA_REUNIAO.HORA}}</div></div>
    <div class="field-item"><span class="field-label">Local / Plataforma</span><div class="field-value">{{PROXIMA_REUNIAO.LOCAL}}</div></div>
    <div class="field-item"><span class="field-label">Objetivo Principal</span><div class="field-value">{{PROXIMA_REUNIAO.OBJETIVO}}</div></div>
    <div class="field-item"><span class="field-label">Responsável pela Convocação</span><div class="field-value">{{PROXIMA_REUNIAO.RESPONSAVEL}}</div></div>
  </div>
</div>

<!-- ═══ SEÇÃO 12 — ENCERRAMENTO ══════════════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num">12</span>
  <span class="sec-title">Encerramento</span>
</div>
<div class="closing-block">
  Não havendo outros assuntos a tratar, encerrou-se a presente reunião às <strong>{{REUNIAO.HORA_FIM}}</strong>, sendo esta ata lavrada para registro dos fatos, decisões e encaminhamentos deliberados, passando a produzir seus efeitos administrativos após a ciência e assinatura dos participantes.
  <br><br>
  {{EMPRESA.ENDERECO}}, {{DATA.HOJE_EXTENSO}}.
</div>

<!-- ═══ ASSINATURAS E VALIDAÇÃO ══════════════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num" style="background:#2D9B6F">✓</span>
  <span class="sec-title" style="color:#2D9B6F">Assinaturas e Validação</span>
</div>
<div class="signature-grid">
  <div class="signature-card">
    <div class="signature-space"></div>
    <div class="signature-name-text">{{REUNIAO.FACILITADOR}}</div>
    <div class="signature-role-text">Facilitador</div>
    <div class="signature-date-text">Data: ___/___/______</div>
  </div>
  <div class="signature-card">
    <div class="signature-space"></div>
    <div class="signature-name-text">{{REUNIAO.SECRETARIO}}</div>
    <div class="signature-role-text">Secretário / Redator da Ata</div>
    <div class="signature-date-text">Data: ___/___/______</div>
  </div>
  <div class="signature-card">
    <div class="signature-space"></div>
    <div class="signature-name-text">Participante</div>
    <div class="signature-role-text">Cargo</div>
    <div class="signature-date-text">Data: ___/___/______</div>
  </div>
  <div class="signature-card">
    <div class="signature-space"></div>
    <div class="signature-name-text">Participante</div>
    <div class="signature-role-text">Cargo</div>
    <div class="signature-date-text">Data: ___/___/______</div>
  </div>
  <div class="signature-card">
    <div class="signature-space"></div>
    <div class="signature-name-text">Participante</div>
    <div class="signature-role-text">Cargo</div>
    <div class="signature-date-text">Data: ___/___/______</div>
  </div>
  <div class="signature-card" style="border-style:dashed;background:#f9fafb">
    <div style="height:52px;display:flex;align-items:center;justify-content:center;color:#d1d5db;font-size:28px;margin-bottom:8px">▣</div>
    <div class="signature-name-text" style="color:#9ca3af">Assinatura Digital</div>
    <div class="signature-role-text">Espaço reservado</div>
    <div class="signature-date-text">QR Code — versão futura</div>
  </div>
</div>

<!-- ═══ HISTÓRICO DE REVISÕES ════════════════════════════════════════════ -->
<div class="sec-header">
  <span class="sec-num" style="background:#6b7280">H</span>
  <span class="sec-title" style="color:#6b7280">Histórico de Revisões</span>
  <span class="sec-accent">Controle de versão documental</span>
</div>
<table class="history-table">
  <thead>
    <tr>
      <th style="width:60px">Versão</th>
      <th style="width:100px">Data</th>
      <th style="width:160px">Responsável</th>
      <th>Descrição da Alteração</th>
      <th style="width:88px">Status</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>2.0</td>
      <td>{{DATA.HOJE}}</td>
      <td>{{SISTEMA.USUARIO_ATUAL}}</td>
      <td>Refatoração premium — identidade visual corporativa Doce Cuidado, 12 seções, plano de ação 5W2H, riscos, próxima reunião, histórico de revisões e bloco de assinatura digital</td>
      <td><span class="badge badge-vigente">Vigente</span></td>
    </tr>
    <tr>
      <td>1.0</td>
      <td>—</td>
      <td>—</td>
      <td>Emissão inicial do template</td>
      <td><span class="badge badge-substituido">Substituído</span></td>
    </tr>
  </tbody>
</table>

<div class="doc-footer-note">
  <strong style="color:#16a34a">{{EMPRESA.NOME}}</strong> — Documento de uso interno. Reprodução não autorizada é proibida.
  Gerenciado pelo <strong>Salutis Care OS</strong> — CNPJ: {{EMPRESA.CNPJ}} — {{DATA.ANO}}.
</div>`;

  // Localizar e atualizar o template
  try {
    const templates = app.findRecordsByFilter("templates", `nome ~ "Ata"`, "-created", 1, 0);
    if (templates && templates.length > 0) {
      const tpl = templates[0];
      tpl.set("conteudo", CONTEUDO_ATA);
      app.save(tpl);
      console.log("[078] ✓ Template '" + tpl.getString("nome") + "' atualizado para versão premium v2.0.");
    } else {
      console.warn("[078] ⚠ Template contendo 'Ata' não encontrado. Ajuste o filtro se o nome for diferente.");
    }
  } catch (e) {
    console.error("[078] Erro ao atualizar template:", e.message);
  }

}, (app) => {
  // Rollback: não é possível recuperar automaticamente sem snapshot da versão anterior.
  // Se necessário, restaurar manualmente via template_versoes ou pelo editor no sistema.
  console.log("[078] Rollback executado — restaure manualmente via template_versoes se necessário.");
});
