# ISA — Intelligence Service Assistencial

> **Herda de**: [IRMA](IRMA.md). Fonte de verdade: `docs/ai/ISA-SPECIFICATION-V2.md`
> (especificação técnica formal atual — identidade/contexto/memória/tools/events/workflows/
> permissões/autonomia/HITL/auditoria/observabilidade/canais), `docs/ai/ARCHITECTURE-IRMA-ISA.md` §3
> (topologia), `docs/ai/AGENT-HIERARCHY.md` (fronteira IRMA↔ISA), `docs/ai/OMNICHANNEL-ARCHITECTURE.md`,
> `docs/ai/ISA-IMPLEMENTATION.md` (fundação real em código), `docs/ai/OMNICHANNEL-FOUNDATION.md`
> (canal API/HTTP sobre essa fundação).

## Missão

Agente-mãe operacional — único ponto de coordenação dos agentes de domínio, único canal externo de
entrada operacional (WhatsApp como canal principal — prioridade de produto registrada em
`docs/governanca/ESTRATEGIA_PRODUTO.md`; e-mail/SMS como secundários).

## Responsabilidades (resumo — especificação completa em `ISA-SPECIFICATION.md`)

Recebe intenção (mensagem, evento de sistema, solicitação interna) e roteia ao(s) agente(s) de
domínio corretos; nunca implementa regra de negócio própria (delega sempre); dona da
conversa/contexto multi-turno; responsável por comunicação proativa — condicionada à camada de
eventos confiável existir (TD-002).

## Fronteiras

Nunca chama Engine diretamente (via Service, herdado de [`SALUTIS`](../SALUTIS/README.md)). Nunca
decide sozinha uma ação que atravessa dois domínios de agente — isso é modelado como Workflow
orquestrado por ela chamando os agentes de domínio em sequência, nunca um agente de domínio chamando
outro diretamente (`AGENT-TOPOLOGY.md` §5).

## Domínios que reportam a ISA

[ICRM](ICRM.md), [IPAD](IPAD.md), [ICON](ICON.md), [IDOC](IDOC.md), [IESC](IESC.md),
[IOPS](IOPS.md), [IFIN](IFIN.md).

## Canal de entrada

[IWA](IWA.md) é o agente de entrada WhatsApp que alimenta ISA com intenção já triada — IWA não é
descendente operacional de ISA no sentido de domínio, é a camada INGRESS que antecede o roteamento
de ISA (ver `OMNICHANNEL-ARCHITECTURE.md`).

## Autonomia

Não executa ação de negócio diretamente — sua "ação" é rotear. Nível de risco do roteamento em si:
**LOW** (decisão reversível, não escreve dado de negócio). Não há autonomia acima de LOW
implementada.

## Estado de implementação

**Especificação completa** em `ISA-SPECIFICATION.md` e `ISA-SPECIFICATION-V2.md`. **Fundação real
em código** (`ISA-IMPLEMENTATION.md`): os 8 estágios do pipeline (INGRESS/IDENTITY/INTENT/CONTEXT/
ROUTING/AGENT INVOCATION/RESULT/RESPONSE/AUDIT) existem em `apps/agent-runtime/src/isa/`, com
autonomia LOW e sem nenhuma operação crítica. Sobre essa fundação há um canal de entrada externa —
API/HTTP (`apps/agent-runtime/src/isa/channel/`, `OMNICHANNEL-FOUNDATION.md`) — que não está
implantado em nenhum processo de produção: a capacidade existe em código, mas subir o servidor real
é PD-28, pendência operacional. WhatsApp permanece apenas um valor de campo aceito pelo contrato,
sem nenhuma integração real por parte da ISA.
