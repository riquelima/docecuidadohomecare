
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { ClickableRow, RowActionsCell } from '@/components/ui/clickable-row';
import { ActionBar, PrimaryActionButton, SecondaryActionButton } from '@/components/ui/action-bar';
import { TableToolbar } from '@/components/ui/TableToolbar';
import { Badge, Button, Select, Field, Skeleton, DatePicker } from '@/design-system';
import { Plus, Pencil, Trash2, FilterX, ClipboardPlus, Copy, GitBranch, CheckCircle2, XCircle, Eye } from 'lucide-react';
import { toast } from 'sonner';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import { contratos as contratosSvc } from '@/services/contratosService'; // A0.3: DAL
import { usePlanoAssistencial } from '@/hooks/usePlanoAssistencial';
import { STATUS_PLANO, COMPLEXIDADE, CRITICIDADE } from '@/lib/planoAssistencialShared';

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual de
// STATUS_PLANO_COLORS em @/lib/planoAssistencialShared; vocabulário intocado).
const TOM_STATUS_PLANO = {
  rascunho: 'neutral',
  vigente: 'positive',
  substituido: 'attention',
  encerrado: 'neutral',
};
import PlanoFormModal from '@/components/PlanoFormModal';
import PlanoResumoModal from '@/components/PlanoResumoModal';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import { SortIcon } from '@/components/ui/sort-icon';
import { TablePagination } from '@/components/ui/TablePagination';
import { useDataTableController } from '@/hooks/useDataTableController';
import PageLayout from '@/components/PageLayout';

const fmtData = (d) => d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '—';

