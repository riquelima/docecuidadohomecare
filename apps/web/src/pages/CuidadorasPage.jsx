
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { ActionBar, PrimaryActionButton, SecondaryActionButton } from '@/components/ui/action-bar';
// 2026-07-30 (Frente 7 — domínio Profissionais / Tipo B eliminado na origem):
// `Card` importado via barrel único, não deep import — mesmo ajuste já feito
// em `PacientesPage.jsx` no domínio Pacientes.
import { Card, Select, Field, Input, Skeleton } from '@/design-system';
import { FileSpreadsheet, Plus, Users, UserX, DollarSign, FilterX } from 'lucide-react';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';
import CuidadorasTable from '@/components/CuidadorasTable';
import ImportacaoModal from '@/components/ImportacaoModal';
import CuidadoraFormModal from '@/components/CuidadoraFormModal';
import PageLayout from '@/components/PageLayout';
import { TableToolbar } from '@/components/ui/TableToolbar';
import * as cuidadorasSvc from '@/services/cuidadorasService'; // A0.3: DAL
import { CLASSIFICACAO_ESCALA_OPTIONS } from '@/lib/escalaShared';
import { formatCurrency } from '@/lib/formatters';

const PROFISSAO_LABELS = {
  cuidador: 'Cuidador(a)',
  auxiliar_enfermagem: 'Auxiliar de Enfermagem',
  tecnico_enfermagem: 'Técnico(a) de Enfermagem',
  enfermeiro: 'Enfermeiro(a)',
  medico: 'Médico(a)',
  fisioterapeuta: 'Fisioterapeuta',
  nutricionista: 'Nutricionista',
};

const DISPONIBILIDADE_LABELS = {
  disponivel: 'Disponível',
  parcial: 'Parcialmente Disponível',
  indisponivel: 'Sem Disponibilidade',
};

/**
 * CuidadorasPage (módulo "Profissionais") — migrada para o padrão visual
 * único (PageLayout + grid de filtros de 5 campos), sprint "Padronização
 * Global de Filtros/Tabelas" (2026-07-09). Sem mudança de regra de negócio:
 * indicadores (stats) e botão "Novo Profissional" só foram deslocados de
 * CuidadorasSection para cá, para caber nos slots do PageLayout.
 * CuidadorasSection deixou de ser usada por esta página.
 *
 * Dos 8 filtros que existiam antes (busca, profissão, classificação, status,
 * tipo de contrato, sexo, conselho, cidade, disponibilidade — via botão
 * "Mais filtros"), o padrão exige exatamente 5 num único grid. Mantidos:
 * Status, Busca, Profissão, Classificação, Disponibilidade — os campos mais
 * usados/visíveis na tabela. Tipo de Contrato, Sexo, Possui Conselho e
 * Cidade deixaram de ter filtro dedicado nesta tela (ver relatório da
 * sprint para essa decisão).
 *
 * Consolidação Documentos/Anexos — correção de escopo (2026-07-23, pedido
 * explícito do usuário): a aba "Documentos" que havia sido adicionada a esta
 * página mais cedo no mesmo dia (extraída de `DocumentosPage.jsx`, RH/
 * cuidadoras, via `DocumentosTabContent.jsx`, com atalho `?tab=documentos`)
 * foi REMOVIDA — o usuário pediu explicitamente que a aba "Documentos" saísse
 * tanto de Administração quanto de Profissionais, e que toda a gestão
 * documental passasse a viver exclusivamente no módulo Documentos
 * (/documentos-central/anexos, entidade `cuidadoras` já suportada por
 * `anexosService`). Esta página volta a ser só a lista de Profissionais —
 * sem `Tabs`, sem `activeTab`, sem o parâmetro `?tab=`. `DocumentosTabContent.jsx`
 * foi removido do repositório, junto com o restante da cadeia
 * (`DocumentoFormModal.jsx`, `DocumentoAlertCard.jsx`, `hooks/useDocumentos.js`)
 * já retirada nesta mesma correção — ver `lib/menuConfig.js` para o histórico
 * completo.
 */
