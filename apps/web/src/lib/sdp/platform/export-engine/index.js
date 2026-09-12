/**
 * SDP · Export Engine — exporters plugáveis (B9)
 * Especificação congelada: 11_EXPORT_ENGINE.md · Cláusulas: SC-PRT-07
 * (Export ≠ Print; nenhum outro módulo tem caminho próprio de saída),
 * SC-ARQ-04 (renderers/exporters plugáveis).
 *
 * PRINCÍPIOS DESTA IMPLEMENTAÇÃO
 * 1. O Engine apenas ORQUESTRA (11 §4): seleciona o exporter por
 *    `suporta(formato)` e delega — nenhuma lógica de formato específico
 *    vive aqui. Adicionar/trocar destino é um novo arquivo em
 *    `exporters/*`, sem mudar este módulo (SC-ARQ-04) — exercitado
 *    literalmente pelo teste de isolamento (index.test.js).
 * 2. O Export NÃO renderiza (11 §2 item 2): solicita a projeção ao Render
 *    Engine (B6, via `contexto.obterDocumentoRenderizavel` — lazy,
 *    memoizada por chamada) e, para formatos paginados, a composição ao
 *    Print Engine (B7, via `contexto.obterComposicaoPaginada`) — nunca
 *    duplica nenhum dos dois motores.
 * 3. Entrada canônica (11 §2 item 1): aceita (a) um `DocumentoRenderizavel`
 *    já projetado, (b) o materializado de `gerarDocumento` — a tríade
 *    árvore resolvida + versões + marca (G-AR08/B8), reaproveitando o
 *    SNAPSHOT de marca sem exigir que o chamador a informe de novo, ou
 *    (c) uma árvore semântica crua + `opcoes.marca`.
 * 4. Fail-closed (11 §2 item 5): falha em qualquer etapa lança `SdpError`
 *    nomeado (família `ERR_EXPORT_*` ou o código próprio do exporter,
 *    nunca mascarado) — o artefato só é construído e retornado depois que
 *    o exporter produz um resultado íntegro; nenhum artefato parcial.
 * 5. Trilha de auditoria (11 §2 item 4): toda exportação bem-sucedida
 *    produz um registro (formato, versões, marca, solicitante, data) —
 *    porta injetável `opcoes.registrarExportacao`, mesmo padrão do
 *    `opcoes.registrarDocumentoGerado` do B8 (nenhuma escrita real em
 *    collection de negócio dentro deste bloco — fora da SDP, SC-ARQ-08).
 * 6. Agnóstico a empresa e a template (SC-FUND-01..03): o Engine e os
 *    exporters só recebem o que já está resolvido (marca/árvore/projeção);
 *    nenhum valor institucional é decidido aqui.
 *
 * FRONTEIRA: módulo interno da SDP — consumo externo somente via Document
 * API (`sdp/index.js`, B8). Import direto externo = violação SC-ARQ-02 (CT-04).
 */
import { ERR, SdpError, falhar } from '../../engine/document-api/error-codes.js';
import { projetarDocumento } from '../../engine/render/index.js';
import { comporImpressao } from '../print-engine/index.js';

import { ExportadorHtml } from './exporters/html.js';
import { ExportadorPdf } from './exporters/pdf.js';
import { ExportadorEmail } from './exporters/email.js';
import { ExportadorApi } from './exporters/api.js';
import { ExportadorPrint } from './exporters/print.js';
import { ExportadorDocx } from './exporters/docx.js';
import { ExportadorWhatsapp } from './exporters/whatsapp.js';

export const SDP_MODULE = Object.freeze({
  nome: 'Export Engine',
  camada: 'platform',
  especificacao: '11_EXPORT_ENGINE.md',
  implementadoEm: 'B9',
  implementado: true,
});

/**
 * Os 7 destinos previstos por 11 §3. DOCX implementado em 2026-07-24
 * (OOXML real via porta DOCX do Render Engine — gate G-AR15 fechado por
 * decisão do usuário, "Opção A"; ver `exporters/docx.js`). `whatsapp`
 * permanece STUB explícito (sem decisão de escopo registrada).
 */
