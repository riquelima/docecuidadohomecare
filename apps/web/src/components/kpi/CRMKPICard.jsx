import React from 'react';
import { Handshake } from 'lucide-react';
import { DOMAIN_PALETTES } from '@/lib/designTokens';
import { BaseKPICard } from './BaseKPICard';

/**
 * CRMKPICard — especialização de BaseKPICard para o domínio CRM/Comercial
 * (Sprint B4, Etapa 3). Ver FinancialKPICard.jsx para o racional completo.
 */
export const CRMKPICard = React.memo(function CRMKPICard({ icon = Handshake, ...props }) {
  return <BaseKPICard icon={icon} accentColor={DOMAIN_PALETTES.crm.accent} {...props} />;
});

export default CRMKPICard;
