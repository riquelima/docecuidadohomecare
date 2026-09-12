/**
 * components/smart-header/SmartHeaderPersonalizationSection.jsx
 *
 * Seção "Personalização" do SmartHeaderSettingsModal (Fase 5, Etapa 5).
 * Cada campo aqui é lido por `lib/smartHeader/PersonalizationRegistry.js`
 * (`resolverEstiloPainel`, puro) dentro de `SmartHeader.jsx` — nenhuma
 * opção fica só na tela sem produzir efeito visual real.
 *
 * Fase 5.2, Etapa 1 ("Descrição das configurações"): descrição curta abaixo
 * de cada campo.
 * Fase 5.2, Etapa 4 ("Cor das letras"): 2 controles novos — "Ícones dos
 * Widgets" e "Separadores" — cada um com o modelo Automático/Tema/
 * Personalizado pedido (ver `PersonalizationRegistry.resolverCorElemento`
 * e o comentário de decisão no topo daquele arquivo sobre a consolidação
 * de "ícones"/"widgets" num único controle).
 *
 * HOTFIX (2026-07-20) — "Cores personalizadas" + "Color Picker": o campo
 * hex de `CampoCor` agora normaliza o que o usuário digita
 * (`normalizarHexDigitado`, `PersonalizationRegistry.js` — a causa raiz do
 * bug relatado está documentada lá) e ganhou um `<input type="color">`
 * nativo ao lado, sincronizado nos dois sentidos: mudar o prisma atualiza
 * o hex, digitar um hex válido (6 dígitos) atualiza o prisma. Os dois só
 * aparecem quando o modo é "Personalizado" — nos demais modos, ocultos.
 *
 * HOTFIX "Cores Semânticas dos Ícones dos Widgets" (2026-07-20): `CampoCor`
 * ganhou um prop `dicionario` opcional (default: LABELS.colorMode) para o
 * rótulo do primeiro modo poder mudar SÓ no controle de ícones —
 * "Semântica (Padrão)" em vez de "Automático" — sem afetar o controle de
 * Separadores, que continua "Automático" (não tem cor por-item, então
 * "Semântica" não faz sentido lá). Nada mais mudou neste arquivo — mesmo
 * comportamento, mesmos 2 controles, mesma condição de exibir o hex.
 *
 * WAVE 4.5 (2026-07-28) — `Select` migrado de `@/components/ui/select`
 * para `@/design-system`. Ver o comentário equivalente em
 * `SmartHeaderBehaviorSection.jsx` e `ERP_MIGRATION_HANDOFF.md §6.3`: a
 * causa da reversão anterior era o `Dialog` legado ao redor
 * (`SmartHeaderSettingsModal.jsx`), não este componente.
 *
 * Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-08):
 * `Input` (o campo hex de `CampoCor`) migrado de `@/components/ui/input`
 * para `@/design-system`. Mesmo `Dialog` legado do parágrafo acima — já
 * comprovado inofensivo pela migração do `Select` — então sem risco novo
 * aqui. Comportamento preservado: valor, `onChange` (normalização de hex
 * já feita por `normalizarHexDigitado`, inalterada), `placeholder`,
 * `maxLength={7}`, `aria-label`. Único ajuste visual, deliberado: a altura/
 * tipografia passam a vir do tamanho `md` do DS (32px · 13px — o próprio
 * DS documenta esse tamanho como "idêntico ao comportamento anterior" do
 * campo em toda a base, `Field.classes.js`), em vez da classe local
 * `h-8 text-xs`; a fonte mono (`font-mono`, para os dígitos do hex
 * ficarem alinhados) é preservada via a prop oficial `numeric` do DS
 * Input, que aplica `font-ds-mono tabular-nums` sem alterar o alinhamento
 * (continua à esquerda — `numeric` só força direita quando combinada com
 * `type="number"` ou máscara `currency`, nenhum dos dois é o caso aqui;
 * ver `alinhamentoDe()` em `design-system/primitives/Field/masks.js`).
 */
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input, Select } from '@/design-system';
import {
  THEME_OPTIONS, BACKGROUND_OPTIONS, TEXT_COLOR_OPTIONS, BORDER_OPTIONS, SHADOW_OPTIONS, COLOR_MODE_OPTIONS,
  normalizarHexDigitado,
} from '@/lib/smartHeader/PersonalizationRegistry';

const LABELS = {
  theme:      { automatico: 'Automático', claro: 'Claro', escuro: 'Escuro', sistema: 'Herdar Sistema' },
  background: { heranca: 'Herdar tema', primaria: 'Primária', secundaria: 'Secundária', destaque: 'Destaque', transparente: 'Transparente' },
  textColor:  { automatico: 'Automático', claro: 'Claro', escuro: 'Escuro' },
  border:     { nenhuma: 'Sem borda', suave: 'Borda suave', completa: 'Borda completa', arredondado: 'Arredondado' },
  shadow:     { nenhuma: 'Nenhuma', leve: 'Leve', media: 'Média', forte: 'Forte' },
  colorMode:  { automatico: 'Automático', tema: 'Tema', personalizado: 'Personalizado' },
  // Hotfix "Cores Semânticas dos Ícones dos Widgets" — só para o controle
  // "Ícones dos Widgets" (ver SmartHeaderPersonalizationSection abaixo).
  iconColorMode: { automatico: 'Semântica (Padrão)', tema: 'Herdar tema', personalizado: 'Personalizada' },
};

const DESCRICOES = {
  theme:      'Aplica o esquema claro/escuro do painel do Smart Header, independente do resto do sistema.',
  background: 'Cor de fundo do painel do Smart Header.',
  textColor:  'Cor do texto principal dos widgets.',
  border:     'Contorno visual do painel do Smart Header.',
  shadow:     'Profundidade/destaque do painel em relação ao Header.',
};

