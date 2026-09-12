# ICRM — Intelligence CRM

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)). Domínio: [`DOMAINS/CRM.md`](../DOMAINS/CRM.md).
> Fonte de verdade: `docs/ai/AGENT-TOPOLOGY.md` §2/§6, `docs/ai/DOMAIN-AGENTS-SPECIFICATION.md`.

## Domínio

CRM: Leads → Cliente → Estudo Comercial → Simulação → Proposta.

## Tools (Services)

Escrita: `leadService`, `estudoComercialService`, `pricingService`, `proposalsService`. Leitura
cross-domínio permitida: `pacientesService` (quando o Estudo Comercial referencia paciente
existente).

## Fronteiras específicas

Nunca decide Escala/Cobertura (regra herdada de `DOMAINS/CRM.md`). Recebe intenção triada de
[IWA](IWA.md) quando o canal é WhatsApp — IWA não é subordinado a ICRM (correção da Missão 005).

## Autonomia atual

Não implementado. Ações mapeadas em `AUTONOMY-GOVERNANCE.md` §3: registrar
interação comercial = LOW; qualificar Lead para Estudo Comercial = MEDIUM (requer TD-001/TD-002
resolvidos antes de automação real).

## Estado de implementação

**DESIGN.** Nenhum código implementado nesta missão.
