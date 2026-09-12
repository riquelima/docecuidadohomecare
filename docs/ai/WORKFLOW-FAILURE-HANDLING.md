# WORKFLOW-FAILURE-HANDLING.md — Missão 021 (Multi-Agent Workflow Foundation)

> Cobre o enunciado seção 6 (FAILURE HANDLING) e seção 8 (RETRY) — os modos de falha tratados por
> `isaWorkflowEngine.js`, e por que cada um é ou não retryado.

## 1. Transporte vs. domínio (distinção estrutural, não uma convenção)

Toda chamada de step passa por `agent-os-core::executarAcaoDeAgente`, que devolve
`{ok, dados, erro, correlationId, actorId, tentativas, duracaoMs}` e **nunca lança** por falha de
negócio. `ok:true` significa apenas que a TOOL executou sem lançar — o resultado de DOMÍNIO
(ex.: "esse lead pertence a outro usuário") vive dentro de `dados` e é responsabilidade do
`buildInput` do step DEPENDENTE interpretar (ver `WORKFLOW-DEPENDENCIES.md` §4). O status do STEP
em si (`COMPLETED`/`FAILED`) reflete apenas o sucesso de TRANSPORTE.

## 2. Catálogo de falhas e como cada uma é tratada

| Falha | Como se manifesta | Status do step | Retryada? |
|---|---|---|---|
| **Timeout** | `executarAcaoDeAgente` lança `TimeoutError` internamente, convertido em `resultado.erro.nome === 'TimeoutError'`. | `FAILED` | Sim, até `retry.maxTentativas` (é um erro transiente por padrão — uma tool lenta pode responder a tempo na próxima tentativa). |
| **Erro transitório** (ex.: erro de rede/engine dentro da tool) | `resultado.erro.nome` é qualquer nome que não esteja na lista de permanentes. | `FAILED` (se esgotar tentativas) ou `COMPLETED` (se uma tentativa posterior tiver sucesso). | Sim, até `retry.maxTentativas`, com backoff linear (`retryDelayMs * tentativa`). |
| **Erro permanente — negação de autorização** (`PolicyDenyError`) | Agente com kill switch (`ativo:false`), agente não registrado, ou nível de ação acima da autonomia atual. | `FAILED` | **Nunca** (enunciado seção 6: "negação de autorização não deve ser retryada" — tentar de novo com o mesmo agente/autonomia nunca muda o resultado). |
| **Erro permanente — negação de permissão** (`PermissaoNegadaError`) | Uma tool de domínio nega acesso a uma collection/escopo (Client Guard). | `FAILED` | **Nunca** (mesma razão — `salutisAgentAdapter.js::ehErroPermanente` já trata os dois exatamente igual; a engine reusa essa mesma classificação, nunca reimplementa). |
| **Agente indisponível** | Agente nunca registrado no Agent Registry, OU tool nunca registrada para aquele `agentId` exato. | `FAILED` (`PolicyDenyError`, "agente não registrado" — ou um `Error` genérico de `chamarTool` se o agente existe mas a tool não). | Não é útil retryar (a causa não muda entre tentativas dentro da mesma execução) — tratado com `maxTentativas` normal, mas na prática nunca terá sucesso numa tentativa seguinte a menos que o estado do Agent Registry mude entre tentativas (cenário incomum, não otimizado especialmente). |
| **Resultado inválido propagado** (`EntradaInvalidaError`) | `buildInput`/`montarArgsItem` recusa o dado recebido de uma dependência. | `FAILED`, a tool NUNCA é chamada. | **Nunca** — o problema está no DADO recebido, não na chamada em si; tentar de novo com o mesmo dado inválido nunca resolve (mesma família lógica de `PolicyDenyError`). |
| **Dependência que falhou** (`DependenciaFalhou`) | Uma dependência declarada terminou `FAILED`/`CANCELLED`. | `FAILED`, `buildInput` nunca é chamado, a tool nunca é chamada. | **Nunca** — mesma razão de `EntradaInvalidaError`. |
| **Falha parcial** (fan-out) | Alguns filhos de um step de fan-out falham, outros têm sucesso. | O STEP de fan-out fica `PARTIAL` (nunca `FAILED` enquanto houver ao menos um filho `COMPLETED`); cada filho mantém seu próprio `status`/`error` individual. | Cada filho segue as MESMAS regras acima, independentemente dos demais. |
| **`missionId` desconhecido** | `executarWorkflow` chamado para uma definição nunca registrada. | O WORKFLOW inteiro é `FAILED` com `error.nome = 'WorkflowNaoEncontrado'`, sem nenhum step. | N/A (nunca chega a haver step). |

