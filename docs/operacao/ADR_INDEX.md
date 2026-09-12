# Índice de ADRs — Módulo Operação

> **Documento mestre.** Nenhum conteúdo foi alterado — apenas relocado para `adrs/` e indexado aqui.

Os 5 ADRs formam uma sequência única e dependente — a "Architecture Baseline v1.0" do
núcleo operacional (fase **AFD-COM-002 — Arquitetura Funcional do Fluxo Comercial,
TO BE**), etapas 3 a 4.9 de 8:

| ADR | Etapa | Status | Assunto | Depende de |
|---|---|---|---|---|
| [ADR-TOBE-003 — Serviço, Blocos Operacionais e Recurrence Engine](adrs/ADR-TOBE-003_Servico_Blocos_Operacionais_Recurrence_Engine.md) | 3 de 8 | **Aprovado** (com adendo) | Núcleo Operacional: Serviço, Blocos Operacionais, motor de recorrência | AFD-COM-001, Etapas 1–2 |
| [ADR-TOBE-003.5 — Catálogo de Eventos de Domínio do Núcleo Operacional](adrs/ADR-TOBE-003.5_Catalogo_Eventos_Dominio_Nucleo_Operacional.md) | 3.5 de 8 | Proposto | Catálogo de eventos de domínio — fundamento para a Máquina de Estados | ADR-TOBE-003 |
| [ADR-TOBE-004 — Máquinas de Estado do Núcleo Operacional](adrs/ADR-TOBE-004_Maquinas_de_Estado.md) | 4 de 8 | Proposto | Máquinas de estado das entidades operacionais | ADR-TOBE-003, 003.5 |
| [ADR-TOBE-004.5 — Contratos de Orquestração](adrs/ADR-TOBE-004.5_Contratos_de_Orquestracao.md) | 4.5 de 8 | Proposto | Contratos de Evento/Policy/Workflow/Task — camada de orquestração (não decide regra de negócio) | ADR-TOBE-003, 003.5, 004 |
| [ADR-TOBE-004.9 — Contratos Arquiteturais (Architecture Invariants)](adrs/ADR-TOBE-004.9_Contratos_Arquiteturais_Invariantes.md) | 4.9 de 8 | Proposto — último ADR antes do Architecture Freeze | Consolida e formaliza os invariantes das Etapas 1 a 4.5, habilitando a Architecture Baseline v1.0 | ADR-TOBE-003, 003.5, 004, 004.5 |

Todos os BPS do módulo (ver [WORKFLOW.md](WORKFLOW.md)) declaram usar "a arquitetura
de ADR-TOBE-003 / 003.5 / 004 / 004.5 / 004.9 (Architecture Baseline v1.0)" — ou seja,
estes 5 ADRs são a base arquitetural direta de todo o núcleo operacional.
