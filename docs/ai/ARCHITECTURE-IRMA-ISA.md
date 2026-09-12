# Arquitetura-Alvo do Agent OS

> **SUPERSEDIDO PARA LEITURA CORRENTE**: o conteúdo deste documento foi consolidado,
> junto com `ISA-SPECIFICATION.md`, em [`IRMA-ISA-ARCHITECTURE.md`](IRMA-ISA-ARCHITECTURE.md), que
> soma o estado real de implementação. Para o estado atual, use o documento consolidado e
> `ARCHITECTURE-BASELINE-V1.md`.
>
> O que fica aqui é a arquitetura-alvo original: a proposta de hierarquia IRMA→ISA→domínio, desenhada
> para reaproveitar — nunca substituir — a visão ISA já registrada no roadmap do produto.

## 1. Princípio Central

**Reaproveitar a visão, formalizar a hierarquia que faltava.** O projeto já decidiu, no roadmap de
produto, que a IA operacional se chama **ISA**; esse nome não muda. O que faltava é uma camada acima
da ISA que trate **engenharia, governança, arquitetura, segurança, QA, automação e evolução do
próprio Agent OS** como responsabilidade própria, separada da operação do dia a dia. Essa camada é a
**IRMA**.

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
 │ um por domínio de negócio real do Salutis
 ▼
Agentes Especialistas (subordinados quando um domínio precisa de contexto/canal/tools próprios;
 │ o IWA é a exceção: agente de canal que reporta a ISA, nunca a um domínio — ver
 │ AGENT-TOPOLOGY.md §3)
 ▼
Workflows / Eventos / Tools
 │ workflowEngine (22 workflows reais), domainEvents + Realtime Foundation, Services como
 │ única porta de ferramenta ("tool" = chamada a um Service existente, nunca a um Engine direto)
 ▼
Salutis Core
 (PocketBase + Engines + Services + Collections — os componentes internos do SALUTIS CARE OS)
