
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { toast } from 'sonner';
// 2026-07-30 (Hardening Retroativo Controlado — Financeiro, Tipo B eliminado):
// `Card` importado via barrel único, não deep import — mesmo ajuste já feito
// em `PacientesPage.jsx`/`CuidadorasPage.jsx`.
import { Alert, Badge, Card, Select, Skeleton, Field, ExportButton, ExportButtonGroup } from '@/design-system';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO, CARD_INFORMATIVO } from '@/design-system/primitives/Card/Card.classes.js';
import { cn } from '@/lib/utils';
import { ActionBar, SecondaryActionButton } from '@/components/ui/action-bar';
// DS-016, Wave 1 (2026-07-31): migração para a Família Table — troca
// mecânica de primitivo (Table→BaseTable, linha vazia manual→
// TableEmptyState), sem nenhuma mudança de regra de negócio.
import { BaseTable } from '@/components/ui/BaseTable';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import {
  ClipboardCheck, Users, UserCheck2, TrendingUp, TrendingDown, Scale,
  AlertOctagon, AlertTriangle, AlertCircle, Info, ShieldAlert, ShieldCheck,
} from 'lucide-react';
import PageLayout from '@/components/PageLayout';
import { formatCurrency } from '@/lib/formatters';
import { listarCompetenciasParaConferencia, buscarConferencia } from '@/services/competenciaConferenciaService';
import { SEVERIDADE } from '@/lib/competenciaConferencia';

// ─── EPIC-FIN-004 — Conferência Financeira da Competência ───────────────────
// Tela OPERACIONAL de conferência antes do faturamento definitivo. Consome
// EXCLUSIVAMENTE Competência + Snapshot + Recebimentos + Pagamentos (via
// competenciaConferenciaService). Nunca recalcula, nunca consulta
// atendimentos/contratos/financeiroAdapter. Somente leitura — não existe
// nenhuma ação de edição nesta tela, apenas Visualizar / Exportar / Imprimir.

const fmtData = (d) => d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '-';

// DS-020G (2026-08-01) — Fase 2 anunciada no comentário original desta
// constante: `box`/`text` (cores Tailwind hardcoded, fora dos 4 tokens
// semânticos) foram consolidados nos mesmos tokens `ds-badge-*` que
// `Badge`/`Alert` já usam — mesmo vocabulário de `tone` que já existia aqui,
// agora também estilizando o cartão decorativo do alerta, não só o Badge.
// Duplicação com CompetenciasPage.jsx eliminada: lá o cartão já usava só
// `Badge tone`, sem cor hardcoded — este arquivo é quem tinha ficado para
// trás.
const SEVERIDADE_UI = {
  [SEVERIDADE.CRITICO]: { label: 'Crítico', icon: AlertOctagon, tone: 'critical' },
  [SEVERIDADE.ALTO]:    { label: 'Alto',    icon: AlertTriangle, tone: 'attention' },
  [SEVERIDADE.MEDIO]:   { label: 'Médio',   icon: AlertCircle,  tone: 'attention' },
  [SEVERIDADE.BAIXO]:   { label: 'Baixo',   icon: Info,         tone: 'neutral' },
};

/** Tokens do cartão decorativo do alerta — mesmos `ds-badge-*` do Badge. */
const SEVERIDADE_BOX_TONES = Object.freeze({
  critical: 'bg-ds-badge-critical-bg',
  attention: 'bg-ds-badge-attention-bg',
  neutral: 'bg-ds-badge-neutral-bg',
});
const SEVERIDADE_TEXT_TONES = Object.freeze({
  critical: 'text-ds-badge-critical-fg',
  attention: 'text-ds-badge-attention-fg',
  neutral: 'text-ds-badge-neutral-fg',
});

const STATUS_LABEL = {
  aberta: 'Aberta', em_apuracao: 'Em apuração', fechada: 'Fechada', reaberta: 'Reaberta', cancelada: 'Cancelada',
};

