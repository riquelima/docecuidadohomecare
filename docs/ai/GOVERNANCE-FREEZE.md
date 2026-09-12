# GOVERNANCE-FREEZE.md — Congelamento Oficial da Governança do Salutis Agent OS (Missão 010)

> **CONGELADO.** Este documento é, a partir da Missão 010, **a fonte única de consulta** para toda
> regra de governança de agente (autonomia, permissões, policy, aprovação humana, auditoria, kill
> switch, LGPD, least privilege, identidade, ciclo de vida). Consolida — sem duplicar —
> `AUTONOMY-GOVERNANCE.md`, `AUTONOMY-MATRIX.md`, `AGENT-SECURITY-GOVERNANCE.md`,
> `AGENT-GOVERNANCE.md`, `AGENT-IDENTITY.md`, `AGENT-RBAC.md`, `HUMAN-IN-THE-LOOP.md`,
> `SHADOW-EXIT-CRITERIA.md` e `context/GOVERNANCE/README.md`. Nenhum dos documentos originais é
> apagado ou reescrito — permanecem como registro histórico de cada missão; este documento é o que
> uma futura missão deve ler primeiro, e é o que resolve formalmente **PD-26** e **PD-27** (§13/§14).

## 1. O que "congelar" significa aqui

Congelar não significa "nunca muda" — significa que, a partir desta missão, **nenhuma regra abaixo
muda por ajuste incidental de uma missão futura**. Qualquer mudança precisa ser uma decisão explícita
de IRMA/Agent Factory, registrada em `DECISIONS.md`, com justificativa e impacto avaliado — o mesmo
padrão de rigor que já se aplica a mudar a definição de um agente (sempre CRITICAL para o Agent OS,
`AGENT-GOVERNANCE.md` §8). Este é o mecanismo de congelamento em si: não um novo componente de
código, mas uma disciplina documental explícita a partir de agora obrigatória.

## 2. Os 4 níveis de autonomia (congelado)

| Nível | Execução | Critério de enquadramento |
|---|---|---|
| **LOW** | Automático, sem aprovação | Reversível, sem impacto financeiro/clínico, sem escrita em collection crítica |
| **MEDIUM** | Automático dentro de policy explícita + validação | Escreve em collection operacional não-financeira, dentro de limiar numérico definido pelo PO, sempre com auditoria completa |
| **HIGH** | Requer aprovação humana antes de executar | Impacto financeiro direto, dado clínico/pessoal, ou alteração de ciclo de vida formal de entidade |
| **CRITICAL** | Aprovação humana obrigatória + controles adicionais | Impacto financeiro relevante, ação irreversível, ação sobre segurança/RBAC/credenciais, ou escrita em lote |

Controles adicionais de CRITICAL (inalterados): dupla aprovação (dois papéis humanos distintos, nunca
o solicitante), janela de confirmação com timeout, proibição de retry automático (sempre volta para
fila humana).

## 3. Regra estrutural não-negociável: nenhum agente eleva a própria autonomia

**Congelado, verificável em código.** `agent-os-core` não expõe nenhuma função pública capaz de
aumentar `autonomiaAtual` de um agente já registrado — a única forma de mudar isso é editar o
`descriptor` no código-fonte do bootstrap do agente (`registrarAgente()`) e passar por um novo deploy
revisado (PR), nunca uma chamada em runtime. Isso vale para todo agente presente e futuro, sem
exceção — inclusive um IRMA/ISA implementados no futuro. `policyLayer.js` recusa estruturalmente
(`PolicyDenyError`) qualquer ação cujo `nivelAcao` exceda a `autonomiaAtual` registrada, mesmo que o
código do agente tente executá-la — a garantia não depende de disciplina de quem escreve o agente.

## 4. Os 4 pré-requisitos de infraestrutura antes de qualquer autonomia acima de LOW (congelado)

| # | Pré-requisito | Estado (Missão 010) |
|---|---|---|
| 1 | TD-001 — WorkflowEngine sem idempotência nativa | **PENDENTE** — sem mudança desde a Missão 002 |
| 2 | TD-002 — histórico do WorkflowEngine só em memória | **PENDENTE** — sem mudança desde a Missão 002 |
| 3 | Gap de execução backend fora do navegador | **RESOLVIDO parcialmente** — Opção C Híbrido implementada e validada com execução real (`apps/agent-runtime`, Missão 004, validado Missão 008) para o caso IOPS/IESC; não generalizado a nenhum outro agente ainda |
| 4 | 9º papel RBAC dedicado a agente | **RESOLVIDO** — `agente_sistema` formalizado (migration 226, Missão 007, ver §6) |

