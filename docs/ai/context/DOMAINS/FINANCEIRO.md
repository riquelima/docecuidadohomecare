# Domínio: Financeiro

> Herda de [`DOMAINS`](README.md). Agente responsável: [IFIN](../AGENTS/IFIN.md).

## Escopo real (CONFIRMADO — `DISCOVERY-SALUTIS.md` §3-4)

Competências, Faturamento, Pagamento, Fluxo de Caixa.

Services principais: `financeiroService`, família de Services de Competência, `financialService`.

## Fronteiras

- Único domínio autorizado a criar/alterar Pagamento — nenhum outro agente decide valor financeiro
 (`AGENT-TOPOLOGY.md` §5).
- Nunca recalcula preço comercial (`pricingEngine`, domínio ICRM, é a única fonte).
- Emitir/registrar pagamento é ação **CRITICAL** (`AUTONOMY-GOVERNANCE.md` §3) — sujeita também a
 débito técnico próprio do domínio (competência ainda não é ciclo real, sem lotes).

## Estado de automação

Nenhuma automação de agente implementada neste domínio nesta missão — apenas especificação
(`IFIN.md`).
