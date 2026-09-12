# Component Library — Salutis Care OS

**DS v1.0.0 · GENERAL AVAILABILITY** — declarado em 2026-07-27.

Apta a ser consumida pelos módulos do ERP. Ver [DESIGN_SYSTEM_GA.md](../../../../docs/design-system/README.md) para garantias e limitações, MIGRATION_GUIDE_V1.md para o procedimento de migração e ROADMAP_COMPONENT_LIBRARY.md para as famílias restantes.

Fonte de verdade: pacote de design congelado (Fundação, Componentes, AppShell 1.0 Turno 4, Navegação/Dashboard Turno 3).
Decisões de engenharia: [ADR-DS-001](../../../../docs/design-system/adrs/ADR-DS-001-Component-Library-Tokens-v1.md) · [ADR-DS-002](../../../../docs/design-system/adrs/ADR-DS-002-Theme-Global-Como-Editor-de-Tokens.md).

## Como consumir

```js
import { Button, Field, Input } from '@/design-system';
```

Sempre pelo barrel público. Nunca por caminho interno.

### Dois barrels — **DS API Freeze v1**

| Barrel | O que sai | Estabilidade |
|---|---|---|
| `@/design-system` | componentes, vocabulário de domínio, unions públicas, leitura de tokens, manifesto | **congelado**: renomear ou remover é major, com ADR |
| `@/design-system/internal` | fábricas, ganchos de composição, máscaras, grafo de tokens, ponte com o Theme Global | **não é contrato**: muda sem ADR e sem aviso |

O critério de classificação foi uso externo real, não conveniência de implementação. Tela do ERP e aplicação de documentação **não importam do barrel interno** — CT-DS-03 falha se importarem.

Regerar o manifesto após mudar a superfície:

```bash
npm run ds:api --prefix apps/web
```

Em componente, cor/espaço/raio/motion vêm de classe Tailwind `ds-*` ou de `var(--ds-*)` — **nunca** de `tokens.js`. `tokens.js` existe só para consumidor em JavaScript puro que não resolve custom property (Recharts, canvas).

## Status das famílias

> Tabela sincronizada com `api.manifest.json` (13 famílias · 71 exports públicos · 18 internos) e com
> ROADMAP_COMPONENT_LIBRARY.md, que é a fonte
> de verdade para as fases futuras. Última sincronização: 2026-07-30.

| # | Família | Status | Especificação |
|---|---|---|---|
| 0 | **Tokens** (camadas 1, 2 e 3) | ✅ **aceita** | `TOKENS.md` · Fundação Cap. 2, 12–14 |
| 1 | **Botões** | ✅ **aceita** | [`Button.docs.md`](primitives/Button/Button.docs.md) · Cap. 3 |
| 2 | **Campos** | ✅ **aceita** (máscaras pendentes) | [`Field.docs.md`](primitives/Field/Field.docs.md) · Cap. 4 |
| 3 | **Badges** | ✅ **aceita** | [`Badge.docs.md`](primitives/Badge/Badge.docs.md) · Cap. 7 |
| 4 | **Cards** | ✅ **aceita** | [`Card.docs.md`](primitives/Card/Card.docs.md) · Cap. 5 |
| — | **Select** (extensão de Campos) | ✅ **aceita** · antecipada da Fase 10 | `Select.docs.md` (a escrever) · [ADR-DS-004](../../../../docs/design-system/adrs/ADR-DS-004-Familia-Select.md) |
| — | **Overlay** (infraestrutura interna — portal, posição, pilha, foco, rolagem) | ✅ **aceita** · sem componente de camada | [ADR-DS-005](../../../../docs/design-system/adrs/ADR-DS-005-Infraestrutura-de-Overlay.md) |
| — | **Dialog** | ✅ **aceita** | `Dialog.docs.md` (a escrever) · [ADR-DS-006](../../../../docs/design-system/adrs/ADR-DS-006-Familia-Dialog.md) |
| — | **DatePicker** | ✅ **aceita** | [`DatePicker.docs.md`](primitives/DatePicker/DatePicker.docs.md) · ADR_DS_008 |
| — | **Checkbox / Radio / Switch** (controles nativos) | ✅ **aceita** | [`Checkbox.docs.md`](primitives/Checkbox/Checkbox.docs.md) · ADR_DS_010 |
| — | **Empty · Skeleton · Alert** | ✅ **aceita** | [`Empty.docs.md`](primitives/Empty/Empty.docs.md) · [`Skeleton.docs.md`](primitives/Skeleton/Skeleton.docs.md) · [`Alert.docs.md`](primitives/Alert/Alert.docs.md) |
| 6 | Tabela | ⬜ não iniciada — preparação em `TABLE_PREPARATION.md` | `API_REFERENCE.md` §5 · Cap. 6 |
| 7 | Feedback (Toast, Banner, ConfirmDialog, EmptyState, Spinner, ProgressBar) | ⬜ não iniciada | `API_REFERENCE.md` §6 · Cap. 8 |
| 8 | Navegação (Breadcrumb, Tabs, Dropdown, ContextMenu, Accordion, SidebarNav) | ⬜ não iniciada | `API_REFERENCE.md` §7 · Cap. 9 |
| 9 | Overlay — camadas (Modal, Drawer, Popover, Tooltip, HoverCard) | ⬜ não iniciada | `API_REFERENCE.md` §8 |
| 10 | Data Entry Avançado (Autocomplete, TimePicker, máscaras) | ⬜ não iniciada | `API_REFERENCE.md` §9 · Cap. 4 |