**Nenhum agente pode subir de LOW enquanto os 4 itens não estiverem `RESOLVIDO`** — 2 de 4 continuam
pendentes; portanto nenhuma proposta de autonomia MEDIUM+ é aprovável hoje, para nenhum agente,
independentemente de volume de dado coletado (ver §12).

## 5. Identidade de agente (congelado)

Um agente Salutis tem identidade em **dois planos deliberadamente separados** (nenhuma fusão):

| Plano | Onde vive | Resolve | Desde |
|---|---|---|---|
| Execução/governança | `agentRegistry.js` (memória de processo) | autonomia, permissões declaradas, kill switch operacional, auditoria de decisão | Missão 005 |
| Credencial/RBAC | `agentes_tecnicos` (PocketBase, collection de auth isolada) | autenticação real, API Rules, kill switch de dado | Missão 004 |

Ponte entre os dois planos: o campo comum `agentId`. `agentRegistry.js` nunca guarda senha/token;
`agentes_tecnicos` nunca guarda `autonomiaAtual`/histórico de decisão. Campos completos de cada plano:
`AGENT-IDENTITY.md` §2-3 (não duplicados aqui).

## 6. RBAC — papel `agente_sistema` (congelado)

**Decisão preservada (Missão 007, `AGENT-RBAC.md`)**: campo literal `papel_rbac="agente_sistema"` +
`agent_id` em `agentes_tecnicos` (Opção B) — **nunca** um 9º valor do enum `role` de `users` (Opção
A, rejeitada, reabriria a fusão RBAC humano/agente que a Missão 004 deliberadamente evitou). O papel é
**identidade, não autorização**: nenhuma API Rule verifica `papel_rbac` diretamente — o mecanismo real
de enforcement continua sendo o booleano específico por agente (`is_agente_iops`/`is_agente_iesc`),
preservando least privilege (uma permissão ampla "de agente" nunca existe).

## 7. Cadeia obrigatória de execução e defesa em profundidade (congelado)

```
AGENT → POLICY (policyLayer.js, nega por padrão) → PERMISSION (Client Guard/permissionModel.js,
nega por padrão) → TOOL (toolRegistry.js, fail-closed se não registrada para o agentId) →
SERVICE/ENGINE (real, nunca reimplementado) → RESULT → AUDIT (timeline_events)
```

4 camadas de defesa em profundidade, cada uma negando por padrão, independentemente das demais (a
falha de uma nunca abre brecha nas outras): (1) Policy/Permission Layer, (2) Tool Registry/allowlist,
(3) API Rules do PocketBase por collection, (4) `pb_hooks bloqueio-*` (nunca contornados por
`pb.collection()` direto). Confirmado por leitura de código e por teste (`engineTools.test.js`,
blocos "REGRESSAO ZERO") que não existe caminho de código, em nenhum agente real, que alcance dado ou
Engine sem atravessar as camadas 1-2.

## 8. Human-in-the-loop (congelado)

`approvalLayer.js` (Missão 007) formaliza **a rejeição**, nunca a concessão: `solicitarAprovacao` é
chamada automaticamente pelo Policy Layer exclusivamente dentro do ramo de negação, exclusivamente
para `nivelAcao` em `HIGH`/`CRITICAL` — o `PolicyDenyError` é sempre lançado, com ou sem
`approvalId` disponível. Ciclo de vida fail-closed: `PENDENTE → APROVADO|REJEITADO|EXPIRADO`
(terminal, nunca revertido; `aprovadorId` obrigatório, nunca decisão anônima). MEDIUM não aciona
`approvalLayer` (desenho de aprovação item-a-item próprio, Fase 2 de `AUTONOMY-MATRIX.md` §3, ainda
não construído). Escopo v0 em memória — promoção para collection persistida com UI real permanece
candidata a missão futura, condicionada a um agente real ser elevado a MEDIUM/HIGH de fato.

## 9. Auditoria e reversibilidade (congelado)

