# Proposta — DS API Freeze v1

**Data:** 2026-07-26 · **Status: proposta, aguardando decisão** · Solicitada pelo PO antes da Fase 5
**Escopo:** superfície pública da Component Library como base estável para a migração do ERP

---

## 1. O que se congela

**A API pública** — o que um módulo do ERP consegue enxergar e escrever:

| Dimensão | Exemplo |
|---|---|
| **Nomes de componente** | `Button`, `IconButton`, `Field`, `Input`, `StatusBadge`, `KpiCard`… |
| **Nomes de prop** | `variant`, `size`, `loading`, `loadingLabel`, `disabledReason`, `tone`, `signal` |
| **Valores de union** | `'primary' \| 'secondary' \| 'outline' \| 'ghost' \| 'danger' \| 'success'` |
| **Estados** | os sete do campo, os cinco tons do badge |
| **Eventos** | `onClick`, `onChange`, `onBlur`, `onRemove`, `onValidationChange` |
| **Ponto de importação** | tudo por `@/design-system` — nunca por caminho interno |

**Não se congela:** implementação, marcação interna, nomes de classe, valores de token. Esses continuam livres — é o que permite corrigir um bug de composição sem quebrar ninguém.

---

## 2. Estado atual da superfície

**41 exports** no barrel, cobrindo quatro famílias:

| Família | Componentes | Vocabulário exportado |
|---|---|---|
| 1 · Botões | `Button`, `IconButton` | — |
| 2 · Campos | `Field`, `Input`, `Textarea`, `PasswordInput`, `SearchInput`, `NumberInput`, `EmailInput`, `UrlInput`, `TelInput`, `criarPreset`, `useFieldContext`, `registrarMascara` | `MASCARAS_PREVISTAS`, `PRESETS_PENDENTES` |
| 3 · Badges | `Badge`, `StatusBadge`, `Chip`, `Counter`, `StatusDot` | `BADGE_VOCABULARY`, `PRIORIDADE_TONS`, `DOMINIOS`, `tomDoEstado` |
| 4 · Cards | `Card` (+ `Header`/`Body`/`Footer`), `KpiCard`, `StatisticCard`, `SummaryCard`, `InfoCard`, `WarningCard`, `EmptyCard`, `CardSkeleton`, `Sparkline` | — |
| Tokens | `DS_TOKENS`, `DS_COMPONENT_TOKENS`, `resolveDsToken`, `DS_THEME_BRIDGE`, `bridgeThemeField`… | `DS_TONES`, `DS_FIELD_VARIANTS`, `DS_FIELD_STATES`, `DS_BADGE_FORMS` |

---

## 3. Política de evolução — aditiva por padrão

| Mudança | Classificação | Precisa de |
|---|---|---|
| Componente novo · prop **opcional** nova · valor novo numa union | **Minor** | especificação aprovada (Cap. 15) |
| Correção de implementação, classe, token ou marcação interna | **Patch** | segue direto |
| Renomear componente/prop · remover prop · tornar prop obrigatória · remover valor de union · mudar default | **Major** | **ADR + plano de migração** |

**Depreciação (Cap. 15):** nada sai sem substituto nomeado. Prop depreciada ganha aviso em desenvolvimento, sobrevive uma versão minor e sai na próxima major.

---

## 4. Como o congelamento é verificado

Proponho `__contracts__/ct-ds-03-api-publica.test.js` + um **manifesto** — o artefato que de fato congela:

```
design-system/api.manifest.js
 Button: { props: ['variant','size','iconStart',…],
 unions: { variant: [...], size: [...] },
 events: ['onClick'] }
 Input: { … }
```

O contrato compara o manifesto com **três fontes ao mesmo tempo**:

1. os exports reais do barrel — nenhum export a mais nem a menos;
2. as props declaradas nos `.d.ts` — nenhuma prop fora do manifesto;
3. as props que os componentes realmente desestruturam — nenhuma prop implementada sem declarar.

