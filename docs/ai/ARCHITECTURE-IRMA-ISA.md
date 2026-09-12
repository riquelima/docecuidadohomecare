# ARCHITECTURE-IRMA-ISA.md — Arquitetura-Alvo do Agent OS

> **SUPERSEDIDO PARA LEITURA CORRENTE (Missão 009)**: o conteúdo deste documento foi consolidado,
> junto com `ISA-SPECIFICATION.md`, em [`IRMA-ISA-ARCHITECTURE.md`](IRMA-ISA-ARCHITECTURE.md), que
> soma o estado real de implementação confirmado pelas Missões 006-008. Este arquivo é mantido por
> valor histórico (registro da proposta original da Missão 002) — não editar para refletir novidades;
> use o documento consolidado.
>
> Arquitetura proposta (INFERIDO/DESIGN — nenhuma linha de código implementada). Ancorada nos fatos
> de `DISCOVERY-SALUTIS.md` e desenhada para reaproveitar, não substituir, a visão ISA já registrada
> em. Convenção CONFIRMADO/INFERIDO/PENDENTE em `MAPA.md`.

## 1. Princípio Central

**Reaproveitar a visão, formalizar a hierarquia que faltava.** O projeto já decidiu (roadmap
v2.0.0, `MASTER_ARCHITECTURE.md` §12) que a IA operacional se chama **ISA**. Esta missão não propõe
renomear isso. O que faltava — e é o objeto central desta missão — é uma camada acima da ISA que
trate **engenharia, governança, arquitetura, segurança, QA, automação e evolução do próprio Agent
OS** como responsabilidade própria, separada da operação do dia a dia. Essa camada é a **IRMA**.

```
IRMA (Intelligence Resource Master)
 │ estratégia · engenharia · arquitetura · governança · segurança · QA · automação · Agent Factory
 │ NÃO executa operação do negócio — é meta-nível
 ▼
ISA (Intelligence Service Assistencial)
 │ gestora operacional única — orquestra os agentes de domínio, é o único ponto de entrada
 │ operacional (hoje: WhatsApp como canal principal, por decisão já registrada no roadmap)
 ▼
Agentes de Domínio (ICRM · IPAD · ICON · IDOC · IESC · IOPS · IFIN)
 │ um por domínio de negócio já mapeado em DISCOVERY-SALUTIS.md §10
 ▼
Agentes Especialistas (subordinados quando um domínio precisa de contexto/canal/tools próprios
 │ ex.: IWA — Intelligence WhatsApp Agent, subordinado a ICRM para captação de leads)
 ▼
Workflows / Eventos / Tools
 │ workflowEngine (22 workflows reais), domainEvents + Realtime Foundation, Services como
 │ única porta de ferramenta ("tool" = chamada a um Service existente, nunca a um Engine direto)
 ▼
Salutis Core
 (PocketBase + Engines + Services + Collections — o sistema real descrito em DISCOVERY-SALUTIS.md)
```

## 2. IRMA — Responsabilidades e Fronteiras

