# Design System — General Availability

---

**Salutis Care OS · DS v1.0.0**
**Declarado GA em 2026-07-27**

---

## Declaração

O Design System do Salutis Care OS está **oficialmente em General Availability**.

A Component Library está apta a ser consumida pelos módulos do ERP, com a superfície pública congelada.

Esta declaração cobre a **fundação** e as **quatro primeiras famílias**. As cinco restantes entram sob a mesma política, sem quebrar o que já está congelado.

---

## 1. Escopo coberto

### Fundação

| Camada | Tokens | Papel |
|---|---|---|
| 1 · Primitivos | 155 | paleta bruta: cor, espaço, raio, sombra, tipografia, motion, z-index |
| 2 · Semânticos | (subconjunto da 1) | papel no produto: `positive`, `attention`, `critical`, `info`, `neutral` |
| 3 · Componente | 139 | slot editável pelo Theme Global |

**Dois modos oficiais:** Institucional (identidade congelada, valores literais) e White-label (`data-ds-tenant="derived"`, escala derivada de `--ds-brand-primary`).

### Famílias

| # | Família | Componentes | Estado |
|---|---|---|---|
| 1 | Botões | `Button` `IconButton` | ✅ GA |
| 2 | Campos | `Field` `Input` `Textarea` + 6 presets | ✅ GA |
| 3 | Badges | `Badge` `StatusBadge` `Tag` `Chip` `Counter` `StatusDot` | ✅ GA |
| 4 | Cards | `Card` (+3) `KpiCard` `StatisticCard` `SummaryCard` `InfoCard` `WarningCard` `EmptyCard` `CardSkeleton` `Sparkline` | ✅ GA |
| 5 | Select | `Select` `Select.Option` `Select.Group` | ✅ GA |

**32 componentes.** Nenhuma outra família está implementada; as que faltam estão na §3.

A família Select ([ADR-DS-004](adrs/ADR-DS-004-Familia-Select.md))
é uma **extensão da família Campos**: o controle não tem casca própria — reusa
`INVOLUCRO_BASE`, `classesDoCampo` e `resolverEstado`. Só o painel de opções é
novo, e é a única coisa com tokens próprios.

`Tag` é a quinta forma da família Badges (ADR-DS-003 · E-03) — a única que **classifica** em vez de qualificar, com escala de cor
categórica própria e independente dos cinco papéis semânticos.

### Integração

- **Theme Global**: 41 destinos da camada 3 alcançáveis pelo editor, por 21 campos já existentes. Nenhum campo novo foi criado. A escala categórica fica **deliberadamente fora** desse alcance — ver ADR-DS-003 · D38.
- **Documentação**: aplicação isolada (`apps/design-docs`), 11 páginas, consumindo apenas a API pública.

---

## 2. Garantias

As regras estruturais que a biblioteca sustenta — e que qualquer mudança de
superfície precisa continuar respeitando.

| # | Garantia |
|---|---|
| G1 | **Zero valor visual cru.** Nenhum hex, px, ms, cubic-bezier, rgba ou classe arbitrária fora dos arquivos de token |
| G2 | **Uma classe por propriedade CSS** em cada namespace de variante — o resultado não depende da ordem em que o Tailwind gerou a folha |
| G3 | **Filete de acento ≠ borda de contorno.** 3px só na lateral de mensagem; contorno nunca acima de 1px (E-02) |
| G4 | **API pública congelada.** Nomes, props, unions, estados, eventos e slots não mudam sem ADR |
| G5 | **Fronteira público/interno.** Nenhum nome sai pelos dois barrels; nenhum componente no interno |
| G6 | **Vocabulário não se funde.** `tone`, `state` e `signal` são três conceitos; nenhum componente expõe dois |
| G7 | **Paridade CSS ↔ JS** dos tokens, em nome, valor e ordem |
| G8 | **Inventário congelado.** Renomear, remover ou acrescentar token é mudança de contrato, e só entra por ADR |
| G9 | **Camada 3 nunca carrega literal** — sempre referencia camada 1 ou 2 |
| G10 | **Cobertura da camada 3 classificada.** Todo token de camada 3 tem uma decisão de configurabilidade registrada |
| G11 | **Contraste ≥ 4,5:1** nos cinco tons semânticos, pela régua da WCAG 2.1 |
| G12 | **Acessibilidade sem violação crítica** em todas as variantes e estados das famílias implementadas |
| G15 | **Documentação consome só a API pública** — nenhum import do barrel interno nem por caminho interno |

---

## 3. Limitações

O que **não** está coberto por esta declaração:

