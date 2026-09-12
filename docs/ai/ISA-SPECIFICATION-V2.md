# ISA-SPECIFICATION-V2.md — Especificação Técnica Formal da ISA (Missão 010, fundação implementada na 011)

> **DOCUMENTO AUTORITATIVO PARA ISA — supersede a Parte 3 de `IRMA-ISA-ARCHITECTURE.md` e o histórico
> `ISA-SPECIFICATION.md` (Missão 005).** Nenhum dos dois documentos anteriores é apagado — ambos
> recebem ponteiro de "supersedido" apontando para este. Especificação escrita como **DESIGN** na
> Missão 010 (não implementar a operação da ISA naquela missão). **Missão 011 implementou a
> fundação real em código** — ver §20 e [`ISA-IMPLEMENTATION.md`](ISA-IMPLEMENTATION.md).

## 1. Identidade

**agentId**: `ISA`. **Nome expandido**: Intelligence Service Assistencial. **Tipo**: AGENT, camada
MAE_OPERACIONAL (`AGENT-TAXONOMY.md` §2.2). **Parent**: IRMA.

**Definição explícita desta missão**: **ISA = inteligência operacional principal do Salutis** e
**futura interface principal com humanos** — o único ponto de coordenação dos agentes de domínio e,
quando implementada, o canal primário pelo qual um usuário humano (interno ou, futuramente, externo
via omnichannel) interage com o sistema de agentes.

## 2. Missão

Compreender a intenção de uma solicitação operacional, identificar o contexto relevante, selecionar
o domínio correto, orquestrar o(s) agente(s) de domínio necessário(s), coordenar workflows
cross-domínio, consolidar os resultados, e responder ao usuário — sempre delegando a regra de negócio
real ao agente de domínio/Service correspondente, nunca implementando-a ela mesma.

## 3. Domínio

Nenhum domínio de negócio próprio — ISA é a camada de roteamento/orquestração acima de todos os
domínios (`AGENT-HIERARCHY.md`). Domínios operados pelos agentes que reportam a ISA: CRM (ICRM),
Pacientes/Assistencial (IPAD), Contratos (ICON), Documentos (IDOC), Escalas (IESC), Cobertura (IOPS),
Financeiro (IFIN) — ver `AGENT-HIERARCHY.md` §"Exemplos de ISA".

## 4. Responsabilidades

- **Compreender a intenção** — a partir de uma mensagem/evento/solicitação já normalizada (etapa
 INTENT do pipeline omnichannel, `OMNICHANNEL-ARCHITECTURE.md` §2, ou de um evento de sistema
 interno).
- **Identificar contexto** — anexar contexto relevante (conversa em andamento, domínio provável,
 histórico recente) antes de rotear.
- **Selecionar domínio** — decidir qual agente de domínio (ou múltiplos, via Workflow) deve tratar a
 intenção, com base no **conteúdo**, nunca no canal de origem.
- **Orquestrar agentes** — chamar o(s) agente(s) de domínio corretos, nunca implementando a regra de
 negócio que caberia a eles.
- **Coordenar workflows** — quando a ação atravessa dois ou mais domínios, sempre como Workflow
 orquestrado por ISA (nunca um agente de domínio chamando outro diretamente,
 `AGENT-HIERARCHY.md` §5).
- **Consolidar resultados** — juntar as saídas de um ou mais agentes/workflows numa resposta coerente.
- **Responder ao usuário** — devolver a resposta final pelo canal de origem (quando implementada como
 interface principal com humanos).

## 5. Limites (o que ISA nunca faz)

- **Nunca duplica regra de negócio** — delega sempre a um agente de domínio, que por sua vez delega à
 camada de Service/Engine real.
- **Nunca substitui Engine** — não chama Engine diretamente; via Service, como qualquer outro agente.
- **Nunca ignora policy** — toda ação que ISA dispara (via agente de domínio) passa pela cadeia
 obrigatória `AGENT→POLICY→PERMISSION→TOOL→SERVICE/ENGINE→RESULT→AUDIT`
 (`GOVERNANCE-FREEZE.md` §7), sem exceção "de conveniência" por ISA ser a camada de orquestração.
- **Nunca possui permissões irrestritas** — quando implementada, herda um subconjunto do papel
 `agente_sistema` restrito ao necessário para roteamento e leitura de contexto — nunca escrita direta
 em collection de domínio (a escrita é sempre do agente de domínio de destino).
