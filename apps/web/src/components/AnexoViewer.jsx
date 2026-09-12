/**
 * AnexoViewer.jsx — Visualizador de anexo (documentos_arquivos) com workflow e versões
 * Sprint 11 — Fase 2 — Módulo de Anexos (DMS)
 *
 * Diferente de DocumentoViewer (que exibe HTML gerado inline), aqui o "conteúdo" é
 * um arquivo real — o preview é um link/iframe para o arquivo armazenado no
 * PocketBase (pb.files.getURL). Histórico não é uma collection separada: é a
 * cadeia de versões (documento_anterior_id), reconstruída via
 * fetchHistoricoVersoes().
 */

import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
import { Button, Badge } from '@/design-system';
import { Button as ButtonLegado } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Loader2, Eye, History, Download, ChevronDown, XCircle,
  FileText, Paperclip,
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient'; // EXEMPT A0.3: apenas pb.files.getURL() (utilitário de URL, sem I/O de dados)
import {
  useDocumentosArquivos,
  TIPOS_DOCUMENTO_ANEXO,
  WORKFLOW_ESTADOS_ANEXO,
  WORKFLOW_TRANSICOES_ANEXO,
  podeEscreverAnexos,
} from '@/hooks/useDocumentosArquivos';
import { useAuth } from '@/contexts/AuthContext';
import AnexoFormModal from '@/components/AnexoFormModal';

// Wave 6 (Fase 1) — mapeamento mecânico cor→tone de WORKFLOW_ESTADOS_ANEXO
// (7 estados, `useDocumentosArquivos.js`). Vocabulário próprio, distinto do
// de ESTADOS_METADATA (9 estados) — fusão é Fase 2, pendente validação de
// negócio.
const TOM_ESTADO_ANEXO = {
  muted: 'neutral',
  amber: 'attention',
  emerald: 'positive',
  violet: 'info',
  blue: 'info',
  slate: 'neutral',
  red: 'critical',
};

const BadgeStatusAnexo = ({ status }) => {
  const estado = WORKFLOW_ESTADOS_ANEXO[status];
  if (!estado) return null;
  return <Badge tone={TOM_ESTADO_ANEXO[estado.cor] || 'neutral'}>{estado.label}</Badge>;
};

