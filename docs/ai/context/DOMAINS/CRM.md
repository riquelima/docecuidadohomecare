# Domínio: CRM

> Herda de [`DOMAINS`](README.md). Agente responsável: [ICRM](../AGENTS/ICRM.md).

## Escopo real (CONFIRMADO)

Fluxo: **Lead → Cliente → Estudo Comercial → Simulação → Proposta**.

Services principais: `leadService`, `clienteService`, `estudoComercialService`,
`simulacaoService`, `pricingService`, `proposalsService`.

## Fronteiras (herdadas de `AGENT-TOPOLOGY.md` §5, não repetidas em cada agente)

- CRM nunca calcula Financeiro nem regra de Escala.
- `pricingEngine` é a única fonte de precificação — CRM consome, não recalcula
 (`docs/governanca/ENGINE_BOUNDARIES.md`).

## Canal de entrada relevante

WhatsApp é prioridade de produto para captação de lead (`docs/governanca/ESTRATEGIA_PRODUTO.md`).
O agente de entrada desse canal é **IWA**, agente de entrada omnichannel, não um especialista
subordinado ao CRM (ver [`IWA.md`](../AGENTS/IWA.md), `docs/ai/AGENT-TOPOLOGY.md` §3).

## Estado de automação

[ICRM](../AGENTS/ICRM.md) está implementado em `apps/agent-runtime/src/icrm*.js`, quase todo de
leitura (lead, estudo comercial, proposta, histórico comercial). A única escrita de domínio
autorizada é o campo `observacoes` de `leads`, mais o registro da própria auditoria em
`timeline_events`. Nenhuma etapa do funil — qualificação, precificação, emissão de proposta —
é automatizada.
