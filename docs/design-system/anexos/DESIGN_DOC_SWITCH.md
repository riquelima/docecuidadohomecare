# Design Doc — Switch (Família 13)

**Status:** Construído · 2026-07-29
**Decisão de arquitetura:** [ADR-DS-010](../adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md)
(reaplicada pela segunda vez — não uma nova ADR, ver seção 2)

## 1. Problema

O legado (`components/ui/switch.jsx`) envolve `@radix-ui/react-switch` para
alternar um valor booleano imediato. Usado em **2 arquivos reais** (medido:
`grep -rl "<Switch" apps/web/src --include="*.jsx"`, excluindo
`design-system/` e o próprio wrapper legado): `CenarioDetalheSection.jsx`,
`SmartHeaderSettingsModal.jsx`. Ambos sempre controlados (`checked` +
`onCheckedChange`), sem `disabled` nem `className` em uso real. Diferente do
`Radio`, **não há achado de inconsistência de API** aqui — os 2 call sites
já usam a prop correta.

## 2. Decisão de arquitetura — nativo, não Radix (mesma ADR do Checkbox/Radio)

Ver [ADR-DS-010](../adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md), agora com uma
seção "Aplicação subsequente" cobrindo `Radio` e `Switch`. Não existe
`<input type="switch">` no HTML — o padrão de acessibilidade recomendado
(WAI-ARIA) é `<input type="checkbox" role="switch">`: continua sendo um
checkbox nativo de verdade (Espaço alterna, Tab foca, participa de
`<form>`/`FormData`), só o `role` muda o que o leitor de tela anuncia
("ligado"/"desligado" em vez de "marcado"/"não marcado"). Zero JavaScript
adicional além do que `Checkbox` já usa — nenhuma pergunta estrutural nova,
por isso nenhuma ADR nova.

## 3. O que foi construído

- `Switch.jsx` — `<input type="checkbox" role="switch">` real (interativo,
 cobre 100% do invólucro) + uma trilha visual decorativa (`aria-hidden`)
 com um polegar dentro, pintados pelos tokens;
- `Switch.classes.js` — `classesDoTrilho({ marcado, desabilitado })` e
 `classesDoPolegar({ marcado })`, mesma precedência que `classesDaCaixa`
 (Checkbox) e `classesDoCirculo` (Radio) já usam, separadas porque a
 trilha e o polegar são dois elementos visuais distintos (a caixa do
 Checkbox e o círculo do Radio são um elemento só);
- `Switch.types.d.ts`, `index.js`, `Switch.docs.md`;
- 5 tokens novos de camada 3 (`--ds-switch-*`) — nenhum tom novo (os três
 tokens de cor apontam para `--ds-border-control`, `--ds-brand-primary`,
 `--ds-surface-default`, já existentes), dois literais de geometria
 medidos do legado (`--ds-switch-track-width: 2.25rem`,
 `--ds-switch-track-height: 1.25rem`, medidos do `h-5 w-9` já em produção).
 O polegar não soma token: reaproveita `--ds-checkbox-size` (1rem) direto,
 porque os dois medem exatamente 16px no legado.

## 4. `checked`/`onCheckedChange` — API preservada 1:1

Decisão deliberada de compatibilidade, mesma lógica de `CurrencyInput`
(ADR-DS-009), `Checkbox` e `Radio`: a API pública preserva `checked` +
`onCheckedChange(checked: boolean)`, o vocabulário que os 2 arquivos reais
já usam corretamente. Migração futura troca só o import.

## 5. Reaproveitamento de token — três cores, zero tom novo

`--ds-switch-track-bg` reaproveita a mesma borda de controle que o
`Checkbox` já usa (`--ds-border-control`) — só que aqui como PREENCHIMENTO
da trilha, não como traço. `--ds-switch-track-checked-bg` reaproveita a
marca (`--ds-brand-primary`), mesma cor de "ligado"/"marcado" em toda a
biblioteca. `--ds-switch-thumb-bg` reaproveita a superfície branca padrão
(`--ds-surface-default`) que `Card`/`Dialog`/`Alert`/`Select` já usam —
mesmo círculo branco elevado, papel visual idêntico ao de um cartão
flutuando sobre a trilha. O polegar não introduz nenhuma geometria nova:
mede 16px, o mesmo que a caixa do `Checkbox`, então reaproveita
`--ds-checkbox-size` direto em vez de duplicar o valor sob um nome novo —
mesma disciplina que `Radio` já aplicou reaproveitando a cor do `Checkbox`.

## 6. Pendências

- Migração dos 2 arquivos que ainda usam `components/ui/switch.jsx`.

`Switch` é a última das cinco peças de Data Entry avançado (`DatePicker`,
`CurrencyInput`, `Checkbox`, `Radio`, `Switch`): com ela, nenhuma pergunta
Radix-vs-nativo continua aberta nesse conjunto.
