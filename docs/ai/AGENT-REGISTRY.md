# Agent Registry V1

> **Parte 1**: referência do componente de código `agentRegistry.js`. **Parte 2**: Registry V1 —
> ficha completa por unidade de inteligência. Nenhum campo aqui
> concede autonomia ou acesso por si — o Registry V1 é documentação de referência; a fonte de
> verdade em tempo de execução é o componente de código descrito na Parte 1 (para os
> agentes implementados) e os documentos de especificação linkados (para os demais).

---

# Parte 1 — Componente de código (`apps/agent-os-core/src/agentRegistry.js`)

> **IMPLEMENTADO.** Ver
> [`AGENT-OS-FOUNDATION.md`](AGENT-OS-FOUNDATION.md) §1 para o contexto de desenho.

## Escopo desta v0 (decisão registrada em `DECISIONS.md`)

Registro **em código, em memória de processo** — não uma collection do PocketBase, conforme
`AGENT-OS-ARCHITECTURE.md` §2: começar simples, só promover para
collection quando a Agent Factory (IRMA) precisar registrar/pausar agentes em tempo real sem deploy.

## Constantes

- `NIVEIS_AUTONOMIA` — `{ LOW, MEDIUM, HIGH, CRITICAL }`.
- `ORDEM_AUTONOMIA` — array na mesma ordem, usada para comparação (`indexOf`).
- `CAMADAS_AGENTE` — `{ MASTER: 'master' (IRMA), MAE_OPERACIONAL: 'mae_operacional' (ISA), DOMINIO:
 'dominio' (ICRM/IPAD/.../IOPS/IFIN), ESPECIALISTA: 'especialista' (IWA/ICOB/...) }`.

## API

- **`registrarAgente(descriptor)`** — campos obrigatórios: `id, nome, camada, dominio,
 autonomiaAtual, autonomiaMaxima, ativo`. Lança (fail-closed) se: campo ausente; `id` já
 registrado; `autonomiaAtual` inválido; `autonomiaMaxima` inválido; `autonomiaAtual >
 autonomiaMaxima`. Retorna o descriptor congelado (`Object.freeze`) com `registradoEm` (ISO
 timestamp).
- **`obterAgente(id)`** — retorna o descriptor ou `null`.
- **`listarAgentes`** — array de todos os descriptors registrados.
- **`definirAtivo(id, ativo)`** — kill switch em memória. Lança se `id` não registrado.
 **Não substitui** o kill switch persistido em banco (`agentes_tecnicos.ativo`) — é um
 segundo nível, local ao processo, que se perde num restart. Uso esperado: o próprio agente
 sincroniza esta flag a partir do valor real do banco a cada ciclo (ex.:
 `iopsFoundation.js::sincronizarAtivo`).
- **`_resetParaTeste`** — limpa o registro; usado apenas para reinicializar o catálogo em memória
 fora de um processo de agente real.

## Garantia estrutural

Nenhuma função aqui concede autonomia ou acesso — apenas registra o que o bootstrap do próprio
agente declara explicitamente. `policyLayer.js` consulta este registro para autorizar/negar cada
execução; um agente não registrado nunca é autorizado (fail-closed por ausência, não por exceção).

## Caso real: IOPS

`apps/agent-runtime/src/iopsFoundation.js::registrarIOPS` registra IOPS com `camada: DOMINIO`,
`autonomiaAtual = autonomiaMaxima = LOW`, `ativo: true`. Ver [`AGENTS/IOPS.md`](context/AGENTS/IOPS.md).

## Caso real: IESC

`apps/agent-runtime/src/iescFoundation.js::registrarIESC` registra `id: 'IESC'`, `camada: DOMINIO`,
`autonomiaAtual = autonomiaMaxima = LOW`, `ativo: true`, mais um campo livre `versao` —
`registrarAgente` absorve metadado arbitrário por spread. Ver
[`IESC-SPECIFICATION.md`](IESC-SPECIFICATION.md).

## Metadado de RBAC

O campo `papelRbac: 'agente_sistema'` (em `iopsFoundation.js::registrarIOPS` e
`iescFoundation.js::registrarIESC`) é um metadado livre, absorvido pelo mesmo mecanismo de spread de
`versao`. Espelha (sem duplicar) o campo homônimo de `agentes_tecnicos` (migration 226) —
ver `AGENT-IDENTITY.md`/`AGENT-RBAC.md` para o contrato completo dos dois planos de identidade.

## Validação real pontual

IOPS e IESC foram executados contra um PocketBase real (cópia isolada de banco descartável), e a
evidência direta (logs reais, `timeline_events` real) confirma que os descriptors registrados por
`registrarIOPS`/`registrarIESC` são exatamente os que o Policy Layer consultou em produção-piloto.
`autonomiaAtual`/`autonomiaMaxima` são `LOW`/`LOW` para ambos.

## Fronteira com harness externo

Se um harness/runtime externo servir de interface conversacional, a persona dele **não** é
registrada aqui — o Agent Registry é exclusivamente a identidade de **domínio de negócio** Salutis
(IOPS, IESC, ...). Uma persona de canal permanece camada de entrada externa ao Agent Registry, nunca
um registro substituto.

---

# Parte 2 — Registry V1: ficha completa por unidade de inteligência

