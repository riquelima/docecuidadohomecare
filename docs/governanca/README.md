
## Objetivo

Governança do projeto: fonte da verdade, backlog oficial, protocolos de trabalho, arquitetura macro e engenharia.

## Arquitetura

`Architecture-Baseline-v1.0.md` é a referência de arquitetura deste módulo: registra o congelamento do núcleo de domínio, eventos, estados e orquestração, e as doze invariantes arquiteturais (AI-01 a AI-12). Núcleo de domínio/BPS indexado a partir de `00_INDEX.md` (`BPS-INDEX.md`/`BPS-TEMPLATE.md`, `DEPENDENCY_MATRIX.md`, `ENGINE_BOUNDARIES.md`, `MODULE_BOUNDARIES.md`). Decisões arquiteturais em `DECISOES_ARQUITETURAIS.md` (série DA-xxx) e `ADR_INDEX.md` (catálogo cruzado).

## Fluxos

- [FLUXO_DESENVOLVIMENTO.md](FLUXO_DESENVOLVIMENTO.md) — pipeline oficial de desenvolvimento (10 etapas).
- [METODO_DE_TRABALHO.md](METODO_DE_TRABALHO.md) — estrutura de sessão de trabalho.
- [RUNBOOK_OPERACIONAL.md](RUNBOOK_OPERACIONAL.md) — fluxo operacional obrigatório de validação de persistência; cumpre o papel de "WORKFLOW.md" deste módulo.
- [PORTOES.md](PORTOES.md) — portões de validação da raiz e o que cada um verifica.

## Documentação Oficial

**Documentos desta raiz (18) — ordem de leitura sugerida (entrada → estratégia → arquitetura → processo):**

Entrada / Governança geral:
- [MANDATO_PO_PMO.md](MANDATO_PO_PMO.md)
- [CLAUDE.md](../../CLAUDE.md) (fora deste módulo, na raiz do repositório)

Estratégia / Produto:
- [ESTRATEGIA_PRODUTO.md](ESTRATEGIA_PRODUTO.md)

Arquitetura / Núcleo de domínio:
- [00_INDEX.md](00_INDEX.md)
- [Architecture-Baseline-v1.0.md](Architecture-Baseline-v1.0.md)
- [BPS-INDEX.md](BPS-INDEX.md)
- [BPS-TEMPLATE.md](BPS-TEMPLATE.md)
- [DEPENDENCY_MATRIX.md](DEPENDENCY_MATRIX.md)
- [ENGINE_BOUNDARIES.md](ENGINE_BOUNDARIES.md)
- [MODULE_BOUNDARIES.md](MODULE_BOUNDARIES.md)
- [ADR_INDEX.md](ADR_INDEX.md)
- [DECISOES_ARQUITETURAIS.md](DECISOES_ARQUITETURAIS.md)
- [DECISIONS.md](DECISIONS.md)

Processo / Padrões:
- [FLUXO_DESENVOLVIMENTO.md](FLUXO_DESENVOLVIMENTO.md)
- [METODO_DE_TRABALHO.md](METODO_DE_TRABALHO.md)
- [PADROES_DESENVOLVIMENTO.md](PADROES_DESENVOLVIMENTO.md)
- [CHECKLIST_PRE_ALTERACAO.md](CHECKLIST_PRE_ALTERACAO.md)
- [RUNBOOK_OPERACIONAL.md](RUNBOOK_OPERACIONAL.md)
- [PORTOES.md](PORTOES.md)

## ADRs

- [ADR_INDEX.md](ADR_INDEX.md) — catálogo cruzado de decisões arquiteturais. Este módulo não guarda arquivos `ADR-*.md` próprios: os ADRs formais vivem na pasta `adrs/` do módulo de origem de cada decisão, e o índice aponta para eles.

## BPS

- [BPS-INDEX.md](BPS-INDEX.md)
- [BPS-TEMPLATE.md](BPS-TEMPLATE.md)
