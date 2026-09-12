
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { ActionBar, PrimaryActionButton, SecondaryActionButton } from '@/components/ui/action-bar';
// 2026-07-30 (Frente 7 — hardening / Tipo B eliminado): `Card` importado via
// deep import (`@/design-system/primitives/Card`) — API pública já expõe o
// mesmo componente em `@/design-system`. Consolidado no import único abaixo.
import { Card, Select, Field, Input, Skeleton } from '@/design-system';
import { FileSpreadsheet, Plus, UserCheck, UserX, DollarSign, FilterX, UserPlus } from 'lucide-react';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';
import PacientesTable from '@/components/PacientesTable';
import ImportacaoModal from '@/components/ImportacaoModal';
import EstudoComercialFormModal from '@/components/EstudoComercialFormModal';
import PacienteFormModal from '@/components/PacienteFormModal';
import PageLayout from '@/components/PageLayout';
import { TableToolbar } from '@/components/ui/TableToolbar';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import { valorMedioDiarioPaciente } from '@/lib/escalaShared';
import { TIPOS_COBRANCA, TIPOS_ATENDIMENTO } from '@/lib/modalidadeAtendimento';
import { formatCurrency } from '@/lib/formatters';

/**
 * PacientesPage — migrada para o padrão visual único (PageLayout +
 * grid de filtros de 5 campos), sprint "Padronização Global de
 * Filtros/Tabelas" (2026-07-09). Sem mudança de regra de negócio: os
 * indicadores (stats) e o botão "Novo Paciente" (que abre o Estudo
 * Comercial — EPIC-CORE-001) só foram deslocados de PacientesSection
 * para cá, para caber nos slots `indicadores`/`headerActions` do
 * PageLayout. PacientesSection deixou de ser usada por esta página.
 *
 * "Cadastrar Paciente Existente" (2026-07-23, a pedido do usuário):
 * botão adicional, ao lado de "Importar via Excel" — para paciente que
 * já tem contrato assinado fora do sistema (papel/sistema anterior) e
 * precisa ser cadastrado avulso, sem reabrir o funil comercial completo
 * (Estudo Comercial → Proposta → Contrato). Não é uma exceção nova à
 * regra ADR-D031/D032 (Cliente/Paciente nascem do Contrato Vigente):
 * reaproveita o `PacienteFormModal` já existente (usado hoje só para
 * editar), cuja aba Financeiro já sincroniza um Contrato + Configuração
 * de Faturamento reais via `comercialEngine` quando a Forma de Cobrança é
 * preenchida (`sincronizarComercial`, TASK-COMERCIAL-002) — então o
 * paciente cadastrado por aqui não fica "solto": só pula a UI do funil
 * comercial (Lead/Proposta), não o dado (Contrato) que sustenta
 * Financeiro/Escalas. "Novo Paciente" continua abrindo o Estudo
 * Comercial normalmente — esse botão é um caminho paralelo, não substitui.
 */