> Convenção: campo com valor **"—"** significa "não aplicável a este tipo de unidade" (ex.: `tools`
> para IRMA). Campo com valor **"herdado"** significa "idêntico ao do agente-pai declarado em
> `parent`, sem override" (mecanismo de herança de `CONTEXT-FOUNDATION.md` §3). Toda unidade marcada
> `status: SPECIFICATION ONLY` não tem nenhuma linha de código correspondente — os campos
> `tools/events/workflows/permissions` descrevem o que **seria**, não o que existe hoje.

## Schema (24 campos)

`agentId · nome · nomeExpandido · tipo · parent · dominio · missao · responsabilidades · limites ·
entradas · saidas · skills · tools · events · workflows · context · memory · permissions · autonomy
· humanApproval · audit · observability · version · lifecycle · status`

## IRMA

| Campo | Valor |
|---|---|
| agentId | `IRMA` |
| nome / nome expandido | IRMA / Intelligence Resource Master |
| tipo | AGENT (camada MASTER, meta-nível — não opera negócio) |
| parent | — (topo da árvore) |
| domínio | O próprio Agent OS (arquitetura, governança, segurança, QA, Agent Factory) |
| missão | Estratégia, engenharia, arquitetura, governança, segurança, QA, automação e evolução do Agent OS |
| responsabilidades | Agent Factory; política de Services por agente; requisito de shadow mode; arbitragem de fronteira; backlog técnico de infraestrutura de agentes |
| limites | Nunca chama Service de negócio; nunca decide caso operacional concreto; nunca é canal de atendimento |
| entradas | Backlog de governança, achados de auditoria, propostas de novo agente |
| saídas | Aprovação/rejeição de novo agente, atualização de topologia/governança |
| skills | Agent Factory (processo), auditoria de fronteiras |
| tools | — |
| events | — (consome relatórios de missão, não eventos de sistema) |
| workflows | — |
| context | `context/GLOBAL/`, `context/GOVERNANCE/`, todo `context/AGENTS/` (visão consolidada) |
| memory | — (sem estado operacional) |
| permissions | N/A — não executa contra o Salutis Core |
| autonomy | N/A (meta-nível); mudança na malha de agentes é sempre CRITICAL para o Agent OS |
| humanApproval | Implícito — IRMA é hoje o próprio time técnico humano, não um processo automatizado |
| audit | — |
| observability | — |
| version | v0 (conceitual) |
| lifecycle | Ver `AGENT-LIFECYCLE.md` — estágio DESIGN |
| status | **SPECIFICATION ONLY** |

## ISA

> **IMPLEMENTADO** — fundação real em código; ver
> [`ISA-IMPLEMENTATION.md`](ISA-IMPLEMENTATION.md) para o detalhe completo.

| Campo | Valor |
|---|---|
| agentId | `ISA` |
| nome / nome expandido | ISA / Intelligence Service Assistencial |
| tipo | AGENT (camada MAE_OPERACIONAL) |
| parent | IRMA (metadado livre no registro, mesmo mecanismo de spread já usado por `versao`/`papelRbac`) |
| domínio | Roteamento operacional cross-domínio (nenhum domínio de negócio próprio) |
| missão | Único ponto de entrada operacional; roteia intenção ao agente de domínio correto |
| responsabilidades | Routing (por conteúdo, nunca por canal); orquestração de Workflow cross-domínio; dona de contexto multi-turno; comunicação proativa (condicionada a TD-002) |
| limites | Nunca implementa regra de negócio; nunca chama Engine direto; nunca decide autonomia de terceiros |
| entradas | Envelope INGRESS normalizado (`isaIngress.js`) — de IWA (futuro) ou de evento de sistema (`channel: 'internal'`) |
| saídas | Chamada ao agente de domínio correto via `executarAcaoDeAgente` (agent-os-core), ou pendência quando o agente ainda não existe em código |
| skills | Routing por palavra-chave (`isaRouting.js`), classificação de intenção lexical (`isaIntent.js`) |
| tools | — (não registra tool própria — sua "tool" é o roteamento em si, confirmado em código: `isaOrchestration.js` nunca registra nada no Tool Registry) |
| events | Consome catálogo real de `EVENT-AND-WORKFLOW-MAP.md` |
| workflows | Orquestra os 22 workflows humanos já catalogados quando aplicável a um caso automatizável |
| context | `context/AGENTS/ISA.md`, `IRMA-ISA-ARCHITECTURE.md` §3, `isaContext.js` (ponteiros, nunca conteúdo) |
| memory | Contexto de conversa multi-turno, análogo a `workflowContext.js` — depende de TD-002 (não implementado nesta missão) |
| permissions | Nenhum escopo de collection próprio (não lê/escreve dado de negócio diretamente) — cada invocação de agente de domínio segue o escopo daquele agente, sem exceção |
| autonomy | **LOW / LOW** (real, `isaFoundation.js::registrarISA`) |
| humanApproval | Não aplicável ao ato de rotear em si (LOW); quando um agente de domínio invocado exige aprovação (HIGH/CRITICAL), a ISA apenas comunica, nunca decide |
| audit | Registro em memória por solicitação (`isaAudit.js`) com `correlationId`/`actorId`/`intent`/`route`/`agentsEnvolvidos`/`toolsUsadas`/`resultado`/`erro`/`timestamp` — mesmo padrão de `approvalLayer.js` |
| observability | `listarAuditorias`/`obterAuditoria`; `apps/agent-runtime/src/metrics.js` ainda não é reaproveitado aqui |
| version | v0 (especificação) → v0.5 (especificação técnica formal) → **fundação implementada** |
| lifecycle | Ver `AGENT-LIFECYCLE.md` — estágio **E2** (fundação implementada, não implantada em processo real) |
| status | **IMPLEMENTADO (fundação — INGRESS/IDENTITY/INTENT/CONTEXT/ROUTING/AGENT INVOCATION/RESPONSE/AUDIT)** — não SPECIFICATION ONLY. Nenhuma operação crítica, nenhum canal real integrado. |

