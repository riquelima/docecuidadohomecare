/**
 * DocumentoViewer.jsx — Visualizador de documento gerado com workflow completo
 * Sprint 8.1 — 8 estados de workflow, transições validadas, histórico e versão do template
 */

import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
import { Button, Badge, ExportButton } from '@/design-system';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Loader2, CheckCircle2, XCircle, Clock, Eye, History,
  FileText, ChevronDown, Archive, Send, AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useDocGerados,
  ACOES_HISTORICO,
  WORKFLOW_ESTADOS,
  WORKFLOW_TRANSICOES,
} from '@/hooks/useDocGerados';
// 2026-07-24: caminhos nativos (PDF vetorial + Word OOXML real) com
// reconstrução do persistido — fallback legado automático no service.
import { imprimirDocumentoPdf, exportarDocumentoWord } from '@/lib/documentExportService';

// ── Ícone de ação do histórico ────────────────────────────────────────────────
const IconeAcao = ({ acao }) => {
  const map = {
    gerado:      <FileText className="h-3.5 w-3.5 text-blue-500" />,
    aprovado:    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
    cancelado:   <XCircle className="h-3.5 w-3.5 text-red-500" />,
    visualizado: <Eye className="h-3.5 w-3.5 text-muted-foreground" />,
    editado:     <Clock className="h-3.5 w-3.5 text-amber-500" />,
    nova_versao: <History className="h-3.5 w-3.5 text-purple-500" />,
    excluido:    <XCircle className="h-3.5 w-3.5 text-slate-500" />,
  };
  return map[acao] || <Clock className="h-3.5 w-3.5 text-muted-foreground" />;
};

// ── Badge de estado do workflow ───────────────────────────────────────────────
// Wave 6 (Fase 1) — mapeamento mecânico cor→tone de ESTADOS_METADATA (9
// estados, `document-workflow/index.js`). Vocabulário próprio, distinto do
// de WORKFLOW_ESTADOS_ANEXO (7 estados) — fusão é Fase 2, pendente validação
// de negócio.
const TOM_ESTADO_DOCUMENTO = {
  muted: 'neutral',
  blue: 'info',
  amber: 'attention',
  emerald: 'positive',
  violet: 'info',
  slate: 'neutral',
  red: 'critical',
};

const BadgeStatus = ({ status }) => {
  const estado = WORKFLOW_ESTADOS[status];
  if (!estado) return null;
  return <Badge tone={TOM_ESTADO_DOCUMENTO[estado.cor] || 'neutral'}>{estado.label}</Badge>;
};

