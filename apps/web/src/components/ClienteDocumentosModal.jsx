/**
 * ClienteDocumentosModal.jsx — Pasta de Documentos do Cliente
 * PASTA DE DOCUMENTOS / LINHAGEM DOCUMENTAL (24/08/2026).
 *
 * Não existe hoje nenhuma tela de Cliente no sistema (`clienteService.js` é
 * um domínio 100% backend, nascido só via workflow CONVERSAO_PROPOSTA — ver
 * docs/document-platform/PASTA_DOCUMENTOS_AUDITORIA_LINHAGEM_2026-08-24.md
 * §16). Construir um módulo de CRM completo para Cliente está FORA do escopo
 * desta missão — este é, deliberadamente, um modal LEVE (mesmo espírito de
 * `LeadViewModal`), focado só em exibir a Pasta de Documentos do Cliente:
 * Comercial (Propostas) / Contratual (Contratos + Aditivos) / Outros.
 *
 * "UM DOCUMENTO OFICIAL. MÚLTIPLAS VISÕES CONTEXTUAIS." — nenhuma consulta é
 * feita aqui; toda leitura vem de `documentFolderService.obterPastaCliente`
 * (agregador único). Cada Aditivo mostra SÓ os documentos cujo `aditivo_id`
 * estrutural aponta pra ele — nunca compartilha cadeia de versão com outro
 * Aditivo do mesmo Contrato.
 *
 * Pontos de entrada: `DocumentosTab.jsx` (Paciente → "Ver documentos do
 * Cliente" — nunca duplica, só navega).
 */

import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
import { Badge, Button } from '@/design-system';
import { Loader2, Eye, Users } from 'lucide-react';
import { STATUS_CONTRATO } from '@/lib/contratosShared';
import { STATUS_PROPOSTA } from '@/lib/propostasShared';

const fmtData = (d) => (d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '-');

// Mesmo mapeamento tom×status já usado em ContratoDocumentosSection.jsx/
// LeadViewModal.jsx — fonte de RÓTULO continua sendo `document-workflow`
// (ESTADOS_METADATA), carregado dinamicamente (ver useEffect abaixo).
const TOM_ESTADO_DOCUMENTO = {
  rascunho: 'neutral', gerado: 'info', em_revisao: 'attention', aprovado: 'positive',
  pdf_gerado: 'info', assinado: 'positive', arquivado: 'neutral', cancelado: 'critical', excluido: 'critical',
};