## ICRM

> **IMPLEMENTADO.** Ver
> `ICRM-SPECIFICATION.md`, `ICRM-IMPLEMENTATION.md`, `ICRM-IDENTITY.md`, `ICRM-AUTHORIZATION.md`,
> `ICRM-TOOLS.md`, `ICRM-SECURITY.md`, `ISA-ICRM-INTEGRATION.md`, `CRM-DOMAIN-MAP.md`.

| Campo | Valor |
|---|---|
| agentId | `ICRM` |
| nome / nome expandido | ICRM / Intelligence CRM |
| tipo | AGENT (DOMINIO) |
| camada | dominio |
| parent | ISA |
| domínio (real, confirmado em código) | CRM: Leads, Estudo Comercial, Propostas, Follow-up — ver `CRM-DOMAIN-MAP.md` |
| responsabilidades | Consultar lead/estudo comercial/proposta autorizados; localizar lead (interno); status de lead; histórico comercial (contagem) — somente LEITURA |
| limites | Nunca escreve/altera lead/cliente/proposta; nunca gera/envia proposta; nunca cria contrato; nunca decide Escala/Cobertura/Financeiro |
| entradas | `{ identidade, leadId\|estudoComercialId\|propostaId\|criterio }`, roteado pela ISA (`CRM → ICRM`) |
| saídas | Resultado estruturado `{ ok, estado,... }` com resumo não-sensível (LGPD) — nunca lança |
| skills | herdado |
| tools (reais, 6) | `consultarLead`, `localizarLead`, `consultarStatusLead`, `consultarEstudoComercial`, `consultarProposta`, `consultarHistoricoComercial` — todas `modo:'read'` (ver `ICRM-TOOLS.md`) |
| events | herdado |
| workflows | herdado — ação cross-domínio sempre via ISA; mecanismo de encadeamento futuro ICRM→ICON via `propostas.contrato_id` (ver `CRM-DOMAIN-MAP.md` §8), nenhuma cadeia implementada |
| context | [`context/DOMAINS/CRM.md`](context/DOMAINS/CRM.md), [`context/AGENTS/ICRM.md`](context/AGENTS/ICRM.md) |
| memory | — (não implementado) |
| permissions | `icrmScope.js` — somente `read` em `leads`/`lead_followups`/`estudos_comerciais`/`propostas`/`timeline_events` |
| autonomy | **LOW / LOW** (real, `icrmFoundation.js`) |
| humanApproval | Não aplicável (LOW, somente leitura) |
| audit | Real (`isaAudit.js`, herdado, inalterado) — `agentId`/`actorId`/`correlationId`/`intent`/`route`/`tools`/`resultado`/`erros`/`timestamps` |
| observability | `listarAuditorias`/`obterAuditoria` |
| version | v0 (especificação) → **fundação implementada** |
| lifecycle | Ver `AGENT-LIFECYCLE.md` — estágio **E2** (fundação implementada, não implantada em processo real) |
| status | **IMPLEMENTADO (fundação — LOW, READ-ONLY)** — não SPECIFICATION ONLY |

## IPAD

> **IMPLEMENTADO.** Ver `IPAD-SPECIFICATION.md`, `IPAD-IMPLEMENTATION.md`,
> `IPAD-IDENTITY.md`, `IPAD-AUTHORIZATION.md`, `IPAD-TOOLS.md`,
> `IPAD-SECURITY.md`, `ISA-IPAD-INTEGRATION.md`,
> `MULTIAGENT-PATIENT-SCALE-FLOW.md`. Autonomia **LOW/LOW**, conforme
> previsto em Missões anteriores — nenhuma elevação.

