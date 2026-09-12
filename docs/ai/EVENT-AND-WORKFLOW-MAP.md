# EVENT-AND-WORKFLOW-MAP.md — Catálogo de Eventos, Workflows e Pontos de Extensão

> Base factual em `DISCOVERY-SALUTIS.md` §6-7. Este documento detalha o catálogo para uso direto por
> quem for implementar o gateway de agentes (`ARCHITECTURE-IRMA-ISA.md` §4).

## 1. Catálogo de Eventos de Domínio (`domainEvents/eventTypes.js`, CONFIRMADO)

Agrupado por domínio, com estado real de publicação/consumo (fonte: leitura de código nesta missão +
achados do `DISCOVERY-001` sobre publicador/consumidor real, marcados onde não re-verificados):

| Domínio | Eventos | Estado real |
|---|---|---|
| Paciente | `PacienteCriado`, `PacienteAtualizado`, `PacienteEstadoAlterado` | `PacienteEstadoAlterado` publica e tem 1 consumidor real (`CoverageProvider`); demais **sem consumidor confirmado** (INFERIDO, herdado do `DISCOVERY-001`, não re-verificado) |
| Contrato | `ContratoCriado`, `ContratoAtualizado`, `ContratoEncerrado` | `ContratoCriado` **nunca publicado de fato** (factory nunca chamada em produção, achado do `DISCOVERY-001`) |
| Escala | `EscalaGerada`, `EscalaCancelada`, `EscalaAlterada` | `EscalaGerada` publica e tem consumidor real (`CoverageProvider`); `EscalaCancelada` sem consumidor confirmado |
| Documento | `DocumentoGerado`, `DocumentoAprovado`, `DocumentoCancelado` | `DocumentoGerado` dispara, consumidor é log-only |
| Atendimento | `AtendimentoCriado`, `AtendimentoFinalizado` | publicados, sem consumidor confirmado em produção |
| Financeiro/Transações | `PagamentoCriado`, `PagamentoEfetuado`, `RecebimentoCriado`, `RecebimentoEfetuado` | **mismatch de nome conhecido** — nunca disparam com esse `type` real (ver `DISCOVERY-SALUTIS.md` §6.3, BUG-001 preservado por decisão do usuário) |
| Financeiro/Motor | `ReceitaPrevistaAtualizada`, `FluxoCaixaAtualizado`, `MargemAtualizada` | os 2 primeiros disparam de verdade; `MargemAtualizada` nunca chamada fora de teste |
| Financeiro/Competência | `CompetenciaCriada`, `CompetenciaAberta`, `CompetenciaFechada`, `CompetenciaReaberta`, `CompetenciaCancelada`, `CompetenciaExcluida` | **os mais maduros do catálogo** — `CompetenciaFechada`/`CompetenciaReaberta` citados por `ADR-002 v2` como candidatos a eventos-piloto de versionamento |
| Estudo Comercial | `EstudoComercialCriado`, `EstudoAtualizado`, `SimulacaoCriada`, `PlanoEstudoAlterado`, `PricingCalculado`, `PropostaPublicada`, `WorkflowConversaoIniciado` | publicados pelos services reais; sem consumidor automatizado (reservado para fase futura, coerente por design) |
| Leads/CRM | `LeadCriado`, `LeadAtualizado`, `LeadQualificado`, `LeadConvertido`, `ResponsavelAlterado`, `FollowupCriado` | publicados de fato; **único módulo que invalida corretamente o cache do Dashboard** (`LeadsPage.jsx`, correção do BUG-020) |
| Cobertura (ad-hoc, fora do catálogo central) | `CoberturaSolicitada`, `CoberturaEncontrada`, `CoberturaNaoEncontrada`, `ProfissionalSelecionado`, `CoberturaConfirmada` | publicados pelo `coverageEngine`; consumo log-only, exceto efeito real via Realtime Foundation (não via este evento — ver §3) |

**Consolidação em curso (Night Shift, Fase 2 — CONFIRMADO)**: `domainEvents/canonicalCatalog.js` e
`canonicalEnvelope.js` reconciliam os 3 catálogos antes paralelos (`eventTypes.js`,
`coverageEngine/registry.js`, `workflowEngine/workflowEvents.js`) sem quebrar nada existente.
Envelope-alvo: `{type, version, aggregate, aggregateId, occurredAt, actorId, correlationId, source,
payload}` — `correlationId`/`actorId` ainda não propagados de ponta a ponta (`ADR-002 v2` §9.6-9.7).

## 2. Catálogo de Workflows (`workflowEngine/workflowRegistry.js`, CONFIRMADO)

22 workflows (`WORKFLOW_IDS`), 1 deprecado. Estrutura de cada entrada: `id`, `nome`, `descricao`,
`categoria`, `versao`, `motores` (Engines orquestrados), `temRollback`, `temSimulacao`,
`eventoInicial`, `eventosPublicados`.

| Categoria | Workflows |
|---|---|
| Operacional | `IMPLANTACAO_PACIENTE`, `CONVERSAO_PROPOSTA`, `GERACAO_ESCALA_PADRAO`, `GERACAO_ESCALA_ALOCACOES`, `GERACAO_ESCALA_PLANO`, `SOLICITACAO_COBERTURA`, `CANCELAMENTO_ATENDIMENTO`, `ENCERRAMENTO_ATENDIMENTO` |
| Eventos de vida do paciente | `ALTA_PACIENTE`, `OBITO_PACIENTE`, `SUSPENSAO_PACIENTE`, `INTERNACAO_PACIENTE`, `REATIVACAO_PACIENTE` |
| Financeiro | `REGISTRO_PAGAMENTO`, `REAJUSTE_CONTRATUAL` |
| CRM/Comercial | `CONVERSAO_LEAD_EC`, `GERAR_PROPOSTA_RASCUNHO`, `APROVACAO_SIMULACAO` (⚠️ **deprecado**, ADR-009, `executar()` devolve `WFE001`), `ATIVACAO_CONTRATO` |
| Contratual/Documental | `NOVA_VERSAO_PLANO`, `CANCELAMENTO_CONTRATO`, `RENOVACAO_CONTRATUAL` |

