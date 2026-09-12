import React from 'react';
import { HeartPulse } from 'lucide-react';
import { DOMAIN_PALETTES } from '@/lib/designTokens';
import { BaseKPICard } from './BaseKPICard';

/**
 * ClinicalKPICard — especialização de BaseKPICard para o domínio
 * Assistencial (Sprint B4, Etapa 3). Ver FinancialKPICard.jsx para o
 * racional completo.
 */
export const ClinicalKPICard = React.memo(function ClinicalKPICard({ icon = HeartPulse, ...props }) {
  return <BaseKPICard icon={icon} accentColor={DOMAIN_PALETTES.assistencial.accent} {...props} />;
});

export default ClinicalKPICard;
