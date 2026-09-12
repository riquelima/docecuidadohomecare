# Multiagent Workflow — IESC→IOPS em SHADOW

> **Opera em SHADOW.** Formaliza o único workflow entre agentes de domínio do sistema
> (escala → IESC → necessidade → simulação via núcleo do IOPS → auditoria), com rastreabilidade
> explícita e um gatilho automático seguro para o IESC. O fluxo de decisão em si (por que reusar
> `avaliarTurno`, fidelidade ao núcleo, isolamento de escrita) está em
> `IESC-IOPS-INTEGRATION.md`; este documento cobre os identificadores formais de rastreabilidade e
> o mecanismo que dispara o fluxo continuamente, sem intervenção manual.

## 1. O workflow completo (visão de ponta a ponta)

```
03h — cronAdd nativo do PocketBase (agent-trigger-iesc.pb.js)
 │ para cada paciente status="ativo": enfileira {paciente_id, data_alvo=amanhã}
 ▼
agent_gatilho_iesc (fila persistida, migration 227) — event_id único (dedup automático)
 │
 ▼
Agent Runtime (iescIndex.js, modo FILA — iniciarLoop/queue.js generalizado)
 │ autorizarExecucaoIesc() [POLICY] → marcarProcessando() → processarAnalise()
 ▼
IESC: precisaCobertura(paciente, data) [via Tool Registry] → cruza contra atendimentos reais
 │
 ├─ alinhado / sem_necessidade / ausencia_atendimento → grava achado, encerra (sem IOPS)
 │
 └─ lacuna_parcial → necessidade real detectada
 │
 ▼
 IESC chama avaliarTurno()/carregarContexto() do NÚCLEO do IOPS (mesmo GATE 4, não duplicado)
 │
 ▼
 coverageEngine (buscarDisponiveis/calcularRanking/explicar) [via Tool Registry, IESC::*]
 │
 ▼
 recomendacaoSimulada {melhorCandidatoId, score, nivel, ranking, explicacao}
 │
 ▼
 grava em agent_analises_escala (achado + recomendacaoSimulada + analise_id)
 + evento em timeline_events (actor=agente:iesc, correlationId, analise_id)
 │
 ▼
 marcarSucesso()/marcarFalha() na fila (retry automático até maxAttempts em caso de erro)
```

**Em nenhum ponto** este fluxo cria um item em `agent_fila_analise` (fila real do IOPS), grava em
`agent_decisoes_cobertura` (auditoria exclusiva do IOPS) ou aciona `autorizarExecucaoIops()`. O IOPS
real continua operando de forma completamente independente, no seu próprio fluxo de fila alimentado
pelo `pb_hook` de cobertura — a "recomendação" do IESC é sempre rotulada como **simulada**, nunca
se torna uma decisão real do IOPS.

## 2. Rastreabilidade formal

| Identificador | Gerado por | Onde aparece | Propósito |
|---|---|---|---|
| `correlationId` | `autorizarExecucaoAutomatica()` (Policy Layer), formato `corr:<agentId>:<uuid>` | todo evento de `timeline_events` do IESC nesta rodada | correlaciona todos os eventos de uma mesma autorização/execução |
| `agentId`/`actorId` | Agent Registry | `timeline_events.actor` | identifica sem ambiguidade qual agente produziu o evento |
| `event_id` (fila) | `pb_hook`, `paciente_id + ':' + data_alvo` | `agent_gatilho_iesc` | idempotência de enfileiramento — índice único, dedup automático |
| `analise_id` | id do registro salvo em `agent_analises_escala` | payload de `timeline_events.create()` em `iescAgent.js::processarAnalise` | liga o evento de auditoria de volta ao registro de análise que o originou |
| `decisao_id` (equivalente do IOPS) | id do registro salvo em `agent_decisoes_cobertura` | payload de `timeline_events.create()` em `iopsAgent.js::processarItemFila` | mesma rastreabilidade, aplicada ao IOPS |
| estado da fila | `status` (`pending/processing/done/error`) + `attempt_count` | `agent_gatilho_iesc`/`agent_fila_analise` | rastreia o ciclo de vida de cada job, com retry visível |

`decisao_id`/`analise_id` são campos **puramente aditivos** no payload de
`timeline_events.create()` — nenhum campo do payload é removido ou renomeado por causa deles, e
nenhum consumidor precisa conhecê-los para continuar lendo o que já lia.

## 3. Idempotência (em cada camada, independentemente)

- **Enfileiramento**: índice único em `agent_gatilho_iesc.event_id` — reenfileirar o mesmo
 `(paciente_id, data_alvo)` é um no-op silencioso (capturado como erro de constraint único, contado
 como `duplicados`, nunca propagado como falha).