| Campo | Valor |
|---|---|
| agentId | `IPAD` |
| nome / nome expandido | IPAD / Intelligence Patient Agent |
| tipo | AGENT (DOMINIO) |
| parent | ISA |
| domínio | Pacientes (`PATIENTS`) — cadastro, status, documentos vinculados |
| missão | Consultar/localizar paciente, status, dados autorizados e pendências — leitura, nunca escrita; primeiro agente a participar de um fluxo multiagente dependente real (IPAD→IESC→IOPS) |
| responsabilidades | consultar paciente; localizar paciente (por id); consultar status; consultar dados autorizados; consultar pendências (ver `IPAD-TOOLS.md`) |
| limites | Somente leitura — nunca altera cadastro, nunca altera escala, nunca aloca cuidadora, nunca substitui plantão, nunca envia comunicação, nunca altera financeiro (`IPAD-SPECIFICATION.md` §5) |
| entradas | `{ identidade, pacienteId }` / `{ identidade, criterio }` (Domain Contract, `IPAD-SPECIFICATION.md` §3) |
| saídas | `pacientesService.js`, `documentoVinculosService.js` (Services reais reutilizados, `apps/web/src/services/`) |
| skills | herdado |
| tools | `consultarPaciente`, `localizarPaciente`, `consultarStatusPaciente`, `consultarDadosAutorizados`, `consultarPendencias` — todas `modo:'read'`, `recebeIdentidade:true` (`IPAD-TOOLS.md`) |
| events | herdado |
| workflows | primeiro fluxo multiagente dependente real: `isa/isaPatientScaleFlow.js` (ISA→IPAD→IESC→IOPS, ver `MULTIAGENT-PATIENT-SCALE-FLOW.md`) |
| context | [`context/DOMAINS/PACIENTES-ASSISTENCIAL.md`](context/DOMAINS/PACIENTES-ASSISTENCIAL.md), [`context/AGENTS/IPAD.md`](context/AGENTS/IPAD.md) |
| memory | — |
| permissions | `ipadScope.js` — `pacientes`/`documento_vinculos`, ambas `read` (Client Guard, `IPAD-SECURITY.md` §1); minimização de campos sensíveis (diagnóstico/CPF/financeiro) em toda saída, mesmo para identidade interna (`IPAD-SECURITY.md` §3) |
| autonomy | **LOW/LOW** (confirmado em código — `ipadFoundation.js`, via fábrica compartilhada `criarFundacaoAgente`) |
| humanApproval | herdado (nenhuma ação HIGH/CRITICAL habilitada) |
| audit | `isaAudit.js` (nível ISA, inalterado) — `correlationId` próprio (`corr:IPAD:...`), `actorId` `agente:ipad`; `timeline` próprio do fluxo multiagente (`MULTIAGENT-PATIENT-SCALE-FLOW.md` §3) |
| observability | herdado |
| version | Implementado |
| lifecycle | **IMPLEMENTADO** |
| status | **IMPLEMENTADO** — 6 módulos em `apps/agent-runtime/src/`, mais 4 módulos aditivos para o fluxo multiagente. Identidade de rede própria já registrada no catálogo (`agentCredentialsCatalog.js`); provisionamento real da conta técnica permanece **PENDENTE** (PD-46, `IPAD-IDENTITY.md` §3) |

## ICON

> **IMPLEMENTADO.** Ver
> `ICON-SPECIFICATION.md`, `ICON-IMPLEMENTATION.md`, `ICON-SECURITY.md`,
> `ICON-TOOLS.md`, `ISA-ICON-INTEGRATION.md`. Autonomia **LOW/LOW**,
> sem nenhuma elevação.

| Campo | Valor |
|---|---|
| agentId | `ICON` |
| nome / nome expandido | ICON / Intelligence Contratual |
| tipo | AGENT (DOMINIO) |
| parent | ISA |
| domínio | Contratos, Aditivos, Reajustes (`CONTRACTS`) |
| missão | Consultar/localizar contratos, estado, vigência e pendências documentais — leitura, nunca escrita |
| responsabilidades | consultar contrato; localizar contratos; consultar estado; consultar vigência; identificar pendências documentais (ver `ICON-TOOLS.md`) |
| limites | Somente leitura — nunca altera/gera/envia/assina/cancela/exclui contrato (`ICON-SPECIFICATION.md` §5) |
| entradas | `{ identidade, contratoId }` / `{ identidade, criterio }` (Domain Contract, `ICON-SPECIFICATION.md` §3) |
| saídas | `contratosService.js`, `contratoDocumentoService.js` (Services reais reutilizados, `apps/web/src/services/`) |
| skills | herdado |
| tools | `consultarContrato`, `localizarContratos`, `consultarEstado`, `consultarVigencia`, `consultarPendenciasDocumentais` — todas `modo:'read'` (`ICON-TOOLS.md`) |
| events | herdado |
| workflows | herdado |
| context | [`context/DOMAINS/CONTRATOS.md`](context/DOMAINS/CONTRATOS.md), [`context/AGENTS/ICON.md`](context/AGENTS/ICON.md) |
| memory | — |
| permissions | `iconScope.js` — 6 collections, todas `read` (Client Guard, `ICON-SECURITY.md` §1) |
| autonomy | **LOW/LOW** (confirmado em código — `iconFoundation.js`) |
| humanApproval | herdado (nenhuma ação HIGH/CRITICAL habilitada) |
| audit | `isaAudit.js` (nível ISA, inalterado) — `correlationId` próprio (`corr:ICON:...`), `actorId` `agente:icon` |
| observability | herdado |
| version | Implementado |
| lifecycle | **IMPLEMENTADO** |
| status | **IMPLEMENTADO** — 6 módulos em `apps/agent-runtime/src/`. Provisionamento de conta técnica real (`AGENT_ICON_TECH_EMAIL`/`PASSWORD`) e generalização do alias loader para identidade de rede própria permanecem **PENDENTES** (`ICON-SECURITY.md` §5) |

## IDOC

| Campo | Valor |
|---|---|
| agentId | `IDOC` |
| nome / nome expandido | IDOC / Intelligence Documental |
| tipo | AGENT (DOMINIO) |
| parent | ISA |
| domínio | Document Platform (SDP + legado) — geração/gestão documental |
| missão | Gerar/gerir documento a partir de evento confirmado de outro domínio |
| responsabilidades | Gerar documento (LOW/MEDIUM); envio automático (MEDIUM); assinar/enviar com efeito contratual (HIGH) |
| limites | Produz artefato a partir de dado de outro domínio, nunca escreve no domínio de origem |
| entradas | Evento confirmado de Contratos/Pacientes/Financeiro |
| saídas | `documentEngineService` |
| skills | herdado |
| tools | `documentEngineService` (escrita); leitura de qualquer domínio que gere documento |
| events | herdado |
| workflows | herdado |
| context | [`context/DOMAINS/DOCUMENTOS.md`](context/DOMAINS/DOCUMENTOS.md), [`context/AGENTS/IDOC.md`](context/AGENTS/IDOC.md) |
| memory | — |
| permissions | Subconjunto de `agente_sistema` |
| autonomy | Nasceria em LOW; HIGH (assinar/enviar com efeito legal) exige aprovação humana sempre |
| humanApproval | Obrigatória para ação HIGH (efeito legal) — Approval Layer |
| audit | herdado |
| observability | herdado |
| version | v0 (especificação) |
| lifecycle | DESIGN |
| status | **SPECIFICATION ONLY** |