Toda ação MEDIUM+ gera `timeline_events` (append-only) com envelope canônico completo
(`type/version/aggregate/aggregateId/occurredAt/actorId/correlationId/source`). Toda ação HIGH/
CRITICAL precisa de rollback explícito sempre que a operação subjacente suportar; onde não existir,
a ação não é elegível a autonomia MEDIUM+ até o rollback existir. `correlationId`/`actorId` gerados
centralizadamente na borda de autorização (Policy Layer), nunca ad-hoc dentro do código do agente.

## 10. Kill switch (congelado)

Dois níveis independentes por desenho: **infraestrutura** (ex.: `AGENT_IESC_TRIGGER_ENABLED=0`,
desliga a produção de trabalho sem tocar no agente) e **agente** (`agentes_tecnicos.ativo=false`,
desliga o consumo de trabalho). **Confirmado empiricamente (Missão 008) numa camada ainda mais forte
que a desenhada**: desativar a conta técnica faz o próprio PocketBase recusar a autenticação do
agente, não apenas o processamento aplicativo — o kill switch de agente é, na prática, também um kill
switch de autenticação.

## 11. LGPD (sem mudança — ainda PENDENTE)

Nenhum agente expõe dado de saúde/pessoal de paciente por canal externo sem avaliação jurídica/DPO
formal — **PENDENTE (PD-07)**, fora do escopo técnico do Agent OS desde a Missão 002. Torna-se
bloqueador real (não apenas pendência teórica) no momento em que qualquer canal externo (IWA/
WhatsApp) passar a transmitir informação derivada de paciente — o que esta missão explicitamente não
faz (IWA permanece SPECIFICATION ONLY, WhatsApp não integrado).

## 12. Critérios numéricos de saída do Shadow (congelado, referência)

Definidos em `SHADOW-EXIT-CRITERIA.md` (Missão 007) para IOPS e IESC — volume (≥100 decisões/
análises), taxa de concordância (≥85%), falsos positivos/negativos (≤5%), cobertura de execução
(≥95%), falhas (≤1%), zero efeito colateral (obrigatório), janela de calendário (≥30 dias corridos).
**Nenhum destes critérios tem dado real avaliado até hoje** — a validação real da Missão 008 foi uma
execução pontual e controlada (poucas dezenas de itens sintéticos), não uma amostra estatística de
produção. Atingir os limiares numéricos não promove autonomia automaticamente — exige, além dos
números, decisão explícita do PO e os 4 pré-requisitos de §4 resolvidos (2 de 4 ainda pendentes).

## 13. Resolução formal de PD-26 — Lifecycle E0→E8 congelado como gate oficial

**RESOLVIDA nesta missão.** O enunciado desta missão instrui explicitamente "validar e congelar E0→E8
como lifecycle oficial" — esta é a decisão formal de governança que PD-26 (Missão 009) pedia ao PO/
IRMA. A partir de agora, `AGENT-LIFECYCLE.md` (expandido nesta missão com definição/entrada/critérios/
saída/autonomia permitida/aprovação/evidências por estágio) é o **gate oficial**: nenhum agente avança
de estágio sem satisfazer os critérios de saída documentados ali, e toda transição é registrada em
`DECISIONS.md`. Ver `DECISIONS.md` D-044.

## 14. Resolução formal de PD-27 — Frentes corporativas de IRMA

**RESOLVIDA nesta missão.** Com base na arquitetura real (nenhuma das 9 frentes tem massa de decisão
automatizável sobre um caso concreto — `AGENT-TAXONOMY.md` §5), a decisão é:

**Regra geral: representação documental + registry lógico — nunca entidade própria nem agente real —
para as 9 frentes, por padrão.** Isso significa: cada frente mantém sua entrada de navegação em
`AGENT-CATALOG.md`/`AGENT-REGISTRY.md`/`AGENT-HIERARCHY.md` (documentação formal, consultável), mas
**nenhuma ganha `registrarAgente()`, nenhuma ganha collection própria, nenhuma ganha estado
persistido dedicado só para existir como frente**. Não criar código desnecessário (restrição explícita
do enunciado) significa não construir infraestrutura para uma entidade sem massa de decisão a
gerenciar.

