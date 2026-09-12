/**
 * DocumentosTab — Pasta de Documentos do Paciente
 * PASTA DE DOCUMENTOS / LINHAGEM DOCUMENTAL (24/08/2026).
 *
 * Estrutura (§"UI — Paciente" da missão):
 *   Assistencial   — documentos_gerados ligados ao Paciente (planos, avaliações)
 *   Anexos         — `PacienteAnexosSection` INTOCADA (mesmo componente já
 *                     usado em `PacienteDetalheModal` — nenhuma duplicação de
 *                     lógica, apenas continua sendo renderizada aqui)
 *   Relacionamento — link "Ver documentos do Cliente" (abre
 *                     `ClienteDocumentosModal`, NUNCA copia os documentos do
 *                     Cliente para cá) + lista de Contratos do Paciente
 *                     (navegação apenas)
 */
import React, { useState, useEffect } from 'react';
import { Badge, Button } from '@/design-system';
import { Loader2, Eye, FolderOpen } from 'lucide-react';
import PacienteAnexosSection from '@/components/PacienteAnexosSection';
import { STATUS_CONTRATO } from '@/lib/contratosShared';

const fmtData = (d) => (d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '-');

const TOM_ESTADO_DOCUMENTO = {
  rascunho: 'neutral', gerado: 'info', em_revisao: 'attention', aprovado: 'positive',
  pdf_gerado: 'info', assinado: 'positive', arquivado: 'neutral', cancelado: 'critical', excluido: 'critical',
};

const DocumentosTab = ({ paciente }) => {
  const [pasta, setPasta] = useState(null);
  const [pastaPacienteId, setPastaPacienteId] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);
  const [estadosDocumento, setEstadosDocumento] = useState(null);
  const [viewerDocId, setViewerDocId] = useState(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [DocumentoViewerLazy, setDocumentoViewerLazy] = useState(null);
  const [clienteModalOpen, setClienteModalOpen] = useState(false);
  const [ClienteDocumentosModalLazy, setClienteDocumentosModalLazy] = useState(null);

  // Import DINÂMICO deliberado — mesmo racional de LeadViewModal.jsx
  // (CORREÇÃO 26) e ClienteDocumentosModal.jsx: `documentFolderService`/
  // `document-workflow`/`DocumentoViewer` puxam `pocketbaseClient`
  // estaticamente; carregar sob demanda evita arrastar o cliente PocketBase
  // real para qualquer teste que apenas monte esta aba.
  useEffect(() => {
    if (!paciente?.id) return;
    if (pastaPacienteId === paciente.id && pasta) return; // já em cache
    let cancelado = false;
    setCarregando(true);
    setErro(null);
    Promise.all([
      import('@/services/documentFolderService'),
      import('@/lib/document-workflow/index.js'),
    ])
      .then(([{ documentFolderService }, { ESTADOS_METADATA }]) => {
        if (cancelado) return null;
        setEstadosDocumento(ESTADOS_METADATA);
        return documentFolderService.obterPastaPaciente(paciente.id);
      })
      .then((p) => { if (!cancelado && p) { setPasta(p); setPastaPacienteId(paciente.id); } })
      .catch((err) => {
        if (cancelado) return;
        console.error('[DocumentosTab] Falha ao carregar Pasta de Documentos:', err);
        setErro('Não foi possível carregar os documentos assistenciais deste Paciente.');
      })
      .finally(() => { if (!cancelado) setCarregando(false); });
    return () => { cancelado = true; };
  }, [paciente?.id, pastaPacienteId, pasta]);

  const handleVerDocumento = async (docId) => {
    if (!DocumentoViewerLazy) {
      const mod = await import('@/components/DocumentoViewer');
      setDocumentoViewerLazy(() => mod.default);
    }
    setViewerDocId(docId);
    setViewerOpen(true);
  };

  const handleVerDocumentosCliente = async () => {
    if (!ClienteDocumentosModalLazy) {
      const mod = await import('@/components/ClienteDocumentosModal');
      setClienteDocumentosModalLazy(() => mod.default);
    }
    setClienteModalOpen(true);
  };

  const BadgeStatusDocumento = ({ status }) => {
    const estado = estadosDocumento?.[status];
    if (!estado) return status ? <Badge tone="neutral" className="text-[11px]">{status}</Badge> : null;
    return <Badge tone={TOM_ESTADO_DOCUMENTO[status] || 'neutral'} className="text-[11px]">{estado.label}</Badge>;
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card p-3 space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Assistencial</p>
        {carregando ? (
          <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : erro ? (
          <p className="text-xs text-muted-foreground">{erro}</p>
        ) : !pasta || pasta.assistencial.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum documento assistencial gerado ainda.</p>
        ) : (
          <div className="space-y-1.5">
            {pasta.assistencial.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate">{doc.titulo}{doc.versao != null ? ` · v${doc.versao}` : ''}</p>
                  <p className="text-xs text-muted-foreground">{doc.tipo || 'Documento'} · {fmtData(doc.criadoEm)}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <BadgeStatusDocumento status={doc.status} />
                  <Button size="icon" variant="ghost" title="Visualizar documento" onClick={() => handleVerDocumento(doc.id)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Anexos — componente já existente, intocado (nenhuma lógica duplicada). */}
      <div className="rounded-lg border bg-card p-3 space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Anexos</p>
        <PacienteAnexosSection paciente={paciente} />
      </div>

      {!carregando && pasta && (pasta.relacionamento.cliente || pasta.relacionamento.contratos.length > 0) && (
        <div className="rounded-lg border bg-card p-3 space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Relacionamento</p>
          {pasta.relacionamento.cliente && (
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Cliente: <span className="text-foreground">{pasta.relacionamento.cliente.nome}</span></span>
              <Button size="compact" variant="outline" onClick={handleVerDocumentosCliente}>
                <FolderOpen className="h-3.5 w-3.5" /> Ver documentos do Cliente
              </Button>
            </div>
          )}
          {pasta.relacionamento.contratos.length > 0 && (
            <div className="space-y-1">
              {pasta.relacionamento.contratos.map((c) => (
                <div key={c.id} className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Contrato {c.numero || c.id}</span>
                  {STATUS_CONTRATO[c.status] && <Badge tone="neutral" className="text-[11px]">{STATUS_CONTRATO[c.status]}</Badge>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {DocumentoViewerLazy && (
        <DocumentoViewerLazy
          isOpen={viewerOpen}
          onClose={() => { setViewerOpen(false); setViewerDocId(null); }}
          documentoId={viewerDocId}
        />
      )}
      {ClienteDocumentosModalLazy && pasta?.relacionamento?.cliente && (
        <ClienteDocumentosModalLazy
          isOpen={clienteModalOpen}
          onClose={() => setClienteModalOpen(false)}
          clienteId={pasta.relacionamento.cliente.id}
        />
      )}
    </div>
  );
};

export default DocumentosTab;
