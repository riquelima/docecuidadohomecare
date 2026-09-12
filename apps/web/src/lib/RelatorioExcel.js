
import * as XLSX from 'xlsx';

export const exportReportToExcel = (reportData, filename) => {
  const workbook = XLSX.utils.book_new();

  if (reportData.type === 'resumo_mensal') {
    // Sheet 1: KPIs
    const kpiData = [
      { Métrica: 'Receita Bruta', Valor: reportData.metrics.receita },
      { Métrica: 'Custo Total', Valor: reportData.metrics.custo },
      { Métrica: 'Margem Bruta (R$)', Valor: reportData.metrics.margem },
      { Métrica: 'Margem Bruta (%)', Valor: reportData.metrics.margemPercent },
      { Métrica: 'Lucro Líquido (R$)', Valor: reportData.metrics.lucro }
    ];
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(kpiData), 'Resumo Executivo');

    // Sheet 2: Top Pacientes
    const pacientesData = reportData.topPatients.map(p => ({
      'Paciente': p.nome,
      'Faturamento (R$)': p.faturamento,
      'Custo (R$)': p.custo,
      'Margem (R$)': p.margem
    }));
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(pacientesData), 'Top Pacientes');

    // Sheet 3: Top Profissionais
    const cuidadorasData = reportData.topCaregivers.map(c => ({
      'Profissional': c.nome,
      'Custo (R$)': c.custo,
      'Faturamento Gerado (R$)': c.faturamentoGerado,
      'Margem (R$)': c.margem
    }));
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(cuidadorasData), 'Top Profissionais');

  } else if (reportData.type === 'por_paciente') {
    // Sheet 1: Resumo
    const resumoData = [
      { Métrica: 'Total de Atendimentos', Valor: reportData.metrics.totalAtendimentos },
      { Métrica: 'Faturamento Total', Valor: reportData.metrics.faturamento },
      { Métrica: 'Custo Total', Valor: reportData.metrics.custo },
      { Métrica: 'Margem', Valor: reportData.metrics.margem }
    ];
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(resumoData), 'Resumo');

    // Sheet 2: Atendimentos
    const atendData = reportData.atendimentos.map(a => ({
      'Data': new Date(a.data).toLocaleDateString('pt-BR'),
      'Profissional Diurno': a.expand?.cuidadora_diurno_id?.nome || '-',
      'Profissional Noturno': a.expand?.cuidadora_noturno_id?.nome || '-',
      'Faturamento (R$)': a.faturamento || 0,
      'Custo (R$)': a.custo_total || 0
    }));
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(atendData), 'Atendimentos');

  } else if (reportData.type === 'por_cuidadora') {
    // Sheet 1: Resumo
    const resumoData = [
      { Métrica: 'Total de Turnos', Valor: reportData.metrics.totalAtendimentos },
      { Métrica: 'Custo Total (Salário)', Valor: reportData.metrics.custo },
      { Métrica: 'Faturamento Gerado', Valor: reportData.metrics.faturamentoGerado },
      { Métrica: 'Total Adiantado', Valor: reportData.metrics.totalAdiantado },
      { Métrica: 'Total Pago', Valor: reportData.metrics.totalPago }
    ];
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(resumoData), 'Resumo');

    // Sheet 2: Atendimentos
    // HML-Financeiro-2: usar o valor pago do turno (snapshot já gravado no
    // atendimento) em vez de `cuidadora.valor_diario` fixo — antes a coluna
    // por linha não batia com o Custo Total calculado a partir do snapshot.
    const atendData = reportData.atendimentos.map(a => {
      const isDiurno = a.cuidadora_diurno_id === reportData.cuidadora.id;
      const isNoturno = a.cuidadora_noturno_id === reportData.cuidadora.id;
      const custoLinha = (isDiurno ? (a.valor_pago_diurno || 0) : 0)
        + (isNoturno ? (a.valor_pago_noturno || 0) : 0);
      return {
        'Data': new Date(a.data).toLocaleDateString('pt-BR'),
        'Paciente': a.expand?.paciente_id?.nome || '-',
        'Turno': (isDiurno ? 'Diurno' : '') + (isNoturno ? (isDiurno ? ' / Noturno' : 'Noturno') : ''),
        'Custo Atendimento (R$)': custoLinha > 0 ? custoLinha : (reportData.cuidadora.valor_diario || 0)
      };
    });
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(atendData), 'Atendimentos');
  }

  XLSX.writeFile(workbook, filename);
};