## IESC

| Campo | Valor |
|---|---|
| agentId | `IESC` |
| nome / nome expandido | IESC / Intelligence Escalas |
| tipo | AGENT (DOMINIO) |
| parent | ISA |
| domínio | Escalas — geração/catálogo de grade (planejamento, proativo) |
| missão | Detectar necessidade de cobertura não coberta a partir da grade real, simular recomendação |
| responsabilidades | Análise de escala (`agent_analises_escala`), simulação de recomendação (rotulada, nunca gravada como decisão real do IOPS) |
| limites | Nunca aciona autorização real do IOPS; achado `ausencia_atendimento` exclusivo do IESC |
| entradas | Fila `agent_gatilho_iesc` (gatilho `cronAdd` diário 03h ou enfileiramento manual) |
| saídas | `agent_analises_escala` (create), `timeline_events` |
| skills | Reuso do núcleo puro de decisão do IOPS (sem duplicar Engine) |
| tools | `IESC::precisaCobertura`, `IESC::buscarDisponiveis`, `IESC::calcularRanking`, `IESC::explicar` (Tool Registry) |
| events | Consome `agent_gatilho_iesc`; gera `agente_iesc_analise_shadow` em `timeline_events` |
| workflows | Fluxo formalizado `MULTIAGENT-WORKFLOW.md` (escala → IESC → simulação via núcleo do IOPS → auditoria própria) |
| context | [`context/DOMAINS/ESCALAS.md`](context/DOMAINS/ESCALAS.md), [`context/AGENTS/IESC.md`](context/AGENTS/IESC.md) |
| memory | Sem estado entre execuções (cada ciclo relê a grade real) |
| permissions | `agente_sistema`/`agent_id=IESC` (migration 226); escopo em `iescScope.js` (8 collections leitura + `agent_analises_escala`/`agent_gatilho_iesc`/`timeline_events` escrita) |
| autonomy | **LOW / LOW** (real, `iescFoundation.js::registrarIESC`) |
| humanApproval | N/A em LOW — nunca escreve decisão operacional real |
| audit | `timeline_events` real com `correlation_id`/`analise_id` — confirmado com dado real |
| observability | `apps/agent-runtime/src/metrics.js`; logs estruturados reais confirmados |
| version | Nascimento → Tool Registry + gatilho automático → validação real pontual |
| lifecycle | Ver `AGENT-LIFECYCLE.md` — estágio **IMPLEMENTADO SHADOW, validado pontualmente** |
| status | **IMPLEMENTADO (shadow/read-only)** — não SPECIFICATION ONLY |

## IOPS

| Campo | Valor |
|---|---|
| agentId | `IOPS` |
| nome / nome expandido | IOPS / Intelligence Operações/Cobertura |
| tipo | AGENT (DOMINIO) |
| parent | ISA |
| domínio | Cobertura de plantão / substituição (exceção, reativo, maior risco operacional) |
| missão | Detectar lacuna de cobertura em atendimento real e recomendar candidato (shadow, nunca aloca) |
| responsabilidades | Ler grade/atendimento real, calcular ranking de candidato, registrar decisão sugerida |
| limites | Nunca decide valor financeiro (IFIN); nunca cancela/encerra atendimento; nunca conta registro de paciente como plantão (identificação sempre Cuidadora+Data+Turno) |
| entradas | Fila `agent_fila_analise` (gatilho `pb_hooks` de evento real ou enfileiramento manual) |
| saídas | `agent_decisoes_cobertura` (create), `timeline_events` |
| skills | herdado (Agent Factory shadow mode — já cumprido) |
| tools | `IOPS::buscarDisponiveis`, `IOPS::calcularRanking`, `IOPS::explicar`, `IOPS::precisaCobertura` (Tool Registry) |
| events | Consome `agent_fila_analise`; gera `agente_iops_decisao_shadow` em `timeline_events` |
| workflows | — (agente de exceção, não orquestra workflow cross-domínio ele mesmo) |
| context | [`context/DOMAINS/COBERTURA.md`](context/DOMAINS/COBERTURA.md), [`context/AGENTS/IOPS.md`](context/AGENTS/IOPS.md) |
| memory | Sem estado entre execuções; idempotência via leitura prévia em `agent_decisoes_cobertura` (D-011) |
| permissions | `agente_sistema`/`agent_id=IOPS` (migration 226); escopo em `iopsScope.js` |
| autonomy | **LOW / LOW** (real, `iopsFoundation.js::registrarIOPS`) — nunca elevada |
| humanApproval | N/A em LOW |
| audit | `timeline_events` real com `correlation_id`/`decisao_id` — confirmado com dado real |
| observability | `apps/agent-runtime/src/metrics.js`; kill switch confirmado em camada de autenticação |
| version | Nascimento → fundação → D-023 → Tool Registry (D-028) → validação real (D-035) |
| lifecycle | Ver `AGENT-LIFECYCLE.md` — estágio **IMPLEMENTADO SHADOW, validado pontualmente** |
| status | **IMPLEMENTADO (shadow)** — não SPECIFICATION ONLY |