const ConferenciaCompetenciaPage = () => {
  const [competencias, setCompetencias] = useState([]);
  const [competenciaId, setCompetenciaId] = useState('');
  const [loadingLista, setLoadingLista] = useState(true);
  const [loadingConferencia, setLoadingConferencia] = useState(false);
  const [conferencia, setConferencia] = useState(null);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    (async () => {
      setLoadingLista(true);
      const res = await listarCompetenciasParaConferencia();
      if (res.ok) setCompetencias(res.dados);
      else toast.error('Erro ao carregar competências.');
      setLoadingLista(false);
    })();
  }, []);

  const carregar = useCallback(async (id) => {
    if (!id) { setConferencia(null); setErro(null); return; }
    setLoadingConferencia(true);
    setErro(null);
    const res = await buscarConferencia(id);
    if (res.ok) {
      setConferencia(res.dados);
    } else {
      setConferencia(null);
      setErro(res.erro.mensagem);
    }
    setLoadingConferencia(false);
  }, []);

  useEffect(() => { carregar(competenciaId); }, [competenciaId, carregar]);

  const competenciaSelecionada = competencias.find(c => c.id === competenciaId);

  // ── Exportar (CSV — client-side, sem novo cálculo, apenas serialização) ────
  const exportar = () => {
    if (!conferencia) return;
    const { resumo, inconsistencias } = conferencia;
    const linhas = [
      ['Conferência Financeira da Competência'],
      ['Competência', competenciaSelecionada?.label || competenciaId],
      ['Período', `${fmtData(conferencia.competencia?.data_inicio)} a ${fmtData(conferencia.competencia?.data_fim)}`],
      ['Status', STATUS_LABEL[conferencia.competencia?.status] || conferencia.competencia?.status],
      ['Snapshot', conferencia.snapshot ? `v${conferencia.snapshot.versao}` : 'inexistente'],
      [],
      ['Resumo Financeiro'],
      ['Quantidade de pacientes', resumo.quantidadePacientes],
      ['Quantidade de profissionais', resumo.quantidadeProfissionais],
      ['Receita', resumo.receita],
      ['Custo', resumo.custo],
      ['Margem', resumo.margem],
      [],
      ['Inconsistências', 'Severidade', 'Quantidade', 'Descrição'],
      ...inconsistencias.map(i => [i.titulo, SEVERIDADE_UI[i.severidade]?.label || i.severidade, i.quantidade, i.descricao]),
    ];
    const csv = linhas.map(l => l.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `conferencia_competencia_${competenciaId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const imprimir = () => window.print();

  // DS-022 FASE 2 (2026-08-03): headerActions extraído para constante local
  // (antes era inline dentro da chamada de usePageHeader()) — mesmo JSX,
  // mesma lógica, sem nenhuma mudança de comportamento. Comentário original
  // de 2026-07-17/2026-08-01 preservado abaixo.
  const headerActionsNode = (
    // 2026-07-17 (Fase 1.1 — expansão do Design System homologado)
    <ActionBar
      className="shrink-0 print:hidden"
      secondary={[
        /* PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (2026-08-01):
           `exportar` gera .csv (Blob) — rótulo genérico "Exportar"
           trocado por `<ExportButton type="csv">`; "Imprimir" migrado
           para `type="print"`. `headerActionsVersion` (abaixo) já
           cobre a mudança de `disabled` por `conferencia` — não
           precisou mudar. Comentário fora de `{}`: isto é array JS
           (secondary={[...]}), não filhos JSX. */
        <ExportButtonGroup key="exportar-grupo">
          <ExportButton type="csv" label="Exportar" onClick={exportar} disabled={!conferencia} />
          <ExportButton type="print" label="Imprimir" onClick={imprimir} disabled={!conferencia} />
        </ExportButtonGroup>,
      ]}
    />
  );

  return (
    <>
      <Helmet><title>Conferência Financeira</title></Helmet>

      {/* DS-022 FASE 2 (2026-08-03): migrado de usePageHeader() direto para
          PageLayout — arquitetura oficial única (ver DS022_BLUEPRINT.md).
          `printSafe`: esta página tinha `print:p-0` no wrapper próprio para
          impressão real (botão "Imprimir" → window.print()) — comportamento
          preservado via a nova prop opt-in `printSafe` de PageLayout.jsx
          (ver JSDoc lá; isolado a esta página, confirmado por grep que
          nenhuma outra usa esse padrão). `space-y-6` preservado (não é
          redundante com PageLayout — ele não aplica space-y próprio). */}
      <PageLayout
        title="Conferência Financeira da Competência"
        icon={ClipboardCheck}
        subtitle="Validação operacional de uma Competência antes da emissão financeira definitiva - somente leitura."
        headerActions={headerActionsNode}
        headerActionsVersion={conferencia ? 1 : 0}
        printSafe
      >
      <div className="space-y-6">

        <Card className="print:hidden">
          <Card.Body>
            {/* 2026-07-30 (a pedido do usuário): 20% mais estreito que o padrão
                max-w-md (28rem) — 28rem * 0.8 = 22.4rem. */}
            <div className="max-w-[22.4rem]">
              {loadingLista ? (
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Competência</p>
                  <Skeleton delay={0} className="h-9 w-full" />
                </div>
              ) : (
                <Field label="Competência">
                  <Select value={competenciaId} onChange={setCompetenciaId} placeholder="Selecione uma competência...">
                    {competencias.map(c => (
                      <Select.Option key={c.id} value={c.id}>
                        <span className="capitalize">{c.tipo}</span> — {c.label || `${fmtData(c.data_inicio)} a ${fmtData(c.data_fim)}`} ({STATUS_LABEL[c.status] || c.status})
                      </Select.Option>
                    ))}
                  </Select>
                </Field>
              )}
            </div>
          </Card.Body>
        </Card>

        {erro && (
          <Alert tone="critical">
            <div className="flex items-start gap-3">
              <AlertOctagon className="h-5 w-5 mt-0.5 shrink-0" />
              <p className="text-sm">{erro}</p>
            </div>
          </Alert>
        )}

        {loadingConferencia && (
          <div className="space-y-4">
            <Skeleton delay={0} className="h-24 w-full" />
            <Skeleton delay={0} className="h-40 w-full" />
          </div>
        )}

        {!loadingConferencia && conferencia && (
          <>
            {/* Contexto da Competência */}
            {/* CORREÇÃO (2026-08-16, rodada 2): faixa de contexto é um card real
                (informação lida em conjunto) — ganha filete institucional genérico
                (não há uma categoria de negócio única aqui: mistura tipo/período/
                status) + hover informativo, sem ícone de contagem (não é card de
                contador). */}
            <div className={`rounded-ds-card border border-ds-card-border bg-ds-card-bg p-4 flex flex-wrap items-center gap-3 text-sm ${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]} ${CARD_INFORMATIVO}`}>
              <Badge tone="positive" className="capitalize">{conferencia.competencia.tipo}</Badge>
              <span className="text-muted-foreground">
                {fmtData(conferencia.competencia.data_inicio)} a {fmtData(conferencia.competencia.data_fim)}
              </span>
              <Badge tone="neutral">{STATUS_LABEL[conferencia.competencia.status] || conferencia.competencia.status}</Badge>
              {conferencia.snapshot ? (
                <span className="text-muted-foreground flex items-center gap-1">
                  <ShieldCheck className="h-4 w-4 text-positive" /> Snapshot v{conferencia.snapshot.versao}
                </span>
              ) : (
                <span className="text-muted-foreground flex items-center gap-1">
                  <ShieldAlert className="h-4 w-4 text-negative" /> Sem Snapshot
                </span>
              )}
            </div>

            {/* Resumo Financeiro */}
            {/* CORREÇÃO (2026-08-16, rodada 2): os 5 cards abaixo não tinham filete,
                o círculo do ícone usava cores soltas (não a mesma paleta do filete),
                e Receita/Custo/Margem pintavam o VALOR de verde/vermelho — violação
                direta de "o número é sempre preto", mesmo quando o resultado é
                negativo. Corrigido: filete + ícone tonal na mesma cor (`CARD_ACENTO_TONS`/
                `CARD_TINT_TONS`, mesmo tom) e valor sempre em `text-ds-card-title`. */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
                <Card.Body className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${CARD_TINT_TONS[CARD_TOM_GENERICO].bg}`}><Users className={`h-5 w-5 ${CARD_TINT_TONS[CARD_TOM_GENERICO].fg}`} /></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Pacientes</p>
                    <p className="text-lg font-bold text-ds-card-title">{conferencia.resumo.quantidadePacientes}</p>
                  </div>
                </Card.Body>
              </Card>
              <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
                <Card.Body className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${CARD_TINT_TONS[CARD_TOM_GENERICO].bg}`}><UserCheck2 className={`h-5 w-5 ${CARD_TINT_TONS[CARD_TOM_GENERICO].fg}`} /></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Profissionais</p>
                    <p className="text-lg font-bold text-ds-card-title">{conferencia.resumo.quantidadeProfissionais}</p>
                  </div>
                </Card.Body>
              </Card>
              <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS.recebimento}`}>
                <Card.Body className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${CARD_TINT_TONS.recebimento.bg}`}><TrendingUp className={`h-5 w-5 ${CARD_TINT_TONS.recebimento.fg}`} /></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Receita</p>
                    <p className="text-lg font-bold text-ds-card-title tabular-nums">{formatCurrency(conferencia.resumo.receita)}</p>
                  </div>
                </Card.Body>
              </Card>
              <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS.pagamento}`}>
                <Card.Body className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${CARD_TINT_TONS.pagamento.bg}`}><TrendingDown className={`h-5 w-5 ${CARD_TINT_TONS.pagamento.fg}`} /></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Custo</p>
                    <p className="text-lg font-bold text-ds-card-title tabular-nums">{formatCurrency(conferencia.resumo.custo)}</p>
                  </div>
                </Card.Body>
              </Card>
              <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[conferencia.resumo.margem >= 0 ? 'positive' : 'critical']}`}>
                <Card.Body className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${CARD_TINT_TONS[conferencia.resumo.margem >= 0 ? 'positive' : 'critical'].bg}`}><Scale className={`h-5 w-5 ${CARD_TINT_TONS[conferencia.resumo.margem >= 0 ? 'positive' : 'critical'].fg}`} /></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Margem</p>
                    <p className="text-lg font-bold tabular-nums text-ds-card-title">
                      {formatCurrency(conferencia.resumo.margem)}
                    </p>
                  </div>
                </Card.Body>
              </Card>
            </div>

            {/* Alertas */}
            <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
              <Card.Header title="Alertas" />
              <Card.Body className="space-y-2">
                {conferencia.alertas.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-2">Nenhum alerta — nenhuma inconsistência detectada nesta Competência.</p>
                ) : conferencia.alertas.map((a, i) => {
                  const ui = SEVERIDADE_UI[a.severidade] || SEVERIDADE_UI[SEVERIDADE.BAIXO];
                  const Icon = ui.icon;
                  return (
                    <div key={i} className={cn('rounded-lg border p-3 flex items-start gap-3', SEVERIDADE_BOX_TONES[ui.tone])}>
                      <Icon className={cn('h-5 w-5 mt-0.5', SEVERIDADE_TEXT_TONES[ui.tone])} />
                      <div>
                        <p className={cn('text-sm font-semibold', SEVERIDADE_TEXT_TONES[ui.tone])}>{a.titulo} <Badge tone={ui.tone} className="ml-1">{SEVERIDADE_UI[a.severidade]?.label || a.severidade}</Badge></p>
                        <p className="text-sm text-muted-foreground mt-0.5">{a.mensagem}</p>
                      </div>
                    </div>
                  );
                })}
              </Card.Body>
            </Card>

            {/* Inconsistências (detalhado) */}
            <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
              <div className="p-4 pb-0">
                <h2 className="text-base font-semibold">Inconsistências</h2>
              </div>
              <div className="overflow-x-auto p-4 pt-2">
                <BaseTable bare>
                  <BaseTable.Header>
                    <BaseTable.Row className="bg-muted/50">
                      <BaseTable.Head>Tipo</BaseTable.Head>
                      <BaseTable.Head>Severidade</BaseTable.Head>
                      <BaseTable.Head className="text-right">Qtd.</BaseTable.Head>
                      <BaseTable.Head>Descrição</BaseTable.Head>
                    </BaseTable.Row>
                  </BaseTable.Header>
                  <BaseTable.Body>
                    {conferencia.inconsistencias.length === 0 ? (
                      <TableEmptyState colSpan={4} title="Nenhuma inconsistência encontrada." />
                    ) : conferencia.inconsistencias.map((inc, i) => {
                      const ui = SEVERIDADE_UI[inc.severidade] || SEVERIDADE_UI[SEVERIDADE.BAIXO];
                      return (
                        <BaseTable.Row key={i}>
                          <BaseTable.Cell className="font-medium">{inc.titulo}</BaseTable.Cell>
                          <BaseTable.Cell><Badge tone={ui.tone}>{ui.label}</Badge></BaseTable.Cell>
                          <BaseTable.Cell className="text-right">{inc.quantidade}</BaseTable.Cell>
                          <BaseTable.Cell className="text-muted-foreground text-sm">{inc.descricao}</BaseTable.Cell>
                        </BaseTable.Row>
                      );
                    })}
                  </BaseTable.Body>
                </BaseTable>
              </div>
            </div>

            <Alert tone="info" className="print:hidden">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 mt-0.5 shrink-0" />
                <p className="text-sm">
                  Esta tela é somente leitura — consome exclusivamente Competência, Snapshot e os
                  lançamentos financeiros (Recebimentos/Pagamentos) já gerados. Nenhum valor é
                  recalculado aqui; para corrigir uma inconsistência, ajuste a origem do dado
                  (contrato, vínculo, cadastro) e gere uma nova versão do Snapshot.
                </p>
              </div>
            </Alert>
          </>
        )}

        {!loadingConferencia && !conferencia && !erro && (
          <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
            Selecione uma Competência acima para iniciar a conferência.
          </div>
        )}
      </div>
      </PageLayout>
    </>
  );
};

export default ConferenciaCompetenciaPage;
