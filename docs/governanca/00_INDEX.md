# Core Domain — Núcleo de Domínio, Eventos e Orquestração do Salutis Care OS

> Documentação do núcleo de domínio Comercial → Operacional → Financeiro. A Architecture Baseline v1.0 está congelada desde 2026-07-17; BPS-001 a BPS-007 estão especificados no padrão v1.2, e o BPS-008 (Encerramento) ainda não foi escrito.

## Cuidado ao ler os BPS

Os sete BPS foram escritos fora do repositório, sem acesso direto ao código, e usam nomenclatura própria — Necessidade Assistencial, Cenário Comercial, Bloco Operacional, Situação Operacional, Alocação Operacional, Necessidade Operacional. Esses nomes não são, um a um, os nomes das collections e dos campos reais: confira contra o schema antes de tratá-los como contrato de implementação. A Cadeia de Projeção Comercial e a SDP, ao contrário, nasceram contra o código e usam a nomenclatura real.

O item 3 do Backlog Arquitetural, por exemplo, afirmava algo factualmente errado: o repasse ao profissional já existe desde a migration 002.

Qualquer BPS novo ou revisão de BPS existente deve nascer dentro do repositório e com leitura prévia do código.

## Hierarquia

```
Salutis Care OS
├── Core Domain (este diretório) — Comercial → Operacional → Financeiro
│ ├── Architecture Baseline v1.0 (congelada 2026-07-17): ADR-TOBE-003 · 003.5 · 004 · 004.5 · 004.9
│ ├── BPS-001..007 (padrão v1.2); BPS-008 (Encerramento) ainda não escrito
│ └── Backlog Arquitetural (necessidades identificadas, não modeladas)
├── SDP — Salutis Document Platform (`../document-platform/`) — DDS v1.0 congelada
└── ADR-D001..035 + DEC001..009 (`ADR_INDEX.md`) — decisões nativas do repositório, anteriores a este núcleo
```

## Estrutura deste diretório

- `Architecture-Baseline-v1.0.md` — o que está congelado e a partir de quando.
- `BPS-TEMPLATE.md` — contrato fixo de 14 seções (v1.2) para todo BPS futuro.
- `BPS-INDEX.md` — índice e status de cada BPS.

Os cinco ADRs da baseline vivem em [`../operacao/adrs/`](../operacao/adrs/): ADR-TOBE-003 (Núcleo Operacional), 003.5 (Catálogo de Eventos de Domínio), 004 (Máquinas de Estado), 004.5 (Contratos de Orquestração) e 004.9 (Invariantes AI-01..12).

## Regra de governança herdada da baseline

> Toda mudança estrutural que toque uma das doze invariantes (AI-01..12) exige ADR próprio, aprovado antes da continuidade — mesma regra da `Architecture-Baseline-v1.0.md`.
