# ICON — Intelligence Contratual

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)). Domínio:
> [`DOMAINS/CONTRATOS.md`](../DOMAINS/CONTRATOS.md).

## Domínio

Contratos, Aditivos, Reajustes.

## Tools (Services)

Tools registradas (`iconTools.js`, todas de consulta): `consultarContrato`, `localizarContratos`,
`consultarEstado`, `consultarVigencia`, `consultarPendenciasDocumentais` — cada uma delega ao
Service real (`contratosService`, `contratoDocumentoService`), nunca reimplementa a regra. Ver
`docs/ai/ICON-TOOLS.md`. O escopo em `iconScope.js` é **somente leitura** sobre `contratos`,
`contrato_aditivos`, `reajustes_contratos`, `planos_assistenciais` e as collections de documento de
contrato. Leitura cross-domínio permitida: `pricingService`/projeção comercial (nunca escrita).

## Fronteiras específicas

Fonte de verdade de vigência/config de faturamento — lido por IPAD, IFIN, IDOC, nunca escrito por
eles (herdado de `DOMAINS/CONTRATOS.md`).

## Autonomia atual

**LOW** (`autonomiaAtual = autonomiaMaxima = LOW`, `iconFoundation.js`). Como o escopo é
somente-leitura, nenhuma ação do ICON escreve em collection de negócio.

## Estado de implementação

**IMPLEMENTADO (somente leitura).** Núcleo puro em `apps/agent-runtime/src/iconAgent.js` (recebe
Services por injeção de dependência, nunca importa Service nem PocketBase direto), autorização de
entidade em `iconAuthorization.js`, escopo em `iconScope.js`, tools em `iconTools.js`, bootstrap em
`iconIndex.js`, registro no Agent Registry em `iconFoundation.js` (`parent: 'ISA'`). Conta técnica,
flag `is_agente_icon` e regras de leitura nas migrations 243/246/249. Ver
`docs/ai/ICON-IMPLEMENTATION.md`, `docs/ai/ICON-SPECIFICATION.md`, `docs/ai/ICON-SECURITY.md`.

Serviço de reajuste com nome não confirmado por leitura direta — **PENDENTE** (herdado de
`AGENT-TOPOLOGY.md` §2).
