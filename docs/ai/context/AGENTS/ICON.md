# ICON — Intelligence Contratual

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)). Domínio:
> [`DOMAINS/CONTRATOS.md`](../DOMAINS/CONTRATOS.md).

## Domínio

Contratos, Aditivos, Reajustes.

## Tools (Services)

Escrita: `contratosService`. Leitura cross-domínio permitida: `pricingService`/projeção comercial
(nunca escrita).

## Fronteiras específicas

Fonte de verdade de vigência/config de faturamento — lido por IPAD, IFIN, IDOC, nunca escrito por
eles (herdado de `DOMAINS/CONTRATOS.md`).

## Autonomia atual

Não implementado. Sem entrada própria na matriz de `AUTONOMY-GOVERNANCE.md` §3 ainda.

## Estado de implementação

**DESIGN.** Nenhum código implementado nesta missão. Serviço de reajuste com nome não confirmado
por leitura direta — **PENDENTE** (herdado de `AGENT-TOPOLOGY.md` §2).
