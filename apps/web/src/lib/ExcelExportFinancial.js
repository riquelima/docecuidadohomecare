
import * as XLSX from 'xlsx';

export const exportFinancialToExcel = (kpiData, monthlyData, patientData, caregiverData, monthLabel) => {
  const workbook = XLSX.utils.book_new();

  // 1. Resumo Executivo (KPIs)
  const resumoData = [
    { Métrica: 'Receita Bruta', Valor: kpiData.receitaBruta },
    { Métrica: 'Custo Total', Valor: kpiData.custoTotal },
    { Métrica: 'Margem Bruta (R$)', Valor: kpiData.margemBruta },
    { Métrica: 'Margem Bruta (%)', Valor: kpiData.margemBrutaPercent },
    { Métrica: 'Lucro Líquido (R$)', Valor: kpiData.lucroLiquido },
    { Métrica: 'Lucro Líquido (%)', Valor: kpiData.lucroLiquidoPercent }
  ];
  const wsResumo = XLSX.utils.json_to_sheet(resumoData);
  XLSX.utils.book_append_sheet(workbook, wsResumo, 'Resumo Executivo');

  // 2. Análise Mensal
  const mensalData = monthlyData.map(m => ({
    'Mês': m.month,
    'Receita (R$)': m.receita,
    'Custo (R$)': m.custo,
    'Margem (R$)': m.margem,
    'Margem (%)': m.margemPercent,
    'Lucro (R$)': m.lucro
  }));
  const wsMensal = XLSX.utils.json_to_sheet(mensalData);
  XLSX.utils.book_append_sheet(workbook, wsMensal, 'Análise Mensal');

  // 3. Análise por Paciente
  const wsPaciente = XLSX.utils.json_to_sheet(patientData.map(p => ({
    'Paciente': p.nome,
    'Total Atendimentos': p.totalAtendimentos,
    'Faturamento (R$)': p.faturamento,
    'Custo (R$)': p.custo,
    'Margem (R$)': p.margem,
    'Margem (%)': p.margemPercent,
    'Lucro (R$)': p.lucro
  })));
  XLSX.utils.book_append_sheet(workbook, wsPaciente, 'Análise por Paciente');

  // 4. Análise por Profissional
  const wsCuidadora = XLSX.utils.json_to_sheet(caregiverData.map(c => ({
    'Profissional': c.nome,
    'Total Atendimentos': c.totalAtendimentos,
    'Custo (R$)': c.custo,
    'Faturamento Gerado (R$)': c.faturamentoGerado,
    'Margem (R$)': c.margem,
    'Margem (%)': c.margemPercent,
    'Lucro (R$)': c.lucro
  })));
  XLSX.utils.book_append_sheet(workbook, wsCuidadora, 'Análise por Profissional');

  const safeMonthLabel = monthLabel.replace(/[^a-z0-9_]/gi, '_').toLowerCase();
  const fileName = `gestao_financeira_${safeMonthLabel}.xlsx`;
  XLSX.writeFile(workbook, fileName);
};