**DESIGN.** IRMA não tem estado operacional de negócio (não sabe "quantos plantões estão em aberto
hoje") — sua unidade de trabalho é o **sistema de agentes em si**:

- **Estratégia/Arquitetura**: manter a topologia de agentes (`AGENT-TOPOLOGY.md`) atualizada
 conforme o sistema real evolui; é a única autoridade que pode aprovar a criação de um novo agente
 de domínio ou especialista (mesmo princípio de governança já em vigor para Engines/Services —
 `MASTER_ARCHITECTURE.md` §16: "nenhuma nova collection/engine/service/workflow sem EPIC de
 arquitetura do domínio correspondente" — **este mesmo princípio se estende a agentes**).
- **Agent Factory**: processo formal e repetível para nascer um novo agente — template de
 responsabilidade, fronteiras, tools permitidas, nível de autonomia inicial (sempre LOW ao nascer,
 nunca herdando autonomia de um agente irmão), plano de teste antes de produção.
- **Segurança**: dona da política de quais Services cada agente pode chamar, dos limites de RBAC que
 um agente herda (nunca mais privilégio do que o papel humano que ele representa — ver §5), e da
 postura fail-closed obrigatória em qualquer novo ponto de integração (mesmo padrão já usado por
 `captchaService.js`, ver `DISCOVERY-SALUTIS.md` §8).
- **QA**: dona do requisito de que todo agente novo rode primeiro em modo shadow/observador (sem
 escrita) por um período mínimo definido pelo PO, com métricas de precisão registradas antes de
 qualquer autonomia real (ver `AUTONOMY-GOVERNANCE.md`).
- **Governança**: mantém `AGENT-OPPORTUNITIES.md`/`GAPS-DEPENDENCIES-RISKS.md` vivos, arbitra
 conflitos de fronteira entre agentes de domínio (ex.: quem decide uma ação que toca Escala e
 Financeiro ao mesmo tempo — ver `AGENT-TOPOLOGY.md` §5).
- **Automação/Evolução do Agent OS**: dona do backlog técnico específico de infraestrutura de
 agentes (ex.: TD-001/TD-002 do WorkflowEngine tornam-se pré-requisitos de IRMA antes de qualquer
 agente ganhar autonomia acima de LOW — ver `DISCOVERY-SALUTIS.md` §7).

**O que IRMA nunca faz**: não chama Services de negócio diretamente, não toma decisão operacional
sobre um caso concreto (isso é ISA/agentes de domínio), não é um segundo canal de atendimento.

## 3. ISA — Responsabilidades e Fronteiras

**DESIGN**, consistente com o já registrado em `ROADMAP_OFICIAL.md` v2.0.0. ISA é a **agente-mãe
operacional** — único ponto de coordenação dos agentes de domínio, único canal externo (hoje:
WhatsApp, por decisão já tomada no roadmap; e-mail/SMS como secundários também já previstos):

- Recebe a intenção (mensagem de WhatsApp, evento de sistema, ou solicitação de um usuário interno)
 e roteia para o(s) agente(s) de domínio corretos.
- Nunca implementa regra de negócio própria — delega sempre a um agente de domínio, que por sua vez
 delega à camada de Service/Engine real (mesmo princípio já em vigor para o `workflowEngine`
 humano: "Workflow nunca implementa cálculo financeiro próprio — sempre delega a `financialEngine`",
 `MASTER_ARCHITECTURE.md` §10 — este projeto já tem o hábito arquitetural certo para isso).
- É o dono da conversa/contexto multi-turno (ex.: uma negociação de cobertura por WhatsApp que leva
 várias mensagens) — analógico ao `workflowContext.js` já existente para workflows humanos.
- É responsável por comunicação proativa (alertas de furo de escala, pagamento pendente, documento
 vencido — todos já listados no roadmap) — mas **só pode disparar isso se a camada de eventos
 confiável existir**, ver §4.

## 4. Integração com a Camada Real (Salutis Core)

**Regra de integração (DESIGN, derivada diretamente da regra já em vigor para UI):** agentes
conversam com o Salutis Core **exclusivamente via Services**, nunca via Engine diretamente. Um
"tool" de agente é, na prática, uma função de Service já existente (ex.: `coverageService.
buscarCobertura`) exposta através de um gateway de agente. Isso preserva de graça toda a validação,
toda a regra de camada, e todo o teste já escrito para essas funções — o agente não reimplementa
nada, apenas decide **quando** chamar e **o que fazer com o resultado**.

```
Agente de Domínio
 │ (chamada equivalente a uma chamada de Service, nunca de Engine)
 ▼
Service (mesma camada que Hooks/Pages já usam — services/*.js)
 │
 ▼
Engine (puro) ──► PocketBase
```

**Lacuna de infraestrutura confirmada (`DISCOVERY-SALUTIS.md` §6.4)**: hoje não existe nenhum
processo backend (Node worker, função serverless, ou similar) capaz de executar esse gateway fora do
navegador de um usuário. Todo o domínio de negócio roda em `apps/web` (SPA React) — não há um
"segundo processo" onde IRMA/ISA/agentes rodariam hoje. Isso é uma decisão de infraestrutura que
**esta missão não resolve** (está fora do escopo de discovery/arquitetura pura pedido), mas que deve
ser registrada como pré-requisito técnico central:

- **Opção A** — Novo serviço backend dedicado (Node, ou função serverless) que reusa os Services
 existentes (eles já não dependem de React — são módulos JS puros de IO sobre o SDK PocketBase,
 confirmado por leitura de `pricingService.js`/`coverageService.js`) rodando fora do navegador,
 autenticado com um usuário técnico de papel próprio (ver §5).
- **Opção B** — `pb_hooks/*.pb.js` (JSVM do próprio PocketBase, já usado para 18 hooks reais) como
 ponto de execução de lógica de agente simples (ex.: triagem de alerta) — mais leve, mas com
 limitações de runtime (sem acesso a LLM externo diretamente do JSVM do PocketBase sem uma chamada
 HTTP de saída, a confirmar se o ambiente permite).
- **Opção C** — Híbrido: `pb_hooks` para gatilhos/triagem de baixo risco (LOW), serviço backend
 dedicado para orquestração de agente com LLM e ferramentas (ISA e agentes de domínio).

Esta ADR de infraestrutura **não é decidida por esta missão** (READ-ONLY, sem autoridade para
comprometer stack) — está registrada como a primeira decisão bloqueadora para `DECISIONS.md` e
`GAPS-DEPENDENCIES-RISKS.md`.

## 5. Segurança e RBAC para Agentes

**DESIGN, derivado do RBAC real (`DISCOVERY-SALUTIS.md` §5).** Nenhum agente deve ter um papel mais
privilegiado que `admin` implícito. Recomenda-se um **9º papel funcional** dedicado,
`agente_sistema` (ou equivalente), com API Rules próprias e explícitas por collection — nunca
reutilizar a conta/senha de um usuário humano nem o superusuário do PocketBase (o mesmo tipo de
achado do item S-001, ver `DISCOVERY-SALUTIS.md` §8, deve ser evitado desde o desenho). Cada agente
de domínio herda um subconjunto desse papel, nunca o superconjunto (ex.: IFIN nunca deveria ter
permissão de escrita em `pacientes`).

## 6. Observabilidade e Auditoria

Toda ação de agente (sugestão, decisão, escrita) deve gerar um registro em `timeline_events`
(collection já existente, já append-only/imutável desde a migration 176) com `actorId` identificando
o agente (nunca a string genérica `'Sistema'` — mesma correção de nomenclatura que o próprio Night
Shift já aplicou ao conceito de `actorId` no envelope de evento, `ADR-002 v2` §9.7). Isso é
consistente e reaproveita infraestrutura real, mas depende de TD-002 (histórico do WorkflowEngine
persistido) ser resolvido antes de qualquer agente ganhar autonomia MEDIUM/HIGH — ver
`AUTONOMY-GOVERNANCE.md`.

## 7. Por que não propor uma quinta camada nem renomear nada existente

Esta missão avaliou e descartou explicitamente:

- **Renomear ISA** para bater com "Intelligence Service Assistencial" do enunciado da missão em vez
 de "Inteligência Salutis Assistencial" já registrado no roadmap. **Decisão: manter o nome e
 significado já em produção documental** (`ROADMAP_OFICIAL.md`) — o enunciado desta missão usa a
 sigla ISA de forma compatível; a expansão exata do nome é irrelevante frente ao princípio já
 aprovado pelo PO. Trocar o significado geraria uma segunda fonte de verdade divergente, o mesmo
 padrão de erro que a documentação de governança deste projeto já identifica e corrige
 ativamente em outros pontos (`FONTE_DA_VERDADE.md`).
- **Pular a camada ISA e ligar IRMA direto nos agentes de domínio.** Rejeitado: misturaria
 responsabilidade de meta-nível (IRMA) com orquestração operacional (ISA), quebrando exatamente o
 tipo de separação de responsabilidade que este projeto já demonstra valorizar em toda a sua
 arquitetura de Engine/Service (`ENGINE_BOUNDARIES.md`).
