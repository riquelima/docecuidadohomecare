
import * as XLSX from 'xlsx';

export const exportPagamentosToExcel = (data, monthLabel) => {
  const formattedData = data.map(item => {
    return {
      'Cuidadora': item.expand?.cuidadora_id?.nome || '-',
      'Mês': item.mes || '-',
      'Total de Atendimentos (R$)': item.total_atendimentos || 0,
      'Total Adiantado (R$)': item.total_adiantado || 0,
      'Total Pago (R$)': item.total_pago || 0,
      'Saldo a Pagar (R$)': item.saldo_pagar || 0,
      'Status': item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1) : '-'
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(formattedData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Pagamentos');

  const safeMonthLabel = monthLabel.replace(/[^a-z0-9_]/gi, '_').toLowerCase();
  const fileName = `pagamentos_cuidadoras_${safeMonthLabel}.xlsx`;

  XLSX.writeFile(workbook, fileName);
};
