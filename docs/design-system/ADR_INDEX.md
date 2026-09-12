# Índice de ADRs — Design System

> Todas as ADRs do módulo `design-system` foram movidas para [`adrs/`](adrs/). Este índice lista cada uma com número, título, status e um resumo curto. Para o contexto completo de arquitetura, ver [`ARCHITECTURE.md`](ARCHITECTURE.md); para o roadmap de famílias ainda não construídas, ver `ROADMAP_COMPONENT_LIBRARY.md`.

## Fundação de tokens

| ADR | Título | Status | Resumo |
|---|---|---|---|
| [ADR-DS-001](adrs/ADR-DS-001-Component-Library-Tokens-v1.md) | Fundação de Tokens da Component Library v1 | Aceita (reconstrução documental) | Define as três camadas de tokens (primitivos, semânticos, componente) que fundamentam toda a Component Library. |
| [ADR-DS-002](adrs/ADR-DS-002-Theme-Global-Como-Editor-de-Tokens.md) | Theme Global como editor de tokens (ponte com a Camada 3) | Aceita (reconstrução documental) | Formaliza o Theme Global como o editor visual que escreve na camada 3 de tokens, sem criar um segundo sistema de configuração. |

## Fase 6.0 — Fechamento de lacunas medidas (Wave 1)

| ADR | Título | Status | Resumo |
|---|---|---|---|
| [ADR-DS-003](adrs/ADR-DS-003-Escala-Categorica-e-Evolucao-Fase-6.md) | Escala categórica, cabeçalho de duas linhas e os dois refinamentos avaliados | ✅ Aceito (2026-07-27) | Cria a escala categórica (`Tag`, D38), o `Card.Header` com `description` (D39), recusa `Button.attention` (D40) e admite ícone decorativo no `Badge` (D41). |

## Fase 7 — Select

| ADR | Título | Status | Resumo |
|---|---|---|---|
| [ADR-DS-004](adrs/ADR-DS-004-Familia-Select.md) | Família Select | ✅ Aceito (2026-07-28) | `Select` nasce como extensão da família Campos (não casca própria), listbox custom em vez de `<select>` nativo, infraestrutura de abertura mínima e interna. |

## Fase 8 — Overlay (infraestrutura)

| ADR | Título | Status | Resumo |
|---|---|---|---|
| [ADR-DS-005](adrs/ADR-DS-005-Infraestrutura-de-Overlay.md) | Infraestrutura de Overlay | ✅ Aceito (2026-07-28, com adendo Wave 4.5) | Portal, posicionamento ancorado, pilha de camadas, descarte, devolução de foco e bloqueio de rolagem — inteiramente interna. Adendo corrige a ordem de z-index entre `Dialog` e `Select` aninhados. |

## Fase 9 — Dialog

| ADR | Título | Status | Resumo |
|---|---|---|---|
| [ADR-DS-006](adrs/ADR-DS-006-Familia-Dialog.md) | Família Dialog | ✅ Aceito (2026-07-28) | Primeira família pública de camada sobre a infraestrutura de Overlay. Modal fecha no véu (não em "qualquer coisa fora"), `BaseModal` reescrito por dentro com API intacta. |

## Wave 4.5 — Convenção transversal

| ADR | Título | Status | Resumo |
|---|---|---|---|
| [ADR-DS-007](adrs/ADR-DS-007-Convencao-Tipografica.md) | Convenção Tipográfica como parte da Fundação | ✅ Aceito (2026-07-28) | Capitalização do texto exibido por papel (Title Case em rótulo/título, Sentence case em botão, CAIXA ALTA em badge), verificada automaticamente por teste. |

## Fase Data Entry Avançado

| ADR | Título | Status | Resumo |
|---|---|---|---|
| [ADR-DS-008](adrs/ADR_DS_008_DATEPICKER_OVERLAY.md) | Abertura do portão de camadas para `DatePicker` | Aceita (2026-07-29) | `DatePicker` é a segunda família pública a consumir a infraestrutura de Overlay, abrindo a "lista de proibidos" do CT-DS-03 pela primeira vez desde o `Dialog`. |
| [ADR-DS-009](adrs/ADR_DS_009_CURRENCY_MASCARA_NAO_LIVE.md) | Nem toda máscara do Cap. 4 formata a cada tecla | Aceita (2026-07-29) | `CurrencyInput` formata só em `blur`, não a cada tecla — corrige a suposição implícita da arquitetura de máscaras da Fase 2. |
| [ADR-DS-010](adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md) | Controles booleanos/de escolha nativos, sem envolver Radix | Aceita (2026-07-29) | `Checkbox`, `Radio` e `Switch` usam controles nativos do navegador em vez de primitivas Radix — decisão original de `Checkbox`, reaplicada sem alteração às outras duas. |

## Frente 2 — Eliminação de legado

| ADR | Título | Status | Resumo |
|---|---|---|---|
| [ADR-DS-011](adrs/ADR_DS_011_FIELD_MODALFIELD_CONVENCAO.md) | `Field` é o padrão único de rótulo de formulário; `ModalField` é wrapper legado de escopo fechado | Aceita (2026-07-30) | Encerra a decisão "arquivo a arquivo" entre `Field` (DS) e `ModalField` (`BaseModal.jsx`) como regra oficial de convenção de uso. |

## Wizards (numeração própria, fora da série ADR-DS)

| ADR | Título | Status | Resumo |
|---|---|---|---|
| [ADR-011](adrs/ADR-011-Wizard-Layout-Padrao-Oficial.md) | WizardLayout como padrão oficial de fluxos multi-etapa | ✅ Aceito (2026-07-14, arquitetura validada; implementação pendente de execução) | Adota `WizardLayout` como padrão para fluxos multi-etapa do ERP, em vez de abas dentro de `BaseModal`. Ver também [`WIZARD_DESIGN_SYSTEM.md`](anexos/WIZARD_DESIGN_SYSTEM.md). |

---

## Pares duplicados resolvidos

Em todos os 5 casos, a versão original prevaleceu (mais completa, com data, decisor e histórico de decisões reais) — o conteúdo genuinamente novo e verificado das reconstruções (referências de código, achados técnicos concretos) foi fundido na versão oficial.
