/**
 * PacienteAnexosSection.jsx — Seção de Anexos (DMS) na ficha do paciente
 * Sprint 11 — Fase 2 — TAREFA 8 (primeiro módulo consumidor do módulo de Anexos)
 *
 * Upload → Visualização → Download → Histórico (versões) → Categorias.
 * Todo acesso ao PocketBase é feito via useDocumentosArquivos (Service layer).
 * Reaproveita AnexoFormModal/AnexoViewer — nenhum componente novo duplicado.
 */

import React, { useState, useEffect, useCallback } from 'react';
// 2026-07-30 (Frente 3 — Precisa de cuidado / Bloqueada, documentado, NÃO
// migrado): `Button` legado mantido DELIBERADAMENTE, só para o link de
// download (`asChild` + `<a href download>`). O `Button` do Design System
// ainda não suporta a polimorfia `asChild` (Radix `Slot`) — gap já
// registrado como backlog Design System v2 (mesmo achado de
// `DocumentCenterAnexosPage.jsx`/`AnexoViewer.jsx`, módulo de Anexos
// compartilhado). Não alterar sem essa API existir no DS.
import { Button as ButtonLegado } from '@/components/ui/button';
import { Button, Select, Badge, Skeleton } from '@/design-system';
import { Paperclip, Eye, Download, History, RefreshCw, Plus } from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient'; // EXEMPT A0.3: apenas pb.files.getURL()
import {
  useDocumentosArquivos, TIPOS_DOCUMENTO_ANEXO, WORKFLOW_ESTADOS_ANEXO,
  podeEscreverAnexos,
} from '@/hooks/useDocumentosArquivos';
import { useAuth } from '@/contexts/AuthContext';
import AnexoFormModal from '@/components/AnexoFormModal';
import AnexoViewer from '@/components/AnexoViewer';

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

const PacienteAnexosSection = ({ paciente }) => {
  const { fetchArquivos } = useDocumentosArquivos();
  const { role } = useAuth();
  // Sprint 11 — Fase 3 (item 24, decisão do usuário 2026-07-09): a aba nunca
  // é escondida — só os botões de escrita, para papéis sem permissão real na
  // collection (migration 061: enfermagem/comercial/visualizacao só leem).
  const podeEscrever = podeEscreverAnexos(role);

  const [anexos, setAnexos]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [formModal, setFormModal]   = useState(false);
  const [viewerModal, setViewerModal] = useState({ open: false, id: null });

  const carregar = useCallback(async () => {
    if (!paciente?.id) return;
    setLoading(true);
    try {
      const res = await fetchArquivos(1, { pacienteId: paciente.id, tipo: filtroTipo }, '-created', 100);
      // BUGFIX (homologação pré-deploy): `fetchArquivos` devolve o contrato
      // padronizado do DAL (`pbClient.paginado()` → `{ dados, paginacao }`),
      // NUNCA o `ListResult` cru do PocketBase (que teria `.items`). Este
      // componente lia `res.items` (sempre `undefined`, pois essa chave não
      // existe nesse contrato), derrubando `anexos` para `undefined` e
      // quebrando toda renderização seguinte em `anexos.length`. Mesmo
      // contrato já usado corretamente em `GestaoDocumentosPage.jsx`
      // (`res?.dados ?? []`) — alinhado aqui ao padrão já estabelecido.
      setAnexos(res?.dados ?? []);
    } catch (err) {
      console.error('[PacienteAnexosSection] carregar:', err);
      toast.error('Erro ao carregar documentos.');
    } finally {
      setLoading(false);
    }
  }, [paciente?.id, filtroTipo, fetchArquivos]);

  useEffect(() => { carregar(); }, [carregar]);

  if (loading) {
    return (
      <div className="space-y-3 py-2">
        <Skeleton delay={0} className="h-10 rounded-lg" />
        <Skeleton delay={0} className="h-14 rounded-lg" />
        <Skeleton delay={0} className="h-14 rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4 py-1">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-sm font-medium">Documentos de {paciente?.nome}</p>
          <p className="text-xs text-muted-foreground">
            {anexos.length === 0 ? 'Nenhum documento anexado ainda.' : `${anexos.length} documento${anexos.length > 1 ? 's' : ''} anexado${anexos.length > 1 ? 's' : ''}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-[170px]">
            <Select value={filtroTipo} onChange={setFiltroTipo} placeholder="Categoria...">
                <Select.Option value="todos">Todas as categorias</Select.Option>
                {Object.entries(TIPOS_DOCUMENTO_ANEXO).map(([k, v]) => (
                  <Select.Option key={k} value={k}>{v}</Select.Option>
                ))}
            </Select>
          </div>
          <Button variant="ghost" size="icon" onClick={carregar} title="Recarregar" aria-label="Recarregar"><RefreshCw className="h-4 w-4" /></Button>
          {podeEscrever && (
            <Button variant="primary" size="compact" onClick={() => setFormModal(true)}>
              <Plus className="h-4 w-4" /> Anexar
            </Button>
          )}
        </div>
      </div>

      {anexos.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-6 text-center">
          <Paperclip className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium text-muted-foreground">Nenhum documento anexado</p>
          <p className="text-xs text-muted-foreground mt-1 mb-4">
            {podeEscrever ? 'RG, CPF, exames, prescrições, etc.' : 'Seu perfil tem acesso somente leitura a documentos.'}
          </p>
          {podeEscrever && (
            <Button variant="primary" size="compact" onClick={() => setFormModal(true)}>
              <Plus className="h-4 w-4" /> Anexar Primeiro Documento
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {anexos.map(a => {
            const urlArquivo = a.arquivo ? pb.files.getURL(a, a.arquivo) : null;
            return (
              <div key={a.id} className="flex items-center gap-3 rounded-lg border bg-muted/10 px-4 py-3">
                <Paperclip className="h-4 w-4 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{a.titulo}</p>
                  <p className="text-xs text-muted-foreground">
                    {TIPOS_DOCUMENTO_ANEXO[a.tipo_documento] || a.tipo_documento} · v{a.versao || 1} · {new Date(a.created).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                {a.status && WORKFLOW_ESTADOS_ANEXO[a.status] && (
                  <Badge
                    tone={TOM_ESTADO_ANEXO[WORKFLOW_ESTADOS_ANEXO[a.status].cor] || 'neutral'}
                    className="whitespace-nowrap"
                  >
                    {WORKFLOW_ESTADOS_ANEXO[a.status].label}
                  </Badge>
                )}
                {urlArquivo && (
                  <ButtonLegado size="icon" variant="ghost" asChild title="Baixar">
                    <a href={urlArquivo} target="_blank" rel="noopener noreferrer" download><Download className="h-4 w-4" /></a>
                  </ButtonLegado>
                )}
                <Button size="icon" variant="ghost" onClick={() => setViewerModal({ open: true, id: a.id })} title="Visualizar" aria-label="Visualizar">
                  <Eye className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
        </div>
      )}

      <AnexoFormModal
        isOpen={formModal}
        onClose={() => setFormModal(false)}
        onSuccess={carregar}
        vinculoPreDefinido={{ pacienteId: paciente?.id }}
      />

      <AnexoViewer
        isOpen={viewerModal.open}
        onClose={() => setViewerModal({ open: false, id: null })}
        anexoId={viewerModal.id}
        onUpdated={carregar}
      />
    </div>
  );
};

export default PacienteAnexosSection;
