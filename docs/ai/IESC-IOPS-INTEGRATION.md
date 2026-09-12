# IESC-IOPS-INTEGRATION.md — Fluxo Escala → IESC → Necessidade → IOPS (Missão 006, formalizado na 007)

> **IMPLEMENTADO e testado.** Documenta a única integração criada entre agentes de domínio —
> deliberadamente mínima na Missão 006, só o suficiente para demonstrar o fluxo pedido pelo enunciado,
> sem que nenhum agente altere a operação real. **A Missão 007 não reescreveu este fluxo de decisão**
> (seções 1-6 abaixo permanecem exatamente como entregues na Missão 006) — acrescentou rastreabilidade
> formal, migração para o Tool Registry e um gatilho automático seguro para o IESC. Ver
> `MULTIAGENT-WORKFLOW.md` para o detalhe completo dessas adições (Etapas 5/6 da Missão 007).

## 1. O fluxo

```
grade configurada (escalaEngine)
 │
 ▼
IESC: precisaCobertura(paciente, data) ← funcao REAL, mesma do IOPS
 │
 ▼
IESC: cruza contra atendimentos reais → classifica turno
 │
 ├─ alinhado / sem_necessidade / ausencia_atendimento → registra e para
 │
 └─ lacuna_parcial → necessidade real detectada
 │
 ▼
 IESC chama DIRETAMENTE carregarContexto()/avaliarTurno() de iopsAgent.js
 (mesmo nucleo, GATE 4 da Missao 004, nao duplicado nem modificado)
 │
 ▼
 coverageEngine (ce.buscarDisponiveis/calcularRanking/explicar) — REAL
 │
 ▼
 recomendacaoSimulada { melhorCandidatoId, score, nivel, ranking, explicacao }
 │
 ▼
 IESC grava UM registro em `agent_analises_escala` (achado + recomendacaoSimulada)
 + UM evento em `timeline_events` (actor: agente:iesc)
```

**Em nenhum ponto deste fluxo**: IESC cria um item em `agent_fila_analise` (a fila real do IOPS);
IESC grava em `agent_decisoes_cobertura` (auditoria exclusiva do IOPS); IESC ou IOPS escrevem em
`atendimentos`/`pacientes`/`cuidadoras`. A "recomendação" é sempre rotulada como **simulada** —
nunca se torna uma decisão real do IOPS, mesmo sendo calculada pelo mesmo código.

## 2. Por que reusar `avaliarTurno`/`carregarContexto` em vez de duplicar a lógica

`avaliarTurno` (em `iopsAgent.js`) já era, desde a Missão 004, uma função **pura** — recebe
`{ce, ctx, turno}` e retorna um payload de decisão, sem escrever nada. A escrita acontece só em
`processarItemFila`, uma camada acima. Isso significa que IESC pode chamar exatamente a mesma função
que o IOPS chama, obtendo o **mesmo resultado que o IOPS produziria de verdade** para aquele
atendimento/turno, sem nenhuma duplicação de lógica de ranking/disponibilidade e sem risco de as duas
implementações divergirem ao longo do tempo (um bug corrigido em `avaliarTurno` corrige
automaticamente a simulação do IESC também).

## 3. Prova de fidelidade da simulação (testada)

`test/iesc-iops-integration.test.js`, primeiro teste: processa o **mesmo atendimento** duas vezes —
uma vez via `processarAnalise` do IESC (simulação) e uma vez via `processarItemFila` do IOPS (fluxo
real de fila) — e verifica que `melhor_candidato_id`/`melhor_candidato_score` são **idênticos** nos
dois casos. Isso prova, por teste automatizado e não apenas por leitura de código, que a simulação do
IESC não é uma aproximação — é o resultado real que o IOPS produziria se estivesse processando aquele
mesmo atendimento pela fila.

## 4. Isolamento entre os dois agentes (testado)

Rodando os dois agentes no mesmo cenário (mesmo cliente PocketBase mock, mesmo atendimento):