const EXPORTADORES_PADRAO = Object.freeze([
  ExportadorHtml,
  ExportadorPdf,
  ExportadorEmail,
  ExportadorApi,
  ExportadorPrint,
  ExportadorDocx,
  ExportadorWhatsapp,
]);

export { ExportadorHtml, ExportadorPdf, ExportadorEmail, ExportadorApi, ExportadorPrint, ExportadorDocx, ExportadorWhatsapp };

/* ═══════════════════════ entrada canônica (11 §2 item 1) ═══════════════ */

function ehDocumentoRenderizavel(x) {
  return Boolean(x && typeof x === 'object' && x.mapaTokensResolvidos && Array.isArray(x.nos) && x.geometria);
}

/** Documento materializado por `gerarDocumento` (G-AR08/B8): tríade árvore + versões + snapshot de marca. */
function ehMaterializado(x) {
  return Boolean(x && typeof x === 'object' && x.arvore && x.versoes?.marca?.snapshot);
}

function ehArvoreSemantica(x) {
  return Boolean(x && typeof x === 'object' && x.tipo === 'Document' && Array.isArray(x.filhos));
}

/**
 * Normaliza a entrada num CONTEXTO uniforme consumido pelos exporters.
 * Projeção (`obterDocumentoRenderizavel`) e composição paginada
 * (`obterComposicaoPaginada`) são LAZY e memoizadas por chamada — nunca
 * calculadas se o exporter não precisar (ex.: ApiExporter com árvore
 * disponível não aciona o Render Engine), nunca recalculadas duas vezes.
 */
function normalizarEntrada(entrada, opcoesGlobais) {
  let arvore = null;
  let documentoRenderizavelDireto = null;
  let marca = opcoesGlobais.marca ?? null;
  let template = opcoesGlobais.template ?? null;
  let categoria = opcoesGlobais.categoria ?? null;

  if (ehDocumentoRenderizavel(entrada)) {
    documentoRenderizavelDireto = entrada;
    marca = entrada.marca;
    template = template ?? entrada.registro?.template?.nome ?? null;
    categoria = categoria ?? entrada.registro?.template?.categoria ?? null;
  } else if (ehMaterializado(entrada)) {
    arvore = entrada.arvore;
    marca = entrada.versoes.marca.snapshot;
    template = template ?? entrada.versoes.template?.id ?? null;
    categoria = categoria ?? arvore?.meta?.categoria ?? null;
  } else if (ehArvoreSemantica(entrada)) {
    arvore = entrada;
    template = template ?? entrada.meta?.template ?? null;
    categoria = categoria ?? entrada.meta?.categoria ?? null;
  } else {
    falhar(
      ERR.EXPORT_ENTRADA_INVALIDA,
      'exportar() exige um DocumentoRenderizavel, um documento materializado (gerarDocumento) ou uma árvore semântica ({ tipo: "Document", filhos: [...] })',
      { tipoRecebido: typeof entrada },
    );
  }

  let documentoRenderizavelCache = documentoRenderizavelDireto;
  let composicaoCache = null;

  function obterDocumentoRenderizavel() {
    if (documentoRenderizavelCache) return documentoRenderizavelCache;
    if (!marca) {
      falhar(
        ERR.BRAND_AUSENTE,
        'exportar(): este formato exige uma projeção (DocumentoRenderizavel), mas nenhum CompanyTheme foi resolvido — informe opcoes.marca ou forneça um documento materializado/já projetado (SC-ARQ-05)',
      );
    }
    documentoRenderizavelCache = projetarDocumento(arvore, { marca, template, categoria });
    return documentoRenderizavelCache;
  }

  function obterComposicaoPaginada() {
    if (composicaoCache) return composicaoCache;
    composicaoCache = comporImpressao(obterDocumentoRenderizavel());
    return composicaoCache;
  }

  return Object.freeze({ arvore, marca, template, categoria, obterDocumentoRenderizavel, obterComposicaoPaginada });
}