**Nota de numeração:** as fases 6–10 acima seguem a numeração atual do
`ROADMAP_COMPONENT_LIBRARY.md` (2026-07-27), que é posterior e substitui a
numeração 5–9 usada neste README antes da Fase 6.0/7/8/9. `AppShell`,
`SidebarBrand` e `HeaderBar` (chrome) não são família de biblioteca — migram
em fase transversal própria, depois da Fase 8 (Navegação).

Uma família só começa quando a anterior atende os sete critérios de aceite.

## Regras invioláveis

1. **Zero valor cru.** Só `var(--ds-*)` ou classe `ds-*`. Verificado por `__contracts__/ct-ds-01-zero-valor-cru.test.js`.
2. **Componente não cria token.** Falta valor → sobe para revisão de fundação (Cap. 15) e vira ADR (D21).
3. **Sem margem externa.** Espaçamento é do container.
4. **Acessibilidade é aceite, não melhoria.**
5. **Tema Global.** Todo valor resolve em runtime por custom property.
6. **White-label.** Único token de entrada: `--ds-brand-primary`, e só no modo derivado (opt-in).
7. **Sem dependência nova** sem aprovação.

## Dois modos de operação

| Modo | Ativação | Comportamento |
|---|---|---|
| **Institucional** (padrão) | nenhuma | Identidade congelada. Valores literais. É o modo do Salutis Care OS. |
| **White-label** (opt-in) | `data-ds-tenant="derived"` no elemento raiz | `--ds-brand-primary` vira a origem da escala; paradas e gradientes derivam por `color-mix()`. Nunca usado pelo produto padrão. |

Nenhum componente pode depender implicitamente do modo derivado.

## Três camadas de token (D23)

```
Camada 1 · Primitivos --ds-color-teal-700, --ds-space-4 tokens.css
Camada 2 · Semânticos --ds-semantic-*, --ds-text-color-* tokens.css
Camada 3 · Componente --ds-button-primary-bg components.css
```

Componente lê **só** da camada 3. É o que permite ao Theme Global repintar um componente sem repintar link, foco e gráfico junto. A camada 3 nunca carrega valor literal — sempre referencia a camada 1 ou 2.

## Testes

```bash
npm run test:ds --prefix apps/web
```

```bash
npm run test:ds:browser --prefix apps/web
```

| Arquivo | Cobre |
|---|---|
| `tokens/tokens.parity.test.js` | paridade CSS ↔ JS das camadas 1 e 2 |
| `tokens/tokens.contract.test.js` | inventário congelado, D1, D2, D6, D7, D21 |
| `tokens/components.contract.test.js` | camada 3: paridade, regra de composição, ponte (D23, D26, D27) |
| `__contracts__/ct-ds-01-zero-valor-cru.test.js` | zero hex/px/ms/rgba/classe arbitrária fora dos arquivos de token |
| `__contracts__/ct-ds-02-uma-classe-por-propriedade.test.js` | uma única classe por propriedade CSS em cada namespace de variante |
| `__contracts__/ct-ds-03-api-publica.test.js` | manifesto × barrel público × barrel interno × `.d.ts`; fronteira público/interno; vocabulário tone × state × signal |
| `primitives/Button/Button.test.jsx` | matriz da família, axe, D11, snapshot da matriz visual |
| `primitives/Button/__browser__/button.spec.ts` | **valor pintado** em navegador real: tokens, estados, Tema Global nas duas camadas, reduced-motion |
| `primitives/Field/Field.test.jsx` | matriz da família, axe, D11, validação no blur, registro de máscaras, snapshot |
| `primitives/Field/__browser__/field.spec.ts` | valor pintado, halo de foco de 3px, hover, Tema Global |
| `primitives/Badge/Badge.test.jsx` | quatro formas, vocabulário fechado, contraste WCAG, axe, snapshot |
| `primitives/Badge/__browser__/badge.spec.ts` | par fundo/tinta pintado, geometria das quatro formas, Tema Global em duas camadas |
| `primitives/Card/Card.test.jsx` | regras duras, KPI, sparkline, empty, skeleton, axe, snapshot |
| `primitives/Card/__browser__/card.spec.ts` | superfície sem sombra, cabeçalho 36, inset 16, filete 3px, pulso do skeleton |

A suíte de navegador exige o CSS de produção — rode `npm run build` antes.
