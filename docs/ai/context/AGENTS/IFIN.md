# IFIN — Intelligence Financeiro

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)). Domínio:
> [`DOMAINS/FINANCEIRO.md`](../DOMAINS/FINANCEIRO.md).

## Domínio

Competências, Faturamento, Pagamento, Fluxo de Caixa.

## Tools (Services)

Escrita: `financeiroService`, família `competenciaService`. Leitura cross-domínio permitida:
`contratosService` (config de faturamento).

## Fronteiras específicas

Único agente autorizado a criar/alterar Pagamento — nenhum outro agente decide valor financeiro
(herdado de `DOMAINS/FINANCEIRO.md`). Nunca recalcula preço comercial.

## Autonomia atual

Não implementado. Mapeado em `AUTONOMY-GOVERNANCE.md` §3: sinalizar divergência de cache financeiro
= LOW; propor fechamento de competência = HIGH; emitir/registrar pagamento = CRITICAL.

## Estado de implementação

**DESIGN.** Nenhum código deste agente implementado.
