# Core Domain — Núcleo de Domínio, Eventos e Orquestração do Salutis Care OS

> 2026-07-18 · Este diretório é a documentação modular do núcleo de domínio Comercial → Operacional → Financeiro — mesmo padrão dos demais diretórios de `docs/architecture/` (ver `document-platform/` para a SDP, que segue a mesma disciplina de fase/gate). **Fase atual: Architecture Baseline v1.0 CONGELADA em 2026-07-17. BPS-001 a BPS-007 especificados (padrão v1.2). BPS-008 (Encerramento) pendente. Reconciliação AS IS ↔ TO BE registrada em `Mapa-Correspondencia-ASIS-TOBE.md` (18/07/2026) — leitura obrigatória antes de qualquer novo BPS ou revisão de BPS existente.**

## Origem deste diretório

Este núcleo foi desenhado em uma sessão de arquitetura conduzida fora deste repositório (Cowork), sem acesso direto ao código durante a maior parte do trabalho. Isso teve um custo real: os sete BPS foram escritos com nomenclatura própria (Necessidade Assistencial, Cenário Comercial, Bloco Operacional, Situação Operacional, Alocação Operacional, Necessidade Operacional) sem confirmação linha a linha contra o schema real — ao contrário da Cadeia de Projeção Comercial e da SDP, que nasceram e evoluíram com acesso direto ao repositório, homologação real e testes automatizados a cada etapa.

A reconciliação feita em `Mapa-Correspondencia-ASIS-TOBE.md` corrigiu o que dava para corrigir sem reabrir os sete BPS (ex.: o Backlog Arquitetural item 3 estava factualmente errado — repasse ao profissional já existe desde a migration 002). O que ela não corrigiu — porque exige decisão, não só leitura — fica registrado ali como pendência de reconciliação futura.

**A partir de agora, este núcleo passa a ser trabalhado com o mesmo método que já provou funcionar na Cadeia de Projeção e na SDP: fase → gate → homologação real → PO, dentro do próprio repositório.** BPS-008 e qualquer revisão de BPS-001..007 devem seguir esse método, não o método de documento solto que gerou este diretório.

## Hierarquia

```
Salutis Care OS
├── Core Domain (este diretório) — Comercial → Operacional → Financeiro
│ ├── Architecture Baseline v1.0 (congelada 2026-07-17): ADR-TOBE-003 · 003.5 · 004 · 004.5 · 004.9
│ ├── Architecture Fitness Tests (AT-001..045, proposto — não integrado a CI ainda)
│ ├── BPS-001..007 (padrão v1.2) + BPS-008 pendente
│ ├── Backlog Arquitetural (necessidades identificadas, não modeladas)
│ └── Mapa de Correspondência AS IS ↔ TO BE (reconciliação contra o schema real)
├── SDP — Salutis Document Platform (`../document-platform/`) — congelada DDS v1.0, em implementação (DDS-1/2)
└── ADR-D001..035 + DEC001..009 (`../ADR_INDEX.md`) — decisões nativas do repositório, anteriores a este núcleo
```

## Estrutura deste diretório

- `Architecture-Baseline-v1.0.md` — o que está congelado e a partir de quando.
- `ADR/` — ADR-TOBE-003 (Núcleo Operacional), 003.5 (Catálogo de Eventos), 004 (Máquinas de Estado), 004.5 (Contratos de Orquestração), 004.9 (Invariantes AI-01..12).
- `BPS-TEMPLATE.md` — contrato fixo de 14 seções (v1.2) para todo BPS futuro.
- `BPS-INDEX.md` — índice e status de cada BPS.

## Regra de governança herdada da baseline

> Toda mudança estrutural que toque uma das doze invariantes (AI-01..12) exige ADR próprio, aprovado antes da continuidade — mesma regra da `Architecture-Baseline-v1.0.md`, agora também sujeita à disciplina "só execução, fase → homologação → próxima fase" já em vigor para a SDP.

## Pendências conhecidas nesta migração (18/07/2026)

- BPS-008 (Encerramento) não foi escrito. Deve nascer já dentro deste diretório, com leitura de código prévia — não como documento solto a ser reconciliado depois.