// ── DocumentoViewer ───────────────────────────────────────────────────────────
const DocumentoViewer = ({ isOpen, onClose, documentoId, onUpdated }) => {
  const { getDocumento, transicionarEstado, fetchHistorico } = useDocGerados();
  const [documento, setDocumento]   = useState(null);
  const [historico, setHistorico]   = useState([]);
  const [loading, setLoading]       = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (isOpen && documentoId) carregar();
  }, [isOpen, documentoId]);

  const carregar = async () => {
    setLoading(true);
    try {
      const [doc, hist] = await Promise.all([
        getDocumento(documentoId),
        fetchHistorico(documentoId),
      ]);
      setDocumento(doc);
      setHistorico(hist);
    } catch (err) {
      console.error('[DocumentoViewer] carregar:', err);
      toast.error('Erro ao carregar documento.');
    } finally {
      setLoading(false);
    }
  };

  const handleTransicao = async (novoEstado, descricao) => {
    setActionLoading(true);
    const estado = WORKFLOW_ESTADOS[novoEstado];
    try {
      const updated = await transicionarEstado(documentoId, novoEstado, descricao);
      setDocumento(updated);
      toast.success(`Documento movido para "${estado?.label || novoEstado}".`);
      onUpdated?.(updated);
      const hist = await fetchHistorico(documentoId);
      setHistorico(hist);
    } catch (err) {
      toast.error(err.message || `Erro ao mover para "${estado?.label || novoEstado}".`);
    } finally {
      setActionLoading(false);
    }
  };

  // DS v3 (mig 111) — PIPELINE NATIVO PAGINADO (decisão do product owner,
  // 2026-07-13, reabrindo a fronteira congelada na mig 085): `conteudo_gerado`
  // já embute o Theme oficial (`pbc_doc_layouts.css_custom`) como primeiro
  // <style> + cabeçalho + rodapé — este handler NÃO injeta mais CSS genérico
  // por cima (o antigo `td{border:1px solid #ccc}` atropelava o Design
  // System). A impressão nativa do navegador entrega o que o html2canvas não
  // consegue: paginação real, "Página X de Y" (via @page margin boxes do
  // Theme v3), cabeçalho/rodapé repetidos por página e quebras controladas
  // (break-inside:avoid). Imprimir → "Salvar como PDF" = o PDF paginado
  // oficial; o botão "Exportar PDF" (html2canvas) permanece como caminho
  // rápido de imagem.
  const handleImprimir = () => {
    const conteudo = documento?.conteudo_gerado || '';
    const janela = window.open('', '_blank');
    janela.document.write(`
      <!DOCTYPE html><html lang="pt-BR">
      <head><meta charset="utf-8"><title>${documento?.titulo || 'Documento'}</title>
      <style>
        /* Reset mínimo — todo o visual vem do Theme embutido no conteúdo. */
        html, body { margin: 0; padding: 0; background: #fff; }
        body { max-width: 186mm; margin: 0 auto; padding: 10mm 0; }
        @media print { body { max-width: none; padding: 0; } }
      </style>
      </head><body>${conteudo}</body></html>
    `);
    janela.document.close();
    // Aguarda o parse/render antes do diálogo (evita imprimir em branco);
    // guarda contra disparo duplo onload×timeout.
    let impresso = false;
    const imprimirUmaVez = () => {
      if (impresso) return;
      impresso = true;
      try { janela.focus(); janela.print(); } catch { /* janela fechada pelo usuário */ }
    };
    janela.onload = imprimirUmaVez;
    setTimeout(imprimirUmaVez, 700);
  };

  const [exportando, setExportando] = useState(false);
  const handleExportarPDF = async () => {
    setExportando(true);
    try {
      await imprimirDocumentoPdf(documento, `${documento?.titulo || 'documento'}.pdf`);
    } catch (err) {
      toast.error('Erro ao gerar PDF.');
    } finally {
      setExportando(false);
    }
  };
  const handleExportarDOCX = async () => {
    try {
      await exportarDocumentoWord(documento, `${documento?.titulo || 'documento'}.docx`);
    } catch (err) {
      toast.error('Erro ao gerar o arquivo do Word.');
    }
  };

  // Calcular transições disponíveis
  const statusAtual = documento?.status;
  const transicoesDisponiveis = statusAtual ? (WORKFLOW_TRANSICOES[statusAtual] || []) : [];
  const estadoTerminal = statusAtual ? (WORKFLOW_ESTADOS[statusAtual]?.terminal || false) : false;

  // Botões de ação principais (os mais comuns ficam visíveis; os outros em dropdown)
  const ACOES_PRINCIPAIS = {
    em_revisao: { label: 'Enviar para Revisão',  icon: <Send className="h-4 w-4" />,      variante: 'outline' },
    aprovado:   { label: 'Aprovar',              icon: <CheckCircle2 className="h-4 w-4" />, variante: 'primary' },
    cancelado:  { label: 'Cancelar Documento',   icon: <XCircle className="h-4 w-4" />,    variante: 'danger' },
    arquivado:  { label: 'Arquivar',             icon: <Archive className="h-4 w-4" />,     variante: 'outline'  },
  };

  const acoesPrincipais  = transicoesDisponiveis.filter(t => ACOES_PRINCIPAIS[t] && t !== 'cancelado');
  const acoesSecundarias = transicoesDisponiveis.filter(t => !ACOES_PRINCIPAIS[t] || t === 'cancelado');

  const tituloHeader = loading ? (
    <div className="flex items-center gap-2 text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      <span className="text-sm">Carregando...</span>
    </div>
  ) : documento ? (
    <span className="flex items-start justify-between gap-4">
      <span className="truncate flex-1">{documento.titulo || '—'}</span>
      <BadgeStatus status={documento.status} />
    </span>
  ) : '';

  const descricaoHeader = (!loading && documento) ? (
    <span className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
      {/* SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: "Template" trocado por "Modelo"
          (campo de dados `template_nome_snapshot` inalterado — snapshot
          histórico gravado no documento gerado, só o texto exibido mudou). */}
      {documento.template_nome_snapshot && (
        <span>Modelo: <strong>{documento.template_nome_snapshot}</strong> v{documento.versao_template || '—'}</span>
      )}
      {documento.expand?.paciente_id?.nome && (
        <span>Paciente: <strong>{documento.expand.paciente_id.nome}</strong></span>
      )}
      <span>Gerado em {new Date(documento.created).toLocaleDateString('pt-BR')}</span>
      {(() => {
        // Sprint 11 — Fase 3 (TAREFA 2): autor vem de dados_snapshot._meta.autor,
        // sem campo de schema novo. Documentos gerados antes desta sprint não
        // têm _meta — omite o rótulo em silêncio (retrocompatível).
        try {
          const snap = typeof documento.dados_snapshot === 'string' ? JSON.parse(documento.dados_snapshot) : documento.dados_snapshot;
          const autor = snap?._meta?.autor;
          return autor ? <span>Por: <strong>{autor}</strong></span> : null;
        } catch { return null; }
      })()}
    </span>
  ) : null;

  const footerContent = (
    <>
      <Button variant="outline" onClick={onClose}>Fechar</Button>

      {!loading && documento && (
        <>
          {/* PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (2026-08-01, a
              pedido do usuário): "Imprimir" migrou para
              `<ExportButton type="print">`. O dropdown "Exportar" (menu
              com 2 opções, PDF/DOCX dentro de 1 botão) virou 2
              `<ExportButton>` separados — a própria especificação pede
              "cada formato deve ser reconhecível" com botões individuais,
              não um menu combinado; era o único lugar do sistema com esse
              padrão de dropdown para exportação (ver levantamento desta
              wave). `handleImprimir`/`handleExportarPDF`/
              `handleExportarDOCX` não mudaram. */}
          <ExportButton type="print" label="Imprimir" variant="outline" onClick={handleImprimir} />
          <ExportButton
            type="pdf"
            label="Exportar PDF"
            variant="outline"
            loading={exportando}
            loadingLabel="Exportando PDF…"
            onClick={handleExportarPDF}
          />
          <ExportButton type="word" label="Exportar DOCX" variant="outline" onClick={handleExportarDOCX} />

          {/* Ações principais do workflow */}
          {acoesPrincipais.map(estado => {
            const acao = ACOES_PRINCIPAIS[estado];
            if (!acao) return null;
            return (
              <Button
                key={estado}
                variant={acao.variante}
                onClick={() => handleTransicao(estado)}
                disabled={actionLoading}
              >
                {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : acao.icon}
                {acao.label}
              </Button>
            );
          })}

          {/* Mais ações em dropdown (inclui cancelar e ações secundárias) */}
          {acoesSecundarias.length > 0 && !estadoTerminal && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" disabled={actionLoading}>
                  Mais ações <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {acoesSecundarias.filter(e => e !== 'cancelado').map(estado => (
                  <DropdownMenuItem key={estado} onClick={() => handleTransicao(estado)}>
                    {WORKFLOW_ESTADOS[estado]?.label || estado}
                  </DropdownMenuItem>
                ))}
                {acoesSecundarias.includes('cancelado') && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-red-600 dark:text-red-400"
                      onClick={() => handleTransicao('cancelado')}
                    >
                      <XCircle className="mr-2 h-4 w-4" /> Cancelar Documento
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {estadoTerminal && (
            <span className="text-xs text-muted-foreground italic self-center ml-2">
              Estado terminal — nenhuma ação disponível
            </span>
          )}
        </>
      )}
    </>
  );

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={tituloHeader}
      description={descricaoHeader}
      size="xl"
      footer={footerContent}
    >
        {!loading && documento && (
          <Tabs defaultValue="documento" className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="mx-6 mt-3 w-fit">
              <TabsTrigger value="documento" className="gap-1.5 text-xs">
                <Eye className="h-3.5 w-3.5" /> Documento
              </TabsTrigger>
              <TabsTrigger value="historico" className="gap-1.5 text-xs">
                <History className="h-3.5 w-3.5" /> Histórico ({historico.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="documento" className="flex-1 overflow-y-auto px-6 pb-2 mt-3">
              {/* SDP-PO-013: conteúdo é um documento HTML completo da SDP
                  (com <style> próprio) — iframe isola o estilo do documento
                  do estilo da aplicação (mesma correção do preview da
                  Central; antes o <style> era içado para a aplicação e as
                  classes `prose` competiam com a folha da SDP). */}
              <iframe
                title={documento.titulo || 'Documento'}
                sandbox="allow-same-origin"
                srcDoc={documento.conteudo_gerado || '<p style="font-style:italic;color:#777">Sem conteúdo.</p>'}
                className="rounded-lg border bg-white w-full"
                style={{ border: '0', minHeight: '70vh', width: '100%' }}
                onLoad={(e) => {
                  const doc = e.currentTarget.contentDocument;
                  const altura = doc?.documentElement?.scrollHeight || doc?.body?.scrollHeight;
                  if (altura) e.currentTarget.style.height = `${altura + 16}px`;
                }}
              />
            </TabsContent>

            <TabsContent value="historico" className="flex-1 overflow-y-auto px-6 pb-2 mt-3">
              {historico.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Nenhum registro no histórico.</p>
              ) : (
                <div className="space-y-2">
                  {historico.map(h => (
                    <div key={h.id} className="flex items-start gap-3 p-3 rounded-lg border bg-muted/20">
                      <div className="mt-0.5 shrink-0"><IconeAcao acao={h.acao} /></div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{ACOES_HISTORICO[h.acao] || h.acao}</p>
                        {h.descricao && <p className="text-xs text-muted-foreground mt-0.5">{h.descricao}</p>}
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(h.created).toLocaleString('pt-BR')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
    </BaseModal>
  );
};

export default DocumentoViewer;
