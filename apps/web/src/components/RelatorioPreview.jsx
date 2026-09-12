
import React from 'react';
import { Card, Button, ExportButton, ExportButtonGroup } from '@/design-system';
import { DollarSign, TrendingDown, Scale, Wallet, ClipboardList } from 'lucide-react';
import {
  CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO,
} from '@/design-system/primitives/Card/Card.classes.js';
import { exportReportToPDF } from '@/lib/RelatorioPDF';
import { exportReportToExcel } from '@/lib/RelatorioExcel';
import { printReport } from '@/lib/RelatorioPrint';
import { COMPANY_NAME, REPORT_FOOTER } from '@/lib/branding';
import { formatCurrency } from '@/lib/formatters';
import { usePreferences } from '@/contexts/PreferencesContext';

// P4 → @/lib/formatters

const RelatorioPreview = ({ reportData, onBack }) => {
  // Etapa 11 (Refatoração da Personalização, 2026-07-24 — auditoria de
  // hardcodes): o cabeçalho impresso/exportado deste relatório mostrava
  // sempre `COMPANY_NAME` fixo de branding.js. Este componente já roda
  // dentro de PreferencesProvider (é uma tela protegida, RelatoriosPage),
  // então passa a preferir a Razão Social/Nome Fantasia reais configurados
  // em Sistema → Identidade da Empresa, mantendo `COMPANY_NAME` só como
  // fallback (comportamento idêntico ao já usado em Sidebar.jsx/LoginPage.jsx).
  // REPORT_FOOTER continua fixo — é referência ao PRODUTO (Salutis Care OS),
  // que não deve ser substituída.
  const { companyIdentity } = usePreferences();
  const displayCompanyName = companyIdentity?.tradeName || companyIdentity?.name || COMPANY_NAME;

  if (!reportData) return null;

  const handlePDF = () => {
    exportReportToPDF('report-content-wrapper', `relatorio_${reportData.type}_${reportData.monthLabel}.pdf`);
  };

  const handleExcel = () => {
    exportReportToExcel(reportData, `relatorio_${reportData.type}_${reportData.monthLabel}.xlsx`);
  };

  const handlePrint = () => {
    printReport('report-content-wrapper');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-muted/30 p-4 rounded-xl border border-border/50">
        <Button variant="outline" onClick={onBack}>Voltar aos filtros</Button>
        {/* PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (2026-08-01, a
            pedido do usuário): os 3 botões (Imprimir/Excel/PDF, hex/classe
            arbitrária cravada em cada um) migraram para `<ExportButton>` —
            mesma casca visual/tokens de todo outro botão de exportação da
            plataforma, na ordem oficial (Excel, PDF, ..., Imprimir).
            `handleExcel`/`handlePDF`/`handlePrint` não mudaram. */}
        <ExportButtonGroup>
          <ExportButton type="excel" onClick={handleExcel} />
          <ExportButton type="pdf" onClick={handlePDF} />
          <ExportButton type="print" label="Imprimir" onClick={handlePrint} />
        </ExportButtonGroup>
      </div>

      <Card className="p-8 max-w-4xl mx-auto overflow-hidden bg-white dark:bg-slate-50 text-slate-900" id="report-content-wrapper">
        
        {/* Header Standard */}
        <div className="border-b-2 border-slate-200 pb-6 mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{displayCompanyName}</h1>
            <h2 className="text-lg font-medium text-slate-600 mt-1">
              {reportData.type === 'resumo_mensal' && 'Resumo Executivo Mensal'}
              {reportData.type === 'por_paciente' && 'Relatório Operacional por Paciente'}
              {reportData.type === 'por_cuidadora' && 'Relatório Operacional por Profissional'}
            </h2>
          </div>
          <div className="text-right text-sm text-slate-500">
            <p><strong>Referência:</strong> {reportData.monthLabel}</p>
            <p><strong>Emissão:</strong> {new Date().toLocaleDateString('pt-BR')}</p>
          </div>
        </div>

        {/* Content Type: Resumo Mensal */}
        {/* CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16) — as caixas de
            métrica abaixo (nos 3 tipos de relatório) coloriam o VALOR por
            semântica (`text-blue-600`/`text-negative`/`text-positive`,
            violando "o número é sempre preto") e não tinham filete nem ícone.
            Corrigido com o mesmo dispositivo `CARD_ACENTO_TONS`/`CARD_TINT_TONS`
            já usado no resto do app — os tokens de taxonomia são hex fixos,
            sem variante dark (`design-system/tokens/tokens.css`), então
            continuam corretos dentro deste documento "papel" que força fundo
            claro (`bg-white dark:bg-slate-50`) independente do tema. */}
        {reportData.type === 'resumo_mensal' && (
          <div className="space-y-8">
            <div className="grid grid-cols-4 gap-4">
              <div className={`p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS.recebimento}`}>
                <div className={`p-2 rounded-lg shrink-0 ${CARD_TINT_TONS.recebimento.bg}`}><DollarSign className={`h-5 w-5 ${CARD_TINT_TONS.recebimento.fg}`} /></div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Receita Bruta</p>
                  <p className="text-xl font-bold text-ds-card-title mt-1">{formatCurrency(reportData.metrics.receita)}</p>
                </div>
              </div>
              <div className={`p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS.pagamento}`}>
                <div className={`p-2 rounded-lg shrink-0 ${CARD_TINT_TONS.pagamento.bg}`}><TrendingDown className={`h-5 w-5 ${CARD_TINT_TONS.pagamento.fg}`} /></div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Custo Total</p>
                  <p className="text-xl font-bold text-ds-card-title mt-1">{formatCurrency(reportData.metrics.custo)}</p>
                </div>
              </div>
              <div className={`p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS[reportData.metrics.margem >= 0 ? 'positive' : 'critical']}`}>
                <div className={`p-2 rounded-lg shrink-0 ${CARD_TINT_TONS[reportData.metrics.margem >= 0 ? 'positive' : 'critical'].bg}`}><Scale className={`h-5 w-5 ${CARD_TINT_TONS[reportData.metrics.margem >= 0 ? 'positive' : 'critical'].fg}`} /></div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Margem Bruta</p>
                  <p className="text-xl font-bold text-ds-card-title mt-1">
                    {formatCurrency(reportData.metrics.margem)} <span className="text-sm font-normal">({reportData.metrics.margemPercent.toFixed(1)}%)</span>
                  </p>
                </div>
              </div>
              <div className={`p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS[reportData.metrics.lucro >= 0 ? 'positive' : 'critical']}`}>
                <div className={`p-2 rounded-lg shrink-0 ${CARD_TINT_TONS[reportData.metrics.lucro >= 0 ? 'positive' : 'critical'].bg}`}><Wallet className={`h-5 w-5 ${CARD_TINT_TONS[reportData.metrics.lucro >= 0 ? 'positive' : 'critical'].fg}`} /></div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Lucro Líquido</p>
                  <p className="text-xl font-bold text-ds-card-title mt-1">{formatCurrency(reportData.metrics.lucro)}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8">
              <div>
                <h3 className="text-md font-bold text-slate-800 mb-3 border-b pb-1">Top Pacientes</h3>
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600">
                      <th className="py-2">Nome</th>
                      <th className="py-2 text-right">Faturamento</th>
                      <th className="py-2 text-right">Margem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.topPatients.map((p, i) => (
                      <tr key={i} className="border-b border-slate-100">
                        <td className="py-2 font-medium">{p.nome}</td>
                        <td className="py-2 text-right">{formatCurrency(p.faturamento)}</td>
                        <td className="py-2 text-right text-positive">{formatCurrency(p.margem)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <h3 className="text-md font-bold text-slate-800 mb-3 border-b pb-1">Top Profissionais (Custo)</h3>
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600">
                      <th className="py-2">Nome</th>
                      <th className="py-2 text-right">Custo</th>
                      <th className="py-2 text-right">Margem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.topCaregivers.map((c, i) => (
                      <tr key={i} className="border-b border-slate-100">
                        <td className="py-2 font-medium">{c.nome}</td>
                        <td className="py-2 text-right text-negative">{formatCurrency(c.custo)}</td>
                        <td className="py-2 text-right">{formatCurrency(c.margem)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            
            {reportData.alertas.length > 0 && (
              <div>
                <h3 className="text-md font-bold text-slate-800 mb-3 border-b pb-1">Alertas Recentes</h3>
                <ul className="text-sm space-y-2">
                  {reportData.alertas.map(a => (
                    <li key={a.id} className="flex gap-2">
                      <span className="text-slate-400 font-medium">[{new Date(a.created).toLocaleDateString('pt-BR')}]</span>
                      <span className="text-slate-700">{a.descricao}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Content Type: Por Paciente */}
        {reportData.type === 'por_paciente' && (
          <div className="space-y-8">
            {/* CORREÇÃO (2026-08-16): fundo azul claro cobrindo o card inteiro
                violava "nenhuma cor semântica pinta a superfície inteira de um
                card" — trocado por superfície neutra + filete institucional
                genérico (não há categoria de negócio única aqui, é uma faixa
                de identificação). */}
            <div className={`bg-slate-50 p-4 rounded-lg border border-slate-200 ${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
              <h3 className="text-lg font-bold text-slate-900">{reportData.paciente.nome}</h3>
              <p className="text-sm text-slate-700 mt-1">
                <strong>Valor Diário:</strong> {formatCurrency(reportData.paciente.valor_diario)} |
                <strong> Status:</strong> {reportData.paciente.status.toUpperCase()}
              </p>
            </div>

            <div className="grid grid-cols-4 gap-4">
              <div className={`p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS.assistencial}`}>
                <div className={`p-2 rounded-lg shrink-0 ${CARD_TINT_TONS.assistencial.bg}`}><ClipboardList className={`h-5 w-5 ${CARD_TINT_TONS.assistencial.fg}`} /></div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Total Atendimentos</p>
                  <p className="text-xl font-bold text-ds-card-title mt-1">{reportData.metrics.totalAtendimentos}</p>
                </div>
              </div>
              <div className={`p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS.recebimento}`}>
                <div className={`p-2 rounded-lg shrink-0 ${CARD_TINT_TONS.recebimento.bg}`}><DollarSign className={`h-5 w-5 ${CARD_TINT_TONS.recebimento.fg}`} /></div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Faturamento Total</p>
                  <p className="text-xl font-bold text-ds-card-title mt-1">{formatCurrency(reportData.metrics.faturamento)}</p>
                </div>
              </div>
              <div className={`p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS.pagamento}`}>
                <div className={`p-2 rounded-lg shrink-0 ${CARD_TINT_TONS.pagamento.bg}`}><TrendingDown className={`h-5 w-5 ${CARD_TINT_TONS.pagamento.fg}`} /></div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Custo Total</p>
                  <p className="text-xl font-bold text-ds-card-title mt-1">{formatCurrency(reportData.metrics.custo)}</p>
                </div>
              </div>
              <div className={`p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS[reportData.metrics.margem >= 0 ? 'positive' : 'critical']}`}>
                <div className={`p-2 rounded-lg shrink-0 ${CARD_TINT_TONS[reportData.metrics.margem >= 0 ? 'positive' : 'critical'].bg}`}><Scale className={`h-5 w-5 ${CARD_TINT_TONS[reportData.metrics.margem >= 0 ? 'positive' : 'critical'].fg}`} /></div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Margem Operacional</p>
                  <p className="text-xl font-bold text-ds-card-title mt-1">{formatCurrency(reportData.metrics.margem)}</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-md font-bold text-slate-800 mb-3 border-b pb-1">Histórico de Atendimentos</h3>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="py-2">Data</th>
                    <th className="py-2">Profissional Diurno</th>
                    <th className="py-2">Profissional Noturno</th>
                    <th className="py-2 text-right">Faturamento</th>
                    <th className="py-2 text-right">Custo</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.atendimentos.map(a => (
                    <tr key={a.id} className="border-b border-slate-100">
                      <td className="py-2">{new Date(a.data).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</td>
                      <td className="py-2">{a.expand?.cuidadora_diurno_id?.nome || '-'}</td>
                      <td className="py-2">{a.expand?.cuidadora_noturno_id?.nome || '-'}</td>
                      <td className="py-2 text-right">{formatCurrency(a.faturamento)}</td>
                      <td className="py-2 text-right text-negative">{formatCurrency(a.custo_total)}</td>
                    </tr>
                  ))}
                  {reportData.atendimentos.length === 0 && (
                    <tr><td colSpan={5} className="py-4 text-center text-slate-500">Nenhum atendimento registrado.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Content Type: Por Cuidadora */}
        {reportData.type === 'por_cuidadora' && (
          <div className="space-y-8">
            {/* CORREÇÃO (2026-08-16): mesma correção do banner de paciente
                acima — fundo verde claro cobrindo o card inteiro trocado por
                superfície neutra + filete institucional genérico. */}
            <div className={`bg-slate-50 p-4 rounded-lg border border-slate-200 ${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
              <h3 className="text-lg font-bold text-slate-900">{reportData.cuidadora.nome}</h3>
              <p className="text-sm text-slate-700 mt-1">
                <strong>Contrato:</strong> {reportData.cuidadora.tipo_contrato} |
                <strong> Valor Diário:</strong> {formatCurrency(reportData.cuidadora.valor_diario)} |
                <strong> Status:</strong> {reportData.cuidadora.status.toUpperCase()}
              </p>
            </div>

            <div className="grid grid-cols-4 gap-4">
              <div className={`p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS.operacional}`}>
                <div className={`p-2 rounded-lg shrink-0 ${CARD_TINT_TONS.operacional.bg}`}><ClipboardList className={`h-5 w-5 ${CARD_TINT_TONS.operacional.fg}`} /></div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Total Turnos</p>
                  <p className="text-xl font-bold text-ds-card-title mt-1">{reportData.metrics.totalAtendimentos}</p>
                </div>
              </div>
              <div className={`p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS.pagamento}`}>
                <div className={`p-2 rounded-lg shrink-0 ${CARD_TINT_TONS.pagamento.bg}`}><TrendingDown className={`h-5 w-5 ${CARD_TINT_TONS.pagamento.fg}`} /></div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Salário Bruto</p>
                  <p className="text-xl font-bold text-ds-card-title mt-1">{formatCurrency(reportData.metrics.custo)}</p>
                </div>
              </div>
              <div className={`p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS.pagamento}`}>
                <div className={`p-2 rounded-lg shrink-0 ${CARD_TINT_TONS.pagamento.bg}`}><Wallet className={`h-5 w-5 ${CARD_TINT_TONS.pagamento.fg}`} /></div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Total Adiantado</p>
                  <p className="text-xl font-bold text-ds-card-title mt-1">{formatCurrency(reportData.metrics.totalAdiantado)}</p>
                </div>
              </div>
              <div className={`p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS.pagamento}`}>
                <div className={`p-2 rounded-lg shrink-0 ${CARD_TINT_TONS.pagamento.bg}`}><Scale className={`h-5 w-5 ${CARD_TINT_TONS.pagamento.fg}`} /></div>
                <div>
                  <p className="text-sm text-slate-500 font-medium">Saldo Final</p>
                  <p className="text-xl font-bold text-ds-card-title mt-1">{formatCurrency(reportData.metrics.saldoPagar)}</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-md font-bold text-slate-800 mb-3 border-b pb-1">Histórico de Turnos</h3>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="py-2">Data</th>
                    <th className="py-2">Paciente</th>
                    <th className="py-2">Turno</th>
                    <th className="py-2 text-right">Valor Salário</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.atendimentos.map((a, i) => {
                    const isDiurno = a.cuidadora_diurno_id === reportData.cuidadora.id;
                    const isNoturno = a.cuidadora_noturno_id === reportData.cuidadora.id;
                    const turno = (isDiurno ? 'Diurno' : '') + (isDiurno && isNoturno ? ' / ' : '') + (isNoturno ? 'Noturno' : '');
                    const multiply = (isDiurno ? 1 : 0) + (isNoturno ? 1 : 0);
                    
                    return (
                      <tr key={i} className="border-b border-slate-100">
                        <td className="py-2">{new Date(a.data).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</td>
                        <td className="py-2">{a.expand?.paciente_id?.nome || '-'}</td>
                        <td className="py-2">{turno}</td>
                        <td className="py-2 text-right text-slate-900">{formatCurrency((reportData.cuidadora.valor_diario || 0) * multiply)}</td>
                      </tr>
                    );
                  })}
                  {reportData.atendimentos.length === 0 && (
                    <tr><td colSpan={4} className="py-4 text-center text-slate-500">Nenhum turno registrado.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Footer Standard */}
        <div className="mt-16 pt-8 border-t border-slate-200 text-center">
          <div className="w-64 border-b border-slate-400 mx-auto mb-2"></div>
          <p className="text-sm text-slate-500">Assinatura do Responsável</p>
          <p className="text-xs text-slate-400 mt-8">{REPORT_FOOTER}</p>
        </div>

      </Card>
    </div>
  );
};

export default RelatorioPreview;