const CuidadorasPage = () => {
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [stats, setStats] = useState({ ativas: 0, inativas: 0, valorMedio: 0 });
  const [statsLoading, setStatsLoading] = useState(true);

  // Filtros — estado único, elevado para a Page para alimentar o slot
  // `filtros` do PageLayout; CuidadorasTable passa a recebê-los via props.
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [profissaoFilter, setProfissaoFilter] = useState('todos');
  const [classificacaoFilter, setClassificacaoFilter] = useState('todos');
  const [disponibilidadeFilter, setDisponibilidadeFilter] = useState('todos');

  const limparFiltros = () => {
    setSearch('');
    setStatusFilter('todos');
    setProfissaoFilter('todos');
    setClassificacaoFilter('todos');
    setDisponibilidadeFilter('todos');
  };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Limpar Filtros" é uma
  // Ação Contextual (Tipo B) e só deve aparecer quando há filtro ativo,
  // igual ao padrão já homologado em PendenciasPage.jsx (`temFiltrosAtivos &&`).
  const temFiltrosAtivos = !!search || statusFilter !== 'todos' || profissaoFilter !== 'todos' ||
    classificacaoFilter !== 'todos' || disponibilidadeFilter !== 'todos';

  // BUG relatado (2026-07-12): "Valor Médio por Plantão" sempre olhava para
  // TODAS as profissionais ativas, ignorando o filtro de Profissão (e os
  // demais filtros de topo) — o card nunca mudava ao trocar o filtro.
  // "Profissionais Ativos"/"Inativos" continuam sendo a contagem geral da
  // operação (não filtrada) de propósito — só a média de valor por plantão
  // faz sentido reagir ao recorte selecionado, já que é uma média.
  useEffect(() => {
    let cancelado = false;
    (async () => {
      setStatsLoading(true);
      try {
        const filtroMedia = ['status = "ativo"'];
        if (profissaoFilter !== 'todos') filtroMedia.push(`profissao = "${profissaoFilter}"`);
        if (classificacaoFilter !== 'todos') filtroMedia.push(`classificacao_escala = "${classificacaoFilter}"`);
        if (disponibilidadeFilter !== 'todos') filtroMedia.push(`disponibilidade = "${disponibilidadeFilter}"`);

        // PERF-016. A0.3: via service
        const [ativas, inativas, ativasFiltradas] = await Promise.all([
          cuidadorasSvc.listarAtivas(),
          cuidadorasSvc.listar({ filter: 'status = "inativo"' }),
          cuidadorasSvc.listar({ filter: filtroMedia.join(' && ') }),
        ]);
        const totalValorAtivas = ativasFiltradas.reduce((sum, c) => sum + (c.valor_plantao ?? c.valor_diario ?? 0), 0);
        const valorMedio = ativasFiltradas.length > 0 ? totalValorAtivas / ativasFiltradas.length : 0;
        if (!cancelado) setStats({ ativas: ativas.length, inativas: inativas.length, valorMedio });
      } catch (error) {
        console.error('Error fetching profissionais stats:', error);
      } finally {
        if (!cancelado) setStatsLoading(false);
      }
    })();
    return () => { cancelado = true; };
  }, [refreshKey, profissaoFilter, classificacaoFilter, disponibilidadeFilter]);

  const handleRefresh = () => setRefreshKey(k => k + 1);

  // CLIQUE-PARA-FILTRAR (2026-08-23): "Ativos"/"Inativos" mapeiam 1:1 pro
  // mesmo `statusFilter` que já alimenta o Select "Status" e a
  // CuidadorasTable — mesmo mecanismo de PacientesPage/PendenciasPage/
  // AlertaSummaryCards/Leads/Propostas/Contratos. "Valor Médio por Plantão"
  // continua informativo (é uma média, já reage aos OUTROS filtros — ver
  // comentário do BUG relatado em 2026-07-12 acima — mas não é ela própria
  // um valor de status filtrável).
  const indicadoresNode = (
    <div className="grid gap-4 md:grid-cols-3">
      <Card
        className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]} cursor-pointer transition-all hover:-translate-y-0.5 ${statusFilter === 'ativo' ? 'ring-2 ring-ds-card-interactive-ring' : ''}`}
        onClick={() => setStatusFilter(statusFilter === 'ativo' ? 'todos' : 'ativo')}
      >
        <Card.Header title="Profissionais Ativos" action={
          <span className={`flex h-6 w-6 items-center justify-center rounded ${CARD_TINT_TONS[CARD_TOM_GENERICO].bg}`}>
            <Users className={`h-4 w-4 ${CARD_TINT_TONS[CARD_TOM_GENERICO].fg}`} />
          </span>
        } />
        <Card.Body>
          {statsLoading ? <Skeleton delay={0} className="h-8 w-16" /> : (
            <div className="text-2xl font-bold text-ds-card-title">{stats.ativas}</div>
          )}
        </Card.Body>
      </Card>

      <Card
        className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]} cursor-pointer transition-all hover:-translate-y-0.5 ${statusFilter === 'inativo' ? 'ring-2 ring-ds-card-interactive-ring' : ''}`}
        onClick={() => setStatusFilter(statusFilter === 'inativo' ? 'todos' : 'inativo')}
      >
        <Card.Header title="Profissionais Inativos" action={
          <span className={`flex h-6 w-6 items-center justify-center rounded ${CARD_TINT_TONS[CARD_TOM_GENERICO].bg}`}>
            <UserX className={`h-4 w-4 ${CARD_TINT_TONS[CARD_TOM_GENERICO].fg}`} />
          </span>
        } />
        <Card.Body>
          {statsLoading ? <Skeleton delay={0} className="h-8 w-16" /> : (
            <div className="text-2xl font-bold text-ds-card-title">{stats.inativas}</div>
          )}
        </Card.Body>
      </Card>

      <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS.recebimento}`}>
        <Card.Header title="Valor Médio por Plantão (Ativos)" action={
          <span className={`flex h-6 w-6 items-center justify-center rounded ${CARD_TINT_TONS.recebimento.bg}`}>
            <DollarSign className={`h-4 w-4 ${CARD_TINT_TONS.recebimento.fg}`} />
          </span>
        } />
        <Card.Body>
          {statsLoading ? <Skeleton delay={0} className="h-8 w-32" /> : (
            <div className="text-2xl font-bold text-ds-card-title">{formatCurrency(stats.valorMedio)}</div>
          )}
          {(profissaoFilter !== 'todos' || classificacaoFilter !== 'todos' || disponibilidadeFilter !== 'todos') && (
            <p className="text-[11px] text-muted-foreground mt-0.5">Considerando os filtros aplicados</p>
          )}
        </Card.Body>
      </Card>
    </div>
  );

  const filtrosNode = (
    <TableToolbar columns={6}>
      <Field label="Status">
        <Select value={statusFilter} onChange={setStatusFilter}>
            <Select.Option value="todos">Todos os Status</Select.Option>
            <Select.Option value="ativo">Ativo</Select.Option>
            <Select.Option value="inativo">Inativo</Select.Option>
            <Select.Option value="bloqueado">Bloqueado</Select.Option>
            <Select.Option value="ferias">Férias</Select.Option>
            <Select.Option value="afastado">Afastado</Select.Option>
        </Select>
      </Field>
      <Field label="Buscar">
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por nome..." />
      </Field>
      <Field label="Profissão">
        <Select value={profissaoFilter} onChange={setProfissaoFilter}>
            <Select.Option value="todos">Todas Profissões</Select.Option>
            {Object.entries(PROFISSAO_LABELS).map(([k, label]) => <Select.Option key={k} value={k}>{label}</Select.Option>)}
        </Select>
      </Field>
      <Field label="Classificação">
        <Select value={classificacaoFilter} onChange={setClassificacaoFilter}>
            <Select.Option value="todos">Toda Classificação</Select.Option>
            {CLASSIFICACAO_ESCALA_OPTIONS.map(c => <Select.Option key={c} value={c}>{c}</Select.Option>)}
        </Select>
      </Field>
      <Field label="Disponibilidade">
        <Select value={disponibilidadeFilter} onChange={setDisponibilidadeFilter}>
            <Select.Option value="todos">Toda Disponibilidade</Select.Option>
            {Object.entries(DISPONIBILIDADE_LABELS).map(([k, label]) => <Select.Option key={k} value={k}>{label}</Select.Option>)}
        </Select>
      </Field>
    </TableToolbar>
  );

  return (
    <>
      <Helmet><title>Profissionais</title></Helmet>
      <PageLayout
        title="Profissionais"
        icon={Users}
        subtitle="Gerencie o cadastro de profissionais da operação."
        // 2026-07-17 (Fase 1.1 — expansão do Design System homologado)
        headerActions={(
          <ActionBar
            secondary={[
              // 2026-07-30 (a pedido do usuário — "filtros do menu Assistência
              // fora do padrão"): "Limpar Filtros" saiu de dentro da grade de
              // filtros (Button solto) e foi para a ActionBar — mesmo padrão
              // já aplicado hoje em Contratos/Leads/Propostas/Anexos/
              // Dashboard/Biblioteca.
              // DS-021, FASE 1 (2026-08-03): Ação Contextual (Tipo B) — só
              // aparece com filtro ativo (`temFiltrosAtivos`), mesmo padrão
              // já homologado em PendenciasPage.jsx.
              temFiltrosAtivos && (
                <SecondaryActionButton key="limpar" icon={FilterX} onClick={limparFiltros}>
                  Limpar Filtros
                </SecondaryActionButton>
              ),
              <SecondaryActionButton key="importar" icon={FileSpreadsheet} onClick={() => setImportModalOpen(true)}>
                Importar via Excel
              </SecondaryActionButton>,
            ]}
            primary={
              <PrimaryActionButton icon={Plus} onClick={() => setModalOpen(true)}>
                Novo Profissional
              </PrimaryActionButton>
            }
          />
        )}
        indicadores={indicadoresNode}
        filtros={filtrosNode}
      >
        <CuidadorasTable
          refreshTrigger={refreshKey}
          search={search}
          statusFilter={statusFilter}
          profissaoFilter={profissaoFilter}
          classificacaoFilter={classificacaoFilter}
          disponibilidadeFilter={disponibilidadeFilter}
        />
      </PageLayout>

      <CuidadoraFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={handleRefresh}
      />

      <ImportacaoModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={handleRefresh}
      />
    </>
  );
};

export default CuidadorasPage;