/* ═══════════════════════ trilha de auditoria (11 §2 item 4) ════════════ */

function construirAuditoria({ formato, contexto, opcoes }) {
  return Object.freeze({
    formato,
    template: contexto.template,
    categoria: contexto.categoria,
    marcaOrigem: contexto.marca?.origem ?? null,
    solicitante: opcoes.solicitante ?? null,
    data: new Date().toISOString(),
  });
}

/* ═══════════════════════ fábrica do Export Engine ═══════════════════════ */

/**
 * Cria uma instância do Export Engine sobre um conjunto de exporters
 * plugáveis (padrão: os 7 destinos de 11 §3). Cada instância é isolada —
 * mesmo padrão do Template Registry (B8): a fachada mantém UMA instância
 * padrão; testes podem criar a sua própria com exporters customizados
 * (ex.: comprovar que "adicionar destino = novo exporter, sem mudar o
 * Engine" é literalmente verdadeiro).
 */
export function criarExportEngine(opcoes = {}) {
  const exportadores = opcoes.exportadores ?? EXPORTADORES_PADRAO;

  function localizarExportador(formato) {
    const exportador = exportadores.find((e) => e.suporta(formato));
    if (!exportador) {
      falhar(
        ERR.EXPORT_FORMATO_INVALIDO,
        `formato de exportação desconhecido: "${formato}" (destinos registrados: ${exportadores.map((e) => e.formato).join(', ')})`,
        { formato },
      );
    }
    return exportador;
  }

  function formatosSuportados() {
    return exportadores.map((e) => e.formato);
  }

  /**
   * `exportar(entrada, formato, opcoes)` → ArtefatoExportado
   * `{ conteudo, tipo, metadados, avisos, auditoria }`. Fail-closed em toda
   * etapa (11 §2 item 5); nunca artefato parcial — a função só retorna
   * depois que exportador + auditoria são construídos com sucesso.
   */
  function exportar(entrada, formato, opcoesOp = {}) {
    if (typeof formato !== 'string' || formato.trim() === '') {
      falhar(ERR.EXPORT_FORMATO_INVALIDO, 'exportar() exige um formato de destino (ex.: "html", "pdf", "email", "api", "print")');
    }
    const exportador = localizarExportador(formato);
    const contexto = normalizarEntrada(entrada, opcoesOp);

    let artefato;
    try {
      artefato = exportador.exportar(contexto, opcoesOp);
    } catch (erro) {
      // Fail-closed nomeado do próprio exporter (ex.: ERR_EXPORT_NAO_IMPLEMENTADO
      // dos stubs, ERR_BRAND_AUSENTE, ERR_PRINT_COMPOSICAO) propaga sem mascarar —
      // só uma falha REALMENTE inesperada é envolvida em ERR_EXPORT_FALHA.
      if (erro instanceof SdpError) throw erro;
      falhar(ERR.EXPORT_FALHA, `falha inesperada no exportador "${formato}": ${erro?.message ?? erro}`, { formato });
    }
    if (!artefato || typeof artefato !== 'object' || !('conteudo' in artefato) || typeof artefato.tipo !== 'string') {
      falhar(ERR.EXPORT_FALHA, `exportador "${formato}" retornou um artefato inválido — nenhum arquivo parcial é entregue (11 §2 item 5)`, { formato });
    }

    const registroAuditoria = construirAuditoria({ formato, contexto, opcoes: opcoesOp });
    const registroId = opcoesOp.registrarExportacao?.(registroAuditoria) ?? null;

    return Object.freeze({
      conteudo: artefato.conteudo,
      tipo: artefato.tipo,
      metadados: Object.freeze({ ...artefato.metadados }),
      avisos: Object.freeze([...(artefato.avisos ?? [])]),
      auditoria: Object.freeze({ ...registroAuditoria, registroId }),
    });
  }

  return Object.freeze({ exportar, formatosSuportados, exportadores });
}

/** Instância padrão consumida pela fachada (`engine/document-api/index.js`). */
export const exportEngine = criarExportEngine();
