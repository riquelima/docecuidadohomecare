# ISA-ROUTING.md — Routing determinístico (Missão 011)

> **NOVO.** Código: `apps/agent-runtime/src/isa/isaRouting.js`. Testes:
> (6 testes). Implementa o enunciado seção 6.

## 1. Desenho: determinístico, por palavra-chave, sem regra de negócio

Mesmo racional de `isaIntent.js` — casamento lexical de dominio contra a mensagem, dado (tabela)
em vez de lógica. O routing decide **para qual domínio** uma solicitação parece ir, nunca **o que
fazer** dentro dele.

## 2. Mapa de domínio → agente (7 domínios de agente sob ISA)

`CRM→ICRM · PATIENTS→IPAD · CONTRACTS→ICON · DOCUMENTS→IDOC · SCALE→IESC · OPERATIONS→IOPS ·
FINANCE→IFIN` — espelha exatamente `AGENT-HIERARCHY.md`/`AGENT-REGISTRY.md` Parte 2. `registrado`
é calculado em tempo real via `agentRegistry.obterAgente(agentId)` (agent-os-core) — nunca
hardcoded — hoje só IOPS e IESC retornam `true` (os 2 únicos agentes de domínio implementados).

## 3. Estados de roteamento

| Estado | Quando | Comportamento |
|---|---|---|
| `ROUTED` | Exatamente 1 domínio de agente detectado | Segue para AGENT INVOCATION |
| `MULTI_DOMAIN` | Mais de 1 domínio de agente detectado | Produz uma **coleção** de destinos — nunca escolhe arbitrariamente um só (enunciado seção 6) |
| `NEEDS_CLARIFICATION` | Nenhuma palavra-chave de domínio reconhecida | **Não executa nenhuma ação** (enunciado: "não executar ação quando o routing não for confiável") |
| `UNSUPPORTED` | Domínio reconhecido é uma frente corporativa de IRMA (Marketing/RH/Jurídico/Administrativo), não um domínio de ISA | Nenhuma invocação — essas frentes nunca são agentes de domínio sob ISA (`AGENT-HIERARCHY.md` §3; PD-27) |

## 4. Por que Marketing/RH/Jurídico/Administrativo produzem UNSUPPORTED (não é bug)

O enunciado desta missão pede explicitamente para reconhecer esses domínios "futuramente". A
fronteira arquitetural (`GOVERNANCE-FREEZE.md` §14, PD-27) já decidiu que essas 9 frentes
corporativas recebem apenas *registry lógico* sob IRMA — nunca um agente real sob ISA. Reconhecer
a palavra sem resolver um `agentId` é a fronteira sendo respeitada em código, não uma lacuna.

## 5. Multi-domínio — exemplo real testado

Mensagem "preciso alterar o contrato e verificar a fatura em aberto" → `MULTI_DOMAIN` com destinos
`CONTRACTS→ICON` (não implementado) e `FINANCE→IFIN`. Cada destino é resolvido de forma
independente por `isaOrchestration.js` — a falha ou ausência de um nunca bloqueia o outro.

## 6. Limitação conhecida

Palavras-chave sobrepostas entre domínios (ex.: uma mensagem que mencione "paciente" E "contrato")
produzem `MULTI_DOMAIN` mesmo quando a intenção real do usuário seria um único domínio — aceitável
para uma fundação: o pior caso é uma tentativa extra de invocação a um agente não implementado
(retorna pendência, nunca um erro real), nunca uma ação incorreta.
