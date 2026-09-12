import React, { useState, useCallback, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
// Wave 3 — Select, SearchInput e o botão "Atualizar" vêm do Design System.
//
// Fica legado, com motivo:
//   • `Button` das ações da linha — o de download usa `asChild` para virar
//     um `<a download>`, capacidade que o Button do DS não tem (ele é um
//     `<button>`, por decisão). Migrar os outros três deixaria a mesma linha
//     com botões de alturas diferentes. Registrado em ERP_MIGRATION_WAVE3.md.
//
// Wave 6 (Fase 1) — `Badge` de status do anexo migrado para o DS: as três
// telas que consomem `WORKFLOW_ESTADOS_ANEXO` (aqui, `AnexoViewer` e
// `PacienteAnexosSection`) agora usam a MESMA tabela cor→tone, então o
// status continua consistente entre as três.
import { SearchInput, Select, Button as DsButton, Button, Badge, Field } from '@/design-system';
import { Button as ButtonLegado } from '@/components/ui/button';
import { ActionBar, PrimaryActionButton, SecondaryActionButton } from '@/components/ui/action-bar';
import { BaseTable } from '@/components/ui/BaseTable';
import { Loader2, Paperclip, Search, RefreshCw, FilterX, Eye, History, Trash2, Download } from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient'; // EXEMPT A0.3: apenas pb.files.getURL() (utilitário de URL)
import { useDocumentosArquivos, TIPOS_DOCUMENTO_ANEXO, WORKFLOW_ESTADOS_ANEXO } from '@/hooks/useDocumentosArquivos';
import { listarTiposDeVinculo, montarFiltroAnexosPorVinculo, resolverVinculosDeAnexos, FILTRO_SEM_RESULTADO } from '@/services/anexosService';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import AnexoFormModal from '@/components/AnexoFormModal';
import AnexoViewer from '@/components/AnexoViewer';
import PageLayout from '@/components/PageLayout';
import { TableToolbar } from '@/components/ui/TableToolbar';
// UI Polish Program — Fase 1, Wave 1.1 (2026-07-30): substituição de window.confirm() por BaseConfirmDialog (C1).
import BaseConfirmDialog from '@/components/BaseConfirmDialog';

/**
 * DocumentCenterAnexosPage.jsx — Documentos › Anexos.
 *
 * EPIC-022 Fase 2 (conclusão) — extração 1:1 da aba "Anexos" (Sprint 11 —
 * Fase 2, DMS) que vivia em `GestaoDocumentosPage.jsx` (aposentada nesta
 * mesma Fase 2). Achado durante a reorganização: `GestaoDocumentosPage`
 * tinha 4 abas, não 3 — a 4ª ("Anexos", `documentos_arquivos`, arquivos
 * externos vinculados a paciente/profissional/contrato) não tinha nenhum
 * equivalente em Central de Documentos, diferente das outras 3 (Templates →
 * Document Studio; Gerar Documento → GerarDocumentoWizard; Documentos
 * Gerados → DocumentCenterPage). Ficaria órfã quando a rota
 * `/gestao-documentos` virou redirect — corrigido extraindo a aba para esta
 * página própria, sem nenhuma alteração de lógica/regra de negócio (mesmo
 * hook `useDocumentosArquivos`, mesmos componentes `AnexoFormModal`/
 * `AnexoViewer`, mesma collection `documentos_arquivos`).
 *
 * Escopo desta extração: só navegação/organização de tela — nenhuma regra
 * de negócio, banco de dados, SDP, DDS, Registry, Publisher ou Document
 * Studio foi tocado.
 *
 * Consolidação Documentos/Anexos — Fase 2 (Módulo Anexos), 2026-07-23:
 * coluna "Vínculo" (única) → "Tipo de vínculo" + "Registro" (via
 * `anexosService.resolverVinculosDeAnexos`, batching por tipo de entidade —
 * nunca 1 consulta por anexo); novos filtros "Tipo de vínculo" (as 12
 * entidades) + "Registro" (texto, habilitado só com um Tipo selecionado) ao
 * lado dos filtros já existentes (Tipo de Documento, Status). Filtro
 * combinado aplicado via `useDocumentosArquivos.fetchArquivos({ extraFilter })`
 * — leitura de `documentos_arquivos` sem nenhuma alteração de API, só um
 * parâmetro novo opcional (ver `useDocumentosArquivos.js`).
 *
 * PADRONIZAÇÃO DO BOTÃO "ATUALIZAR" (2026-07-24, a pedido explícito do
 * usuário — print de referência de `EventosAssistenciaisPage.jsx`, "botão
 * atualizar não está no padrão do sistema... atualizar todas as páginas que
 * possuem essa função"): o botão era um `IconActionButton` (só ícone, sem
 * rótulo visível) no slot `tertiary` — o padrão do sistema para "Atualizar"
 * é um `SecondaryActionButton` com rótulo de texto visível no slot
 * `secondary` (mesmo padrão de `AgendaEventosPage.jsx`/`CompetenciasPage.jsx`/
 * `DashboardPage.jsx`/`DocumentStudioPage.jsx`), com o ícone
 * girando (`animate-spin`) durante `anxLoading` — antes o ícone era estático,
 * sem nenhum feedback de carregamento. Mesma função `carregarAnexos(anxPage)`
 * de sempre — nenhuma mudança de comportamento, só de componente/estado
 * visual.
 */

const TIPOS_DE_VINCULO = listarTiposDeVinculo();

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

const TabelaAnexos = ({ anexos, vinculosPorAnexo, onVisualizar, onNovaVersao, onExcluir }) => {
  if (!anexos.length) {
    return (
      <div className="w-full py-16 text-muted-foreground">
        <div className="flex flex-col items-center gap-1">
          <Paperclip className="h-10 w-10 opacity-25 mb-2" />
          <span className="text-sm">Nenhum anexo cadastrado.</span>
          <span className="text-xs opacity-75">Envie o primeiro documento para começar.</span>
        </div>
      </div>
    );
  }

  // DS-017: `<table>` nativa e wrapper manual (`rounded-lg border`, sem
  // tokens do DS Card) substituídos por `BaseTable` não-`bare` — este
  // componente só é chamado quando já há dados (loading é tratado pelo
  // componente-pai, empty state acima é um bloco isolado sem tabela), então
  // o wrapper próprio do BaseTable (`rounded-ds-card border
  // border-ds-card-border bg-ds-card-bg overflow-x-auto`) substitui o
  // `<div>` manual sem mudança estrutural.
  return (
    <BaseTable>
      <BaseTable.Header>
        <BaseTable.Row className="bg-muted/40">
          <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Título</BaseTable.Head>
          <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Tipo</BaseTable.Head>
          <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Tipo de vínculo</BaseTable.Head>
          <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Registro</BaseTable.Head>
          <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Versão</BaseTable.Head>
          <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Status</BaseTable.Head>
          <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Enviado em</BaseTable.Head>
          <BaseTable.Head className="text-right py-2.5 px-4 font-medium text-muted-foreground text-xs">Ações</BaseTable.Head>
        </BaseTable.Row>
      </BaseTable.Header>
      <BaseTable.Body>
        {anexos.map(a => {
          const vinculo = vinculosPorAnexo?.[a.id];
          const urlArquivo = a.arquivo ? pb.files.getURL(a, a.arquivo) : null;
          return (
            <BaseTable.Row key={a.id} className="hover:bg-muted/40 transition-colors">
              <BaseTable.Cell className="py-3 px-4">
                <p className="font-medium truncate max-w-xs">{a.titulo}</p>
              </BaseTable.Cell>
              <BaseTable.Cell className="py-3 px-4 text-muted-foreground text-xs">
                {TIPOS_DOCUMENTO_ANEXO[a.tipo_documento] || a.tipo_documento || '—'}
              </BaseTable.Cell>
              <BaseTable.Cell className="py-3 px-4 text-muted-foreground text-xs">{vinculo?.tipoVinculoLabel || '—'}</BaseTable.Cell>
              <BaseTable.Cell className="py-3 px-4 text-muted-foreground text-xs truncate max-w-[180px]">{vinculo?.registroLabel || '—'}</BaseTable.Cell>
              <BaseTable.Cell className="py-3 px-4 text-muted-foreground text-xs">v{a.versao || 1}</BaseTable.Cell>
              <BaseTable.Cell className="py-3 px-4">
                {a.status && WORKFLOW_ESTADOS_ANEXO[a.status] && (
                  <Badge tone={TOM_ESTADO_ANEXO[WORKFLOW_ESTADOS_ANEXO[a.status].cor] || 'neutral'}>
                    {WORKFLOW_ESTADOS_ANEXO[a.status].label}
                  </Badge>
                )}
              </BaseTable.Cell>
              <BaseTable.Cell className="py-3 px-4 text-muted-foreground text-xs">
                {new Date(a.created).toLocaleDateString('pt-BR')}
              </BaseTable.Cell>
              <BaseTable.Cell className="py-3 px-4 text-right">
                <div className="flex items-center justify-end gap-1">
                  {urlArquivo && (
                    <ButtonLegado variant="ghost" size="icon" className="h-7 w-7" asChild title="Baixar">
                      <a href={urlArquivo} target="_blank" rel="noopener noreferrer" download>
                        <Download className="h-4 w-4" />
                      </a>
                    </ButtonLegado>
                  )}
                  <Button variant="ghost" size="icon" onClick={() => onVisualizar(a.id)} title="Visualizar" aria-label="Visualizar">
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => onNovaVersao(a)} title="Nova Versão" aria-label="Nova Versão">
                    <History className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => onExcluir(a)}
                    title="Excluir" aria-label="Excluir"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </BaseTable.Cell>
            </BaseTable.Row>
          );
        })}
      </BaseTable.Body>
    </BaseTable>
  );
};

