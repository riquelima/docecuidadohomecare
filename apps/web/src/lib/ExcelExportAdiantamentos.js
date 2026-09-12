
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const exportAdiantamentosToExcel = (data, monthLabel) => {
  const formattedData = data.map(item => {
    const status = item.valor_adiantamento > 0 ? 'Com Adiantamento' : 'Sem Adiantamento';
    
    return {
      'Data': item.data ? format(new Date(item.data), 'dd/MM/yyyy') : '-',
      'Semana': item.semana_str || '-',
      'Cuidadora': item.expand?.cuidadora_id?.nome || '-',
      'Valor do Adiantamento (R$)': item.valor_adiantamento || 0,
      'Salário dos Atendimentos (R$)': item.salario_atendimentos || 0,
      'A Receber (R$)': item.a_receber || 0,
      'Status': status
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(formattedData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Adiantamentos');

  const safeMonthLabel = monthLabel.replace(/[^a-z0-9_]/gi, '_').toLowerCase();
  const fileName = `adiantamentos_${safeMonthLabel}.xlsx`;

  XLSX.writeFile(workbook, fileName);
};
