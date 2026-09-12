# Financeiro

## Objetivo

Motor financeiro, competências, faturamento e pagamento.

## Arquitetura

- [ARCHITECTURE.md](ARCHITECTURE.md) — documento mestre. Reúne, em seções `##`: o motor
 de cálculo `FinancialEngine` (implementado), a proposta original de reestruturação do
 financeiro, a matriz de regras de cobrança/pagamento (5 dimensões), a arquitetura
 definitiva do módulo de Competências e o resumo das fases em que essa arquitetura foi
 implementada.

## Fluxos

- [WORKFLOW.md](WORKFLOW.md) — documento mestre. Reúne BPS-006 (Faturamento) e BPS-007
 (Pagamento), os dois processos que juntos formam o ciclo financeiro completo.

## Documentação Oficial

**Documentos mestre — leitura obrigatória para atuar neste módulo:**

- [ARCHITECTURE.md](ARCHITECTURE.md) — arquitetura do financeiro (motor de cálculo,
 proposta original, matriz de regras, arquitetura definitiva de Competências).
- [WORKFLOW.md](WORKFLOW.md) — workflows de Faturamento (BPS-006) e Pagamento (BPS-007).

**Anexos (2)** — especificações dos documentos financeiros gerados, referenciadas pelos
documentos mestre acima: [`anexos/FATURA.md`](anexos/FATURA.md) e
[`anexos/RECIBO.md`](anexos/RECIBO.md).

## BPS

Fundidos em [WORKFLOW.md](WORKFLOW.md).