const PacientesPage = () => {
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [pacienteExistenteModalOpen, setPacienteExistenteModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [stats, setStats] = useState({ ativos: 0, inativos: 0, valorMedio: 0 });
  const [statsLoading, setStatsLoading] = useState(true);

  // Filtros — estado único, elevado para a Page para alimentar o slot
  // `filtros` do PageLayout; PacientesTable passa a recebê-los via props.
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [tipoCobrancaFilter, setTipoCobrancaFilter] = useState('todos');
  const [cidadeFilter, setCidadeFilter] = useState('');
  const [tipoAtendimentoFilter, setTipoAtendimentoFilter] = useState('todos');

  const limparFiltros = () => {
    setSearch('');
    setStatusFilter('todos');
    setTipoCobrancaFilter('todos');
    setCidadeFilter('');
    setTipoAtendimentoFilter('todos');
  };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Limpar Filtros" é uma
  // Ação Contextual (Tipo B) e só deve aparecer quando há filtro ativo,
  // igual ao padrão já homologado em PendenciasPage.jsx (`temFiltrosAtivos &&`).
  const temFiltrosAtivos = !!search || statusFilter !== 'todos' || tipoCobrancaFilter !== 'todos' ||
    !!cidadeFilter || tipoAtendimentoFilter !== 'todos';

  useEffect(() => {
    let cancelado = false;
    (async () => {
      setStatsLoading(true);
      try {
        // PERF-015. A0.3: via service
        const [ativos, inativos] = await Promise.all([
          pacientesSvc.listarAtivos(),
          pacientesSvc.listar({ filter: 'status = "inativo"' }),
        ]);
        // BUG-001 fix: normaliza qualquer tipo_cobranca para equivalente diário
        const totalValorAtivos = ativos.reduce((sum, p) => sum + valorMedioDiarioPaciente(p), 0);
        const valorMedio = ativos.length > 0 ? totalValorAtivos / ativos.length : 0;
        if (!cancelado) setStats({ ativos: ativos.length, inativos: inativos.length, valorMedio });
      } catch (error) {
        console.error('Error fetching patient stats:', error);
      } finally {
        if (!cancelado) setStatsLoading(false);
      }
    })();
    return () => { cancelado = true; };
  }, [refreshKey]);

  const handleRefresh = () => setRefreshKey(k => k + 1);

  // CLIQUE-PARA-FILTRAR (2026-08-23): "Ativos"/"Inativos" mapeiam 1:1 pro
  // mesmo `statusFilter` que já alimenta o Select "Status" e a
  // PacientesTable — mesmo mecanismo de PendenciasPage/AlertaSummaryCards/
  // Leads/Propostas/Contratos. "Valor Médio Diário" continua informativo
  // (é uma média, não um valor de filtro único).
  const indicadoresNode = (
    <div className="grid gap-4 md:grid-cols-3">
      <Card
        className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]} cursor-pointer transition-all hover:-translate-y-0.5 ${statusFilter === 'ativo' ? 'ring-2 ring-ds-card-interactive-ring' : ''}`}
        onClick={() => setStatusFilter(statusFilter === 'ativo' ? 'todos' : 'ativo')}
      >
        <Card.Header title="Pacientes Ativos" action={
          <span className={`flex h-6 w-6 items-center justify-center rounded ${CARD_TINT_TONS[CARD_TOM_GENERICO].bg}`}>
            <UserCheck className={`h-4 w-4 ${CARD_TINT_TONS[CARD_TOM_GENERICO].fg}`} />
          </span>
        } />
        <Card.Body>
          {statsLoading ? <Skeleton delay={0} className="h-8 w-16" /> : (
            <div className="text-2xl font-bold text-ds-card-title">{stats.ativos}</div>
          )}
        </Card.Body>
      </Card>

      <Card
        className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]} cursor-pointer transition-all hover:-translate-y-0.5 ${statusFilter === 'inativo' ? 'ring-2 ring-ds-card-interactive-ring' : ''}`}
        onClick={() => setStatusFilter(statusFilter === 'inativo' ? 'todos' : 'inativo')}
      >
        <Card.Header title="Pacientes Inativos" action={
          <span className={`flex h-6 w-6 items-center justify-center rounded ${CARD_TINT_TONS[CARD_TOM_GENERICO].bg}`}>
            <UserX className={`h-4 w-4 ${CARD_TINT_TONS[CARD_TOM_GENERICO].fg}`} />
          </span>
        } />
        <Card.Body>
          {statsLoading ? <Skeleton delay={0} className="h-8 w-16" /> : (
            <div className="text-2xl font-bold text-ds-card-title">{stats.inativos}</div>
          )}
        </Card.Body>
      </Card>

      <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS.recebimento}`}>
        <Card.Header title="Valor Médio Diário (Ativos)" action={
          <span className={`flex h-6 w-6 items-center justify-center rounded ${CARD_TINT_TONS.recebimento.bg}`}>
            <DollarSign className={`h-4 w-4 ${CARD_TINT_TONS.recebimento.fg}`} />
          </span>
        } />
        <Card.Body>
          {statsLoading ? <Skeleton delay={0} className="h-8 w-32" /> : (
            <div className="text-2xl font-bold text-ds-card-title">{formatCurrency(stats.valorMedio)}</div>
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
        </Select>
      </Field>
      <Field label="Buscar">
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por nome..." />
      </Field>
      <Field label="Tipo de Cobrança">
        <Select value={tipoCobrancaFilter} onChange={setTipoCobrancaFilter}>
            <Select.Option value="todos">Todas</Select.Option>
            {Object.entries(TIPOS_COBRANCA).map(([k, label]) => <Select.Option key={k} value={k}>{label}</Select.Option>)}
        </Select>
      </Field>
      <Field label="Cidade">
        <Input value={cidadeFilter} onChange={e => setCidadeFilter(e.target.value)} placeholder="Buscar cidade..." />
      </Field>
      <Field label="Tipo de Atendimento">
        <Select value={tipoAtendimentoFilter} onChange={setTipoAtendimentoFilter}>
            <Select.Option value="todos">Todos</Select.Option>
            {Object.entries(TIPOS_ATENDIMENTO).map(([k, label]) => <Select.Option key={k} value={k}>{label}</Select.Option>)}
        </Select>
      </Field>
    </TableToolbar>
  );

  return (
    <>
      <Helmet><title>Pacientes</title></Helmet>
      <PageLayout
        title="Pacientes"
        icon={UserCheck}
        subtitle="Gerencie a base de clientes/pacientes da operação."
        // 2026-07-17 (a pedido do usuário — padronização global da Action
        // Bar): já estava quase no padrão institucional (outline/default),
        // só trocado para os componentes novos (ActionBar/Secondary/
        // PrimaryActionButton) por consistência com as demais páginas.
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
              // 2026-07-23: caminho paralelo ao funil comercial — ver comentário
              // na declaração do componente, acima.
              <SecondaryActionButton key="existente" icon={UserPlus} onClick={() => setPacienteExistenteModalOpen(true)}>
                Cadastrar Paciente Existente
              </SecondaryActionButton>,
            ]}
            // EPIC-CORE-001: rótulo do botão mantido ("Novo Paciente") para não
            // surpreender o usuário — o destino é que mudou (Estudo Comercial).
            primary={
              <PrimaryActionButton icon={Plus} onClick={() => setModalOpen(true)}>
                Novo Paciente
              </PrimaryActionButton>
            }
          />
        )}
        indicadores={indicadoresNode}
        filtros={filtrosNode}
      >
        <PacientesTable
          refreshTrigger={refreshKey}
          search={search}
          statusFilter={statusFilter}
          tipoCobrancaFilter={tipoCobrancaFilter}
          cidadeFilter={cidadeFilter}
          tipoAtendimentoFilter={tipoAtendimentoFilter}
        />
      </PageLayout>

      <EstudoComercialFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={handleRefresh}
      />

      <ImportacaoModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={handleRefresh}
      />

      {/* "Cadastrar Paciente Existente" (2026-07-23) — mesmo PacienteFormModal
          usado para editar, aberto em modo de criação (initialData=null). */}
      <PacienteFormModal
        isOpen={pacienteExistenteModalOpen}
        onClose={() => setPacienteExistenteModalOpen(false)}
        onSuccess={handleRefresh}
      />
    </>
  );
};

export default PacientesPage;