Todos os nomes de erro "próprios da camada de workflow" (`EntradaInvalidaError`,
`DependenciaFalhou`, `WorkflowNaoEncontrado`) estão listados em
`isaWorkflowEngine.js::ERROS_PERMANENTES` — a MESMA lista usada pelo loop de retry para decidir
"parar após esta tentativa". Nenhuma lógica de classificação foi duplicada: `PolicyDenyError`/
`PermissaoNegadaError` continuam sendo os mesmos dois nomes que `salutisAgentAdapter.js` já
reconhece como permanentes; a engine apenas ACRESCENTA seus próprios três nomes à lista de nomes
que ELA MESMA (não o adapter) para de retryar.

## 3. Retry — mecanismo e por que é da camada de workflow, não do adapter (enunciado seção 8)

`executarAcaoDeAgente` já tem retry embutido (Missão 006), mas ele não expõe visibilidade por
TENTATIVA individual — só a contagem final (`resultado.tentativas`, um número). O enunciado exige
registrar `attempt, status, erro, timestamp` POR TENTATIVA — impossível de satisfazer só com o
retry do adapter. Decisão: `isaWorkflowEngine.js::executarChamadaComRetry` implementa seu PRÓPRIO
loop, chamando `executarAcaoDeAgente` com `maxTentativas: 1` fixo a cada iteração (desabilitando o
retry interno do adapter para esta chamada específica) e registrando um log estruturado
(`{attempt, status: 'OK'|'ERRO', erro, timestamp}`) por tentativa. O CRITÉRIO de "é seguro
retryar" continua sendo o mesmo do adapter (`ERROS_PERMANENTES` inclui os dois nomes do adapter +
os três próprios da camada de workflow) — nenhuma lógica de classificação nova foi inventada, só
uma reimplementação do LOOP para ganhar visibilidade por tentativa.

Configuração por step (`retry: {maxTentativas, retryDelayMs}`), default `{maxTentativas: 1,
retryDelayMs: 200}` (sem retry, mesmo default conservador do adapter) — um step só é retryado se a
DEFINIÇÃO do workflow explicitamente configurar `maxTentativas > 1`.

## 4. Timeout

Configurável por step (`timeout`, em ms) — repassado como `timeoutMs` para
`executarAcaoDeAgente`, reusando o mecanismo de timeout já existente desde a Missão 006
(`salutisAgentAdapter.js::comTimeout`). Nenhum mecanismo de timeout paralelo foi criado.

## 5. Cancelamento nunca interrompe uma operação irreversível em andamento (enunciado seção 9)

Ver `WORKFLOW-ENGINEERING.md` §5 (tabela de módulos) e o código de `isaWorkflowEngine.js`:
`cancelarWorkflow(workflowId)` marca um pedido de cancelamento cooperativo (`Set` em memória),
verificado apenas no INÍCIO de cada onda — uma chamada já em andamento SEMPRE termina; a próxima
onda simplesmente nunca começa (todos os steps restantes viram `CANCELLED`, auditados, sem chamar
nenhuma tool). Como todos os workflows desta missão são LOW/read-only (enunciado seção 14), não há
nenhuma operação "irreversível" a proteger nesta fundação — a garantia existe para quando um
workflow de escrita for autorizado em uma missão futura.
