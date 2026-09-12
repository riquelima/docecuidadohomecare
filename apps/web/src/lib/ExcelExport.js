
import * as XLSX from 'xlsx';
import { format } from 'date-fns';

export const exportToExcel = (data, startDate, endDate) => {
  const formattedData = data.map(item => ({
    'Data': item.data ? format(new Date(item.data), 'dd/MM/yyyy') : '-',
    'Semana': item.semana || '-',
    'Paciente': item.expand?.paciente_id?.nome || '-',
    'Cuidadora Diurno': item.expand?.cuidadora_diurno_id?.nome || '-',
    'Cuidadora Noturno': item.expand?.cuidadora_noturno_id?.nome || '-',
    'Observações Diurno': item.observacoes_diurno || '-',
    'Observações Noturno': item.observacoes_noturno || '-',
    'Custo Total (R$)': item.custo_total || 0,
    'Faturamento (R$)': item.faturamento || 0,
    'Lucro (R$)': item.lucro || 0
  }));

  const worksheet = XLSX.utils.json_to_sheet(formattedData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Escala');

  const startStr = startDate ? format(new Date(startDate), 'yyyy-MM-dd') : 'inicio';
  const endStr = endDate ? format(new Date(endDate), 'yyyy-MM-dd') : 'fim';
  const fileName = `escala_${startStr}_${endStr}.xlsx`;

  XLSX.writeFile(workbook, fileName);
};
