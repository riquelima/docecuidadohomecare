# WORKFLOW-DEPENDENCIES.md — Missão 021 (Multi-Agent Workflow Foundation)

> Referência de `apps/agent-runtime/src/isa/isaWorkflowGraph.js` (planejamento do grafo) e da parte
> de `isaWorkflowEngine.js::executarWorkflow` que consome o plano (execução por ondas). Módulo
> puro, zero conhecimento de agente/tool — recebe `{stepId, dependencies}[]`, devolve/consome
> apenas `stepId`s.

## 1. Forma do grafo suportada (enunciado seção 3)

- **A → B** (sequência): `B.dependencies = ['A']`.
- **A + B → C** (dependência composta): `C.dependencies = ['A', 'B']` — C só entra em execução
 depois que TANTO A quanto B estiverem em um estado terminal (`ESTADOS_TERMINAIS_STEP`).
- **A, B independentes**: `dependencies: []` para ambos — executam na MESMA onda, em paralelo
 (`Promise.all`).

## 2. Planejamento (`planejarExecucao`) — Kahn's algorithm

`isaWorkflowGraph.js::planejarExecucao(steps)` primeiro VALIDA a forma do grafo (lança
`WorkflowDefinitionError`, nunca um estado de execução, para qualquer um dos casos abaixo — sempre
um erro de PROGRAMAÇÃO/configuração):

- lista de steps vazia;
- `stepId` duplicado;
- um step depende de si mesmo;
- um step depende de um `stepId` que não existe nesta definição;
- ciclo de dependência (nenhum step restante tem todas as dependências já resolvidas).

Depois, particiona os steps em **ondas** de execução — cada onda é um array de `stepId`s que podem
rodar em paralelo porque todas as suas dependências já foram resolvidas pelas ondas anteriores.
Determinístico: a MESMA lista de steps sempre produz o MESMO plano, incluindo a ORDEM relativa
dentro de cada onda (preserva a ordem de declaração original, nunca a ordem de iteração de um
`Set`/`Map`, que não é uma garantia de linguagem a se depender). Isso satisfaz diretamente o
enunciado seção 11: "não criar planejamento probabilístico — a estrutura deve ser determinística e
auditável".

`planejarWorkflow(missionId)` (`isaWorkflowEngine.js`) expõe esse plano SEM executar nada — útil
para a ISA inspecionar/auditar a estrutura de um workflow antes de decidir executá-lo (ver
`ISA-WORKFLOW-ORCHESTRATION.md`).

## 3. Execução por onda e fan-out (execução paralela segura)

`executarWorkflow` itera as ondas em sequência; dentro de cada onda, todos os steps executam em
paralelo via `Promise.all` — seguro porque TODA a fundação desta missão é LOW/read-only (enunciado
seção 14): não há nenhuma escrita cuja ordem relativa entre steps paralelos pudesse importar.

Um step de FAN-OUT (`WORKFLOW-MODEL.md` §4) segue o mesmo princípio um nível abaixo: seus filhos
dinâmicos (um por item de `selecionarItens`) também executam em paralelo entre si — a falha de UM
filho nunca aborta os demais (mesmo princípio de independência já usado por
`isaOrchestration.js::invocarAgentes` para destinos de domínios diferentes, aqui aplicado a
filhos de um mesmo step).

## 4. Propagação e validação de resultado (enunciado seção 4 — "não confiar cegamente")

Cada step (exceto os sem dependências) declara `buildInput(ctx)`, onde `ctx.resultados[stepId]` é
o envelope COMPLETO devolvido por `executarAcaoDeAgente` para aquele step
(`{ok, dados, erro, correlationId, actorId, tentativas, duracaoMs}`) — nunca só o `dados`. Isso é
deliberado: um `buildInput` que só olhasse `dados` não conseguiria distinguir "a chamada falhou de
TRANSPORTE" (ex.: timeout — `ok:false`) de "a chamada teve sucesso de transporte mas o DOMÍNIO
negou" (ex.: `ok:true`, `dados.ok:false`, `dados.estado:'ACESSO_NEGADO'`) — a mesma distinção que
motivou uma correção real em `isaPatientScaleFlow.js` (Missão 018, ver `DECISIONS.md`), agora
formalizada como um requisito estrutural do modelo, não uma convenção que cada `buildInput`
precisa lembrar de aplicar sozinho.

`buildInput` devolve `{valido:true, args}` ou `{valido:false, motivo}` — o motor NUNCA chama a tool
quando `valido:false` (nem sequer resolve a tool via `obterTool`): o step é imediatamente marcado
`FAILED` com `error.nome = 'EntradaInvalidaError'`, `error.mensagem = motivo`. Um `buildInput` que
LANÇA (em vez de devolver `{valido:false}`) é tratado exatamente da mesma forma — a exceção nunca
escapa para o chamador de `executarWorkflow`.

## 5. Gating por dependência falhada (`DependenciaFalhou`)

Antes mesmo de chamar `buildInput`, a engine verifica se alguma dependência declarada do step
terminou em `FAILED` ou `CANCELLED`. Se sim, o step é marcado `FAILED` com
`error.nome = 'DependenciaFalhou'` SEM NUNCA chamar `buildInput` nem a tool — esta é uma proteção
estrutural adicional (o `buildInput` de um step ainda poderia, em teoria, tentar prosseguir mesmo
com uma dependência falha; a engine nunca dá a ele essa chance).

Uma dependência com estado `PARTIAL` (ex.: um fan-out onde alguns filhos falharam) **não** ativa
esse gating — é tratada como "resolvida o suficiente" para o dependente decidir por si (via seu
próprio `buildInput`) se o resultado parcial é suficiente para prosseguir. Essa é uma decisão de
desenho deliberada: `PARTIAL` significa "houve algum sucesso", então a responsabilidade de
decidir "esse sucesso parcial é suficiente para mim" pertence à DEFINIÇÃO do workflow (que conhece
a semântica de negócio), nunca ao motor genérico.

## 6. Exemplos de validação (enunciado seção 12) — apenas como prova, nunca como regra da engine

- **Exemplo A** (`isaWorkflowExamples.js::definicaoIcrmIcon`): `consultarProposta` (ICRM, raiz) →
 `consultarContrato` (ICON, depende de `consultarProposta`) — sequência simples A→B com
 propagação de `contratoId`.
- **Exemplo B** (`isaWorkflowExamples.js::definicaoPatientScaleCoverage`): `consultarPaciente`
 (IPAD, raiz) → `identificarLacunas` (IESC, depende de `consultarPaciente` só para GATING — o
 dado em si vem do input original, fidelidade a `isaPatientScaleFlow.js`) → `analisarCobertura`
 (IOPS, fan-out dependente de `identificarLacunas`, um filho por achado `lacuna_parcial`).

Nenhum dos dois nomes de agente aparece em `isaWorkflowGraph.js` nem em `isaWorkflowEngine.js` —
apenas em `isaWorkflowExamples.js`, exatamente como o enunciado exige ("não transformar os
exemplos em lógica especial dentro da engine").
