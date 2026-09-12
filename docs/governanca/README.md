
## Objetivo

Governança do projeto: fonte da verdade, backlog oficial, protocolos de trabalho, arquitetura macro e engenharia.

## Arquitetura

`MASTER_ARCHITECTURE.md` é o documento de referência oficial e único de arquitetura do sistema (mantido sob esse nome — é amplamente referenciado por ele em todo o repositório; ver seção Pendências). Núcleo de domínio/BPS indexado a partir de `00_INDEX.md` (`Architecture-Baseline-v1.0.md`, `BPS-INDEX.md`/`BPS-TEMPLATE.md`, `Mapa-Correspondencia-ASIS-TOBE.md`, `DEPENDENCY_MATRIX.md`, `ENGINE_BOUNDARIES.md`, `Backlog-Arquitetural.md`). Decisões arquiteturais em `DECISOES_ARQUITETURAIS.md` (série DA-xxx) e `ADR_INDEX.md` (catálogo cruzado).

## Fluxos

- [FLUXO_DESENVOLVIMENTO.md](FLUXO_DESENVOLVIMENTO.md) — pipeline oficial de desenvolvimento (10 etapas).
- [METODO_DE_TRABALHO.md](METODO_DE_TRABALHO.md) — estrutura de sessão de trabalho.
- [RUNBOOK_OPERACIONAL.md](RUNBOOK_OPERACIONAL.md) — fluxo operacional obrigatório de validação de persistência (papel de "WORKFLOW.md" deste módulo; nome original mantido — ver Pendências).

## Documentação Oficial

**Documentos mestres desta raiz (44) — ordem de leitura sugerida (entrada → estratégia → arquitetura → processo → estado/backlog → registros técnicos):**

Entrada / Governança geral:
- [MANDATO_PO_PMO.md](MANDATO_PO_PMO.md)
- [CLAUDE.md](../../CLAUDE.md)

Estratégia / Produto:

Arquitetura / Núcleo de domínio:
- [00_INDEX.md](00_INDEX.md)
- [Architecture-Baseline-v1.0.md](Architecture-Baseline-v1.0.md)
- [BPS-INDEX.md](BPS-INDEX.md)
- [BPS-TEMPLATE.md](BPS-TEMPLATE.md)
- [DEPENDENCY_MATRIX.md](DEPENDENCY_MATRIX.md)
- [ENGINE_BOUNDARIES.md](ENGINE_BOUNDARIES.md)
- [ADR_INDEX.md](ADR_INDEX.md)
- [DECISOES_ARQUITETURAIS.md](DECISOES_ARQUITETURAIS.md)
- [DECISIONS.md](DECISIONS.md)

Processo / Padrões:
- [FLUXO_DESENVOLVIMENTO.md](FLUXO_DESENVOLVIMENTO.md)
- [METODO_DE_TRABALHO.md](METODO_DE_TRABALHO.md)
- [PADROES_DESENVOLVIMENTO.md](PADROES_DESENVOLVIMENTO.md)
- [CHECKLIST_PRE_ALTERACAO.md](CHECKLIST_PRE_ALTERACAO.md)
- [RUNBOOK_OPERACIONAL.md](RUNBOOK_OPERACIONAL.md)

Estado / Backlog / Certificação:

Registros técnicos (família DOC-001/002/003 — auditorias, riscos, débito técnico, status de módulo, changelog; assuntos distintos entre si, mantidos separados por design):

**Anexos (4)** — documentos válidos, de assunto próprio/distinto ou já superado em atualidade, reclassificados sem alteração de conteúdo, em `anexos/`:

## ADRs

- [ADR_INDEX.md](ADR_INDEX.md) — catálogo de decisões arquiteturais (não há arquivos `ADR-*.md` soltos na raiz deste módulo para mover a uma pasta `adrs/`; os ADRs formais vivem em seus módulos de origem — ver índice).

## BPS

- [BPS-INDEX.md](BPS-INDEX.md)
- [BPS-TEMPLATE.md](BPS-TEMPLATE.md)