## IFIN

| Campo | Valor |
|---|---|
| agentId | `IFIN` |
| nome / nome expandido | IFIN / Intelligence Financeiro |
| tipo | AGENT (DOMINIO) |
| parent | ISA |
| domínio | Competências, Faturamento, Pagamento, Fluxo de Caixa |
| missão | Único agente autorizado a criar/alterar Pagamento no futuro |
| responsabilidades | Sinalizar divergência de cache financeiro (LOW); propor fechamento de competência (HIGH); emitir/registrar pagamento (CRITICAL) |
| limites | Nunca recalcula preço comercial (pricingEngine é fonte única) |
| entradas | herdado |
| saídas | `financeiroService`, família `competenciaService` |
| skills | herdado |
| tools | `financeiroService`, `competenciaService` (escrita); `contratosService` (leitura — config de faturamento) |
| events | herdado |
| workflows | herdado — ação cross-domínio com impacto de custo visível ao cliente é sempre Workflow via ISA |
| context | [`context/DOMAINS/FINANCEIRO.md`](context/DOMAINS/FINANCEIRO.md), [`context/AGENTS/IFIN.md`](context/AGENTS/IFIN.md) |
| memory | — |
| permissions | Subconjunto de `agente_sistema`; único com escrita em Pagamento quando implementado |
| autonomy | Nasceria em LOW; CRITICAL (emitir pagamento) exige dupla aprovação e proíbe retry automático |
| humanApproval | Obrigatória para HIGH/CRITICAL (Approval Layer) |
| audit | herdado |
| observability | herdado |
| version | v0 (especificação) |
| lifecycle | DESIGN |
| status | **SPECIFICATION ONLY** |

## IWA

> **IMPLEMENTADO.** Ver `IWA-SPECIFICATION.md` e `WHATSAPP-ARCHITECTURE.md` para a fundação de
> webhook, e `IWA-IDENTITY.md`, `HUMAN-HANDOFF.md`, `SESSION-ARCHITECTURE.md` para
> identidade/autorização/sessão/handoff. Autonomia **LOW/LOW**.

| Campo | Valor |
|---|---|
| agentId | `IWA` |
| nome / nome expandido | IWA / Intelligence WhatsApp Agent |
| tipo | SUB-AGENT (especialista de canal — reporta a ISA, não a ICRM) |
| parent | ISA |
| domínio | Nenhum domínio de negócio próprio — canal de entrada/saída omnichannel (WhatsApp) |
| missão | Executar INGRESS→IDENTITY→INTENT→CONTEXT mínimo para mensagens WhatsApp e entregar a intenção triada a ISA para roteamento |
| responsabilidades | Autenticar webhook; normalizar mensagem (nunca infere identidade); deduplicar; entregar à ISA; enviar resposta de volta ao WhatsApp |
| limites | Nunca decide o domínio final; nunca implementa regra de negócio; nunca escreve em collection de domínio; nunca acopla a ISA ao provider |
| entradas | Webhook WhatsApp (Meta Cloud API) — mensagens de texto e ponteiros de mídia (sem download automático) |
| saídas | Intenção triada entregue a ISA (etapa ROUTING); resposta de texto enviada de volta via Graph API |
| skills | INGRESS/IDENTITY/INTENT/CONTEXT (`OMNICHANNEL-ARCHITECTURE.md` §2), agora implementadas para o canal WhatsApp |
| tools | — (não possui tool própria; não escreve em domínio) |
| events | `channelAudit.js`: `RECEBIDO`/`STATUS_RECEBIDO`/`DUPLICATA`/`PROCESSADO_ISA`/`OUTBOUND_ENVIADO`/`OUTBOUND_FALHA`/`ESCALONAMENTO_HUMANO` |
| workflows | — |
| context | [`context/AGENTS/IWA.md`](context/AGENTS/IWA.md), `WHATSAPP-ARCHITECTURE.md`, `IWA-SPECIFICATION.md` |
| memory | — |
| permissions | Registrado no Agent Registry como `camada: ESPECIALISTA` (`agent-os-core`), mesmo Permission Model/Policy Layer que IOPS/IESC |
| autonomy | `autonomiaAtual`/`autonomiaMaxima`: **LOW/LOW** (implementado). Enviar mensagem proativa fora do fluxo reativo desta fundação continua classificado MEDIUM (informativo) ou HIGH (comercial/contratual) — não implementado |
| humanApproval | HIGH exige aprovação (teto futuro, não implementado); contrato de escalonamento humano (`ESCALONAMENTO_HUMANO`) implementado para quando a ISA devolver `APROVACAO_NECESSARIA` |
| audit | Duas trilhas: `isaAudit.js` (herdado, inalterado) + `channelAudit.js` (estendido nesta missão) |
| observability | Ver `IWA-OBSERVABILITY.md` |
| version | Fundação — webhook inbound/outbound sobre o Channel Adapter |
| lifecycle | IMPLEMENTADO (fundação) |
| status | **IMPLEMENTADO** (antes: SPECIFICATION ONLY) |

## Frentes corporativas de IRMA (`tipo` ≠ AGENT — ver `AGENT-TAXONOMY.md` §4)