Exemplo detalhado (`IMPLANTACAO_PACIENTE`, lido integralmente): orquestra `EscalaEngine`,
`CoverageEngine`, `FinancialEngine`, `BRE`; publica `workflow.iniciado` → `paciente.criado` →
`escala_padrao.configurada` → `escala.gerada` → `workflow.concluido`; tem rollback e simulação.
**Este é o padrão de granularidade de evento que um agente deveria observar** (eventos de progresso
de workflow, não só eventos de entidade).

**Débito técnico que afeta diretamente qualquer agente que dispare workflows** (`DISCOVERY-SALUTIS.md`
§7): sem idempotência nativa (`WFE010` não usado como guard real) e histórico apenas em memória
(`workflowHistory.js`). Um agente retentando uma chamada por timeout de rede pode duplicar uma
operação sem que o motor o impeça — mitigação obrigatória no gateway de agentes (idempotency key
gerada no lado do agente, até o motor ganhar isso nativamente).

## 3. Realtime Foundation — Cobertura por Domínio (pós Night Shift, CONFIRMADO)

| Domínio | Consumidor real conectado à Realtime Foundation |
|---|---|
| Escalas/Cobertura | `CoberturaView.jsx` (atendimentos + pacientes) |
| Financeiro | `RecebimentosPage.jsx`, `PagamentosPage.jsx`, `FluxoCaixaPage.jsx` |
| Alertas | `AlertasPage.jsx`, `AlertProvider.js` (Smart Header) |
| Dashboard | `DashboardPage.jsx` (com ressalva ambiental de teste — `DISCOVERY-SALUTIS.md` §6.3) |
| Smart Header | `CoverageProvider.js`, `FinanceiroProvider.js` (migrados de `DomainEventBus` puro nesta semana) |

**Mecanismo**: `pb.collection(x).subscribe('*',...)` real, com debounce/coalescência de rajada
(`RealtimeFoundation.js`) e proteção contra resposta obsoleta (`sequenceGuard.js` — descarta refetch
antigo que chegue depois de um mais novo). Reassinatura em `pb.authStore.onChange(...)` — relevante
para qualquer processo de longa duração (como um agente) que precise sobreviver a login/logout.

**O que NÃO é coberto por Realtime ainda** (gaps herdados, não corrigidos): mecanismo de propagação
para os demais domínios (CRM, Contratos, Documentos, Configurações) continua sendo fetch-no-mount ou
`DomainEventBus` intra-aba — um agente que precise reagir a mudança em Lead/Proposta/Contrato **não
tem hoje um canal cross-processo confiável** para isso; teria que fazer polling direto ao PocketBase
ou aguardar a extensão da Realtime Foundation a esses domínios (recomendação registrada em
`GAPS-DEPENDENCIES-RISKS.md`).

## 4. pb_hooks (server-side, CONFIRMADO por listagem)

18 hooks em `apps/pocketbase/pb_hooks/`:

- **Alertas** (6): `alerta-adiantamento-lancado`, `alerta-despesa-recorrente`, `alerta-escala`,
 `alerta-margem-baixa`, `alerta-pagamento-pendente`, `alerta-recebimento-vencido` — todos `.pb.js`.
- **Bloqueios de regra de negócio** (5): `bloqueio-atendimento-pos-fechamento`,
 `bloqueio-atendimento-status-invalido`, `bloqueio-conflito-escala`, `bloqueio-proposta-duplicada`,
 `bloqueio-transicao-lead-invalida` — hooks que **impedem** uma escrita inválida no nível do
 PocketBase (camada de defesa que sobrevive mesmo se um agente pular a camada de Service).
- **Segurança/Infra**: `captcha-validate` (S-005, ver `DISCOVERY-SALUTIS.md` §8), `seguranca-role-
 guard`, `custom-migrations-cmd`, `builder-mailer`, `external-dashboard`,
 `objetivo-atendimento-integridade`, `reconciliacao-ativacao-contrato`.

**Relevância para agentes**: os hooks `bloqueio-*` são a **rede de segurança de última instância** —
mesmo que um agente (por bug ou má orientação de LLM) tente uma escrita inválida via Service, esses
hooks no JSVM do PocketBase devem recusar. Isso é uma proteção estrutural já existente que reduz o
risco de autonomia de agente — deve ser preservada e nunca contornada (nenhum agente deve escrever
via `pb.collection()` direto, mesma regra "EXEMPT A0.3" que hoje só existe como exceção documentada
para 3 componentes administrativos, não deve crescer para incluir agentes).

## 5. Recomendação de Extensão (não implementada, apenas indicada)

Para o piloto de Escalas (`PILOT-ESCALAS.md`) funcionar em modo "watcher" (detectar lacuna sem um
humano com a tela aberta), a opção de menor risco é um **novo `pb_hook`** que, a cada mutação
relevante em `atendimentos` (create/update de status), publique um evento em uma nova collection de
"fila de análise" — consumida de forma assíncrona por um processo de agente (Opção A/C de
`ARCHITECTURE-IRMA-ISA.md` §4). Isso evita depender do `DomainEventBus` (inexistente fora do
navegador) e não exige que a Realtime Foundation do frontend seja replicada em um contexto de
servidor. **Esta é uma recomendação de design, não uma decisão tomada** — cabe a uma futura missão de
implementação avaliar viabilidade real no ambiente de hospedagem do PocketBase.
