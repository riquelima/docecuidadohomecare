# Design Doc — Checkbox (Família 11)

**Status:** Construído · 2026-07-29
**Fase:** Data Entry Avançado (construção) — terceira das cinco peças
(DatePicker ✅, CurrencyInput ✅, **Checkbox**, Radio, Switch)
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
- `__visual__/Checkbox.matrix.jsx` — desmarcado/marcado/indeterminado,
 desabilitado (marcado e desmarcado), com rótulo pareado;
- `Checkbox.test.jsx` — 14 testes: input nativo real, teclado (Espaço),
 clique, disabled bloqueia interação, `id`/`name` propagam,
 `indeterminate` (seta a propriedade DOM, volta a `false` quando `checked`
 vira boolean), `classesDaCaixa` unitário, acessibilidade (jest-axe),
 ausência de literal no DOM da matriz, caixa visual não duplica semântica;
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

## 6. Testes adicionados

Ver seção 3. `Checkbox.test.jsx` (14 testes) + atualização de
`ct-ds-03-api-publica.test.js` (Família 11 no manifesto, contagem de
exports 67 → 68) + `components.contract.test.js` (bloco de camada 3 para
Checkbox: 7 tokens, dois literais autorizados, cadeias de dependência de
cor).

## 7. Validação

- **ESLint:** `npm run lint` (projeto inteiro) — 0 erros;
- **Vitest (suíte design-system):** todos os arquivos passando, incluindo
 os 14 novos testes de `Checkbox.test.jsx`;
- **Vitest (monorepo completo):** mesma baseline conhecida (2 falhas
 históricas + 4 artefato do sandbox), zero regressão;
- **Build:** sucesso;
- **Playwright (suíte de navegador do DS):** mesma pendência real já
 registrada nos Design Docs de `DatePicker`/`CurrencyInput` — este sandbox
 segue sem saída de rede para `fonts.googleapis.com`. `Checkbox` não tem
 `__browser__` spec própria — mesmo status de
 `Empty`/`Skeleton`/`Alert`/`DatePicker`/`CurrencyInput`.

## 8. Pendências

- Migração dos 10 arquivos legados — adiada para a fase consolidada já
 combinada;
- Confirmar a suíte Playwright do Design System em ambiente com rede
 íntegra (pendência compartilhada, não específica desta peça);
- `Radio` e `Switch` (próximas peças) enfrentam a mesma pergunta
 Radix-vs-nativo que este ADR respondeu para `Checkbox` — cada um decide
 no seu próprio Design Doc, aplicando o mesmo raciocínio-padrão.
