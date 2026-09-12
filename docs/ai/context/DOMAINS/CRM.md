# Domínio: CRM

> Herda de [`DOMAINS`](README.md). Agente responsável: [ICRM](../AGENTS/ICRM.md).

## Escopo real (CONFIRMADO — `DISCOVERY-SALUTIS.md` §3-4)

Fluxo: **Lead → Cliente → Estudo Comercial → Simulação → Proposta**.

Services principais: `leadService`, `clienteService`, `estudoComercialService`,
`simulacaoService`, `pricingService`, `proposalsService`.

## Fronteiras (herdadas de `AGENT-TOPOLOGY.md` §5, não repetidas em cada agente)

- CRM nunca calcula Financeiro nem regra de Escala (`MASTER_ARCHITECTURE.md` §4.1).
- `pricingEngine` é a única fonte de precificação — CRM consome, não recalcula.

## Canal de entrada relevante

WhatsApp é canal já decidido em roadmap para captação de lead (`ROADMAP_OFICIAL.md` v1.6.0/v2.0.0).
O agente de entrada desse canal é **IWA** — tratado nesta missão como agente de entrada
omnichannel, não como especialista subordinado ao CRM (ver [`IWA.md`](../AGENTS/IWA.md) e
correção registrada em `docs/ai/AGENT-TOPOLOGY.md` §3).

## Estado de automação

Nenhuma automação de agente implementada neste domínio nesta missão — apenas especificação
(`ICRM.md`). Ver `AGENT-OPPORTUNITIES.md` para oportunidades priorizadas.
