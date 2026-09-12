# WORKFLOW ENGINE — Documentação Técnica

**Sprint W1 | Data: 27/06/2026 | Status: ✅ Implementado**

---

## 1. Visão Geral

O WorkflowEngine (WE) é o motor de orquestração do SalutisCareOS. Ele é responsável por coordenar a execução sequencial e declarativa de todos os processos operacionais do sistema.

**Princípio central:** o WorkflowEngine nunca contém regras de negócio. Ele apenas coordena a chamada aos outros motores (EscalaEngine, CoverageEngine, FinancialEngine, DocumentEngine, OSE, BRE) na ordem correta, passando o contexto e registrando o que aconteceu.

---

## 2. Arquitetura de Arquivos

```
apps/web/src/lib/workflowEngine/
├── errorCodes.js ← LEAF NODE — zero imports internos
├── workflowLogger.js ← LEAF NODE — importa só errorCodes.js
├── workflowRegistry.js ← Catálogo declarativo de 18 workflows
├── workflowDefinitions.js ← Etapas declarativas de cada workflow
├── workflowContext.js ← Contexto imutável + helpers
├── workflowValidator.js ← Pré-condições e condições de etapa
├── workflowHistory.js ← Histórico em memória (Map)
├── workflowEvents.js ← Domain Events publicados/consumidos
├── workflowSimulator.js ← Dry-run sem efeitos colaterais
├── workflowExplainer.js ← Rastreabilidade passo a passo
├── workflowExecutor.js ← Orquestrador central + handlers
└── index.js ← Singleton público `wfe`
```

### Hierarquia de imports (sem ciclos):

```
errorCodes.js (leaf)
 ↑
workflowLogger.js (leaf)
 ↑
workflowRegistry.js
workflowContext.js
workflowHistory.js
workflowEvents.js
workflowExplainer.js
 ↑
workflowDefinitions.js
workflowValidator.js
workflowSimulator.js
 ↑
workflowExecutor.js
 ↑
index.js (singleton)
```

---

## 3. API Pública

### Importação

```js
import { wfe, WORKFLOW_IDS } from '@/lib/workflowEngine';
```

### Executar um workflow

```js
const res = await wfe.executar(WORKFLOW_IDS.IMPLANTACAO_PACIENTE, {
 pacienteData: { nome: 'João Silva', tipo_atendimento: '24h', valor_diario: 150 },
 escalaData: { diurno_modo: 'fixo',... },
 gerarConfig: { dataInicio: '2026-07-01', dataFim: '2026-07-31' },
}, { usuario: 'admin' });

if (res.ok) {
 const { workflowRunId, paciente, contrato } = res.dados.contexto;
} else {
 console.error(res.codigo, res.erro); // WFE012, mensagem
}
```

### Simular sem efeitos

```js
const sim = await wfe.simular(WORKFLOW_IDS.IMPLANTACAO_PACIENTE, dados);
// sim.dados.etapas[] — status simulado de cada etapa
// sim.dados.impactoFinanceiro — projeção de custo
// sim.dados.duracaoEstimadaMs — tempo estimado
```

### Explicar um run

```js
const exp = wfe.explicar(workflowRunId);
// exp.dados.cadeia[] — ['▶ Início', '✅ Etapa (120ms)', '❌ Etapa — erro', '■ Fim']
// exp.dados.passos[] — detalhe por etapa
// exp.dados.estatisticas — totais
```

### Listar workflows disponíveis

```js
const lista = wfe.listarWorkflows();
// lista.dados[] — [{ id, nome, categoria, descricao, versao }]
```

### Verificar status de um run

```js
const status = wfe.status(workflowRunId);
// status.dados.status — 'concluido' | 'erro' | 'em_execucao'
```

---

## 4. Workflows Registrados