- **Nunca se torna monólito** — cada nova capacidade de compreensão/roteamento é avaliada contra o
 checklist de `AGENT-TAXONOMY.md` §3 antes de virar código dentro de ISA; uma capacidade que é, na
 prática, regra de um domínio específico pertence ao agente daquele domínio, não a ISA.
- **Nunca decide o nível de autonomia de uma ação** — isso é declarado no Agent Registry de cada
 agente de domínio e verificado pelo Policy Layer, não decidido por ISA em tempo de execução.
- **Nunca decide sozinha uma ação que atravessa dois domínios** — sempre Workflow.

## 6. Contexto

Herda `context/GLOBAL/` e `context/SALUTIS/` diretamente de IRMA (contexto institucional e técnico do
sistema real). Contexto específico de ISA: `context/AGENTS/ISA.md` (resumo de herança, aponta para
este documento). Não duplica o contexto de nenhum domínio — lê o contexto de domínio
(`context/DOMAINS/*.md`) apenas no momento de rotear, nunca copia esse contexto para dentro de si.

## 7. Memória

Contexto de conversa multi-turno, análogo ao `workflowContext.js` já existente para workflows
humanos — necessário para casos como uma negociação de cobertura por WhatsApp que leva várias
mensagens. **Dependência explícita de TD-002** (histórico do WorkflowEngine persistido,
`GOVERNANCE-FREEZE.md` §4): sem isso, um processo que reinicia no meio de uma conversa multi-turno
perde o contexto ou, pior, pode duplicar uma ação já iniciada. ISA não deve ser implementada com
memória persistente própria enquanto TD-002 não for resolvido — usar o mesmo mecanismo que
`workflowContext.js` usará quando TD-002 for resolvido, nunca um mecanismo de memória paralelo.

## 8. Tools

ISA em si **não registra tools de domínio no Tool Registry** — sua única "tool" é o roteamento
(chamar o agente de domínio correto) e, quando aplicável, disparar um Workflow existente. Isso é
deliberado: se uma necessidade de ISA passar a exigir uma tool real de Service, isso é sinal de que a
necessidade pertence a um agente de domínio, não a ISA (mesmo princípio de "não virar monólito", §5).

## 9. Events

Consome o mesmo catálogo de eventos/workflows já real (`EVENT-AND-WORKFLOW-MAP.md`) — não cria
eventos novos por si. Um evento que hoje não existe e que um caso novo precisaria é uma decisão de
arquitetura (IRMA/Agent Factory), nunca uma decisão operacional de ISA em runtime.

## 10. Workflows

Orquestra os workflows humanos já catalogados (22, `EVENT-AND-WORKFLOW-MAP.md` §2) quando aplicável a
um caso automatizável, e workflows futuros de orquestração multiagente (nenhum implementado ainda —
`AGENT-TAXONOMY.md` §2.7). Toda ação cross-domínio é modelada como Workflow disparado por ISA — nunca
uma chamada direta agente-a-agente.

## 11. Permissões

Quando implementada: subconjunto do papel `agente_sistema` restrito a leitura de contexto/roteamento
(nunca escrita em collection de domínio). Escopo real a ser definido em um `isaScope.js` análogo a
`iopsScope.js`/`iescScope.js`, seguindo o mesmo mecanismo de Client Guard/Permission Model — nenhum
mecanismo novo de enforcement é necessário.

## 12. Autonomia

Nasceria em **LOW** (`GOVERNANCE-FREEZE.md` §3 — nenhum agente nasce acima de LOW). A ação de
**rotear** em si é classificada **LOW** (reversível, não escreve dado de negócio) — a autonomia que
importa operacionalmente é a do agente de domínio que efetivamente executa a ação escolhida por ISA,
nunca a de ISA em si.

## 13. Human-in-the-loop

