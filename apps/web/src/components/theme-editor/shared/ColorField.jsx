import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { isValidHex } from '@/lib/themeLivePreview';
import { getContrastRatio, isLowContrast } from '@/lib/colorContrast';

/**
 * ColorField.jsx
 *
 * Componente único de "swatch + input color nativo + campo hex + buffer de
 * digitação inválida" — extraído do bloco duplicado ~15x em
 * components/ThemeEditor.jsx (Fase 4, Tema Global 2.0, 2026-07-25).
 *
 * Contrato (preserva exatamente o comportamento original):
 *   - `value`  — hex atual do campo ('' quando `emptyLabel` estiver definido
 *                 e o campo aceitar "sem override"). Campos armazenados como
 *                 HSL (primary/secondary/accent/background/semantic*) NÃO
 *                 são passados diretamente — o CALLER converte com
 *                 hslStringToHex()/hexToHslString() (mesmo padrão do
 *                 ThemeEditor.jsx original).
 *   - `onCommit(hexMaiusculo)` — chamado SÓ quando o hex é válido (picker
 *                 nativo, preset, ou digitação que completou "#RRGGBB").
 *                 Nunca propaga hex parcial/inválido — mesma regra que
 *                 protegia contra persistir lixo enquanto o usuário digita.
 *
 * Buffer local: reflete cada tecla digitada (mesmo inválido/parcial) — só
 * resincroniza com `value` quando o valor REAL muda por fora (troca de
 * alvo, "Restaurar padrão", carregamento assíncrono) — nunca a cada
 * digitação, e é um no-op quando o buffer já bate com o valor recebido
 * (evita sobrescrever o que o usuário está digitando).
 *
 * Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-04):
 * `contrastAgainst` (opcional) — hex da cor com a qual este campo forma um
 * par visual (ex.: texto sobre fundo). Quando presente E válido E o valor
 * atual do campo também é um hex válido, mostra um AVISO abaixo do campo
 * se a razão de contraste WCAG ficar abaixo de 4.5:1 (AA, texto normal).
 * Puramente informativo — NUNCA bloqueia a digitação nem o `onCommit`
 * (ver `docs/design/UI_POLISH_CORRECTIONS_BACKLOG.md`, HDR-04: "aviso, não
 * bloqueio"). Omitido (padrão) → nenhum cálculo, nenhuma mudança visual —
 * 100% retrocompatível com todo chamador existente. `contrastAgainstLabel`
 * (opcional) nomeia o outro lado do par no texto do aviso (ex. "fundo").
 */
export default function ColorField({
  label,
  value,
  onCommit,
  placeholder,
  fallbackSwatch = '#FFFFFF',
  emptyLabel = null,
  disabled = false,
  className = '',
  contrastAgainst = null,
  contrastAgainstLabel = 'o fundo',
}) {
  const inputRef = useRef(null);
  const [buf, setBuf] = useState(value || '');

  useEffect(() => {
    setBuf(prev => (prev.toUpperCase() === (value || '').toUpperCase() ? prev : (value || '')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleType = (raw) => {
    let hex = raw.startsWith('#') ? raw : '#' + raw;
    hex = hex.slice(0, 7).toUpperCase();
    setBuf(hex);
    if (isValidHex(hex)) onCommit(hex);
  };
  const handleCommitDirect = (hex) => {
    const h = hex.toUpperCase();
    setBuf(h);
    onCommit(h);
  };

  const swatchColor = /^#[0-9A-Fa-f]{6}$/.test(buf) ? buf : fallbackSwatch;

  // HDR-04 — só calcula quando os 2 lados do par são hex válidos; hex
  // incompleto/em digitação ou `contrastAgainst` ausente (campo "Automático",
  // sem par definido) nunca gera aviso — `getContrastRatio` já devolve
  // `null` nesses casos e `isLowContrast` trata `null` como "sem aviso".
  const contraste = contrastAgainst ? getContrastRatio(buf, contrastAgainst) : null;
  const contrasteBaixo = contrastAgainst ? isLowContrast(buf, contrastAgainst) : false;

  return (
    <div className={className}>
      {label && <p className="text-xs font-medium text-muted-foreground mb-2">{label}</p>}
      <div className="flex items-center gap-3">
        <div className="relative">
          <div
            className="h-10 w-10 rounded-lg border-2 border-border cursor-pointer shadow-sm"
            style={{ background: swatchColor }}
            onClick={() => !disabled && inputRef.current?.click()}
          />
          <input
            ref={inputRef}
            type="color"
            value={swatchColor}
            onChange={e => handleCommitDirect(e.target.value)}
            disabled={disabled}
            aria-label={label || 'Cor'}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
        </div>
        <input
          type="text"
          value={buf}
          onChange={e => handleType(e.target.value)}
          maxLength={7}
          placeholder={placeholder}
          disabled={disabled}
          className="font-mono text-sm w-28 border border-border rounded-md px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary uppercase"
        />
      </div>
      {/* SDP-PO-013 rodada 20 (ajuste pós-homologação, print do PO em zoom
          100%): o texto de estado ("Automático"/"Transparente"/
          "Personalizado"...) ficava ESPREMIDO ao lado do campo hex dentro
          das colunas de grade das seções (~250px) — truncava para "Autom"/
          "Transp" ou quebrava em 3 linhas ("Igual ao normal"). Movido para
          BAIXO da linha swatch+hex: nunca disputa largura com o input, em
          nenhuma largura de tela/zoom. */}
      {emptyLabel && <p className="mt-1 text-xs text-muted-foreground">{buf ? 'Personalizado' : emptyLabel}</p>}
      {contrasteBaixo && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-warning" role="status">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Contraste baixo com {contrastAgainstLabel} ({contraste.toFixed(1)}:1 — recomendado 4.5:1)
        </p>
      )}
    </div>
  );
}