| Limitação | Consequência prática |
|---|---|
| **Cinco famílias não implementadas** — Tabela, Feedback, Navegação, Formulários, Dashboard | módulo que precise delas continua no legado até a fase correspondente |
| **Máscaras não implementadas** | `DateInput`, `CurrencyInput`, `CpfInput`, `CnpjInput`, `PhoneInput`, `CepInput` não existem; `Input` aceita `mask` e avisa em desenvolvimento |
| **`Autocomplete` ausente** | previsto no Cap. 4, ainda não implementado |
| **Modo escuro fora do 1.0** | `tokens.css` define tokens só em `:root`; a biblioteca é light-only |
| **Família Badges não alcançável pelo editor** | o campo semântico do Theme Global guarda cor sólida; o par do badge é tinta sobre tint. Ligar um ao outro quebraria o contraste. Requer derivação de tint no editor |
| **`themeLivePreview.js` não reflete no DS** | o preview ao vivo usa lógica própria e não passa por `applyThemeToDom()`. Sem efeito enquanto nenhuma tela usa a biblioteca |
| **Doc app não publicada** | `apps/design-docs` roda localmente; não há publicação |

---

## 4. Política de evolução

| Mudança | Classificação | Exige |
|---|---|---|
| Correção de implementação, classe, marcação ou valor de token | **Patch** | segue direto |
| Componente novo · prop **opcional** nova · valor novo numa union | **Minor** | especificação aprovada (Cap. 15) |
| Renomear · remover · tornar prop obrigatória · remover valor de union · mudar default | **Major** | **ADR + plano de migração** |

**Depreciação:** nada é removido sem substituto nomeado. Prop depreciada ganha aviso em desenvolvimento, sobrevive uma versão minor e sai na próxima major.

**Tokens** seguem política própria (D21/D25): a **definição** — nome, papel, camada e valor padrão — é congelada e só muda por ADR; o **valor efetivo em runtime** é configurável dentro da superfície autorizada.

---

## 5. Política de versionamento

`DS_VERSION` acompanha a biblioteca e é exportado pela API pública.

```
MAJOR.MINOR.PATCH → 1.0.0
```

- **MAJOR** — quebra de contrato público, sempre com ADR e plano de migração;
- **MINOR** — família nova, componente novo, prop opcional nova, valor novo em union;
- **PATCH** — correção que não altera a superfície.

O `api.manifest.json` é o retrato versionado da superfície. Ele é **gerado** (`npm run ds:api`), nunca escrito à mão.

---

## 6. Política de compatibilidade

1. **Toda mudança nasce aditiva.** Prop nova é opcional com padrão igual ao comportamento anterior — foi assim com `size` em `Input` e `Textarea`.
2. **O barrel público é o único contrato.** Importar por caminho interno ou pelo barrel `internal` é uso não suportado e pode quebrar em qualquer versão.
3. **Implementação é livre.** Classe, marcação, algoritmo e estrutura de renderização mudam sem aviso — é o que permite corrigir um defeito de composição sem quebrar consumidor.
4. **Bug encontrado vira regra.** Correção de composição vira regra geral da biblioteca; nunca abre exceção (D34).
5. **Nenhuma quebra silenciosa.** Toda alteração de superfície aparece no diff do manifesto.

---

## 7. Critérios para novas famílias

Uma família só entra na biblioteca quando atende os cinco critérios de aceite:

1. **Implementação React** — função, `forwardRef`, `...rest` no elemento raiz, sem estado interno onde o valor pode ser controlado;
2. **Tailwind mapeado a token** — namespace `ds-*`, nenhuma classe com valor arbitrário;
3. **Tipagem** — `.d.ts` com todas as props, unions literais, JSDoc de uma linha por prop;
4. **Documentação** — as 17 seções, com todos os estados renderizados e três exemplos reais do produto;
5. **Acessibilidade** — sem violação crítica, em todos os estados.

E, além dos cinco:

- **camada 3 própria**, com todo token referenciando camada 1 ou 2;
- **manifesto regerado** (`npm run ds:api`);
- **nenhuma tela existente alterada**.

**Governança de componente novo (Cap. 15):** o padrão apareceu em três telas distintas? Não se resolve compondo o que já existe? Tem especificação visual aprovada? Não exige token novo de fundação? Só então entra.

---

## 8. Rastreabilidade

| Documento | Cobre |
|---|---|
| `ADR-DS-001` | D1–D8, D21: nomenclatura, camadas, namespace, precedência, versionamento |
| `ADR-DS-002` | D22–D39: Theme Global como editor, três camadas, ponte, contratos, freeze, E-02 |
| `EMENDAS_FUNDACAO.md` | E-01, E-02 — conflitos entre capítulos e sua resolução |
| `apps/web/src/design-system/README.md` | índice da biblioteca e status |
| `apps/design-docs` | documentação viva das cinco famílias |

---

## 9. Apto para migração

O Design System está **apto a receber a migração do ERP**, com as limitações da §3 explícitas.

Recomenda-se iniciar por módulos cuja tela seja composta apenas por Botões, Campos, Badges e Cards — a maior parte de qualquer formulário. Módulos que dependem de Tabela devem aguardar a Fase 6.