**Exceção já existente, não uma criação nova**: **ISEC (Segurança)** já tem sua "entidade própria" na
prática — não como um módulo único chamado `ISEC`, mas como a soma dos 3 componentes de código reais
já implementados desde a Missão 005 (Permission Model, Policy Layer, Client Guard). A decisão aqui é
**não consolidar esses 3 componentes num módulo `ISEC` novo** — isso seria exatamente o tipo de código
desnecessário que o enunciado pede para evitar; o Registry aponta para os 3 componentes reais como a
"implementação distribuída" de ISEC.

**Critério objetivo para uma frente evoluir de "registry lógico" para "entidade própria" ou "agente
real"** (mesmo checklist de `AGENT-TAXONOMY.md` §3, aplicado aqui explicitamente): (a) surgir massa de
decisão automatizável real sobre um caso concreto, **e** (b) o Service/feature de negócio subjacente
já existir em código real. Nenhuma das 9 frentes satisfaz (a) hoje. Ver `DECISIONS.md` D-045.

## 15. Lista de guarda — o que nunca deve acontecer (congelado, ampliado)

- Um agente autenticado como usuário humano ou superusuário.
- Um agente com permissão além do que sua Tool Registry declara explicitamente.
- Um agente que contorne os `pb_hooks bloqueio-*` escrevendo via `pb.collection()` direto.
- Um agente sem forma de ser desligado sem deploy.
- Dado clínico/pessoal detalhado persistido numa collection de auditoria de agente sem necessidade
 operacional direta.
- Qualquer ação HIGH/CRITICAL executada sem aprovação humana explícita e registrada.
- **Um agente que eleve a própria autonomia** (§3) — inclusive por composição indireta (ex.: um
 Workflow ou um SUB-AGENT que tente invocar uma ação além do nível registrado do seu agente-pai).
- **Uma frente corporativa (§14) virando `AGENT`/`SUB-AGENT` sem passar pelo checklist de 5 perguntas
 de `AGENT-TAXONOMY.md` §3** — nomear algo com um código de 4 letras nunca é, por si só,
 justificativa de nascimento.

## 16. Congelamento de nomenclatura

As 9 categorias de `AGENT-TAXONOMY.md` (UNIDADE DE INTELIGÊNCIA/AGENT/SUB-AGENT/SERVICE/SKILL/TOOL/
WORKFLOW/EVENT/DOMAIN) e os códigos de 4 letras já atribuídos (IRMA, ISA, ICRM, IPAD, ICON, IDOC,
IESC, IOPS, IFIN, IWA, ICOB, ICOBRA, IEN, IOP, IQA, IMG, IRH, IJUR, IDAT, ISEC, IADM) são **oficiais e
estáveis** a partir desta missão. Renomear qualquer um, ou reatribuir uma sigla já usada a um conceito
diferente, exige uma decisão explícita de IRMA registrada em `DECISIONS.md` — nunca um ajuste
silencioso de documentação.

## 17. Estado das pendências após o freeze

| # | Pendência | Status após Missão 010 |
|---|---|---|
| PD-26 | Aprovar formalmente os 9 estágios de `AGENT-LIFECYCLE.md` como gate oficial | **RESOLVIDA** (§13) |
| PD-27 | Decidir o nível de formalização das 9 frentes corporativas | **RESOLVIDA** (§14) |
| TD-001/TD-002 | Idempotência/histórico do WorkflowEngine | Sem alteração — ainda bloqueiam qualquer MEDIUM+ |
| PD-07 | Parecer LGPD/DPO formal | Sem alteração — ainda PENDENTE, ainda não bloqueador (nenhum canal externo ativo) |
| PD-11 | Quando iniciar coleta contínua em produção | Sem alteração — decisão do PO, ainda pendente |

## 18. Documentos consolidados por este freeze (não duplicados, apontados)

`AUTONOMY-GOVERNANCE.md`, `AUTONOMY-MATRIX.md`, `AGENT-SECURITY-GOVERNANCE.md`,
`AGENT-GOVERNANCE.md`, `AGENT-IDENTITY.md`, `AGENT-RBAC.md`, `HUMAN-IN-THE-LOOP.md`,
`SHADOW-EXIT-CRITERIA.md`, `context/GOVERNANCE/README.md` — todos mantidos como registro histórico
de cada missão; nenhum reescrito. Uma futura missão que precise de governança começa por este
documento, seguindo os pointers acima apenas para o detalhe de uma decisão específica.