- **Análise**: `processarAnalise()` verifica se já existe um registro de análise para o mesmo
 `(paciente_id, data)` antes de gravar — reprocessar o mesmo job não duplica achado.
- **Consumo da fila**: `queue.js` generalizado usa o mesmo padrão de `marcarProcessando`
 atômico do IOPS — um item só é processado por uma execução do loop de cada vez.

## 4. Trigger automático do IESC — mecanismo escolhido e por quê

**Mecanismo**: `cronAdd` nativo do PocketBase (`agent-trigger-iesc.pb.js`) + fila persistida
(`agent_gatilho_iesc`) consumida por polling pelo Agent Runtime — o mesmo padrão **"Opção C
Híbrido"** decidido em D-006 e já em produção real para o IOPS
(`agent-watcher-cobertura.pb.js` → `agent_fila_analise`).

| Critério | Como é atendido |
|---|---|
| "Preferir mecanismo nativo e persistente" | `cronAdd` é parte do binário do PocketBase — **CONFIRMADO** já em uso real neste repositório (`reconciliacao-ativacao-contrato.pb.js`), não inventado; a fila fica persistida no banco, sobrevivendo a restart do processo Node |
| "Não criar cron frágil ou acoplado ao React" | Não há cron dentro do processo Node (dependeria do processo ficar de pé 24/7 sem watchdog) nem nenhum código de UI envolvido |
| Frequência | Diária, `AGENT_IESC_TRIGGER_CRON` (default `0 3 * * *`, 03h — menor carga) |
| Condições | `pacientes.status = "ativo"` (mesmo padrão de campo já usado em `iopsAgent.js::carregarContexto`); data alvo = hoje+1 (planejamento proativo) |
| Retries | Não no hook (enfileira uma vez por rodada) — retry de *processamento* é responsabilidade do consumidor (`queue.js::marcarFalha`, `attempt_count`, mesmo padrão do IOPS) |
| Falhas | Isoladas por paciente — uma falha ao enfileirar não impede os demais; contadas e logadas (`enfileirados`/`duplicados`/`falhas`) |
| Desligamento | `AGENT_IESC_TRIGGER_ENABLED=0` (kill switch de infraestrutura, independente do `agentes_tecnicos.ativo` do próprio agente — dois níveis distintos, ver `AGENT-IDENTITY.md` §4) |

### Restrição de JSVM (diagnosticada empiricamente, não teórica)

O callback de `cronAdd` roda em uma VM isolada que **não enxerga o escopo de módulo do arquivo** —
constraint já diagnosticada e documentada em `reconciliacao-ativacao-contrato.pb.js` (27/07/2026).
Por isso, toda a lógica do trigger está declarada **dentro** do próprio callback, mesmo à custa de
alguma duplicação de padrão (não de regra de negócio — a decisão de necessidade continua exclusiva do
Agent Runtime via `coverageEngine`/`escalaEngine` reais, nunca reimplementada na JSVM).

### Por que não decidir a necessidade real dentro do hook

Fazer isso exigiria reimplementar `escalaEngine.precisaCobertura` dentro da JSVM — duplicação de regra
de negócio, proibida pela regra geral do projeto de evitar código duplicado. O `pb_hook` **só
enfileira**; quem decide é sempre o Agent Runtime, via Tool Registry (`TOOL-GOVERNANCE.md`).

## 5. `queue.js` generalizado — reuso sem duplicação

`buscarProximoPendente`, `marcarProcessando`, `marcarSucesso`, `marcarFalha` e `iniciarLoop` aceitam um parâmetro opcional `filaCollection` (default `'agent_fila_analise'`, o que preserva 100% do comportamento do IOPS sem alterar nenhuma assinatura de chamada). O IESC passa `filaCollection: 'agent_gatilho_iesc'` — reusa o **mesmo** mecanismo de polling/retry/GATE 1 (conta técnica) sem duplicar uma única linha de lógica de fila.

## 6. Limitação de verificação

**Execução real contra um banco PocketBase vivo permanece uma verificação pendente.** O trigger e o
modo FILA seguem, linha a linha, o padrão já em produção (`agent-watcher-cobertura.pb.js`); a
equivalência é por construção, não por observação num ambiente com banco real.

## 7. Limites deste workflow

Nenhuma alteração operacional real acontece — o modo SHADOW é preservado: `agent_analises_escala`
é write-once, sem `updateRule`. O IESC nunca enfileira automaticamente uma `lacuna_parcial` para o
IOPS processar de verdade, o que seria aumento de acoplamento operacional. E nenhum agente ganha
autonomia por participar do fluxo: IOPS e IESC permanecem LOW/LOW.
