import React from 'react';
import { PieBase } from './PieBase';

/**
 * DonutChart — componente base de rosca (Sprint B3, Etapa 4). Igual ao
 * PieChart, com um furo central que exibe o total (ou `centerLabel`
 * customizado) — útil para "Total de Plantões", "Total de Pacientes" etc.
 *
 * @param {Array<{name:string, value:number, color?:string, domain?:string}>} data
 * @param {React.ReactNode} [centerLabel] — texto central; default = soma de `value`
 */
export const DonutChart = React.memo(function DonutChart(props) {
  return <PieBase {...props} innerRadius="60%" />;
});

export default DonutChart;