Mudança não declarada quebra o build. Mudança intencional é uma linha no manifesto — e a linha aparece no diff da revisão, que é exatamente onde ela deve ser discutida.

Custo estimado: um dia. É o mesmo mecanismo do `tokens.contract.test.js`, que já provou funcionar quatro vezes.

---

## 5. Riscos — o que pode querer mudar depois

Congelar antes das famílias 5–9 tem um risco concreto: descobrir que uma prop precisava ser diferente. Revisei as cinco famílias restantes contra a API atual e encontrei **um** caso real e três falsos alarmes.

### 5.1 Risco real — `Input` não tem `size`

A **Toolbar** (Cap. 9) tem 36px e filtros compactos de 28. A **Table** (Cap. 6) tem toolbar com campo de busca. O `Input` de hoje é fixo em 32 (`--ds-field-height`).

Quando a família Tabela chegar, ou se acrescenta `size="compact"` — **aditivo, sem quebra** — ou se improvisa `className`, que é pior. Como o `Button` já tem `size` com o mesmo vocabulário (`compact`/`default`/`touch`), a assimetria também é um custo de aprendizado.

**Recomendação: acrescentar `size?: 'compact' | 'default' | 'touch'` ao `Input` e ao `Textarea` ANTES do congelamento.** É meia hora de trabalho agora e evita uma minor logo na primeira semana da Tabela.

### 5.2 Falsos alarmes — verificados, não presumidos

| Preocupação | Verificação |
|---|---|
| `Table.BulkBar` precisa de botão destrutivo com borda `#FECDD3` | é token, não prop. `Button variant="secondary"` + token de bulk bar resolve |
| `Widget` do Dashboard é "casca com cabeçalho e ação única" | é `Card` + `Card.Header`. Alias, não componente novo |
| `SidebarNav` precisa de contador âmbar | `Counter tone="attention"` já existe |
| Máscaras e `Select`/`Autocomplete` | puramente aditivos: preset novo, componente novo |

### 5.3 Duas assimetrias que valem decidir agora

1. **`Button` usa `loading` + `loadingLabel`; `Input` também.** Consistente. ✔
2. **`Button` chama de `disabled` + `disabledReason`; `Field` chama de `disabled` + `disabledReason`.** Consistente. ✔
3. **`Badge` usa `tone`; `Input` usa `state`; `KpiCard` usa `signal`.** São três conceitos diferentes (papel semântico, situação do controle, alerta sobre o dado) e os nomes distintos são corretos — mas vale registrar a distinção na documentação para que a família Feedback não invente um quarto nome para a mesma ideia.

---

## 6. O que fica FORA do freeze v1

- famílias 5 a 9 (Tabela, Feedback, Navegação, Formulários, Dashboard) — congelam em **v2**, ao fim da biblioteca;
- as máscaras e os presets pendentes (P1);
- `Select` e `Autocomplete` (P2);
- tudo que é token — governado por D21/D25, não por esta política.

---

## 7. Recomendação

1. **Acrescentar `size` a `Input` e `Textarea`** (§5.1) — antes de congelar.
2. **Criar o manifesto e o contrato `CT-DS-03`** — um dia de trabalho.
3. **Congelar como DS API v1.0**, cobrindo as quatro famílias entregues.
4. **Só então iniciar a migração do ERP**, que passa a ter garantia de que nenhum rename a atinge sem ADR.
5. Famílias 5–9 nascem já sob a política, e o freeze v2 é só a ampliação do manifesto.

**Sequência sugerida:** freeze v1 → Fase 5 (Tabela) → … → Fase 9 → freeze v2 → migração do ERP por módulo.

**Alternativa, se a migração for urgente:** congelar v1 agora e migrar apenas telas que usem Botões, Campos, Badges e Cards — que é a maior parte de qualquer formulário. Tabela é a mais exposta e a que mais se beneficia de esperar.