```

## 2. IRMA — Responsabilidades e Fronteiras

**DESIGN.** IRMA não tem estado operacional de negócio (não sabe "quantos plantões estão em aberto
hoje") — sua unidade de trabalho é o **sistema de agentes em si**:

- **Estratégia/Arquitetura**: manter a topologia de agentes (`AGENT-TOPOLOGY.md`) atualizada
 conforme o sistema real evolui; é a única autoridade que pode aprovar a criação de um novo agente
 de domínio ou especialista. É o mesmo princípio de governança já em vigor para Engines e
 Services — nenhuma nova collection, engine, service ou workflow nasce sem uma decisão de
 arquitetura do domínio correspondente — **estendido a agentes**.
- **Agent Factory**: processo formal e repetível para nascer um novo agente — template de
 responsabilidade, fronteiras, tools permitidas, nível de autonomia inicial (sempre LOW ao nascer,
 nunca herdando autonomia de um agente irmão) e um período obrigatório em shadow antes de
 qualquer efeito real.
- **Segurança**: dona da política de quais Services cada agente pode chamar, dos limites de RBAC que
 um agente herda (nunca mais privilégio do que o papel humano que ele representa — ver §5), e da
 postura fail-closed obrigatória em qualquer novo ponto de integração (mesmo padrão já usado por
 `captchaService.js`).
- **QA**: dona do requisito de que todo agente novo rode primeiro em modo shadow/observador (sem
 escrita) por um período mínimo definido pelo PO, com métricas de precisão registradas antes de
 qualquer autonomia real (ver `AUTONOMY-GOVERNANCE.md`).
- **Governança**: mantém o registro de gaps, dependências e riscos do Agent OS vivo, e arbitra
 conflitos de fronteira entre agentes de domínio (ex.: quem decide uma ação que toca Escala e
 Financeiro ao mesmo tempo — ver `AGENT-TOPOLOGY.md` §5).
- **Automação/Evolução do Agent OS**: dona do backlog técnico específico de infraestrutura de
 agentes (ex.: TD-001/TD-002 do WorkflowEngine são pré-requisitos de IRMA antes de qualquer
 agente ganhar autonomia acima de LOW).

**O que IRMA nunca faz**: não chama Services de negócio diretamente, não toma decisão operacional
sobre um caso concreto (isso é ISA/agentes de domínio), não é um segundo canal de atendimento.

## 3. ISA — Responsabilidades e Fronteiras

**DESIGN**, consistente com o roadmap de produto. ISA é a **agente-mãe
operacional** — único ponto de coordenação dos agentes de domínio, único canal externo (hoje:
WhatsApp, por decisão já tomada no roadmap; e-mail/SMS como secundários também já previstos):

- Recebe a intenção (mensagem de WhatsApp, evento de sistema, ou solicitação de um usuário interno)
 e roteia para o(s) agente(s) de domínio corretos.
- Nunca implementa regra de negócio própria — delega sempre a um agente de domínio, que por sua vez
 delega à camada de Service/Engine real. É o mesmo princípio já em vigor para o `workflowEngine`:
 um Workflow nunca implementa cálculo financeiro próprio — sempre delega a `financialEngine`.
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
toda a regra de camada já escrita para essas funções — o agente não reimplementa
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

**Lacuna de infraestrutura**: à época desta proposta não existia nenhum
processo backend (Node worker, função serverless, ou similar) capaz de executar esse gateway fora do
navegador de um usuário — todo o domínio de negócio rodava em `apps/web` (SPA React). As três opções
avaliadas como pré-requisito técnico foram:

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

A opção C (híbrido) foi a escolhida — ver `RUNTIME-DECISION.md` para a decisão registrada e
`apps/agent-runtime` para o processo que a materializa.

## 5. Segurança e RBAC para Agentes

**DESIGN, derivado do RBAC real do Salutis.** Nenhum agente deve ter um papel mais
privilegiado que `admin` implícito. O desenho pede um **9º papel funcional** dedicado,
`agente_sistema`, com API Rules próprias e explícitas por collection — nunca
reutilizar a conta/senha de um usuário humano nem o superusuário do PocketBase (a mesma classe do
achado S-001 deve ser evitada desde o desenho). Cada agente
de domínio herda um subconjunto desse papel, nunca o superconjunto (ex.: IFIN nunca deveria ter
permissão de escrita em `pacientes`). Ver `AGENT-RBAC.md` para o papel como implementado.

## 6. Observabilidade e Auditoria

Toda ação de agente (sugestão, decisão, escrita) deve gerar um registro em `timeline_events`
(collection já existente, já append-only/imutável desde a migration 176) com `actorId` identificando
o agente (nunca a string genérica `'Sistema'` — mesma correção de nomenclatura que o próprio Night
Shift já aplicou ao conceito de `actorId` no envelope de evento, `ADR-002 v2` §9.7). Isso é
consistente e reaproveita infraestrutura real, mas depende de TD-002 (histórico do WorkflowEngine
persistido) ser resolvido antes de qualquer agente ganhar autonomia MEDIUM/HIGH — ver
`AUTONOMY-GOVERNANCE.md`.

## 7. Por que não há uma quinta camada nem renomeação do que já existe

Duas alternativas foram avaliadas e descartadas:

- **Renomear ISA** para que a expansão da sigla mudasse de "Inteligência Salutis Assistencial", já
 registrada no roadmap, para outra leitura. **Decisão: manter o nome e o significado já em
 produção documental** — a sigla ISA é usada de forma compatível em todo lugar, e a expansão exata
 é irrelevante frente ao princípio já aprovado pelo PO. Trocar o significado geraria uma segunda
 fonte de verdade divergente.
- **Pular a camada ISA e ligar IRMA direto nos agentes de domínio.** Rejeitado: misturaria
 responsabilidade de meta-nível (IRMA) com orquestração operacional (ISA), quebrando exatamente o
 tipo de separação de responsabilidade que a arquitetura de Engine/Service já aplica
 (`docs/governanca/ENGINE_BOUNDARIES.md`).