> **Estado atual do código.** A tabela
> abaixo foi corrigida por leitura direta de `workflowRegistry.js`
> (`WORKFLOW_IDS`/`WORKFLOW_REGISTRY`) e `workflowDefinitions.js`
> (`WORKFLOW_DEFINITIONS`, contagem de etapas por array). Divergências
> objetivas encontradas na versão anterior desta tabela: `CONSOLIDACAO_RECEBIMENTOS`
> e `GERACAO_CONTRATO` não existem mais em `WORKFLOW_IDS` (removidos —
> ver comentários "TASK-AUD-006" e "SDP CUTOVER FINAL" em
> `workflowRegistry.js`/`workflowDefinitions.js`); a categoria `estado`
> não existe em nenhum registro real (valores possíveis hoje: `comercial`,
> `contratual`, `crm`, `financeiro`, `operacional`); `CONVERSAO_PROPOSTA`
> tem 5 etapas no código (não 8) e `RENOVACAO_CONTRATUAL` tem 7 (não 4);
> quatro workflows do CRM/Comercial (`CONVERSAO_LEAD_EC`,
> `GERAR_PROPOSTA_RASCUNHO`, `APROVACAO_SIMULACAO`, `ATIVACAO_CONTRATO`)
> existem em `WORKFLOW_IDS`/`WORKFLOW_REGISTRY` e não constavam nesta
> tabela.

| ID | Nome | Categoria | Etapas |
|---|---|---|---|
| `IMPLANTACAO_PACIENTE` | Implantação de Novo Paciente | operacional | 7 |
| `CONVERSAO_PROPOSTA` | Aceite de Proposta → Contrato Rascunho | comercial | 5 |
| `GERACAO_ESCALA_PADRAO` | Geração de Escala (Escala Padrão) | operacional | 6 |
| `GERACAO_ESCALA_ALOCACOES` | Geração de Escala (Por Alocações) | operacional | 6 |
| `GERACAO_ESCALA_PLANO` | Geração de Escala (Plano Assistencial) | operacional | 6 |
| `SOLICITACAO_COBERTURA` | Solicitação de Cobertura | operacional | 7 — ⚠️ sem gatilho de UI (ver nota após a tabela) |
| `ALTA_PACIENTE` | Alta do Paciente | operacional | 6 |
| `OBITO_PACIENTE` | Óbito do Paciente | operacional | 6 |
| `SUSPENSAO_PACIENTE` | Suspensão Temporária do Paciente | operacional | 4 |
| `INTERNACAO_PACIENTE` | Internação Hospitalar | operacional | 4 |
| `REATIVACAO_PACIENTE` | Reativação do Paciente | operacional | 3 |
| `REGISTRO_PAGAMENTO` | Registro de Pagamento | financeiro | 4 |
| `REAJUSTE_CONTRATUAL` | Reajuste Contratual | financeiro | 4 |
| `NOVA_VERSAO_PLANO` | Nova Versão de Plano Assistencial | operacional | 4 |
| `CANCELAMENTO_CONTRATO` | Cancelamento de Contrato | contratual | 6 |
| `RENOVACAO_CONTRATUAL` | Renovação Contratual | contratual | 7 |
| `CONVERSAO_LEAD_EC` | Conversão de Lead em Estudo Comercial | crm | 4 |
| `GERAR_PROPOSTA_RASCUNHO` | Gerar Proposta Rascunho a partir do Estudo Comercial | crm | 6 |
| `APROVACAO_SIMULACAO` | Aprovação de Simulação e Geração de Proposta | crm | ⚠️ DEPRECATED (ADR-009, 2026-07-13) — registrado em `WORKFLOW_IDS`/`WORKFLOW_REGISTRY`, sem entrada em `WORKFLOW_DEFINITIONS`; `executar()` retorna `WFE001` |
| `ATIVACAO_CONTRATO` | Ativação do Contrato (Vigente → Cliente + Paciente + Plano) | comercial | 10 |

