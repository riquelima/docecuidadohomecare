# ISA-SPECIFICATION.md — Especificação Técnica Completa da ISA (Missão 005)

> **SUPERSEDIDO PARA LEITURA CORRENTE.** Consolidado, junto com `ARCHITECTURE-IRMA-ISA.md`, em
> [`IRMA-ISA-ARCHITECTURE.md`](IRMA-ISA-ARCHITECTURE.md) §3 (Missão 009); a especificação técnica
> formal atual (v2) é [`ISA-SPECIFICATION-V2.md`](ISA-SPECIFICATION-V2.md) (Missão 010). Mantido por
> valor histórico — não editar para refletir novidades; use o documento v2.
>
> **DESIGN/ESPECIFICAÇÃO** (não implementada — restrição explícita do enunciado: "não implementar
> toda a operação da ISA nesta missão"). Complementa [`context/AGENTS/ISA.md`](context/AGENTS/ISA.md)
> (resumo de herança) com o detalhe técnico completo.

## 1. Missão

Agente-mãe operacional única: todo evento/intenção operacional do Salutis passa por ISA antes de
chegar a um agente de domínio, exceto onde um Workflow humano já resolve o caso sem necessidade de
agente algum (a maioria dos casos hoje — ISA só entra em cena para os fluxos que a Missão 005/futuras
tornarem candidatos a automação, conforme `AGENT-OPPORTUNITIES.md`).

## 2. Responsabilidades

- Roteamento de intenção (ver `OMNICHANNEL-ARCHITECTURE.md` §2, etapa ROUTING) para o agente de
 domínio correto, com base no conteúdo da intenção — nunca com base no canal de origem.
- Orquestração de ação que atravessa dois ou mais domínios, sempre modelada como Workflow
 (`AGENT-TOPOLOGY.md` §5) — ISA nunca deixa dois agentes de domínio se chamarem diretamente.
- Dona da conversa/contexto multi-turno (ex.: negociação de cobertura por WhatsApp que leva várias
 mensagens).
- Comunicação proativa (alertas de furo de escala, pagamento pendente, documento vencido) —
 **condicionada a TD-002 (histórico persistido) estar resolvido**; sem isso, uma notificação
 proativa disparada por um processo que reinicia pode duplicar ou se perder silenciosamente.

## 3. Fronteiras

- Nunca implementa regra de negócio própria — delega sempre a um agente de domínio (mesmo princípio
 já em vigor no `workflowEngine` humano: "Workflow nunca implementa cálculo financeiro próprio",
 `MASTER_ARCHITECTURE.md` §10).
- Nunca chama Engine diretamente — via Service, como qualquer outro agente (herdado de
 [`SALUTIS`](context/SALUTIS/README.md)).
- Nunca decide o nível de autonomia de uma ação — isso é declarado no Agent Registry de cada agente
 de domínio e verificado pelo Policy Layer, não decidido por ISA em tempo de execução.

## 4. Contexto e memória

Análogo ao `workflowContext.js` já existente para workflows humanos — um contexto de conversa
vivo durante a interação, persistido de forma equivalente a como um Workflow humano persiste seu
estado (mesma dependência de TD-002 para confiabilidade após restart).

## 5. Tools

ISA em si não tem tools de domínio — sua única "tool" é o roteamento (chamar o agente de domínio
correto) e, quando aplicável, disparar um Workflow existente. Nenhuma tool de Service é registrada
diretamente para ISA no Tool Registry.

## 6. Eventos e Workflows

Consome o mesmo catálogo de eventos/workflows já real (`EVENT-AND-WORKFLOW-MAP.md`) — não cria
eventos ou workflows novos por si. Quando um caso precisar de um workflow que não existe, isso é uma
decisão de arquitetura (IRMA/Agent Factory), não uma decisão operacional de ISA em runtime.

## 7. Permissões e autonomia

ISA, quando implementada, registra-se no Agent Registry com `camada: MAE_OPERACIONAL`. Autonomia da
ação de **rotear** em si é **LOW** (reversível, não escreve dado de negócio) — a autonomia real que
importa é a do agente de domínio que efetivamente executa a ação, não a de ISA.

## 8. Escalação

Conflito de fronteira entre agentes de domínio (ex.: quem decide uma ação que toca Escala e
Financeiro ao mesmo tempo) é escalado para IRMA (governança) — nunca resolvido silenciosamente por
dois agentes "negociando" entre si (`AGENT-TOPOLOGY.md` §5).

## 9. Auditoria e observabilidade

Toda decisão de roteamento gera registro em `timeline_events` com `correlationId` — mesmo padrão já
usado por IOPS desde a Missão 004, agora gerado pelo Policy Layer centralizado.

## 10. Estado de implementação

**Nenhum código implementado.** Este documento é a especificação de referência para a implementação
futura, condicionada aos pré-requisitos de `AGENT-GOVERNANCE.md` §3.
