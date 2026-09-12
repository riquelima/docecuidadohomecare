import React from 'react';
import { CalendarCheck2 } from 'lucide-react';
import { DOMAIN_PALETTES } from '@/lib/designTokens';
import { BaseKPICard } from './BaseKPICard';

/**
 * CoverageKPICard — especialização de BaseKPICard para o domínio Escalas/
 * Cobertura (Sprint B4, Etapa 3). Ver FinancialKPICard.jsx para o racional
 * completo.
 */
export const CoverageKPICard = React.memo(function CoverageKPICard({ icon = CalendarCheck2, ...props }) {
  return <BaseKPICard icon={icon} accentColor={DOMAIN_PALETTES.escalas.accent} {...props} />;
});

export default CoverageKPICard;
