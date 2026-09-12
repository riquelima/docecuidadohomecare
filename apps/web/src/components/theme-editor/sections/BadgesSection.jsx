import React from 'react';
import { Badge } from '@/components/ui/badge';
import { hexToHslString, hslStringToHex } from '@/lib/themeLivePreview';
import SectionCard from '../shared/SectionCard';
import ColorField from '../shared/ColorField';

const SEMANTIC = [
  { id: 'Success', label: 'Sucesso', variant: 'success' },
  { id: 'Warning', label: 'Alerta',  variant: 'warning' },
  { id: 'Info',    label: 'Info',    variant: 'info' },
  { id: 'Error',   label: 'Erro',    variant: 'destructive' },
];

/**
 * BadgesSection.jsx — "Badges" (Fase 4, Tema Global 2.0, 2026-07-25).
 * Só as 5 variantes SEMÂNTICAS do componente <Badge> (Primário/Sucesso/
 * Info/Alerta/Erro) — as ~40 cores de status de negócio (Leads/Contratos/
 * Escalas) ficam de fora, sem exceção (decisão do cliente).
 *
 * Formato HSL "H S% L%" (mesmo padrão de secondary/accent) — os campos
 * `semantic{Nome}Color/Text` drivam `--success/--warning/--info/
 * --destructive` (+ `-foreground`), consumidos pelas MESMAS variáveis por
 * <Badge> E <Button variant="success/warning/info">.
 *
 * "Primário" reaproveita `primary` (já editado em Branding) — mostrado
 * aqui como referência READ-ONLY (decisão explícita permitida pelo plano:
 * "read-only ou link pra seção de Branding, sua escolha") para não
 * duplicar a fonte de verdade de `theme.primary`.
 */
export default function BadgesSection({ t, set, disabled }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Primário" description="Reaproveita a Cor Primária definida em Identidade da Empresa — não editável aqui, evita duplicar a fonte de verdade">
        <div className="flex items-center gap-3">
          <Badge>Primário</Badge>
          <span className="h-8 w-8 rounded-md border border-border" style={{ background: `hsl(${t.primary})` }} />
          <span className="text-xs text-muted-foreground">Editar em "Identidade da Empresa" → Cor dos Botões</span>
        </div>
      </SectionCard>

      {SEMANTIC.map(s => {
        const colorField = `semantic${s.id}Color`;
        const textField = `semantic${s.id}Text`;
        const colorHex = hslStringToHex(t[colorField] || '0 0% 100%');
        const textHex = hslStringToHex(t[textField] || '0 0% 100%');
        return (
          <SectionCard key={s.id} title={s.label}>
            <div className="flex items-center gap-2 mb-4">
              <Badge variant={s.variant}>{s.label}</Badge>
              <span className="text-xs text-muted-foreground">{t[colorField] ? 'Personalizado' : 'Padrão do sistema'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <ColorField
                label="Fundo"
                value={t[colorField] ? colorHex : ''}
                onCommit={hex => set(colorField, hexToHslString(hex))}
                emptyLabel="Padrão do sistema"
                disabled={disabled}
              />
              <ColorField
                label="Texto"
                value={t[textField] ? textHex : ''}
                onCommit={hex => set(textField, hexToHslString(hex))}
                emptyLabel="Padrão do sistema"
                disabled={disabled}
              />
            </div>
          </SectionCard>
        );
      })}
    </div>
  );
}
