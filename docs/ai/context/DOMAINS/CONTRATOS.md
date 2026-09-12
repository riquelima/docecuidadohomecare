# Domínio: Contratos

> Herda de [`DOMAINS`](README.md). Agente responsável: [ICON](../AGENTS/ICON.md).

## Escopo real (CONFIRMADO)

Contratos, Aditivos, Reajustes.

Service principal: `contratosService`. Serviço de reajuste — **PENDENTE**: nome exato não confirmado
por leitura direta de código (herdado de `AGENT-TOPOLOGY.md` §2).

## Fronteiras

- Contratos é fonte de verdade de vigência/config de faturamento — lido (nunca escrito) por IPAD,
 IFIN, IDOC.
- Contratos nunca recalcula preço comercial — `pricingEngine` (ICRM) é a única fonte.

## Estado de automação

[ICON](../AGENTS/ICON.md) está implementado em `apps/agent-runtime/src/icon*.js` com escopo
**somente leitura** (consulta de contrato, estado, vigência e pendências documentais). Nenhuma
escrita automatizada existe neste domínio: reajuste, aditivo e alteração de vigência continuam
inteiramente humanos.
