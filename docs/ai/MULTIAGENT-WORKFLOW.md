# MULTIAGENT-WORKFLOW.md — Workflow Multiagente IESC→IOPS em SHADOW + Trigger Automático (Missão 007, Etapas 5/6)

> **IMPLEMENTADO em SHADOW.** Formaliza o único workflow entre agentes de domínio do sistema
> (escala → IESC → necessidade → simulação via núcleo do IOPS → auditoria), acrescentando
> rastreabilidade explícita (Etapa 5) e um gatilho automático seguro para o IESC (Etapa 6). O fluxo de
> decisão em si (por que reusar `avaliarTurno`, prova de fidelidade por teste, isolamento de escrita)
> já estava documentado em `IESC-IOPS-INTEGRATION.md` (Missão 006) e **não foi reescrito** — este
> documento cobre o que a Missão 007 acrescentou: identificadores formais de rastreabilidade e o
> mecanismo que dispara o fluxo continuamente, sem intervenção manual.

## 1. O workflow completo (visão de ponta a ponta, após a Missão 007)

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
pelo `pb_hook` de cobertura já existente desde a Missão 004 — a "recomendação" do IESC é sempre
rotulada como **simulada**, nunca se torna uma decisão real do IOPS.

## 2. Rastreabilidade formal (Etapa 5 — o que a Missão 007 acrescentou)

| Identificador | Gerado por | Onde aparece | Propósito |
|---|---|---|---|
| `correlationId` | `autorizarExecucaoAutomatica()` (Policy Layer), formato `corr:<agentId>:<uuid>` | todo evento de `timeline_events` do IESC nesta rodada | correlaciona todos os eventos de uma mesma autorização/execução |
| `agentId`/`actorId` | Agent Registry | `timeline_events.actor` | identifica sem ambiguidade qual agente produziu o evento |
| `event_id` (fila) | `pb_hook`, `paciente_id + ':' + data_alvo` | `agent_gatilho_iesc` | idempotência de enfileiramento — índice único, dedup automático |
| `analise_id` (**novo, Etapa 5**) | id do registro salvo em `agent_analises_escala` | payload de `timeline_events.create()` em `iescAgent.js::processarAnalise` | liga o evento de auditoria de volta ao registro de análise que o originou |
| `decisao_id` (**novo, Etapa 5**, equivalente do IOPS) | id do registro salvo em `agent_decisoes_cobertura` | payload de `timeline_events.create()` em `iopsAgent.js::processarItemFila` | mesma rastreabilidade, aplicada ao IOPS |
| estado da fila | `status` (`pending/processing/done/error`) + `attempt_count` | `agent_gatilho_iesc`/`agent_fila_analise` | rastreia o ciclo de vida de cada job, com retry visível |

Adição **puramente aditiva**: `decisao_id`/`analise_id` são novos campos no payload de
`timeline_events.create()` — nenhum campo existente foi removido ou renomeado, e nenhuma asserção de
teste pré-existente usava `toEqual` (comparação exata de objeto) sobre esses payloads, então nenhuma
alteração de teste foi necessária além dos testes novos que verificam explicitamente a presença dos
campos.

## 3. Idempotência (em cada camada, independentemente)

- **Enfileiramento**: índice único em `agent_gatilho_iesc.event_id` — reenfileirar o mesmo
 `(paciente_id, data_alvo)` é um no-op silencioso (capturado como erro de constraint único, contado
 como `duplicados`, nunca propagado como falha).
- **Análise**: `processarAnalise()` (já existente desde a Missão 006) verifica se já existe um
 registro de análise para o mesmo `(paciente_id, data)` antes de gravar — reprocessar o mesmo job não
 duplica achado.
- **Consumo da fila**: `queue.js` generalizado (Etapa 6) usa o mesmo padrão de `marcarProcessando`
 atômico do IOPS — um item só é processado por uma execução do loop de cada vez.

## 4. Trigger automático do IESC (Etapa 6 — mecanismo escolhido e por quê)

**Mecanismo**: `cronAdd` nativo do PocketBase (`agent-trigger-iesc.pb.js`) + fila persistida
(`agent_gatilho_iesc`) consumida por polling pelo Agent Runtime — o mesmo padrão **"Opção C
Híbrido"** já decidido em D-006 (Missão 003) e já em produção real para o IOPS desde a Missão 004
(`agent-watcher-cobertura.pb.js` → `agent_fila_analise`).

| Critério do enunciado | Como foi atendido |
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
de negócio, proibida pelas instruções gerais do projeto ("evitar código duplicado") e pelo enunciado
desta missão. O `pb_hook` **só enfileira**; quem decide é sempre o Agent Runtime, via Tool Registry
(`TOOL-GOVERNANCE.md`).

## 5. `queue.js` generalizado — reuso sem duplicação

`buscarProximoPendente`, `marcarProcessando`, `marcarSucesso`, `marcarFalha`, `iniciarLoop` ganharam um
parâmetro opcional `filaCollection` (default `'agent_fila_analise'`, preservando 100% do
comportamento do IOPS sem alteração de assinatura de chamada existente). O IESC passa
`filaCollection: 'agent_gatilho_iesc'` — reusa o **mesmo** mecanismo de polling/retry/GATE 1 (conta
técnica) sem duplicar uma única linha de lógica de fila. Testado: 3 novos testes em `queue.test.js`
("generalizacao aditiva — parametro filaCollection") + todos os testes pré-existentes de `queue.js`
inalterados e passando.

## 6. Verificação end-to-end (limitação declarada)

Não há PocketBase real disponível neste ambiente — a verificação do trigger e do modo FILA foi feita
por: `node --check` (sintaxe válida de ambos os arquivos novos), leitura de código linha a linha contra
o padrão real já em produção (`agent-watcher-cobertura.pb.js`), e testes automatizados que exercitam
`queue.js`/`processarJobDaFila`/`processarAnalise` com PocketBase mockado. **Execução real contra um
banco PocketBase vivo permanece uma verificação pendente** (mesma classe de limitação já registrada
para o IOPS na Missão 004, resolvida então por validação manual contra um PocketBase de teste — não
repetida aqui por falta de acesso a uma instância real nesta sessão).

## 7. O que esta etapa explicitamente NÃO fez

Nenhuma alteração operacional real foi feita (SHADOW mantido: `agent_analises_escala` continua
write-once, sem `updateRule`); IESC nunca enfileira automaticamente uma `lacuna_parcial` para o IOPS
processar de verdade (isso seria aumento de acoplamento operacional, fora do mandato desta missão);
nenhum aumento de autonomia de IOPS ou IESC (ambos permanecem LOW/LOW).