const DocumentCenterAnexosPage = () => {
  const { fetchArquivos, deleteArquivo } = useDocumentosArquivos();

  const [anexos, setAnexos]               = useState([]);
  const [vinculosPorAnexo, setVinculosPorAnexo] = useState({});
  const [anxLoading, setAnxLoading]       = useState(false);
  const [anxPage, setAnxPage]             = useState(1);
  const [anxTotalPages, setAnxTotalPages] = useState(1);
  const [anxBusca, setAnxBusca]           = useState('');
  const [anxTipo, setAnxTipo]             = useState('todos');
  const [anxStatus, setAnxStatus]         = useState('todos');
  const [anxTipoVinculo, setAnxTipoVinculo] = useState('todos');
  const [anxRegistroTexto, setAnxRegistroTexto] = useState('');
  const [anexoFormModal, setAnexoFormModal]     = useState({ open: false, novaVersaoDe: null });
  const [anexoViewerModal, setAnexoViewerModal] = useState({ open: false, anexoId: null });

  const anxRegistroDebounced = useDebouncedValue(anxRegistroTexto, 300);

  const carregarAnexos = useCallback(async (page = 1) => {
    setAnxLoading(true);
    try {
      let extraFilter;
      if (anxTipoVinculo !== 'todos') {
        extraFilter = await montarFiltroAnexosPorVinculo(anxTipoVinculo, anxRegistroDebounced);
        if (extraFilter === FILTRO_SEM_RESULTADO) {
          setAnexos([]);
          setVinculosPorAnexo({});
          setAnxPage(1);
          setAnxTotalPages(1);
          return;
        }
      }

      const res = await fetchArquivos(page, { busca: anxBusca, tipo: anxTipo, status: anxStatus, extraFilter });
      const dados = res?.dados ?? [];
      setAnexos(dados);
      setAnxPage(res?.paginacao?.page ?? 1);
      setAnxTotalPages(res?.paginacao?.totalPages ?? 1);

      resolverVinculosDeAnexos(dados)
        .then(setVinculosPorAnexo)
        .catch((err) => { console.error('[DocumentCenterAnexosPage] resolverVinculosDeAnexos:', err); setVinculosPorAnexo({}); });
    } catch {
      setAnexos([]);
      setVinculosPorAnexo({});
    } finally {
      setAnxLoading(false);
    }
  }, [fetchArquivos, anxBusca, anxTipo, anxStatus, anxTipoVinculo, anxRegistroDebounced]);

  const [anexoParaExcluir, setAnexoParaExcluir] = useState(null);
  const [excluindoAnexo, setExcluindoAnexo] = useState(false);

  const handleExcluirAnexo = (anexo) => {
    setAnexoParaExcluir(anexo);
  };

  const confirmarExclusaoAnexo = async () => {
    const anexo = anexoParaExcluir;
    if (!anexo) return;
    setExcluindoAnexo(true);
    try {
      await deleteArquivo(anexo.id);
      toast.success('Anexo excluído.');
      carregarAnexos(anxPage);
      setAnexoParaExcluir(null);
    } catch (err) {
      toast.error(err.message || 'Erro ao excluir anexo.');
    } finally {
      setExcluindoAnexo(false);
    }
  };

  useEffect(() => { carregarAnexos(1); }, [anxBusca, anxTipo, anxStatus, anxTipoVinculo, anxRegistroDebounced]);

  // Migração p/ PageLayout (2026-07-30, a pedido do usuário — mesmo padrão
  // de ContratosPage.jsx `limpar`): reseta os 5 filtros pro estado inicial.
  const limpar = () => {
    setAnxBusca('');
    setAnxTipo('todos');
    setAnxStatus('todos');
    setAnxTipoVinculo('todos');
    setAnxRegistroTexto('');
  };

  // DS-021 (Contextual Actions), FASE 2 (2026-08-03): "Limpar Filtros" é
  // Ação Contextual (Tipo B) — mesma reversão documentada e autorizada em
  // `DocumentCenterPage.jsx` (ver comentário lá) do padrão "sempre visível"
  // fixado em 2026-07-30, citando o mesmo `ContratosPage.jsx` que a FASE 1
  // do DS-021 já tornou contextual.
  const temFiltrosAtivos = !!anxBusca || anxTipo !== 'todos' || anxStatus !== 'todos' || anxTipoVinculo !== 'todos' || !!anxRegistroTexto;

  const filtrosNode = (
    <TableToolbar columns={5}>
      <Field label="Busca">
        <SearchInput
          aria-label="Buscar anexo"
          placeholder="Buscar anexo..."
          value={anxBusca}
          onChange={e => setAnxBusca(e.target.value)}
        />
      </Field>
      <Field label="Tipo">
        <Select value={anxTipo} onChange={setAnxTipo} placeholder="Tipo...">
            <Select.Option value="todos">Todos os tipos</Select.Option>
            {Object.entries(TIPOS_DOCUMENTO_ANEXO).map(([k, v]) => (
              <Select.Option key={k} value={k}>{v}</Select.Option>
            ))}
        </Select>
      </Field>
      <Field label="Status">
        <Select value={anxStatus} onChange={setAnxStatus} placeholder="Status...">
            <Select.Option value="todos">Todos os status</Select.Option>
            {Object.entries(WORKFLOW_ESTADOS_ANEXO).map(([k, v]) => (
              <Select.Option key={k} value={k}>{v.label}</Select.Option>
            ))}
        </Select>
      </Field>
      <Field label="Tipo de Vínculo">
        <Select value={anxTipoVinculo} onChange={(v) => { setAnxTipoVinculo(v); setAnxRegistroTexto(''); }} placeholder="Tipo de vínculo...">
            <Select.Option value="todos">Todos os vínculos</Select.Option>
            {TIPOS_DE_VINCULO.map(({ value, label }) => (
              <Select.Option key={value} value={value}>{label}</Select.Option>
            ))}
        </Select>
      </Field>
      <Field label="Registro">
        <SearchInput
          aria-label="Buscar registro vinculado"
          placeholder={anxTipoVinculo !== 'todos' ? 'Buscar registro...' : 'Selecione um tipo de vínculo'}
          value={anxRegistroTexto}
          disabled={anxTipoVinculo === 'todos'}
          disabledReason="Escolha primeiro o tipo de vínculo."
          onChange={e => setAnxRegistroTexto(e.target.value)}
        />
      </Field>
    </TableToolbar>
  );

  const headerActions = (
    <ActionBar
      secondary={[
        temFiltrosAtivos && (
          <SecondaryActionButton key="limpar" icon={FilterX} onClick={limpar}>
            Limpar Filtros
          </SecondaryActionButton>
        ),
        <DsButton
          key="atualizar"
          variant="outline"
          onClick={() => carregarAnexos(anxPage)}
          loading={anxLoading}
          loadingLabel="Atualizando"
          iconStart={<RefreshCw className="h-4 w-4" />}
        >
          Atualizar
        </DsButton>,
      ]}
      primary={
        <PrimaryActionButton icon={Paperclip} onClick={() => setAnexoFormModal({ open: true, novaVersaoDe: null })}>
          Novo Anexo
        </PrimaryActionButton>
      }
    />
  );

  return (
    <>
      <Helmet><title>Anexos — Documentos</title></Helmet>
      <PageLayout
        title="Anexos"
        icon={Paperclip}
        subtitle="Arquivos auxiliares utilizados pelos documentos."
        headerActions={headerActions}
        // DS-021 FASE 2 (2026-08-03): `title`/`icon`/`subtitle` são fixos —
        // sem `headerActionsVersion` o header persistente não refletiria
        // nem o novo estado de "Limpar Filtros" nem o `loading` já existente
        // de "Atualizar" (mesmo mecanismo documentado em `PageLayout.jsx`,
        // hotfix do Dashboard, 2026-07-30). Pré-existente para `anxLoading`,
        // agora também necessário para `temFiltrosAtivos`.
        headerActionsVersion={(anxLoading ? 1 : 0) + (temFiltrosAtivos ? 2 : 0)}
        filtros={filtrosNode}
      >
        <div className="space-y-4">
          <div>
            {anxLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
            ) : (
              <TabelaAnexos
                anexos={anexos}
                vinculosPorAnexo={vinculosPorAnexo}
                onVisualizar={(id) => setAnexoViewerModal({ open: true, anexoId: id })}
                onNovaVersao={(anexo) => setAnexoFormModal({ open: true, novaVersaoDe: anexo })}
                onExcluir={handleExcluirAnexo}
              />
            )}
          </div>

          {anxTotalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button variant="outline" size="compact" disabled={anxPage <= 1} onClick={() => carregarAnexos(anxPage - 1)}>Anterior</Button>
              <span className="text-sm text-muted-foreground">{anxPage} / {anxTotalPages}</span>
              <Button variant="outline" size="compact" disabled={anxPage >= anxTotalPages} onClick={() => carregarAnexos(anxPage + 1)}>Próximo</Button>
            </div>
          )}
        </div>
      </PageLayout>

      <AnexoFormModal
        isOpen={anexoFormModal.open}
        onClose={() => setAnexoFormModal({ open: false, novaVersaoDe: null })}
        onSuccess={() => carregarAnexos(1)}
        anexoParaNovaVersao={anexoFormModal.novaVersaoDe}
      />

      <AnexoViewer
        isOpen={anexoViewerModal.open}
        onClose={() => setAnexoViewerModal({ open: false, anexoId: null })}
        anexoId={anexoViewerModal.anexoId}
        onUpdated={() => carregarAnexos(anxPage)}
      />

      <BaseConfirmDialog
        isOpen={!!anexoParaExcluir}
        onClose={() => setAnexoParaExcluir(null)}
        onConfirm={confirmarExclusaoAnexo}
        title="Excluir anexo"
        description={anexoParaExcluir ? `Excluir o anexo "${anexoParaExcluir.titulo}"? Esta ação remove permanentemente o arquivo e não pode ser desfeita.` : ''}
        confirmLabel="Excluir"
        loadingLabel="Excluindo..."
        loading={excluindoAnexo}
        variant="destructive"
      />
    </>
  );
};

export default DocumentCenterAnexosPage;
