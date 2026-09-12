
## Objetivo

Motor operacional: admissão, geração operacional, execução do atendimento e regras de negócio.

## Arquitetura

- [ARCHITECTURE.md](ARCHITECTURE.md) — documento mestre. Também referencia, em `anexos/`, as especificações curtas dos documentos/entidades operacionais gerados (Check-in/Check-out, Escala de Atendimento, Ficha de Equipamento, Ficha de Insumo, Ordem de Serviço).

## Fluxos

- [WORKFLOW.md](WORKFLOW.md) — documento mestre. Funde BPS-002 (Admissão), BPS-003
 (Geração Operacional) e BPS-004 (Execução do Atendimento) — o pipeline operacional
 completo, da ativação do Serviço até a execução do atendimento.

## Documentação Oficial

**Documentos mestre — leitura obrigatória para atuar neste módulo:**

- [ARCHITECTURE.md](ARCHITECTURE.md) — arquitetura do núcleo operacional (Plano
 Assistencial, Business Rules Engine, Domain Events, OperationalStateEngine).
- [WORKFLOW.md](WORKFLOW.md) — workflows de Admissão (BPS-002), Geração Operacional
 (BPS-003) e Execução do Atendimento (BPS-004).
- [ADR_INDEX.md](ADR_INDEX.md) — índice dos 5 ADRs (`ADR-TOBE-003` a `004.9`) que
 formam a Architecture Baseline v1.0 do núcleo operacional, agora em `adrs/`.

**Anexos (5)** — material de referência/detalhe, não alterado, referenciado pelos
documentos mestre acima: ver [`anexos/`](anexos/).

## BPS

Fundidos em [WORKFLOW.md](WORKFLOW.md).
