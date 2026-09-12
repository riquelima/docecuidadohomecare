import React from 'react';
import { FileText } from 'lucide-react';
import { DOMAIN_PALETTES } from '@/lib/designTokens';
import { BaseKPICard } from './BaseKPICard';

/**
 * DocumentKPICard — especialização de BaseKPICard para o domínio Documentos
 * (Sprint B4, Etapa 3). Ver FinancialKPICard.jsx para o racional completo.
 */
export const DocumentKPICard = React.memo(function DocumentKPICard({ icon = FileText, ...props }) {
  return <BaseKPICard icon={icon} accentColor={DOMAIN_PALETTES.documentos.accent} {...props} />;
});

export default DocumentKPICard;
