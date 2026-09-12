import React from 'react';
import { PieBase } from './PieBase';

/**
 * PieChart — componente base de pizza (Sprint B3, Etapa 4).
 *
 * @param {Array<{name:string, value:number, color?:string, domain?:string}>} data
 * @param {number} [height=260]
 * @param {(v:any)=>string} [valueFormatter]
 */
export const PieChart = React.memo(function PieChart(props) {
  return <PieBase {...props} innerRadius={0} />;
});

export default PieChart;
