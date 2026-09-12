
import React, { useState, useEffect } from 'react';
import { Button, Card, Skeleton } from '@/design-system';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';
import { Users, UserX, DollarSign, Plus } from 'lucide-react';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import { valorMedioDiarioPaciente } from '@/lib/escalaShared';
import PacientesTable from './PacientesTable';
// EPIC-CORE-001 — o botão "Novo Paciente" desta seção deixa de abrir
// PacienteFormModal (criação DIRETA, sem passar por Proposta/Contrato) e
// passa a abrir EstudoComercialFormModal — o início oficial da jornada
// comercial. PacienteFormModal continua existindo e é usado exclusivamente
// para EDIÇÃO de pacientes já cadastrados (ver PacientesTable.jsx). A
// criação de um paciente novo só volta a acontecer através do Workflow
// oficial CONVERSAO_PROPOSTA (ver docs/crm/anexos/ESTUDO_COMERCIAL.md).
import EstudoComercialFormModal from './EstudoComercialFormModal';
import { formatCurrency } from '@/lib/formatters';

const PacientesSection = () => {
  const [stats, setStats] = useState({
    ativos: 0,
    inativos: 0,
    valorMedio: 0
  });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchStats = async () => {
    try {
      // PERF-015. A0.3: via service
      const [ativos, inativos] = await Promise.all([
        pacientesSvc.listarAtivos(),
        pacientesSvc.listar({ filter: 'status = "inativo"' }),
      ]);
      const records  = [...ativos, ...inativos];
      
      // BUG-001 fix: normaliza qualquer tipo_cobranca para equivalente diário
      // Antes: p.valor_diario (retornava 0 para pacientes mensal/semanal/quinzenal)
      // Agora: valorMedioDiarioPaciente() cobre todos os 8 tipos de cobrança
      const totalValorAtivos = ativos.reduce((sum, p) => sum + valorMedioDiarioPaciente(p), 0);
      const valorMedio = ativos.length > 0 ? totalValorAtivos / ativos.length : 0;

      setStats({
        ativos: ativos.length,
        inativos: inativos.length,
        valorMedio
      });
    } catch (error) {
      console.error('Error fetching patient stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [refreshKey]);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  // P4: formatCurrency → @/lib/formatters (formatCurrency)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-foreground">Gestão de Pacientes</h2>
        <Button variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Novo Paciente
        </Button>
        {/* EPIC-CORE-001: rótulo do botão mantido ("Novo Paciente") para não
            surpreender o usuário — o destino é que mudou (Estudo Comercial). */}
      </div>

      {/* CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16): os 3 cards
          abaixo são contagem/valor — precisam de filete + ícone na cor do
          filete (regras 2/4/5), e o número sempre no token principal, nunca
          `text-accent`/cor local. "Ativos"/"Inativos" são cadastro de
          pacientes (mesma categoria — `info`, azul, `CARD_TOM_GENERICO`);
          "Valor Médio Diário" é o único dos três com significado financeiro
          (valor comercial), por isso cor distinta (`recebimento`, verde). */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
          <Card.Header title="Pacientes Ativos" action={
            <span className={`flex h-6 w-6 items-center justify-center rounded ${CARD_TINT_TONS[CARD_TOM_GENERICO].bg}`}>
              <Users className={`h-4 w-4 ${CARD_TINT_TONS[CARD_TOM_GENERICO].fg}`} />
            </span>
          } />
          <Card.Body>
            {loading ? <Skeleton delay={0} className="h-8 w-16" /> : (
              <div className="text-2xl font-bold text-ds-kpi-value">{stats.ativos}</div>
            )}
          </Card.Body>
        </Card>

        <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
          <Card.Header title="Pacientes Inativos" action={
            <span className={`flex h-6 w-6 items-center justify-center rounded ${CARD_TINT_TONS[CARD_TOM_GENERICO].bg}`}>
              <UserX className={`h-4 w-4 ${CARD_TINT_TONS[CARD_TOM_GENERICO].fg}`} />
            </span>
          } />
          <Card.Body>
            {loading ? <Skeleton delay={0} className="h-8 w-16" /> : (
              <div className="text-2xl font-bold text-ds-kpi-value">{stats.inativos}</div>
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
            {loading ? <Skeleton delay={0} className="h-8 w-32" /> : (
              <div className="text-2xl font-bold text-ds-kpi-value">{formatCurrency(stats.valorMedio)}</div>
            )}
          </Card.Body>
        </Card>
      </div>

      <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg p-6">
        <PacientesTable refreshTrigger={refreshKey} />
      </div>

      <EstudoComercialFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={handleRefresh}
      />
    </div>
  );
};

export default PacientesSection;
