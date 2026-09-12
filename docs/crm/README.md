# CRM — Domínio Comercial

## Objetivo

Pipeline comercial, leads, propostas, contratos e motor de precificação.

## Arquitetura

- [ARCHITECTURE.md](ARCHITECTURE.md) — arquitetura funcional e modelo de
 domínio do CRM, em três seções: arquitetura geral do domínio (§Seção 1),
 modelo de domínio da jornada comercial (§Seção 2) e catálogo de eventos
 de domínio (§Seção 3).
- Complementares (escopo mais específico):
 [anexos/LEADS_ARCHITECTURE.md](anexos/LEADS_ARCHITECTURE.md),
 [anexos/ESTUDO_COMERCIAL.md](anexos/ESTUDO_COMERCIAL.md),
 [anexos/PROJECTION_CHAIN.md](anexos/PROJECTION_CHAIN.md).

## Fluxos

- [WORKFLOW.md](WORKFLOW.md) — pipeline comercial e máquinas de estado, em
 três seções: máquina de estados vigente da cadeia Lead → EC → Cenário →
 Proposta → Contrato (§Seção 1), detalhamento dos 8 estados do Lead
 (§Seção 2) e o anexo histórico do desenho original (§Seção 3).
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
- [ADR_INDEX.md](ADR_INDEX.md) — índice de ADRs, com o status de cada uma.

**Anexos (13) — documentos de escopo próprio/distinto. Ver
[`anexos/`](anexos/):**

- [ADITIVO_CONTRATUAL.md](anexos/ADITIVO_CONTRATUAL.md) — template legal
- [AUTOMATION_BLUEPRINT.md](anexos/AUTOMATION_BLUEPRINT.md)
- [BPS-001_Jornada_Comercial.md](anexos/BPS-001_Jornada_Comercial.md)
- [CONTRATO_PRESTACAO_SERVICOS.md](anexos/CONTRATO_PRESTACAO_SERVICOS.md) — template legal
- [DISTRATO.md](anexos/DISTRATO.md) — template legal
- [ESTUDO_COMERCIAL.md](anexos/ESTUDO_COMERCIAL.md)
- [FUNIL_COMERCIAL_GATES.md](anexos/FUNIL_COMERCIAL_GATES.md)
- [GOLDEN_FLOW.md](anexos/GOLDEN_FLOW.md)
- [LEADS_ARCHITECTURE.md](anexos/LEADS_ARCHITECTURE.md)
- [LEAD_TIMELINE.md](anexos/LEAD_TIMELINE.md)
- [PROJECTION_CHAIN.md](anexos/PROJECTION_CHAIN.md)
- [PROPOSTA_COMERCIAL.md](anexos/PROPOSTA_COMERCIAL.md) — template legal
- [USER_JOURNEYS.md](anexos/USER_JOURNEYS.md)

## ADRs

Ver [ADR_INDEX.md](ADR_INDEX.md) para o índice completo com status. Resumo:

- [adrs/ADR-009-Aposentadoria-Workflow-Aprovacao-Simulacao.md](adrs/ADR-009-Aposentadoria-Workflow-Aprovacao-Simulacao.md) — 🟢 Aprovada
- [adrs/ADR-CRM-004_ENCERRAMENTO_OFICIAL.md](adrs/ADR-CRM-004_ENCERRAMENTO_OFICIAL.md) — ⚫ Investigação encerrada/congelada (não é aprovação de implementação)
- [adrs/ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md](adrs/ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md) — 🟢 Aprovada e implementada (16/08/2026)
