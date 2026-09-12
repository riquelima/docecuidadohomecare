# Design System

## Objetivo

Fundação visual (tokens, tipografia, componentes) e biblioteca de componentes do ERP.

A implementação vive em [`apps/web/src/design-system/`](../../apps/web/src/design-system/README.md);
a documentação viva, renderizada com os componentes reais, em `apps/design-docs`.

## Arquitetura

- [ARCHITECTURE.md](ARCHITECTURE.md) — documento mestre: fundação de tokens (três
  camadas), famílias em GA, as garantias estruturais G1–G15, política de
  evolução/versionamento e critérios de aceite para novas famílias.

## Documentação Oficial

**Documentos mestres — leitura obrigatória para atuar neste módulo:**

- [ARCHITECTURE.md](ARCHITECTURE.md) — arquitetura e garantias do Design System.
- [ADR_INDEX.md](ADR_INDEX.md) — índice de todas as ADRs do módulo.

**Documentos de referência (anexos)** — específicos de componente, padrão ou
proposta, sem sobreposição de assunto com os mestres acima. 23 documentos em
[`anexos/`](anexos/), agrupados assim:

- **Padrões de tela e composição:** `ACTION_BAR_STANDARD.md`,
  `WORKSPACE_PATTERN.md`, `WIZARD_DESIGN_SYSTEM.md`, `REUSABLE_FORMS.md`,
  `UI_TABLE_PATTERNS.md`, `DATATABLE_DESIGN_SYSTEM.md`,
  `FAMILIA_TABLE_COMPONENTES.md`.
- **Design docs de componente:** `DESIGN_DOC_ALERT.md`,
  `DESIGN_DOC_CARD_INTERACTIVE.md`, `DESIGN_DOC_CHECKBOX.md`,
  `DESIGN_DOC_CURRENCY.md`, `DESIGN_DOC_DATEPICKER.md`, `DESIGN_DOC_EMPTY.md`,
  `DESIGN_DOC_RADIO.md`, `DESIGN_DOC_SKELETON.md`, `DESIGN_DOC_SWITCH.md`.
- **Tipografia:** `DESIGN_TYPOGRAPHY_GUIDELINES.md`, `DS_TIPOGRAFIA_ROTULOS.md`.
- **Fundação e propostas:** `EMENDAS_FUNDACAO.md`, `PROPOSTA_DS_API_FREEZE_V1.md`,
  `PROPOSTA_DS_THEME_GLOBAL_INTEGRACAO.md`.
- **Levantamentos de interface:** `UI_UX_AUDIT_FASE1.md`, `UI_POLISH_PROGRAM.md`.

## ADRs

Ver [ADR_INDEX.md](ADR_INDEX.md) — índice completo com número, título, status
e resumo de cada ADR. Os 12 arquivos de ADR estão em [`adrs/`](adrs/):
ADR-011 (Wizard) e ADR-DS-001 a ADR-DS-011.

## Famílias ainda não construídas

Tabela, o restante de Feedback (Toast, Banner, ConfirmDialog, Spinner,
ProgressBar), Navegação e as camadas de Overlay (Modal, Drawer, Popover,
Tooltip, HoverCard). O estado por família está na tabela de
[`apps/web/src/design-system/README.md`](../../apps/web/src/design-system/README.md).
