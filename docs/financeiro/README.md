
## Objetivo

Motor financeiro, competências, faturamento e pagamento.

## Arquitetura

- [ARCHITECTURE.md](ARCHITECTURE.md) — documento mestre. Funde, em seções `##`: o motor
 de cálculo `FinancialEngine` (implementado), a proposta original de reestruturação do
 financeiro, a matriz de regras de cobrança/pagamento (5 dimensões) e a arquitetura
 definitiva do módulo de Competências. Também referencia, em `anexos/`, o histórico de
 implementação fase a fase (EPIC-FIN-002 a 004, EPIC-COMP-001, TASK-FIN-021 a 026) e as
 especificações curtas dos documentos financeiros gerados (Fatura, Recibo, Relatório
 Financeiro).

## Fluxos

- [WORKFLOW.md](WORKFLOW.md) — documento mestre. Funde BPS-006 (Faturamento) e BPS-007
 (Pagamento), os dois processos que juntos formam o ciclo financeiro completo.
 — detalhe da migração do Fluxo de Caixa para o modelo de Competências.

## Documentação Oficial

**Documentos mestre — leitura obrigatória para atuar neste módulo:**

- [ARCHITECTURE.md](ARCHITECTURE.md) — arquitetura do financeiro (motor de cálculo,
 proposta original, matriz de regras, arquitetura definitiva de Competências).
- [WORKFLOW.md](WORKFLOW.md) — workflows de Faturamento (BPS-006) e Pagamento (BPS-007).
 `MVP_FINANCEIRO.md`, mesmo conteúdo).

**Anexos (14)** — material de referência/detalhe, não alterado, referenciado pelos
documentos mestre acima: ver [`anexos/`](anexos/).

## BPS

Fundidos em [WORKFLOW.md](WORKFLOW.md).