const ClienteDocumentosModal = ({ isOpen, onClose, clienteId }) => {
  const [pasta, setPasta] = useState(null);
  const [pastaClienteId, setPastaClienteId] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);
  const [estadosDocumento, setEstadosDocumento] = useState(null);
  const [viewerDocId, setViewerDocId] = useState(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [DocumentoViewerLazy, setDocumentoViewerLazy] = useState(null);

  // Import DINÂMICO deliberado (mesmo racional de LeadViewModal.jsx,
  // CORREÇÃO 26): `documentFolderService`/`document-workflow`/
  // `DocumentoViewer` puxam `pocketbaseClient` estaticamente — carregar sob
  // demanda evita arrastar o cliente PocketBase real para qualquer teste que
  // apenas monte este modal sem abrir/mockar a Pasta.
  useEffect(() => {
    if (!isOpen || !clienteId) return;
    if (pastaClienteId === clienteId && pasta) return; // já em cache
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
        return documentFolderService.obterPastaCliente(clienteId);
      })
      .then((p) => { if (!cancelado && p) { setPasta(p); setPastaClienteId(clienteId); } })
      .catch((err) => {
        if (cancelado) return;
        console.error('[ClienteDocumentosModal] Falha ao carregar Pasta de Documentos:', err);
        setErro('Não foi possível carregar os documentos deste Cliente.');
      })
      .finally(() => { if (!cancelado) setCarregando(false); });
    return () => { cancelado = true; };
  }, [isOpen, clienteId, pastaClienteId, pasta]);

  const handleVerDocumento = async (docId) => {
    if (!DocumentoViewerLazy) {
      const mod = await import('@/components/DocumentoViewer');
      setDocumentoViewerLazy(() => mod.default);
    }
    setViewerDocId(docId);
    setViewerOpen(true);
  };

  const BadgeStatusDocumento = ({ status }) => {
    const estado = estadosDocumento?.[status];
    if (!estado) return status ? <Badge tone="neutral" className="text-[11px]">{status}</Badge> : null;
    return <Badge tone={TOM_ESTADO_DOCUMENTO[status] || 'neutral'} className="text-[11px]">{estado.label}</Badge>;
  };

  const LinhaDocumento = ({ doc }) => (
    <div className="flex items-center justify-between gap-2 text-xs">
      <div className="min-w-0">
        <p className="truncate text-foreground">{doc.titulo}{doc.versao != null ? ` · v${doc.versao}` : ''}</p>
        {doc.tipo && <p className="text-muted-foreground">{doc.tipo}</p>}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <BadgeStatusDocumento status={doc.status} />
        <Button size="icon" variant="ghost" title="Visualizar documento" onClick={() => handleVerDocumento(doc.id)}>
          <Eye className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <BaseModal
        isOpen={isOpen}
        onClose={onClose}
        title={pasta?.cliente?.nome || 'Documentos do Cliente'}
        size="lg"
        footer={<div className="flex w-full justify-end"><Button variant="outline" onClick={onClose}>Fechar</Button></div>}
      >
        {carregando ? (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : erro ? (
          <div className="text-center text-muted-foreground py-10 text-sm">{erro}</div>
        ) : !pasta ? null : (
          <div className="space-y-4">
            {pasta.pacientes.length > 1 && (
              <div className="rounded-lg border bg-accent/5 border-accent/20 p-3 flex items-start gap-2">
                <Users className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <p className="text-xs text-muted-foreground">
                  Este Cliente tem {pasta.pacientes.length} Pacientes vinculados
                  ({pasta.pacientes.map((p) => p.nome).join(', ')}) — os documentos abaixo são
                  compartilhados entre eles, nunca duplicados por Paciente.
                </p>
              </div>
            )}

            <div className="rounded-lg border bg-card p-3 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Comercial — Propostas ({pasta.comercial.propostas.length})
              </p>
              {pasta.comercial.propostas.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhuma Proposta vinculada a este Cliente.</p>
              ) : (
                <div className="space-y-2">
                  {pasta.comercial.propostas.map((p) => (
                    <div key={p.id} className="rounded-lg border bg-muted/10 p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium truncate">{p.numeroProposta || p.id} · v{p.versao}</span>
                        {STATUS_PROPOSTA[p.status] && <Badge tone="neutral" className="text-[11px] shrink-0">{STATUS_PROPOSTA[p.status]}</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">{fmtData(p.dataEmissao)}</p>
                      {p.documentos.length > 0 && (
                        <div className="pl-2 border-l space-y-1">
                          {p.documentos.map((doc) => <LinhaDocumento key={doc.id} doc={doc} />)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border bg-card p-3 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Contratual — Contratos ({pasta.contratual.contratos.length})
              </p>
              {pasta.contratual.contratos.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhum Contrato vinculado a este Cliente.</p>
              ) : (
                <div className="space-y-2">
                  {pasta.contratual.contratos.map((c) => (
                    <div key={c.id} className="rounded-lg border bg-muted/10 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium truncate">{c.numero || c.id}</span>
                        {STATUS_CONTRATO[c.status] && <Badge tone="neutral" className="text-[11px] shrink-0">{STATUS_CONTRATO[c.status]}</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Vigência: {fmtData(c.vigenciaInicio)}{c.vigenciaFim ? ` a ${fmtData(c.vigenciaFim)}` : ''}
                      </p>
                      {c.documentos.length > 0 && (
                        <div className="pl-2 border-l space-y-1">
                          <p className="text-[11px] text-muted-foreground">Documento do Contrato</p>
                          {c.documentos.map((doc) => <LinhaDocumento key={doc.id} doc={doc} />)}
                        </div>
                      )}
                      {c.aditivos.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] text-muted-foreground">Aditivos ({c.aditivos.length})</p>
                          {c.aditivos.map((a) => (
                            <div key={a.id} className="pl-2 border-l space-y-1">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-medium">{a.numero || a.id}</span>
                                <span className="text-muted-foreground">{fmtData(a.dataVigencia)}</span>
                              </div>
                              {a.documentos.length === 0 ? (
                                <p className="text-[11px] text-muted-foreground pl-1">Sem documento gerado ainda.</p>
                              ) : (
                                a.documentos.map((doc) => <LinhaDocumento key={doc.id} doc={doc} />)
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {pasta.outros.length > 0 && (
              <div className="rounded-lg border bg-card p-3 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Outros ({pasta.outros.length})
                </p>
                <div className="space-y-1.5">
                  {pasta.outros.map((doc) => <LinhaDocumento key={doc.id} doc={doc} />)}
                </div>
              </div>
            )}
          </div>
        )}
      </BaseModal>

      {DocumentoViewerLazy && (
        <DocumentoViewerLazy
          isOpen={viewerOpen}
          onClose={() => { setViewerOpen(false); setViewerDocId(null); }}
          documentoId={viewerDocId}
        />
      )}
    </>
  );
};

export default ClienteDocumentosModal;