| agentId | nome expandido | tipo | parent | status |
|---|---|---|---|---|
| IEN | Engenharia & Desenvolvimento | DOMÍNIO LÓGICO | IRMA | Em atividade (não é código de agente) |
| IOP | Operação & Suporte | DOMÍNIO LÓGICO | IRMA | Sem massa de decisão automatizável mapeada |
| IQA | Qualidade | WORKFLOW/SKILL | IRMA | Aplicado a cada agente novo (não é código de agente) |
| IMG | Marketing & Growth | DOMÍNIO LÓGICO | IRMA | Fora do escopo de implementação |
| IRH | Recursos Humanos | DOMÍNIO LÓGICO | IRMA | Fora do escopo |
| IJUR | Jurídico/Compliance | DOMÍNIO LÓGICO | IRMA | Fora do escopo — bloqueador PENDENTE (LGPD) |
| IDAT | Dados & Inteligência | DOMÍNIO LÓGICO | IRMA | Coberto pelas Collections/Services reais |
| ISEC | Segurança | SERVIÇO | IRMA | Implementado como enforcement estrutural (Permission Model/Policy Layer/Client Guard) |
| IADM | Administrativo | DOMÍNIO LÓGICO | IRMA | Fora do escopo |

Estas 9 entradas existem no Registry V1 apenas para **navegação e rastreabilidade de escopo** — nenhuma
tem `autonomy`/`humanApproval`/`tools` próprios porque nenhuma é uma unidade de inteligência que decide
caso concreto (ver `AGENT-TAXONOMY.md` §5, "erros comuns a evitar").

## Auditoria de consistência

19 entradas totais (9 AGENT + 1 SUB-AGENT especificado + 9 frentes), zero `agentId` duplicado, zero
colisão de nome entre agente e frente corporativa, hierarquia coerente com `IRMA-ISA-ARCHITECTURE.md`
e `AGENT-TOPOLOGY.md`.

Das 19 entradas, 7 têm código real: **ISA, ICRM, IPAD, ICON, IESC, IOPS e IWA**. IDOC e IFIN
permanecem SPECIFICATION ONLY, assim como as 9 frentes corporativas (que nunca serão agentes).

## Wiring compartilhado de fundação

O wiring de fundação (registro/kill-switch/Client Guard/Policy) de todos os agentes vem de
`agent-os-core::criarFundacaoAgente` (`AGENT-IDENTITY-FOUNDATION.md`) — a fábrica aceita `escopo` e
`parent` opcionais, o que acomoda tanto agentes de domínio quanto o IWA (canal, sem escopo de
collection próprio). `agentRegistry.js` (Parte 1 acima) não precisa de nenhuma lógica específica por
agente: nunca houve nele um `if (id === 'IOPS')` ou equivalente.

**Todos os 7 agentes implementados gravam `parent` corretamente** em tempo de execução
(`iconFoundation.js`, `iescFoundation.js` e `iopsFoundation.js` passam `parent: 'ISA'` explicitamente
para `criarFundacaoAgente`, mesmo padrão de `icrmFoundation.js`/`ipadFoundation.js`/
`iwaFoundation.js`). Isso fecha P-027-1. IFIN é irmão de IOPS (nenhum dos dois é `parent` do outro);
IWA é `parent: 'ISA'` (canal, nunca subordinado a ICRM); nenhuma das 9 frentes corporativas de IRMA
existe em código como agente.

## Contas técnicas

`agent-os-core::agentCredentials.js` + `apps/agent-runtime/src/agentCredentialsCatalog.js` catalogam
os NOMES das variáveis de ambiente por agente (nunca o valor), para auditar quais contas técnicas
estão catalogadas — ver `AGENT-CREDENTIALS.md`. A conta técnica do ICON continua **não
provisionada** (nenhum `AGENT_ICON_TECH_*` em nenhum `.env` real): o mecanismo está pronto, o
provisionamento real é ação de operação.

## Identidade de rede (registro paralelo, não campo de ficha)

`apps/agent-runtime/src/networkIdentityRegistry.js` associa cada `agentId` já registrado aqui ao seu
próprio cliente PocketBase (referência, nunca uma credencial) — ver `NETWORK-IDENTITY.md`. Não é um
campo do Agent Registry: é um registro paralelo, específico do `agent-runtime` (PocketBase é
infraestrutura da Salutis, não do pacote genérico `agent-os-core`), consultado somente pelo
dispatcher de rede (`networkIdentityClient.js`) durante uma execução dentro de `executarComoAgente`.

PD-39 está **RESOLVIDA**: IOPS, IESC e ICON executam com identidade de rede própria; nenhum dos três
depende, silenciosamente, da conta técnica de outro.

## Autorização de entidade por agente

`icrmAuthorization.js::autorizarAcessoComercial` é a única que decide autorização para 3 tipos de
entidade (`lead`/`estudo_comercial`/`proposta`) com regras distintas por tipo: as duas primeiras
nunca têm caminho PROPRIO externo (nenhum vínculo indexado no schema real); `proposta` é a única com
um caminho PROPRIO comprovável (`paciente_id`, relation real). ICON autoriza 1 tipo (`contrato`) e
IPAD 1 tipo (`paciente`).

A ficha do ICRM descreve o domínio comercial que o código real confirma — `leadService`/
`estudoComercialService`/`proposalsService`/`timelineService`, 6 tools de leitura — e não um fluxo
`Lead → Cliente → Estudo Comercial → Simulação → Proposta` com `clienteService`/`simulacaoService`/
`pricingService`, que o levantamento do domínio real não confirmou. Ver `CRM-DOMAIN-MAP.md` §4.

