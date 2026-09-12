import React from 'react';
import { DollarSign } from 'lucide-react';
import { DOMAIN_PALETTES } from '@/lib/designTokens';
import { BaseKPICard } from './BaseKPICard';

/**
 * FinancialKPICard — especialização de BaseKPICard para o domínio
 * Financeiro (Sprint B4, Etapa 3). Só fixa um ícone padrão e a identidade
 * visual do domínio (`DOMAIN_PALETTES.financeiro`, Sprint B3) — toda a
 * apresentação (trend/status/loading/etc.) vem de BaseKPICard, sem
 * duplicação de lógica.
 *
 * `status` continua disponível e, quando definido, tem prioridade sobre a
 * identidade de domínio (ex.: um KPI financeiro em `status="danger"`
 * continua vermelho, não teal).
 */
export const FinancialKPICard = React.memo(function FinancialKPICard({ icon = DollarSign, ...props }) {
  return <BaseKPICard icon={icon} accentColor={DOMAIN_PALETTES.financeiro.accent} {...props} />;
});

export default FinancialKPICard;