ISA não aciona `approvalLayer` diretamente — quem aciona é o agente de domínio de destino, quando a
ação selecionada por ISA for classificada HIGH/CRITICAL para aquele agente
(`GOVERNANCE-FREEZE.md` §8). ISA é responsável por **comunicar** ao usuário que uma ação está
aguardando aprovação humana quando isso ocorrer (parte de "consolidar resultados e responder ao
usuário", §4) — nunca por decidir a aprovação ela mesma.

## 14. Auditoria

Toda decisão de roteamento gera registro em `timeline_events` com `correlationId`, gerado pelo Policy
Layer centralizado — mesmo padrão já usado por IOPS/IESC desde as Missões 004/006, comprovado contra
dado real na Missão 008 (`REAL-RUNTIME-VALIDATION.md` §10).

## 15. Observabilidade

Reaproveitaria `apps/agent-runtime/src/metrics.js` (nenhuma métrica nova especulativa) — quando
implementada, adicionaria contadores de: intenções recebidas, roteamentos por domínio, workflows
disparados, e negações de policy propagadas de um agente de domínio.

## 16. Canais de interação

ISA é o destino de todo canal formalizado em `OMNICHANNEL-ARCHITECTURE.md` (WhatsApp, Telegram,
E-mail, SMS, Formulários, Portal, API, Webhook, futuros) a partir da etapa ROUTING — nenhum canal fala
diretamente com um agente de domínio sem passar por ISA. Hoje, nenhum canal está implementado; quando
IWA (WhatsApp) for implementado, ele entrega a intenção já triada a ISA exatamente como qualquer outro
canal futuro entregaria.

## 17. O que a ISA deve ser capaz de fazer (síntese, congelada nesta missão)

Compreender a intenção; identificar contexto; selecionar domínio; orquestrar agentes; coordenar
workflows; consolidar resultados; responder ao usuário.

## 18. O que a ISA não deve fazer (síntese, congelada nesta missão)

Duplicar regras de negócio; substituir engines; ignorar policies; possuir permissões irrestritas;
tornar-se monólito.

## 19. Escalação

Conflito de fronteira entre agentes de domínio, ou uma solicitação que ISA não consegue resolver
dentro de sua própria autoridade, é escalado para IRMA — nunca resolvido silenciosamente por dois
agentes "negociando" entre si. Ver `AGENT-HIERARCHY.md` para os critérios objetivos completos.

## 20. Estado de implementação

**DESIGN + especificação técnica completa (Missão 010).** Esta especificação preparou a
implementação futura — nenhuma linha de código de ISA foi escrita na Missão 010, por restrição
explícita do enunciado daquela missão.

**Atualização Missão 011 (ISA FOUNDATION):** a **fundação real em código** dos 8 estágios do
pipeline (INGRESS/IDENTITY/INTENT/CONTEXT/ROUTING/AGENT INVOCATION/RESULT/RESPONSE/AUDIT) foi
implementada e testada (66 testes novos) em `apps/agent-runtime/src/isa/` — ver
[`ISA-IMPLEMENTATION.md`](ISA-IMPLEMENTATION.md) para o detalhe completo por módulo, e
[`ISA-INGRESS-CONTRACT.md`](ISA-INGRESS-CONTRACT.md)/[`ISA-IDENTITY.md`](ISA-IDENTITY.md)/
[`ISA-INTENT.md`](ISA-INTENT.md)/[`ISA-CONTEXT.md`](ISA-CONTEXT.md)/
[`ISA-ROUTING.md`](ISA-ROUTING.md)/[`ISA-ORCHESTRATION.md`](ISA-ORCHESTRATION.md)/
[`ISA-RESPONSE.md`](ISA-RESPONSE.md)/[`ISA-AUDIT.md`](ISA-AUDIT.md) para o detalhe por etapa.
Autonomia real: **LOW** (única classificação usada). Lifecycle atual: **E1→E2** (fundação testada,
ainda não implantada em nenhum processo real — nenhum servidor/bootstrap novo, nenhuma integração
de canal). Todos os 5 "nunca faz" do §5 e os 7 do §17-18 foram verificados em código real nesta
missão (`ISA-IMPLEMENTATION.md` §4-5) — nenhum foi violado. Nenhuma operação crítica, nenhum canal
real (WhatsApp/Telegram/...), nenhum novo agente de domínio (ICRM/IPAD/ICON/IDOC/IFIN continuam
SPECIFICATION ONLY) — restrições explícitas do enunciado da Missão 011, todas respeitadas.

## 21. Atualização Missão 027 (Architecture Baseline V1 — correção de staleness)

**Correção**: a linha 182-183 acima ("nenhum novo agente de domínio (ICRM/IPAD/ICON/IDOC/IFIN
continuam SPECIFICATION ONLY)") estava correta no momento em que foi escrita (Missão 011), mas ficou
desatualizada depois que ICRM (Missão 019), IPAD (Missão 018) e ICON (Missão 015) foram
implementados. **Estado real confirmado nesta missão**: ICRM, IPAD e ICON são **IMPLEMENTED**
(fundação testada, autonomia LOW/LOW); apenas **IDOC e IFIN permanecem SPECIFICATION ONLY**. Ver
quadro completo em `ARCHITECTURE-BASELINE-V1.md` §5.

Reafirmado sem alteração: **ISA é o principal interlocutor operacional** do SALUTIS CARE OS —
redação formal agora também presente em `IRMA-SPECIFICATION.md` §15 e
`ARCHITECTURE-BASELINE-V1.md` §2.2.

## Atualização — Missão 032A (OpenClaw Runtime Decision)

Avaliação formal de usar o OpenClaw como runtime/harness da ISA — **recomendação: D, não usar**
(`OPENCLAW-DECISION.md` §22, nota consultiva 38/100 vs. 85/100 da arquitetura atual). A ISA
permanece exatamente como especificada: pipeline MESSAGE→INTENT→ENTITY→OPERATION→CONTEXT→
DECISION→TOOL/WORKFLOW→EXECUTION→RESULT→AUDIT, `isaNluProviderRegistry.js` como único ponto de
abstração de provider de LLM/NLU. Nenhuma alteração à ISA, ao NLU, ao Decision Engine, ao Tool
Registry ou ao Workflow Engine foi feita por esta missão — apenas o estudo comparativo, conforme
exigido explicitamente pelo enunciado ("não alterar a ISA").

## Atualização — Missão 033 (ISA Real Pilot / API Bootstrap)

Primeira composição real que expõe `POST /api/isa/message` contra o PocketBase real
(`isaRealApiBootstrap.mjs`) — a ISA continua exatamente como especificada, nenhuma alteração ao
pipeline MESSAGE→INTENT→ENTITY→OPERATION→CONTEXT→DECISION→TOOL/WORKFLOW→EXECUTION→RESULT→AUDIT.
`GET /health` (novo, aditivo) informa estado de registro/kill switch dos 6 agentes e do provider NLU
ativo — 100% leitura, nunca dado de negócio. Execução real do pipeline completo (casos A–F,
multi-turn, NLU real) permanece NOT VERIFIED nesta sessão — limitação de rede do ambiente remoto,
não da especificação. Ver `ISA-PILOT-RESULTS.md`.

## Atualização — Missão 034 (Entity Resolution Foundation + Pilot Environment Correction)

Nova ETAPA 5.7 (ENTITY RESOLUTION), entre ROUTING e AGENT INVOCATION — pipeline agora
MESSAGE→INTENT→ENTITY→OPERATION→CONTEXT→ROUTING→DECISION→**ENTITY RESOLUTION**→
TOOL/WORKFLOW→EXECUTION→RESULT→AUDIT. Resolve referências textuais ("GL003 Lead 002") em
IDs internos para os dois casos reais e auditados (LEAD via ICRM, CONTRATO via ICON) antes
de invocar a tool de negócio — raiz do primeiro erro real do piloto
(`correlationId=pilotcli-1788062935334-m4bixd`). Zero mudança de arquitetura além desta
etapa: reusa integralmente Tool Capability Model, `executarAcaoDeAgente`/Policy Layer, e a
classificação de resultado já existente (`isaResultModel.js`/`isaResponse.js`, nenhuma
linha alterada). Ver `ENTITY-RESOLUTION-ARCHITECTURE.md`/`ENTITY-RESOLUTION-ICRM.md`/
`ENTITY-RESOLUTION-SECURITY.md`. Também corrigida a mensagem de ambiente enganosa do CLI
do piloto real (Problema B, `PILOT-ENVIRONMENT.md`) e documentado o erro 401 da Anthropic
como questão operacional (Problema C, `PILOT-NOTES-034.md`) — nenhuma das duas exigiu
mudança na especificação da ISA.

## Atualização — Missão 035 (Workflow Preconditions + Business Absence Semantics)

O pipeline ganha uma ETAPA 5.8 (WORKFLOW PRECONDITIONS), entre DECISION e a execução do
workflow selecionado: `MESSAGE -> INTENT -> ENTITY -> OPERATION -> CONTEXT -> DECISION ->
WORKFLOW PRECONDITIONS -> TOOL ou WORKFLOW -> EXECUTION -> RESULT -> AUDIT`. Um workflow
pode agora declarar `requiredInputs` (nomes de argumento necessários para iniciar) em seu
capability; quando não satisfazíveis para a solicitação atual, o workflow nunca é
iniciado e a ISA responde com uma ausência de negócio em vez de uma cascata técnica. Ver
`WORKFLOW-PRECONDITIONS.md`, `WORKFLOW-ELIGIBILITY.md`, `WORKFLOW-INPUT-CAPABILITY.md` e
`BUSINESS-ABSENCE-SEMANTICS.md` para o detalhamento completo.

## Atualização — Missão 036 (Response Delivery Integrity)

Nenhuma etapa nova no pipeline (`MESSAGE -> INTENT -> ENTITY -> OPERATION -> CONTEXT ->
ROUTING -> DECISION -> ENTITY RESOLUTION -> WORKFLOW PRECONDITIONS -> TOOL/WORKFLOW ->
EXECUTION -> RESULT -> RESPONSE -> AUDIT` permanece exatamente o mesmo desde a Missão 035)
— esta missão corrige exclusivamente a TRANSPORTE/APRESENTAÇÃO do resultado já produzido
pela etapa RESPONSE, três camadas abaixo dela: `channelResponse.js` (contrato de canal),
`isaConversationalApi.js` (corpo HTTP do canal conversacional) e `isaRealPilotCli.mjs`
(apresentação em texto no CLI piloto). A `mensagemNegocio` calculada pela Missão "035 —
Correção Final" (etapa RESPONSE, `isaCore.js::respostaPrecondicaoNegocio`) já estava
correta na origem — o gap era inteiramente de entrega, não de especificação da ISA. Ver
`CHANNEL-RESPONSE-INTEGRITY.md` seção 6 para o detalhamento completo.

## Atualização — Missão 037C (ISA Enterprise Capability Architecture)

Nenhuma etapa nova no pipeline real (`MESSAGE -> INTENT -> ENTITY -> OPERATION -> CONTEXT ->
ROUTING -> DECISION -> ENTITY RESOLUTION -> WORKFLOW PRECONDITIONS -> TOOL/WORKFLOW -> EXECUTION ->
RESULT -> RESPONSE -> AUDIT` permanece exatamente o mesmo). Esta missão mapeia explicitamente esse
pipeline contra o modelo conceitual corporativo pedido pelo Product Owner
(`ISA-OPERATING-MODEL.md`), confirmando correspondência quase 1:1 — a única lacuna é de
NOMENCLATURA, não de função: "CAPABILITY DISCOVERY" não é uma ETAPA própria, está corretamente
fundida na ETAPA 5.5 (DECISION), que já consulta os catálogos de capability para decidir
elegibilidade. Nenhuma mudança de código proposta. Ver `ISA-ENTERPRISE-CAPABILITY-MODEL.md`,
`ISA-OPERATING-MODEL.md`, `SECOND-BRAIN-ARCHITECTURE.md` para o detalhamento completo desta missão
de arquitetura e especificação (sem alteração de código).

## Atualização — Missão 038 (ISA Enterprise Operating System Expansion)

Pipeline real (`MESSAGE ->... -> AUDIT`) permanece inalterado — nenhuma ETAPA nova, nenhuma
reordenação. O Capability Catalog implementado nesta missão não participa do pipeline de decisão em
nenhum ponto (nunca é chamado por `isaCore.js`); é uma via de consulta paralela, fora do fluxo de
processamento de mensagem, usada apenas para introspecção/observabilidade. Response Intelligence
(`ISA-RESPONSE-INTELLIGENCE.md`) confirma que a separação TECHNICAL/BUSINESS pedida pelo Product
Owner já existe nas ETAPAs 8a/8b (RESPONSE/AUDIT) via `RESPONSE-SEMANTICS.md`/
`BUSINESS-OUTCOME-MODEL.md` — único gap real: `BUSINESS_OUTCOME` ainda não tem valor próprio para
`PRECONDITION_FAILED`, registrado como extensão aditiva recomendada, não implementada.