## Fluxo multiagente dependente

IPAD participa, junto de IESC e IOPS, do fluxo em que o resultado de um agente é insumo do próximo
(`isa/isaPatientScaleFlow.js`, ver `MULTIAGENT-PATIENT-SCALE-FLOW.md`). Isso não altera a ficha de
registro de IESC/IOPS (autonomia/escopo são os mesmos) — apenas acrescenta, a cada um, uma
tool aditiva (`identificarLacunasEscala`/`analisarCoberturaAtendimento`).

## Seleção de tool dentro de um agente (Tool Capability Model)

ICON, IPAD e ICRM (os três agentes multi-tool) declaram, tool a tool, um Tool
Capability Model (`intent`/`entity`/`operation`, ver `TOOL-CAPABILITY-MODEL.md`) que permite ao
roteamento genérico da ISA selecionar deterministicamente a tool correta pelo conteúdo da mensagem,
em vez de sempre invocar a primeira tool `read` registrada. Isso fecha PD-49 — ver
`ISA-TOOL-SELECTION.md`, `DECISIONS.md` §57-59.

As 5 tools reais do IPAD são alcançáveis tanto pelo fluxo dedicado `isaPatientScaleFlow.js` (que
chama `executarAcaoDeAgente` diretamente por nome de tool) quanto por uma mensagem genérica roteada
para `PATIENTS` (ex.: "ver dados do paciente" produz `consultarPaciente`). Os dois caminhos
coexistem, independentes.

## Catálogo de workflows (distinto do Agent Registry)

`apps/agent-runtime/src/isa/isaWorkflowRegistry.js` é análogo em espírito ao Agent Registry (um
catálogo em memória, validado no momento do registro), mas guarda DEFINIÇÕES
DE WORKFLOW (`missionId → steps[]`) em vez de descriptors de agente. Ver `WORKFLOW-ENGINEERING.md`/
`WORKFLOW-MODEL.md`.

Os dois workflows de validação (`isaWorkflowExamples.js`) referenciam exclusivamente `agentId`s já
existentes neste Agent Registry (`ICRM`, `ICON`, `IPAD`, `IESC`, `IOPS`) e tools já registradas como
`modo:'read'` — nenhuma tool nova de domínio, nenhum nível de autonomia elevado. Todo step de um
workflow passa por `autorizarExecucaoAutomatica`/`chamarTool` exatamente como qualquer chamada
individual de agente. Eles também carregam metadado de `capability` que **referencia** os mesmos
`agentId`s via `requiredAgents`; `autonomy: 'LOW'` é a única opção aceita para um workflow
`IMPLEMENTED` (validado em `isaWorkflowCapability.js::validarCapability`).

## Camadas que leem o Registry sem escrevê-lo

- **Decisão** (`isaDecisionEngine.js`) lê o Agent Registry apenas READ-ONLY, via
 `obterAgente`/`listarToolsDoAgente`, para uma checagem grosseira de "este agente existe e tem ao
 menos uma tool" antes de decidir `DIRECT_TOOL` vs `TOOL_NOT_IMPLEMENTED` — nunca uma nova forma de
 registro, nunca uma segunda fonte de verdade para quais agentes existem. Ver `TOOL-VS-WORKFLOW.md`.
- **Interpretação** (`isaNluAdapter.js`) nunca invoca nenhum agente diretamente e nunca é lida por
 `isaRouting.js` (que faz sua própria detecção lexical de domínio a partir do texto). O resultado do
 NLU, quando ativado (`opts.usarNlu`), só alimenta as variáveis
 `intencao`/`entidadesDetectadas`/`operacoesDetectadas` que os classificadores lexicais também
 preenchem. Nenhum provider de NLU real está registrado (`isaNluProviderRegistry.js` começa vazio —
 PENDENTE, ver `LLM-PROVIDER-ABSTRACTION.md`). Ver `ISA-NLU-ARCHITECTURE.md`/
 `ISA-NLU-INTEGRATION.md`.

## ICONT — ficha documental

**ICONT (novo, SPECIFICATION ONLY)** — registrado nesta missão apenas como ficha de referência
documental (nunca como `agentId` real em `agent-os-core`):

| Campo | Valor |
|---|---|
| agentId | `ICONT` (proposto — não registrado em código) |
| nome / nome expandido | ICONT / Intelligence Contábil, Tributária & Fiscal |
| tipo | Frente corporativa/meta-nível (INFERIDO, análoga a IJUR) — pendente de confirmação final |
| parent | `IRMA` |
| domínio | Escrituração contábil, apuração de tributos, obrigações fiscais acessórias |
| missão | Compliance contábil/tributário/fiscal da empresa — nunca decisão operacional de caso |
| relação com IFIN | Consumidor do resultado financeiro operacional consolidado; nunca escreve em collection de IFIN nem recalcula plantão |
| autonomia | Nenhuma — não implementado |
| lifecycle | E1 ainda não completo (nome + posição especificados; a especificação técnica de tools/ações por autonomia é trabalho futuro) |
| status | **SPECIFICATION ONLY** |
| context | [`ICONT-SPECIFICATION.md`](ICONT-SPECIFICATION.md) |

Nenhum agente novo foi criado nesta missão (ICONT não tem `registrarAgente` chamado em nenhum
lugar) — esta entrada é puramente documental, exatamente como as fichas de IDOC/IFIN já eram antes
de qualquer implementação.
