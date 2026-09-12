# Design Doc — Checkbox (Família 11)

**Status:** Construído · 2026-07-29
**Decisão de arquitetura:** [ADR-DS-010](../adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md)

## 1. Problema

O legado (`components/ui/checkbox.jsx`) envolve `@radix-ui/react-checkbox`
para alternar um valor booleano. Usado em **10 arquivos reais** (medido:
`grep -rl "<Checkbox" apps/web/src --include="*.jsx"`, excluindo
`design-system/`), sempre controlado (`checked` + `onCheckedChange`), sem
nenhum uso de `defaultChecked` ou `indeterminate`. `id` aparece em cerca de
metade dos usos (pareado com `<Label htmlFor>`); os demais envolvem o
`Checkbox` diretamente dentro de um `<label>`. `disabled` e `className`
aparecem em poucos usos (alinhamento vertical com rótulo multi-linha).

## 2. Decisão de arquitetura — nativo, não Radix

Ver [ADR-DS-010](../adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md) para o
raciocínio completo. Resumo: `<input type="checkbox">` nativo já resolve
teclado, foco, semântica de formulário e leitor de tela de graça — nenhuma
das famílias construídas até aqui (`Select`, `Dialog`, `DatePicker`)
envolve um primitivo do Radix, e `Checkbox` segue o mesmo padrão de
implementação própria. `@radix-ui/react-checkbox` continua no projeto,
usada pelo componente legado até a migração futura — este ADR não remove
nada, só decide não usá-la na construção nova.

## 3. O que foi construído

- `Checkbox.jsx` — `<input type="checkbox">` real (interativo, cobre 100%
 do invólucro) + uma caixa visual decorativa (`aria-hidden`) por cima,
 pintada pelos tokens;
- `Checkbox.classes.js` — `classesDaCaixa({ marcada, desabilitada })`,
 mesma precedência que `classesDoDia` (DatePicker) já usa: uma única
 classe resolvida por estado;
- `Checkbox.types.d.ts`, `index.js`, `Checkbox.docs.md`;
- 7 tokens novos de camada 3 (`--ds-checkbox-*`) — nenhum tom novo (os
 quatro tokens de cor apontam para `--ds-border-control`,
 `--ds-brand-primary`, `--ds-text-color-inverse`, já existentes), dois
 literais de geometria medidos do legado (`--ds-checkbox-size: 1rem`,
 medido do `h-4 w-4` já em produção; `--ds-checkbox-icon-size: 0.625rem`,
 medido para o ícone caber com folga).

## 4. `checked`/`onCheckedChange` — API preservada 1:1, implementação trocada

Decisão deliberada de compatibilidade, mesma lógica do `CurrencyInput`
(ADR-DS-009): mesmo o componente sendo um `<input>` nativo por baixo — o
que pela convenção geral da biblioteca sugeriria `onChange(evento)` — a API
pública preserva `checked` + `onCheckedChange(checked: boolean)`, o
vocabulário que os 10 arquivos reais já usam. Migração futura troca só o
import.

## 5. `indeterminate` — suportado, sem uso real medido

Nenhum dos 10 arquivos reais usa hoje. Incluído porque é nativo e de custo
zero (`elemento.indeterminate = checked === 'indeterminate'`, um `useEffect`
de uma linha) — diferente de construir algo especulativo, é aproveitar uma
capacidade que o HTML já dá de graça.

## 6. Pendências

- Migração dos 10 arquivos que ainda usam `components/ui/checkbox.jsx`;
- `Radio` e `Switch` enfrentam a mesma pergunta Radix-vs-nativo que a
 ADR-DS-010 respondeu para `Checkbox`, e a respondem da mesma forma.