const AnexoViewer = ({ isOpen, onClose, anexoId, onUpdated }) => {
  const { getArquivo, transicionarStatus, fetchHistoricoVersoes } = useDocumentosArquivos();
  const { role } = useAuth();
  // Sprint 11 — Fase 3 (item 24): só esconde os botões de escrita, nunca o
  // visualizador — leitura/preview/download continuam disponíveis para todos
  // os papéis com acesso à collection (migration 061).
  const podeEscrever = podeEscreverAnexos(role);
  const [anexo, setAnexo]           = useState(null);
  const [versoes, setVersoes]       = useState([]);
  const [loading, setLoading]       = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [novaVersaoModal, setNovaVersaoModal] = useState(false);

  useEffect(() => {
    if (isOpen && anexoId) carregar();
  }, [isOpen, anexoId]);

  const carregar = async () => {
    setLoading(true);
    try {
      const [doc, hist] = await Promise.all([
        getArquivo(anexoId),
        fetchHistoricoVersoes(anexoId),
      ]);
      setAnexo(doc);
      setVersoes(hist);
    } catch (err) {
      console.error('[AnexoViewer] carregar:', err);
      toast.error('Erro ao carregar anexo.');
    } finally {
      setLoading(false);
    }
  };

  const handleTransicao = async (novoEstado) => {
    setActionLoading(true);
    const estado = WORKFLOW_ESTADOS_ANEXO[novoEstado];
    try {
      const updated = await transicionarStatus(anexoId, anexo.status, novoEstado);
      setAnexo(updated);
      toast.success(`Anexo movido para "${estado?.label || novoEstado}".`);
      onUpdated?.(updated);
    } catch (err) {
      toast.error(err.message || `Erro ao mover para "${estado?.label || novoEstado}".`);
    } finally {
      setActionLoading(false);
    }
  };

  const urlArquivo = anexo?.arquivo ? pb.files.getURL(anexo, anexo.arquivo) : null;

  const statusAtual = anexo?.status;
  const transicoesDisponiveis = statusAtual ? (WORKFLOW_TRANSICOES_ANEXO[statusAtual] || []) : [];
  const estadoTerminal = statusAtual ? (WORKFLOW_ESTADOS_ANEXO[statusAtual]?.terminal || false) : false;
  const acaoPrincipal = transicoesDisponiveis.find(t => t !== 'cancelado');
  const acoesSecundarias = transicoesDisponiveis.filter(t => t !== acaoPrincipal);

  const tituloHeader = loading ? (
    <div className="flex items-center gap-2 text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      <span className="text-sm">Carregando...</span>
    </div>
  ) : anexo ? (
    <span className="flex items-start justify-between gap-4">
      <span className="truncate flex-1">{anexo.titulo || '—'}</span>
      <BadgeStatusAnexo status={anexo.status} />
    </span>
  ) : '';

  const descricaoHeader = (!loading && anexo) ? (
    <span className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
      <span>{TIPOS_DOCUMENTO_ANEXO[anexo.tipo_documento] || anexo.tipo_documento}</span>
      <span>Versão {anexo.versao || 1}</span>
      {anexo.expand?.paciente_id?.nome && <span>Paciente: <strong>{anexo.expand.paciente_id.nome}</strong></span>}
      {anexo.expand?.profissional_id?.nome && <span>Profissional: <strong>{anexo.expand.profissional_id.nome}</strong></span>}
      <span>Enviado em {new Date(anexo.created).toLocaleDateString('pt-BR')}</span>
    </span>
  ) : null;

  const footerContent = (
    <>
      <Button variant="outline" onClick={onClose}>Fechar</Button>
      {!loading && anexo && (
        <>
          {urlArquivo && (
            <ButtonLegado variant="outline" asChild className="gap-1.5">
              <a href={urlArquivo} target="_blank" rel="noopener noreferrer" download>
                <Download className="h-4 w-4" /> Baixar
              </a>
            </ButtonLegado>
          )}

          {podeEscrever && !estadoTerminal && (
            <Button variant="outline" onClick={() => setNovaVersaoModal(true)}>
              <History className="h-4 w-4" /> Nova Versão
            </Button>
          )}

          {podeEscrever && acaoPrincipal && (
            <Button variant="primary" onClick={() => handleTransicao(acaoPrincipal)} disabled={actionLoading}>
              {actionLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {WORKFLOW_ESTADOS_ANEXO[acaoPrincipal]?.label}
            </Button>
          )}

          {podeEscrever && acoesSecundarias.length > 0 && !estadoTerminal && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" disabled={actionLoading}>
                  Mais ações <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {acoesSecundarias.filter(e => e !== 'cancelado').map(estado => (
                  <DropdownMenuItem key={estado} onClick={() => handleTransicao(estado)}>
                    {WORKFLOW_ESTADOS_ANEXO[estado]?.label || estado}
                  </DropdownMenuItem>
                ))}
                {acoesSecundarias.includes('cancelado') && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-red-600 dark:text-red-400" onClick={() => handleTransicao('cancelado')}>
                      <XCircle className="mr-2 h-4 w-4" /> Cancelar
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {estadoTerminal && (
            <span className="text-xs text-muted-foreground italic self-center ml-2">Estado terminal — nenhuma ação disponível</span>
          )}
        </>
      )}
    </>
  );

  return (
    <>
      <BaseModal isOpen={isOpen} onClose={onClose} title={tituloHeader} description={descricaoHeader} size="xl" footer={footerContent}>
        {!loading && anexo && (
          <Tabs defaultValue="preview" className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="mx-6 mt-3 w-fit">
              <TabsTrigger value="preview" className="gap-1.5 text-xs"><Eye className="h-3.5 w-3.5" /> Preview</TabsTrigger>
              <TabsTrigger value="versoes" className="gap-1.5 text-xs"><History className="h-3.5 w-3.5" /> Versões ({versoes.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="preview" className="flex-1 overflow-y-auto px-6 pb-2 mt-3">
              {urlArquivo ? (
                /\.(jpe?g|png|webp)$/i.test(anexo.arquivo) ? (
                  <img src={urlArquivo} alt={anexo.titulo} className="max-w-full rounded-lg border mx-auto" />
                ) : /\.pdf$/i.test(anexo.arquivo) ? (
                  <iframe src={urlArquivo} title={anexo.titulo} className="w-full h-[60vh] rounded-lg border" />
                ) : (
                  <div className="text-center py-16 text-muted-foreground">
                    <Paperclip className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">Preview não disponível para este tipo de arquivo.</p>
                    <p className="text-xs mt-1">Use "Baixar" para abrir no aplicativo padrão.</p>
                  </div>
                )
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">Nenhum arquivo anexado.</p>
              )}
              {anexo.observacoes && (
                <div className="mt-4 rounded-lg border bg-muted/20 p-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Observações</p>
                  <p className="text-sm">{anexo.observacoes}</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="versoes" className="flex-1 overflow-y-auto px-6 pb-2 mt-3">
              {versoes.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Nenhuma versão registrada.</p>
              ) : (
                <div className="space-y-2">
                  {versoes.map(v => (
                    <div key={v.id} className={`flex items-start gap-3 p-3 rounded-lg border ${v.id === anexo.id ? 'bg-primary/5 border-primary/30' : 'bg-muted/20'}`}>
                      <div className="mt-0.5 shrink-0"><FileText className="h-3.5 w-3.5 text-muted-foreground" /></div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">
                          Versão {v.versao || 1} {v.id === anexo.id && <span className="text-xs text-primary">(atual)</span>}
                        </p>
                        {v.motivo_versao && <p className="text-xs text-muted-foreground mt-0.5">{v.motivo_versao}</p>}
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <BadgeStatusAnexo status={v.status} />
                        <span className="text-xs text-muted-foreground whitespace-nowrap">{new Date(v.created).toLocaleString('pt-BR')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </BaseModal>

      <AnexoFormModal
        isOpen={novaVersaoModal}
        onClose={() => setNovaVersaoModal(false)}
        anexoParaNovaVersao={anexo}
        onSuccess={async () => {
          await carregar();
          onUpdated?.();
        }}
      />
    </>
  );
};

export default AnexoViewer;