const PlanoAssistencialPage = () => {
  const { fetchPlanos, criarNovaVersao, duplicarVersao, ativarVersao, encerrarVersao, deletePlano } = usePlanoAssistencial();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pacientes, setPacientes] = useState([]);
  const [contratos, setContratos] = useState([]);

  const [pacienteId, setPacienteId] = useState('todos');
  const [contratoId, setContratoId] = useState('todos');
  const [status, setStatus] = useState('todos');
  const [vigenteEm, setVigenteEm] = useState('');
  const [complexidade, setComplexidade] = useState('todos');

  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [delOpen, setDelOpen] = useState(false);
  const [encOpen, setEncOpen] = useState(false);
  const [resumoOpen, setResumoOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  // Visualizar (somente leitura, 2026-07-12): mesmo padrão de PacientesTable —
  // clicar na linha abre o mesmo FormModal em modo readOnly, sem risco de alterar dados.
  const [viewOpen, setViewOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  useEffect(() => {
    // A0.3: via services
    Promise.all([
      pacientesSvc.listarAtivos({ sort: 'nome' }).catch(() => []),
      contratosSvc.listar({ expand: 'paciente_id', sort: '-created' }).catch(() => []),
    ]).then(([p, c]) => { setPacientes(p); setContratos(c); });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await fetchPlanos({ pacienteId, contratoId, status, vigenteEm })); }
    catch { toast.error('Erro ao carregar planos. Verifique se as migrations foram aplicadas.'); }
    finally { setLoading(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pacienteId, contratoId, status, vigenteEm]);

  // BUG-023 (2026-07-09): removido o debounce de 250ms — todos os filtros
  // aqui são Select/DatePicker (nunca texto livre digitado), então nunca
  // havia motivo real para atrasar o fetch; só adiava o primeiro
  // carregamento da página sem necessidade.
  useEffect(() => { load(); }, [load]);

  const limpar = () => { setPacienteId('todos'); setContratoId('todos'); setStatus('todos'); setVigenteEm(''); setComplexidade('todos'); };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Limpar Filtros" é uma
  // Ação Contextual (Tipo B) e só deve aparecer quando há filtro ativo,
  // igual ao padrão já homologado em PendenciasPage.jsx (`temFiltrosAtivos &&`).
  const temFiltrosAtivos = pacienteId !== 'todos' || contratoId !== 'todos' || status !== 'todos' ||
    !!vigenteEm || complexidade !== 'todos';
  const novo = () => { setSelected(null); setFormOpen(true); };
  const editar = (p) => { setSelected(p); setFormOpen(true); };

  const nomePaciente = (p) => p.expand?.paciente_id?.nome || '';
  const nomeContrato = (p) => p.expand?.contrato_id?.numero || '';

  // Padrão Oficial de Tabelas (2026-07-12): esta página não tem Kanban nem
  // outra visão compartilhando `data`, então usa o controller em modo
  // `client` sobre o state `data` já carregado por `load()`, adicionando
  // paginação real (não existia antes). O filtro de Complexidade continua
  // aplicado aqui (era feito dentro do antigo `dataOrdenada`), via `filterFn`.
  const {
    data: planosPaginados, page, setPage, perPage, setPerPage, totalPages,
    sortField, sortDir, handleSort,
  } = useDataTableController({
    module: 'plano_assistencial',
    mode: 'client',
    sourceData: data,
    sourceLoading: loading,
    filterFn: (item) => complexidade === 'todos' || item.grau_complexidade === complexidade,
    getSortValue: (item, field) => {
      switch (field) {
        case 'paciente': return nomePaciente(item);
        case 'contrato': return nomeContrato(item);
        case 'status': return item.status || '';
        case 'vigencia': return item.vigencia_inicio || '';
        // BUG CORRIGIDO (2026-07-27): faltava o case para 'created' — que é
        // exatamente o campo default do módulo (tableDefaults.js:
        // `plano_assistencial: { field: 'created', dir: 'desc', secondary:
        // 'paciente' }`). Sem este case, TODO item caía no `default: ''`,
        // então a ordenação primária virava um empate universal — o
        // controller então decidia tudo pelo campo secundário ('paciente',
        // sempre ASC), então a tela na verdade sempre listava por nome do
        // Paciente em ordem alfabética, nunca por "mais recente primeiro"
        // como a UI (e o usuário) esperava. Com dados acumulados de meses de
        // homologação, um Plano Assistencial recém-criado podia ficar
        // enterrado em qualquer página, nunca visível na primeira tela sem
        // o usuário mudar a ordenação manualmente.
        case 'created': return item.created || '';
        default: return '';
      }
    },
    onRefetch: load,
  });

  // `complexidade` é um filtro client-side aplicado via `filterFn` (o
  // controller não sabe dele) — ao mudar, volta para a página 1, mesmo
  // padrão usado em PacientesTable para filtros externos ao controller.
  useEffect(() => {
    setPage(1);
  }, [complexidade, setPage]);

  const acao = async (fn, msg) => {
    setActionLoading(true);
    try { await fn(); toast.success(msg); load(); }
    catch (e) { toast.error(e.message || 'Erro na operação.'); }
    finally { setActionLoading(false); }
  };
  const novaVersao = (p) => acao(() => criarNovaVersao(p.contrato_id), 'Nova versão criada (a anterior foi substituída).');
  const duplicar = (p) => acao(() => duplicarVersao(p.id), 'Versão duplicada como rascunho.');
  const ativar = (p) => acao(() => ativarVersao(p), 'Versão ativada (vigente).');
  const confirmEncerrar = () => acao(async () => { await encerrarVersao(selected.id); setEncOpen(false); }, 'Programa encerrado.');
  const confirmExcluir = () => acao(async () => { await deletePlano(selected.id); setDelOpen(false); }, 'Programa excluído.');

  const filtrosNode = (
    <TableToolbar columns={6}>
      <Field label="Status">
        <Select value={status} onChange={setStatus}><Select.Option value="todos">Todos</Select.Option>{Object.entries(STATUS_PLANO).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}</Select>
      </Field>
      <Field label="Paciente">
        <Select value={pacienteId} onChange={setPacienteId}><Select.Option value="todos">Todos</Select.Option>{pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}</Select>
      </Field>
      <Field label="Contrato">
        <Select value={contratoId} onChange={setContratoId}><Select.Option value="todos">Todos</Select.Option>{contratos.map(c => <Select.Option key={c.id} value={c.id}>{(c.numero || 'Contrato')} · {c.expand?.paciente_id?.nome || ''}</Select.Option>)}</Select>
      </Field>
      <Field label="Vigente em">
        <DatePicker value={vigenteEm} onChange={setVigenteEm} />
      </Field>
      <Field label="Complexidade">
        <Select value={complexidade} onChange={setComplexidade}><Select.Option value="todos">Todas</Select.Option>{Object.entries(COMPLEXIDADE).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}</Select>
      </Field>
    </TableToolbar>
  );

  return (
    <>
      <Helmet><title>PAD</title></Helmet>
      <PageLayout
        title={<>PAD - <span className="text-xl">Plano Assistencial Domiciliar</span></>}
        icon={ClipboardPlus}
        subtitle="Camada assistencial versionada entre Contrato e Escala."
        // DS-022 FASE 3 (2026-08-03): prop `fluxo` ("Paciente → Contrato →
        // PAD → Prescrições → Escala.") removida por diretriz do PO —
        // fluxos horizontais de etapas no cabeçalho poluíam a interface e
        // aumentavam a altura da primeira dobra sem valor suficiente. Não
        // substituído por outro componente (ver
        // DS022_PHASE3_IMPLEMENTATION_REPORT.md).
        // 2026-07-17 (Fase 1.1 — expansão do Design System homologado): cor
        // hardcoded (bg-accent) trocada pela cor institucional do PrimaryActionButton.
        //
        // 2026-07-30 (a pedido do usuário — "filtros do menu Assistência fora
        // do padrão"): "Limpar Filtros" saiu de dentro da grade de filtros
        // (Button solto) e entrou na ActionBar — mesmo padrão já aplicado
        // hoje em Contratos/Leads/Propostas/Anexos/Dashboard/Biblioteca.
        headerActions={(
          <ActionBar
            // DS-021, FASE 1 (2026-08-03): Ação Contextual (Tipo B) — só
            // aparece com filtro ativo (`temFiltrosAtivos`), mesmo padrão
            // já homologado em PendenciasPage.jsx.
            secondary={temFiltrosAtivos ? (
              <SecondaryActionButton icon={FilterX} onClick={limpar}>
                Limpar Filtros
              </SecondaryActionButton>
            ) : null}
            primary={<PrimaryActionButton icon={Plus} onClick={novo}>Novo PAD</PrimaryActionButton>}
          />
        )}
        filtros={filtrosNode}
        footer={<p className="text-[11px] text-muted-foreground">Dica: filtre por Contrato para ver o histórico completo de versões daquele contrato.</p>}
      >
        {/* Wave 4 (DS-019) — BaseTable substitui Table/TableHeader/TableBody/
            TableRow/TableHead/TableCell; wrappers manuais removidos (a
            tabela é o único conteúdo da caixa — TablePagination vive fora
            dela). Loading (5 linhas x 7 colunas, mesmo skeleton em todas)
            migrado para TableLoading — grade homogênea, sem variação de
            forma por coluna. */}
        <BaseTable>
          <BaseTable.Header>
            <BaseTable.Row className="bg-muted/50">
              <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('paciente')}>Paciente <SortIcon field="paciente" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
              <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('contrato')}>Contrato <SortIcon field="contrato" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
              <BaseTable.Head className="text-center">Versão</BaseTable.Head>
              <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('status')}>Status <SortIcon field="status" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
              <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('vigencia')}>Vigência <SortIcon field="vigencia" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
              <BaseTable.Head>Complexidade</BaseTable.Head>
              <BaseTable.Head className="text-right">Ações</BaseTable.Head>
            </BaseTable.Row>
          </BaseTable.Header>
          <BaseTable.Body>
            {loading ? (
              <TableLoading rows={5} columns={7} cellClassName="h-5 w-full" />
            ) : planosPaginados.length === 0 ? (
              <TableEmptyState colSpan={7} title="Nenhum programa encontrado." />
            ) : planosPaginados.map(p => (
              <ClickableRow
                key={p.id}
                record={p}
                onView={(p) => { setViewItem(p); setViewOpen(true); }}
                className="hover:bg-muted/40 transition-colors"
              >
                <BaseTable.Cell className="font-medium">{p.expand?.paciente_id?.nome || '—'}</BaseTable.Cell>
                <BaseTable.Cell>{p.expand?.contrato_id?.numero || '—'}</BaseTable.Cell>
                <BaseTable.Cell className="text-center tabular-nums">v{p.versao}</BaseTable.Cell>
                <BaseTable.Cell><Badge tone={TOM_STATUS_PLANO[p.status] || 'neutral'}>{STATUS_PLANO[p.status] || p.status}</Badge></BaseTable.Cell>
                <BaseTable.Cell className="whitespace-nowrap text-sm">{fmtData(p.vigencia_inicio)} – {p.vigencia_fim ? fmtData(p.vigencia_fim) : '…'}</BaseTable.Cell>
                <BaseTable.Cell className="text-sm text-muted-foreground">{COMPLEXIDADE[p.grau_complexidade] || '—'}{p.criticidade ? ` · ${CRITICIDADE[p.criticidade]}` : ''}</BaseTable.Cell>
                <RowActionsCell>
                  <div className="flex justify-end gap-0.5">
                    <Button variant="ghost" size="icon" title="Resumo" aria-label="Resumo" onClick={() => { setSelected(p); setResumoOpen(true); }}><Eye className="h-4 w-4 text-muted-foreground" /></Button>
                    <Button variant="ghost" size="icon" title="Editar" aria-label="Editar" onClick={() => editar(p)}><Pencil className="h-4 w-4 text-muted-foreground" /></Button>
                    {p.status !== 'vigente' && p.status !== 'encerrado' && <Button variant="ghost" size="icon" title="Ativar (tornar vigente)" aria-label="Ativar (tornar vigente)" disabled={actionLoading} onClick={() => ativar(p)}><CheckCircle2 className="h-4 w-4 text-emerald-600" /></Button>}
                    <Button variant="ghost" size="icon" title="Nova versão" aria-label="Nova versão" disabled={actionLoading} onClick={() => novaVersao(p)}><GitBranch className="h-4 w-4 text-muted-foreground" /></Button>
                    <Button variant="ghost" size="icon" title="Duplicar" aria-label="Duplicar" disabled={actionLoading} onClick={() => duplicar(p)}><Copy className="h-4 w-4 text-muted-foreground" /></Button>
                    {p.status !== 'encerrado' && <Button variant="ghost" size="icon" title="Encerrar" aria-label="Encerrar" onClick={() => { setSelected(p); setEncOpen(true); }}><XCircle className="h-4 w-4 text-muted-foreground" /></Button>}
                    <Button variant="ghost" size="icon" title="Excluir" aria-label="Excluir" onClick={() => { setSelected(p); setDelOpen(true); }}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
                  </div>
                </RowActionsCell>
              </ClickableRow>
            ))}
          </BaseTable.Body>
        </BaseTable>

        <TablePagination page={page} totalPages={totalPages} setPage={setPage} loading={loading} perPage={perPage} setPerPage={setPerPage} />
      </PageLayout>

      <PlanoFormModal isOpen={formOpen} onClose={() => setFormOpen(false)} onSuccess={load} initialData={selected} />
      <PlanoFormModal isOpen={viewOpen} onClose={() => setViewOpen(false)} initialData={viewItem} readOnly />
      <PlanoResumoModal isOpen={resumoOpen} onClose={() => setResumoOpen(false)} plano={selected} onEdit={(p) => { setResumoOpen(false); editar(p); }} />
      <BaseConfirmDialog isOpen={encOpen} onClose={() => setEncOpen(false)} onConfirm={confirmEncerrar} loading={actionLoading} title="Encerrar programa" description="Isto marca o programa como Encerrado e define a data fim de vigência. O histórico é preservado." />
      <BaseConfirmDialog isOpen={delOpen} onClose={() => setDelOpen(false)} onConfirm={confirmExcluir} loading={actionLoading} title="Excluir programa" description="Tem certeza? Os itens deste programa também serão removidos. Esta ação não pode ser desfeita." />
    </>
  );
};

export default PlanoAssistencialPage;
