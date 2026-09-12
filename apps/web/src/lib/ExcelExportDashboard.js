/**
 * lib/ExcelExportDashboard.js — Exportação Excel do Dashboard
 *
 * Hotfix — Exportação Excel do Dashboard (2026-07-30, homologado pelo
 * Product Owner após a investigação de arquitetura de exportação do
 * Dashboard). Mesmo padrão já usado nos demais exportadores Excel do
 * projeto (`lib/ExcelExport.js` — Escala, `ExcelExportFinancial.js`,
 * `ExcelExportPagamentos.js`, `ExcelExportAdiantamentos.js`,
 * `RelatorioExcel.js`): biblioteca `xlsx`, já uma dependência do projeto
 * (nenhuma dependência nova instalada), montando um workbook com
 * `XLSX.utils` e gravando com `XLSX.writeFile`. Nenhuma arquitetura nova
 * foi criada — é o mesmo padrão de sempre, num arquivo próprio, seguindo
 * a mesma convenção de nomes dos demais (`ExcelExport<Domínio>.js`).
 *
 * Única diferença de forma em relação aos outros exportadores: eles
 * recebem uma lista de OBJETOS e usam `XLSX.utils.json_to_sheet` (uma
 * coluna por chave do objeto). O Dashboard já entrega seus dados como
 * pares "Indicador"/"Valor" em ARRAY DE ARRAYS — exatamente a mesma
 * estrutura (`cabecalhos`/`linhas`) que alimenta a exportação CSV hoje
 * (`DashboardPage.jsx`, `construirLinhasIndicadoresDashboard`) — então a
 * função certa da MESMA biblioteca é `XLSX.utils.aoa_to_sheet`
 * (array-of-arrays), não `json_to_sheet`. Este módulo não busca, não
 * formata e não recalcula nenhum valor — só empacota em planilha o que já
 * chega pronto de quem chama (mesma separação de responsabilidade que o
 * `exportarCSV` local de `DashboardPage.jsx` já seguia).
 */
import * as XLSX from 'xlsx';

/**
 * @param {string} nomeArquivo Nome do arquivo .xlsx a gerar (já com extensão).
 * @param {string[]} cabecalhos Primeira linha da planilha (ex.: ['Indicador', 'Valor']).
 * @param {Array<Array<string|number>>} linhas Demais linhas, mesma forma dos cabeçalhos.
 */
export function exportDashboardToExcel(nomeArquivo, cabecalhos, linhas) {
  const planilha = XLSX.utils.aoa_to_sheet([cabecalhos, ...linhas]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, planilha, 'Dashboard');
  XLSX.writeFile(workbook, nomeArquivo);
}
