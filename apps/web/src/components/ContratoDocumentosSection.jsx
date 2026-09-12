/**
 * ContratoDocumentosSection.jsx — Seção de contratos na tela do paciente
 * Sprint 9 — Integração Motor Documental com Contratos
 *
 * Exibe:
 *   - Contrato vigente (card destacado)
 *   - Histórico de contratos anteriores (lista)
 *   - Botões de ação: Gerar Novo, Ver, Nova Versão
 *
 * Todo acesso ao PocketBase é feito via useContratoDocumentos (que chama
 * gerarDocumentoViaSdp() — SDP CUTOVER FINAL, 2026-07-22, não mais DocumentEngine).
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Badge, Button, Skeleton } from '@/design-system';
import {
  FilePlus2, Eye, RefreshCw, FileText, Clock, CheckCircle2,
  XCircle, Archive, AlertCircle, Loader2
} from 'lucide-react';
import { toast } from 'sonner';
// SDP CUTOVER FINAL (2026-07-22) — migrado de `documentEngineService`
// (fachada do motor legado) para `document-workflow` (Etapa 3.3), mesmo
// conteúdo/contrato de dados, nenhuma mudança de comportamento.
import { ESTADOS_METADATA as WORKFLOW_ESTADOS } from '@/lib/document-workflow/index.js';
import { useContratoDocumentos } from '@/hooks/useContratoDocumentos';
import DocumentoViewer from '@/components/DocumentoViewer';
import GerarContratoModal from '@/components/GerarContratoModal';

// ── Componentes auxiliares ────────────────────────────────────────────────────

// Wave 6 Fase 1 — tom preserva a cor atual de WORKFLOW_COR_CLASSES (vocabulário
// `document-workflow` intocado; StatusBadge/badgeVocabulary ficam para a Fase 2).
const TOM_ESTADO_DOCUMENTO = {
  rascunho: 'neutral',
  gerado: 'info',
  em_revisao: 'attention',
  aprovado: 'positive',
  pdf_gerado: 'info',
  assinado: 'positive',
  arquivado: 'neutral',
  cancelado: 'critical',
  excluido: 'critical',
};

const BadgeStatus = ({ status }) => {
  const estado = WORKFLOW_ESTADOS[status];
  if (!estado) return null;
  return (
    <Badge tone={TOM_ESTADO_DOCUMENTO[status] || 'neutral'}>
      {estado.label}
    </Badge>
  );
};

const IconeStatus = ({ status }) => {
  const map = {
    gerado:     <FileText className="h-4 w-4 text-blue-500" />,
    em_revisao: <Clock className="h-4 w-4 text-amber-500" />,
    aprovado:   <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
    cancelado:  <XCircle className="h-4 w-4 text-red-500" />,
    arquivado:  <Archive className="h-4 w-4 text-slate-400" />,
  };
  return map[status] || <FileText className="h-4 w-4 text-muted-foreground" />;
};

// ── ContratoDocumentosSection ─────────────────────────────────────────────────

const ContratoDocumentosSection = ({ paciente }) => {
  const {
    fetchContratoDocumentos,
    getContratoVigente,
    getContratosAnteriores,
    criarNovaVersao,
    fetchContratosPaciente,
  } = useContratoDocumentos();

  const [documentos, setDocumentos]           = useState([]);
  const [loading, setLoading]                 = useState(true);
  const [viewerOpen, setViewerOpen]           = useState(false);
  const [viewerDocId, setViewerDocId]         = useState(null);
  const [gerarModalOpen, setGerarModalOpen]   = useState(false);
  const [novaVersaoLoading, setNovaVersaoLoading] = useState(null); // id do doc em loading

  const carregar = useCallback(async () => {
    if (!paciente?.id) return;
    setLoading(true);
    try {
      const docs = await fetchContratoDocumentos(paciente.id);
      setDocumentos(docs);
    } catch (err) {
      console.error('[ContratoDocumentosSection] carregar:', err);
      toast.error('Erro ao carregar contratos.');
    } finally {
      setLoading(false);
    }
  }, [paciente?.id, fetchContratoDocumentos]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const contratoVigente   = getContratoVigente(documentos);
  // BUG-SDP-003 (2026-07-22): "anteriores" agora é por identidade (todo
  // documento que não é o vigente selecionado), não por status terminal —
  // ver comentário em useContratoDocumentos.getContratosAnteriores.
  const contratosAnteriores = getContratosAnteriores(documentos, contratoVigente);

  const handleVerDocumento = (docId) => {
    setViewerDocId(docId);
    setViewerOpen(true);
  };

  const handleNovaVersao = async (doc) => {
    setNovaVersaoLoading(doc.id);
    try {
      // Busca o contrato financeiro ativo do paciente para nova geração
      const contratosAtivos = await fetchContratosPaciente(paciente.id);
      const contratoId = contratosAtivos[0]?.id || null;

      const novoDoc = await criarNovaVersao(doc, paciente.id, contratoId);
      toast.success(`Reemissão criada: ${novoDoc.titulo}`);
      await carregar();
    } catch (err) {
      console.error('[ContratoDocumentosSection] novaVersao:', err);
      toast.error(err.message || 'Erro ao criar nova versão.');
    } finally {
      setNovaVersaoLoading(null);
    }
  };

  const handleGerarSucesso = async (doc) => {
    setGerarModalOpen(false);
    await carregar();
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-3 py-2">
        <Skeleton delay={0} className="h-28 rounded-xl" />
        <Skeleton delay={0} className="h-14 rounded-lg" />
        <Skeleton delay={0} className="h-14 rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4 py-1">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">Contratos de {paciente?.nome}</p>
          <p className="text-xs text-muted-foreground">
            {documentos.length === 0
              ? 'Nenhum contrato gerado ainda.'
              : `${documentos.length} contrato${documentos.length > 1 ? 's' : ''} no histórico`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={carregar} title="Recarregar" aria-label="Recarregar">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button variant="primary"
            size="compact"
            onClick={() => setGerarModalOpen(true)}
          >
            <FilePlus2 className="h-4 w-4" />
            Gerar Contrato
          </Button>
        </div>
      </div>

      {/* Contrato vigente */}
      {contratoVigente ? (
        <div className="rounded-xl border-2 border-primary/20 bg-primary/5 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="mt-0.5 shrink-0">
                <IconeStatus status={contratoVigente.status} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-primary uppercase tracking-wide">
                    Contrato Vigente
                  </span>
                  <BadgeStatus status={contratoVigente.status} />
                </div>
                <p className="font-medium text-sm mt-0.5 truncate">{contratoVigente.titulo}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                  {/* SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: "Template" trocado por "Modelo". */}
                  {contratoVigente.template_nome_snapshot && (
                    <span>Modelo: {contratoVigente.template_nome_snapshot} v{contratoVigente.versao_template}</span>
                  )}
                  <span>Gerado em {new Date(contratoVigente.created).toLocaleDateString('pt-BR')}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="compact"
                variant="outline"
                onClick={() => handleVerDocumento(contratoVigente.id)}
              >
                <Eye className="h-3.5 w-3.5" />
                Ver
              </Button>
              <Button
                size="compact"
                variant="outline"
                onClick={() => handleNovaVersao(contratoVigente)}
                disabled={novaVersaoLoading === contratoVigente.id}
              >
                {novaVersaoLoading === contratoVigente.id
                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  : <RefreshCw className="h-3.5 w-3.5" />}
                Reemitir
              </Button>
            </div>
          </div>
        </div>
      ) : documentos.length > 0 ? null : (
        <div className="rounded-xl border border-dashed bg-muted/20 p-6 text-center">
          <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium text-muted-foreground">Nenhum contrato gerado</p>
          <p className="text-xs text-muted-foreground mt-1 mb-4">
            Clique em "Gerar Contrato" para criar o primeiro contrato deste paciente.
          </p>
          <Button variant="primary" size="compact" onClick={() => setGerarModalOpen(true)}>
            <FilePlus2 className="h-4 w-4" />
            Gerar Primeiro Contrato
          </Button>
        </div>
      )}

      {/* Contratos anteriores */}
      {contratosAnteriores.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Contratos Anteriores ({contratosAnteriores.length})
          </p>
          {contratosAnteriores.map(doc => (
            <div
              key={doc.id}
              className="flex items-center gap-3 rounded-lg border bg-muted/10 px-4 py-3"
            >
              <IconeStatus status={doc.status} />
              <div className="flex-1 min-w-0">
                <p className="text-sm truncate">{doc.titulo}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(doc.created).toLocaleDateString('pt-BR')}
                  {doc.template_nome_snapshot && ` · ${doc.template_nome_snapshot} v${doc.versao_template}`}
                </p>
              </div>
              <BadgeStatus status={doc.status} />
              <Button
                size="icon"
                variant="ghost"
                onClick={() => handleVerDocumento(doc.id)}
                title="Visualizar contrato" aria-label="Visualizar contrato"
              >
                <Eye className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Modais */}
      <GerarContratoModal
        isOpen={gerarModalOpen}
        onClose={() => setGerarModalOpen(false)}
        onSuccess={handleGerarSucesso}
        paciente={paciente}
      />

      <DocumentoViewer
        isOpen={viewerOpen}
        onClose={() => { setViewerOpen(false); setViewerDocId(null); }}
        documentoId={viewerDocId}
        onUpdated={carregar}
      />
    </div>
  );
};

export default ContratoDocumentosSection;