> **`SOLICITACAO_COBERTURA` — corrigido em 28/08/2026 (revisão TRAIN-AUD-002).** A
> contagem anterior nesta tabela (**4 etapas**) descrevia o estado **pré-BUGFIX-003**.
> A definição atual em `lib/workflowEngine/workflowDefinitions.js:231-330` tem **7
> etapas**: `validar_slot` → `buscar_disponiveis` → `rankear_candidatas` →
> `decidir_modo_substituicao` → `persistir_substituicao` →
> `registrar_timeline_substituicao` → `publicar_resultado`. As três etapas do meio são
> as que BUGFIX-003 acrescentou para que a substituição de fato **persista** (antes o
> workflow rankeava, publicava evento e não gravava nada).
>
> ⚠️ **Este workflow não é acionado por nenhuma tela hoje.** O motor de cobertura e as 7
> etapas estão implementados e certificados no back-end, mas não há ponto de entrada na
> UI que os dispare: `confirmarSubstituicao()` (`hooks/useAtendimentos.js:255`), o
> ponto de confirmação do **modo assistido**, não tem nenhum consumidor, e o gatilho
> `!id && tipo === 'substituicao'` (`hooks/useAtendimentos.js:151`) é inalcançável —
> todo ponto da UI que abre o modal de substituição preenche `initialData.id`. A
> substituição que o usuário consegue fazer hoje na tela `/escala` é um **UPDATE
> direto**, sem timeline e sem os campos de auditoria que este workflow grava. Não há
> botão "Solicitar Cobertura", ranking de candidatas nem configuração de modo automático
> em tela alguma; a configuração `substituicao_automatica_habilitada`, lida por
> `decidir_modo_substituicao`, não é escrita por nenhuma tela (nem semeada em
> `system_settings`). Ressalva declarada nas fontes de certificação —
> `CERT-OPS-03B_MATRIZ_OFICIAL_CERTIFICACAO_OPERACIONAL_2026-08-07.md` §10.6/§11 e
> `MATRIZ_GERAL_CERTIFICACAO_SALUTIS_CARE_OS_2026-08-07.md:141` ("back-end funcional,
> sem tela"). Ao ler a §15 abaixo, note que a linha `SOLICITACAO_COBERTURA | ✅ | ✅
> useAtendimentos.saveAtendimento` daquele snapshot histórico descreve a existência do
> *thin wrapper* no hook, **não** um caminho que o usuário consiga percorrer.

---

## 5. Estrutura de uma Etapa Declarativa

Cada workflow é um array de objetos com esta estrutura:

```js
{
 id: 'VALIDAR_DADOS', // identificador único dentro do workflow
 nome: 'Validar Dados do Paciente',
 motor: 'BRE', // motor responsável (para log e rastreabilidade)
 handler: 'validarDadosPaciente', // nome do handler no _handlers map do executor
 opcional: false, // se true: falha não cancela o workflow
 condicao: (ctx) => !!ctx.pacienteData, // null = sempre executa
 rollback: 'rollbackCriarPaciente', // null = sem compensação
 descricao: 'Valida dados obrigatórios via BRE antes de gravar',
}
```

### Regras de execução:

- **Etapa obrigatória** (`opcional: false`): falha cancela o workflow e aciona rollback em LIFO
- **Etapa opcional** (`opcional: true`): falha registra aviso, execução continua
- **Condição** (`condicao: fn`): avaliada antes de chamar o handler; se retornar `false`, etapa é ignorada (não é erro)
- **Rollback**: declarado por etapa; executado em ordem reversa (LIFO) em caso de cancelamento

---

## 6. Contexto de Execução

O contexto é **imutável** — cada operação retorna um novo objeto via spread:

```js
// Campos principais do contexto:
{
 workflowId, workflowNome, workflowRunId,
 timestamp, simulacao, usuario,

 // Entidades operacionais:
 pacienteId, pacienteData, paciente,
 contrato, contratoId,
 proposta,
 escalaData, escala,
 gerarConfig, startDate, endDate, data, turno,
 financeiro, mes, valor, cuidadoraId,
 estadoOperacional, motivo, dataInicio, dataFim,
 documentos, templateId,
 reajuste, dataReajuste, novoValor,
 competencias, profissional,
 metadata,

 // Controle interno (prefixo _):
 _resultados, _rollbacks, _avisos, _erros,
 _ultimaEtapaOk, _ultimoErro,
 _disponiveis, _rankingResult,
 _pacientesAtivos, _atendimentosMes,
 _planoVigente, _documentoAnterior,
}
```

### Manipulação correta:

```js
// ✅ Correto — retorna novo contexto
ctx = atualizarContexto(ctx, { paciente: novoPaciente });
ctx = registrarResultadoEtapa(ctx, etapaId, resultado);

// ❌ Errado — mutação direta
ctx.paciente = novoPaciente;
```

---

## 7. Resultados Estruturados

Toda função pública do WE retorna `resultadoSucesso | resultadoErro | resultadoAviso`:

```js
// Sucesso:
{ ok: true, dados: {... }, erro: null, codigo: null }

// Erro:
{ ok: false, dados: null, erro: 'mensagem', codigo: 'WFE012' }

// Aviso (parcialmente bem-sucedido):
{ ok: true, dados: {... }, erro: null, aviso: 'mensagem', codigoAviso: 'WFW002' }
```

### Tabela de códigos de erro:

| Código | Significado |
|---|---|
| WFE001 | Workflow não encontrado no registry |
| WFE002 | Workflow sem etapas |
| WFE003 | Etapa sem handler |
| WFE004 | Contexto inválido |
| WFE010 | Workflow já em execução |
| WFE011 | Pré-condição não satisfeita |
| WFE012 | Etapa falhou e não é recuperável |
| WFE013 | Rollback falhou |
| WFE030–WFE045 | Erros específicos por workflow |
| WFE060–WFE061 | Erros de histórico/simulação |

---

## 8. Domain Events

### Publicados pelo WE (ciclo de vida):

| Evento | Quando |
|---|---|
| `WorkflowIniciado` | Início de cada execução |
| `WorkflowEtapaConcluida` | Ao fim de cada etapa bem-sucedida |
| `WorkflowConcluido` | Execução completa sem erros |
| `WorkflowCancelado` | Cancelamento por erro não-opcional |
| `WorkflowErro` | Ao detectar falha em etapa crítica |

### Consumidos pelo WE (rastreabilidade):

`EscalaGerada`, `PacienteEstadoAlterado`, `CoberturaEncontrada`, `CoberturaNaoEncontrada`, `ContratoCriado`, `DocumentoGerado`, `PagamentoCriado`, `RecebimentoEfetuado`

### Publicados pelos handlers (domínio):

`PacienteCriado`, `PropostaConvertida`, `ContratoCriado`, `EscalaGerada`, `CoberturaEncontrada/NaoEncontrada`, `PagamentoCriado`, `RecebimentosConsolidados`, `ReajusteContratualAplicado`, `DocumentoGerado`, `PlanoAssistencialAtualizado`, `ContratoCancelado`, `PacienteEstadoAlterado`

### Comportamento em simulação:

Em modo `ctx.simulacao = true`, **nenhum evento é publicado**. Apenas log de debug é emitido.

---

## 9. Simulação (Dry-run)

```js
const sim = await wfe.simular(WORKFLOW_IDS.IMPLANTACAO_PACIENTE, dados);
sim.dados.etapas[].statusSimulado // 'concluido' | 'ignorada' | 'erro'
sim.dados.duracaoEstimadaMs // baseado em TEMPO_ESTIMADO_POR_MOTOR
sim.dados.impactoFinanceiro // { tipo, descricao, valor }
sim.dados.impactoOperacional // { tipo, descricao, slots }
sim.dados.errosEsperados[] // etapas que provavelmente falharão
sim.dados.interrompidaEm // etapaId onde simulação parou (se erro)
```

Tempos estimados por motor:
- EscalaEngine: 120ms | CoverageEngine: 80ms | DocumentEngine: 150ms
- FinancialEngine: 60ms | OSE: 40ms | BRE: 30ms | DomainEventBus: 10ms

---

## 10. Histórico e Auditoria

O histórico é mantido em memória (`Map<workflowRunId, EntradaHistorico[]>`) durante a sessão.

Estrutura preparada para persistência futura na collection `workflow_historico`:

```
workflow_run_id, workflow_id, workflow_nome,
etapa_id, etapa_nome, motor,
status, duracao_ms, resultado_resumo, erro,
usuario, simulacao, created
```

```js
const hist = wfe.historico(workflowRunId);
// hist.dados[] — EntradaHistorico[]

const todos = wfe.listarRuns();
// todos.dados[] — WorkflowRun[]
```

---

## 11. Inicialização

Em `App.jsx`:

```js
// W1: registrar consumidores de Domain Events do WorkflowEngine
import('@/lib/workflowEngine').then(({ wfe }) => wfe.registrarConsumidores()).catch(() => {});
```

Lazy import fire-and-forget — nunca bloqueia a inicialização da aplicação.

---

## 12. Gaps Identificados (W1.1) — status final confirmado em W1.2

Os seguintes pontos foram identificados durante o Sprint W1.

| Gap | Descrição | Impacto | Status (pós-W1.2) |
|---|---|---|---|
| WG-001 | `gerarAtendimentos` delega ao hook `useGerarEscala` — ainda não usa EscalaEngine puro | Médio | ✅ Resolvido — `gerarPayloadsAtendimentoPorAlocacoes`/`gerarPayloadsAtendimentoPorPlano` (EscalaEngine, funções puras, zero I/O) adicionadas e usadas pelos thin wrappers `GERACAO_ESCALA_ALOCACOES`/`GERACAO_ESCALA_PLANO` |
| WG-002 | `EscalaEngine.gerarPorEscalaPadrao` — método pode não existir no motor atual | Médio | ✅ Resolvido — `GERACAO_ESCALA_PADRAO` migrado com thin wrapper em `useGerarEscala.gerarEscala` (W1.1) |
| WG-003 | Acertos financeiros de Alta/Óbito — handlers marcados com WFW001 pending | Médio | ✅ Resolvido — `registrarAcertosFinanceirosObito` e `consolidarFinanceiroAlta` implementados via FinancialEngine |
| WG-004 | Histórico não persistido em PocketBase — em memória apenas | Baixo | ⏳ Ainda em aberto — mantido como item de roadmap W2 (futuro): persistência do histórico do WFE em PocketBase (`wf_runs`) |
| WG-005 | `reprocessar(workflowRunId, desdaEtapa)` — não implementado (run em memória) | Baixo | ⏳ Ainda em aberto — sem sprint definida |
| WG-006 | Workflows `INTERNACAO_PACIENTE` e `REATIVACAO_PACIENTE` sem definições completas | Baixo | ⏳ Ainda em aberto — junto com `RENOVACAO_CONTRATUAL`, são os 3/18 workflows sem thin wrapper de UI ativo; planejados para M4/Sprint 10 (nenhum fluxo de UI os aciona hoje) |

---

## 13. Extensão — Adicionar Novo Workflow

1. **workflowRegistry.js** — adicionar entrada em `WORKFLOW_IDS` e `WORKFLOW_REGISTRY`
2. **workflowDefinitions.js** — declarar array de etapas com `{ id, nome, motor, handler, opcional, condicao, rollback, descricao }`
3. **workflowExecutor.js** — implementar handlers necessários no mapa `_handlers`
4. **workflowContext.js** — se necessário, adicionar campo ao contexto canônico
5. **workflowSimulator.js** — adicionar estimativa de impacto em `_estimarImpactoFinanceiro/Operacional`

Nenhum outro arquivo precisa ser alterado.

---

## 14. Self Review — Sprint W1

| # | Pergunta | Evidência | Status |
|---|---|---|---|
| 1 | Algum handler contém regra de negócio interna? | Handlers delegam ao BRE/motores; `parseFloat` é normalização de entrada, não regra | ✅ |
| 2 | Imports síncronos de motores externos no executor? | `grep "^import "` → zero ocorrências de engines externas | ✅ |
| 3 | `console.*` fora do logger? | Só em comentário JSDoc (linha 14 index.js) — não é código executável | ✅ |
| 4 | `throw` fora de try/catch? | `grep "throw "` → zero ocorrências em executor e index | ✅ |
| 5 | WorkflowId hardcoded nas definições? | Usa `WORKFLOW_IDS.*` constants — `grep` sem string literal | ✅ |
| 6 | `ctx` mutado diretamente? | `grep "ctx\.[a-z]* ="` → zero mutações diretas | ✅ |
| 7 | WE registrado no App.jsx? | App.jsx linha 51: `import('@/lib/workflowEngine').then(...)` | ✅ |
| 8 | `index.js` exporta `wfe` e `WORKFLOW_IDS`? | Linhas 203-217: named exports + `export default wfe` | ✅ |

---

## 15. Estado Final — Cobertura de Workflows e Executor (pós-Sprint W1.2)

> **Estado atual do código.** Esta
> seção é um snapshot histórico da Sprint W1.2 (27/06/2026) e **não
> reflete mais o estado atual do código** — confirmado por leitura direta:
> a linha `IMPLANTACAO_PACIENTE |... | AssistenteImplantacaoPage` cita um
> arquivo que não existe mais em `apps/web/src/pages/` (achado já
> registrado de forma independente em `docs/pacientes/ARCHITECTURE.md`,
> §1.2 — "Código morto"); as linhas `CONSOLIDACAO_RECEBIMENTOS` e
> `GERACAO_CONTRATO` referenciam workflows que não existem mais em
> `WORKFLOW_IDS` (removidos após W1.2 — ver nota da seção 4 acima); e o
> denominador "15/18 workflows" não corresponde mais ao catálogo atual
> (20 IDs registrados, 19 com definição executável — ver seção 4). Não
> reescrita linha a linha aqui por exigir levantamento novo de qual hook
> aciona cada workflow hoje — registrada como pendência para o PO/tech
> lead do módulo.

### Cobertura de Workflows — W1.2

| Workflow | Orquestrado via WFE | Thin wrapper no hook |
|---|---|---|
| IMPLANTACAO_PACIENTE | ✅ | ✅ AssistenteImplantacaoPage |
| CONVERSAO_PROPOSTA | ✅ | ✅ useConverterProposta (W1.1) |
| GERACAO_ESCALA_PADRAO | ✅ | ✅ useGerarEscala.gerarEscala (W1.1) |
| GERACAO_ESCALA_ALOCACOES | ✅ | ✅ useGerarEscala.gerarEscalaPorAlocacoes |
| GERACAO_ESCALA_PLANO | ✅ | ✅ useGerarEscala.gerarEscalaPorPlano |
| SOLICITACAO_COBERTURA | ✅ | ✅ useAtendimentos.saveAtendimento (W1.1) |
| ALTA_PACIENTE | ✅ | ✅ PacienteFormModal (W1.1) |
| OBITO_PACIENTE | ✅ | ✅ PacienteFormModal (W1.1) |
| SUSPENSAO_PACIENTE | ✅ | ✅ PacienteFormModal (W1.1) |
| CANCELAMENTO_CONTRATO | ✅ | ✅ PacienteFormModal (W1.1) |
| REAJUSTE_CONTRATUAL | ✅ | ✅ useReajustes.saveReajuste (W1.1) |
| REGISTRO_PAGAMENTO | ✅ | ✅ usePagamentos.createPagamento |
| CONSOLIDACAO_RECEBIMENTOS | ✅ | ✅ useRecebimentos.consolidarMes |
| NOVA_VERSAO_PLANO | ✅ | ✅ usePlanoAssistencial.criarNovaVersao |
| GERACAO_CONTRATO | ✅ | ✅ useContratoDocumentos.gerarContrato + reemitirContrato |

**Resultado: 15/18 workflows com thin wrapper nos hooks — 100% dos fluxos operacionais com UI ativa cobertos.**
Os 3 workflows sem thin wrapper (`INTERNACAO_PACIENTE`, `REATIVACAO_PACIENTE`, `RENOVACAO_CONTRATUAL`) não têm fluxo ativo de UI ainda — planejados para M4/Sprint 10 (ver WG-006 acima).

### Estado do Executor — W1.2

| Métrica | Valor |
|---|---|
| Total de handlers | 79 |
| Handlers de Domain Events | 14 (todos implementados) |
| Stubs WFW001 funcionais | 0 (todos implementados ou justificados) |
| Stubs WFW001 intencionais (validação) | 2 (validações de parâmetros — correto) |
| Workflows com rollback LIFO | 8 (todos os fluxos com write crítico) |

### Próximos passos (pós W1.2, ainda válidos)

| Sprint | Foco |
|---|---|
| M4 | UI Estado Operacional + histórico de estados + Motor Financeiro integrado |
| Sprint 10 | PDF definitivo — geração de contrato em PDF para download/assinatura |
| W2 (futuro) | Persistência do histórico do WFE em PocketBase (`wf_runs` collection) — mesmo item do WG-004 |
| W3 (futuro) | Simulator UI — dry-run visual antes de confirmar operação |
| IA / Automações | Evolution API + n8n + agentes inteligentes (CLAUDE.md seção IA) |
