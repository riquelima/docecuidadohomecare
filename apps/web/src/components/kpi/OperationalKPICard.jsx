import React from 'react';
import { Activity } from 'lucide-react';
import { DOMAIN_PALETTES } from '@/lib/designTokens';
import { BaseKPICard } from './BaseKPICard';

/**
 * OperationalKPICard — especialização de BaseKPICard para o domínio
 * Operacional (Sprint B4, Etapa 3). Ver FinancialKPICard.jsx para o
 * racional completo do padrão de especialização.
 */
export const OperationalKPICard = React.memo(function OperationalKPICard({ icon = Activity, ...props }) {
  return <BaseKPICard icon={icon} accentColor={DOMAIN_PALETTES.operacional.accent} {...props} />;
});

export default OperationalKPICard;