const HEX_PLACEHOLDER = '#0F172A';

function Campo({ id, label, descricao, valor, opcoes, dicionario, onChange }) {
  const descId = `${id}-desc`;
  return (
    <div>
      <Label htmlFor={id} className="text-xs text-muted-foreground">{label}</Label>
      {descricao && <p id={descId} className="text-[11px] text-muted-foreground/70 leading-tight mt-0.5 mb-1">{descricao}</p>}
      <Select value={valor} onChange={onChange} id={id} className="mt-1" aria-describedby={descricao ? descId : undefined}>
          {opcoes.map((op) => <Select.Option key={op} value={op}>{dicionario[op] ?? op}</Select.Option>)}
      </Select>
    </div>
  );
}

const HEX_COMPLETO_VALIDO = /^#[0-9A-Fa-f]{6}$/;

/** Etapa 4 — Automático/Tema/Personalizado + campo hex condicional.
 *  HOTFIX (2026-07-20) — hex normalizado a cada tecla (nunca mais fica
 *  "preso" num valor sem "#" ou com caractere inválido, ver
 *  `normalizarHexDigitado`) + Color Picker nativo sincronizado nos dois
 *  sentidos: mudar o prisma atualiza o hex (o navegador só emite hex
 *  completo/válido); digitar um hex de 6 dígitos válido atualiza o prisma
 *  (hex incompleto/3-dígitos mantém o prisma no último valor válido —
 *  `<input type="color">` não aceita formato parcial nem forma curta). */
function CampoCor({ id, label, descricao, modo, hex, onChangeModo, onChangeHex, dicionario = LABELS.colorMode }) {
  const descId = `${id}-desc`;
  const corParaPicker = HEX_COMPLETO_VALIDO.test(hex || '') ? hex : HEX_PLACEHOLDER;

  return (
    <div>
      <Label htmlFor={id} className="text-xs text-muted-foreground">{label}</Label>
      {descricao && <p id={descId} className="text-[11px] text-muted-foreground/70 leading-tight mt-0.5 mb-1">{descricao}</p>}
      <Select value={modo ?? 'automatico'} onChange={onChangeModo} id={id} className="mt-1" aria-describedby={descricao ? descId : undefined}>
          {COLOR_MODE_OPTIONS.map((op) => <Select.Option key={op} value={op}>{dicionario[op] ?? LABELS.colorMode[op]}</Select.Option>)}
      </Select>
      {modo === 'personalizado' && (
        <div className="mt-1.5 flex items-center gap-1.5">
          <input
            type="color"
            value={corParaPicker}
            onChange={(e) => onChangeHex(e.target.value)}
            aria-label={`Selecionar cor (seletor visual) para ${label}`}
            className="h-8 w-8 shrink-0 rounded border border-input p-0.5 cursor-pointer bg-transparent"
          />
          <Input
            type="text"
            value={hex ?? ''}
            onChange={(e) => onChangeHex(normalizarHexDigitado(e.target.value))}
            placeholder={HEX_PLACEHOLDER}
            maxLength={7}
            aria-label={`Cor personalizada (hex) para ${label}`}
            numeric
          />
        </div>
      )}
    </div>
  );
}

const SmartHeaderPersonalizationSection = ({
  theme, background, textColor, border, shadow,
  iconColorMode, iconColorHex, separatorColorMode, separatorColorHex,
  onChange,
}) => {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Campo id="sh-theme" label="Tema" descricao={DESCRICOES.theme} valor={theme} opcoes={THEME_OPTIONS} dicionario={LABELS.theme}
        onChange={(v) => onChange('theme', v)} />
      <Campo id="sh-background" label="Cor do Painel" descricao={DESCRICOES.background} valor={background} opcoes={BACKGROUND_OPTIONS} dicionario={LABELS.background}
        onChange={(v) => onChange('background', v)} />
      <Campo id="sh-textcolor" label="Texto Principal" descricao={DESCRICOES.textColor} valor={textColor} opcoes={TEXT_COLOR_OPTIONS} dicionario={LABELS.textColor}
        onChange={(v) => onChange('textColor', v)} />
      <Campo id="sh-border" label="Bordas" descricao={DESCRICOES.border} valor={border} opcoes={BORDER_OPTIONS} dicionario={LABELS.border}
        onChange={(v) => onChange('border', v)} />
      <Campo id="sh-shadow" label="Sombras" descricao={DESCRICOES.shadow} valor={shadow} opcoes={SHADOW_OPTIONS} dicionario={LABELS.shadow}
        onChange={(v) => onChange('shadow', v)} />

      <CampoCor
        id="sh-icon-color" label="Ícones dos Widgets"
        descricao="Cada tipo de informação usa sua cor padrão (ex.: Recebimentos em verde, Pagamentos em vermelho)."
        modo={iconColorMode} hex={iconColorHex}
        onChangeModo={(v) => onChange('iconColorMode', v)}
        onChangeHex={(v) => onChange('iconColorHex', v)}
        dicionario={LABELS.iconColorMode}
      />
      <CampoCor
        id="sh-separator-color" label="Separadores"
        descricao='Cor dos separadores ("•"/"·") — só visível nos modos Bloomberg e Marquee.'
        modo={separatorColorMode} hex={separatorColorHex}
        onChangeModo={(v) => onChange('separatorColorMode', v)}
        onChangeHex={(v) => onChange('separatorColorHex', v)}
      />
    </div>
  );
};

export default SmartHeaderPersonalizationSection;