- Cada um escreve **somente** na sua própria collection de auditoria (`agent_analises_escala` para
 IESC, `agent_decisoes_cobertura` para IOPS) — verificado contando os registros de cada array de
 estado do mock.
- Cada evento em `timeline_events` carrega o `actor` correto (`agente:iesc` ou `agente:iops`) — nunca
 um assume a identidade do outro.
- A fila real (`agent_fila_analise`) permanece vazia em todo o cenário — nem o teste nem o IESC a
 tocam; só o fluxo real de produção do IOPS (via `pb_hook`) a alimentaria.

## 5. O que este fluxo explicitamente NÃO faz (limitação deliberada desta missão)

- **Não conecta IESC a um gatilho automático real** (nenhum `pb_hook` novo, nenhuma fila para IESC).
 A demonstração é por chamada direta (testes + `iescIndex.js` executável manualmente) — um gatilho
 agendado (cron) é candidato explícito de próxima missão.
- **Não faz IESC enfileirar automaticamente uma `lacuna_parcial` para o IOPS processar de verdade.**
 Isso seria um aumento de acoplamento operacional entre os dois agentes (IESC decidindo o que o IOPS
 deve processar) — decisão de arquitetura que caberia a uma missão de governança futura, com
 avaliação explícita de risco, não a uma implementação incidental desta.
- **Não resolve `ausencia_atendimento`** de forma alguma — é um achado apenas para revisão humana.

## 6. Riscos considerados e descartados

- **Risco de o handoff aumentar autonomia do IOPS "pela porta dos fundos"**: descartado — a
 simulação nunca grava em `agent_decisoes_cobertura` nem aciona `autorizarExecucaoIops()`; o IOPS
 autoriza e grava sua própria decisão real de forma completamente independente, no seu próprio
 fluxo de fila.
- **Risco de acoplamento estrutural indevido (IESC importa arquivo interno do IOPS)**: avaliado e
 aceito conscientemente — `carregarContexto`/`avaliarTurno` são exports públicos e estáveis de
 `iopsAgent.js` desde a Missão 004 (parte da superfície já testada em GATE 4), não detalhes de
 implementação privados. Se este acoplamento crescer (um 3º agente precisando do mesmo núcleo), é o
 sinal para extrair um pacote compartilhado — não antecipado agora (regra de três).

## 7. Missão 007 — o que mudou (rastreabilidade, Tool Registry, trigger automático)

- **`analise_id`/`decisao_id`** foram adicionados aos payloads de `timeline_events.create()` de IESC
 e IOPS respectivamente — cada evento de auditoria agora referencia explicitamente o registro que o
 originou (`MULTIAGENT-WORKFLOW.md` §2).
- **`ce`/`precisaCobertura` passaram a ser wrappers do Tool Registry** (`TOOL-GOVERNANCE.md`) em vez
 de referências diretas ao Engine real — sem alterar o resultado da simulação (prova de fidelidade
 do §3 acima continua válida byte-a-byte; verificado pelo mesmo teste `iesc-iops-integration.test.js`,
 que continua 3/3 passando após a migração).
- **IESC ganhou um gatilho automático real** (`agent-trigger-iesc.pb.js` + `agent_gatilho_iesc`,
 migration 227) — a limitação "não conecta IESC a um gatilho automático real", registrada no §5
 acima como decisão deliberada da Missão 006, **deixa de ser válida**: o gatilho agora existe, em
 modo shadow, sem nenhuma alteração ao fluxo de decisão em si. Ver `MULTIAGENT-WORKFLOW.md` §4 para
 o mecanismo completo.
- **O que continua exatamente como antes**: IESC ainda nunca enfileira uma `lacuna_parcial` para o
 IOPS processar de verdade (handoff automático real permanece fora do escopo, por decisão
 deliberada — não um esquecimento); a fila do IOPS (`agent_fila_analise`) permanece intocada por
 IESC em todos os cenários, inclusive o novo modo FILA.
