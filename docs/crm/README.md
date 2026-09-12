
## Objetivo

Pipeline comercial, leads, propostas, contratos e motor de precificação.

## Arquitetura

- [ARCHITECTURE.md](ARCHITECTURE.md) — arquitetura funcional e modelo de
 domínio do CRM (fusão de `CRM_ARCHITECTURE.md` + `DOMAIN_MODEL_CRM.md`
- Complementares (não fundidos, escopo mais específico):
 [anexos/LEADS_ARCHITECTURE.md](anexos/LEADS_ARCHITECTURE.md),
 [anexos/ESTUDO_COMERCIAL.md](anexos/ESTUDO_COMERCIAL.md),
 anexos/EPIC-COM-002_MOTOR_PRECIFICACAO_COMERCIAL.md,
 [anexos/PROJECTION_CHAIN.md](anexos/PROJECTION_CHAIN.md).

## Fluxos

- [WORKFLOW.md](WORKFLOW.md) — pipeline comercial e máquinas de estado
 (fusão de `COMMERCIAL_STATE_MACHINE.md` + `PIPELINE_COMERCIAL.md` +
 `consolidado/STATE_MACHINE_CRM.md`, originais preservados em `anexos/`).
- [anexos/BPS-001_Jornada_Comercial.md](anexos/BPS-001_Jornada_Comercial.md) —
 especificação de processo de negócio (BPS) da Jornada Comercial.
- [anexos/GOLDEN_FLOW.md](anexos/GOLDEN_FLOW.md),
 [anexos/USER_JOURNEYS.md](anexos/USER_JOURNEYS.md),
 [anexos/AUTOMATION_BLUEPRINT.md](anexos/AUTOMATION_BLUEPRINT.md),
 [anexos/FUNIL_COMERCIAL_GATES.md](anexos/FUNIL_COMERCIAL_GATES.md),
 [anexos/LEAD_TIMELINE.md](anexos/LEAD_TIMELINE.md).

## Documentação Oficial

**Documentos mestres — leitura obrigatória para atuar neste módulo:**

- [ARCHITECTURE.md](ARCHITECTURE.md) — arquitetura e modelo de domínio.
- [WORKFLOW.md](WORKFLOW.md) — pipeline comercial e máquinas de estado.
- [ADR_INDEX.md](ADR_INDEX.md) — índice de ADRs (com status Proposta vs. Aprovada/Oficial em destaque).

**Anexos (27) — documentos de escopo próprio/distinto, não fundidos, ou
originais preservados de documentos já fundidos em um mestre acima. Ver
[`anexos/`](anexos/):**

- [ADITIVO_CONTRATUAL.md](anexos/ADITIVO_CONTRATUAL.md) — template legal
- [AUTOMATION_BLUEPRINT.md](anexos/AUTOMATION_BLUEPRINT.md)
- [BPS-001_Jornada_Comercial.md](anexos/BPS-001_Jornada_Comercial.md)
- [COMMERCIAL_PLAYBOOK.md](anexos/COMMERCIAL_PLAYBOOK.md)
- COMMERCIAL_STATE_MACHINE.md — fundido em `WORKFLOW.md`
- [CONTRATO_PRESTACAO_SERVICOS.md](anexos/CONTRATO_PRESTACAO_SERVICOS.md) — template legal
- CRM_ARCHITECTURE.md — fundido em `ARCHITECTURE.md`
- [DISTRATO.md](anexos/DISTRATO.md) — template legal
- DOMAIN_EVENTS_CRM.md — fundido em `ARCHITECTURE.md`
- DOMAIN_MODEL_CRM.md — fundido em `ARCHITECTURE.md`
- [ESTUDO_COMERCIAL.md](anexos/ESTUDO_COMERCIAL.md)
- [FUNIL_COMERCIAL_GATES.md](anexos/FUNIL_COMERCIAL_GATES.md)
- [GOLDEN_FLOW.md](anexos/GOLDEN_FLOW.md)
- [LEADS_ARCHITECTURE.md](anexos/LEADS_ARCHITECTURE.md)
- [LEAD_TIMELINE.md](anexos/LEAD_TIMELINE.md)
- PIPELINE_COMERCIAL.md — fundido em `WORKFLOW.md`
- [PROJECTION_CHAIN.md](anexos/PROJECTION_CHAIN.md)
- [PROPOSTA_COMERCIAL.md](anexos/PROPOSTA_COMERCIAL.md) — template legal
- STATE_MACHINE_CRM.md — fundido em `WORKFLOW.md` (ex-`consolidado/`)
- [USER_JOURNEYS.md](anexos/USER_JOURNEYS.md)

## ADRs

Ver [ADR_INDEX.md](ADR_INDEX.md) para o índice completo com status. Resumo:

- [adrs/ADR-009-Aposentadoria-Workflow-Aprovacao-Simulacao.md](adrs/ADR-009-Aposentadoria-Workflow-Aprovacao-Simulacao.md) — 🟢 Aprovada
- [adrs/ADR-CRM-004_ENCERRAMENTO_OFICIAL.md](adrs/ADR-CRM-004_ENCERRAMENTO_OFICIAL.md) — ⚫ Investigação encerrada/congelada (não é aprovação de implementação)
- [adrs/ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md](adrs/ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md) — 🟡 **PROPOSTA — aguardando aprovação do PO**
