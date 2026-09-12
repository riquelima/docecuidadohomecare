/**
 * components/smart-header/SmartHeaderPrioritySection.jsx
 *
 * Seção "Prioridade":
 *   • "Alertas interrompem rotação" — funcional. Persistida em
 *     `smartHeader.alertasInterrompemRotacao`, lida por `SmartHeader.jsx` e
 *     repassada a `useSmartHeaderRotation` (composição de funções já
 *     existentes de RotationEngine.js — RB-001 nunca foi alterada).
 *
 *   • "Ocultar widgets vazios" — Fase 5, Etapa 4: agora FUNCIONAL de
 *     verdade. `SmartHeaderEngine.montarSmartHeader()` passou a ler
 *     `preferencias.hideEmpty`: ligado (default), mantém o comportamento
 *     RB-005 de sempre (widget vazio nunca aparece); desligado, o motor
 *     sintetiza um placeholder com a mensagem padrão do próprio
 *     `WidgetRegistry` (`emptyMessage`) em vez de descartar o widget — ver
 *     o cabeçalho do engine. O checkbox voltou a ser interativo (não é
 *     mais "(Em breve)").
 *
 *   • "Restaurar padrão da empresa" — AÇÃO (confirmação via
 *     BaseConfirmDialog, padrão único já usado no projeto para
 *     confirmações), não uma preferência persistida — carrega
 *     `organization_settings.smart_header_defaults` na hora
 *     (`useSmartHeaderPreferences.restaurarPadrao`, Fase 2, frozen).
 */
import React, { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Button, Checkbox } from '@/design-system';
import { RotateCcw, Loader2 } from 'lucide-react';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';

const SmartHeaderPrioritySection = ({
  alertasInterrompemRotacao,
  hideEmpty,
  onChange,
  onRestaurarPadrao,
  restaurando,
}) => {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2.5">
        <Checkbox
          id="sh-alertas-interrompem"
          checked={alertasInterrompemRotacao !== false}
          onCheckedChange={(checked) => onChange('alertasInterrompemRotacao', checked === true)}
          aria-describedby="sh-alertas-interrompem-desc"
          className="mt-0.5"
        />
        <div>
          <Label htmlFor="sh-alertas-interrompem" className="cursor-pointer font-normal">
            Alertas interrompem rotação
          </Label>
          <p id="sh-alertas-interrompem-desc" className="text-[11px] text-muted-foreground/70 leading-tight">
            Quando houver um alerta crítico, ele assume o Smart Header imediatamente, sem esperar a vez na rotação.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <Checkbox
          id="sh-ocultar-vazios"
          checked={hideEmpty !== false}
          onCheckedChange={(checked) => onChange('hideEmpty', checked === true)}
          aria-describedby="sh-ocultar-vazios-desc"
          className="mt-0.5"
        />
        <div>
          <Label htmlFor="sh-ocultar-vazios" className="cursor-pointer font-normal">
            Ocultar widgets vazios
          </Label>
          <p id="sh-ocultar-vazios-desc" className="text-[11px] text-muted-foreground/70 leading-tight">
            Oculta widgets que não possuem conteúdo no momento, em vez de mostrar uma mensagem de "nada por aqui".
          </p>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        size="compact"
        className="mt-1"
        onClick={() => setConfirmOpen(true)}
        disabled={restaurando}
        title="Substitui suas preferências pessoais do Smart Header pelo padrão configurado pela empresa."
      >
        {restaurando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
        Restaurar padrão da empresa
      </Button>

      <BaseConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          await onRestaurarPadrao();
          setConfirmOpen(false);
        }}
        title="Restaurar padrão da empresa?"
        description="Suas preferências pessoais do Smart Header serão substituídas pelo padrão configurado pela empresa. Esta ação não pode ser desfeita."
        confirmLabel="Restaurar"
        loadingLabel="Restaurando..."
        loading={restaurando}
        variant="default"
      />
    </div>
  );
};

export default SmartHeaderPrioritySection;
