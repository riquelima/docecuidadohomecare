# IESC-SPECIFICATION.md — Intelligence Escalas (Missão 006)

> **IMPLEMENTADO** (shadow/read-only). Segundo agente de domínio a existir em código, e o primeiro a
> nascer já usando o `agent-os-core` desde o primeiro commit (IOPS ganhou a fundação depois, na
> Missão 005 — ver `docs/governanca/DECISIONS.md` D-018). Complementa
> [`context/AGENTS/IESC.md`](context/AGENTS/IESC.md) (resumo de herança) com o detalhe técnico
> completo e o estado real de implementação.

## 1. Missão e fronteira com o IOPS

IESC cuida do **planejamento de escala**: o que a grade configurada (`escalaEngine`) diz que deveria
acontecer, cruzado contra o que de fato existe em `atendimentos`. IOPS cuida da **cobertura/exceção
em tempo real**: reage a um atendimento que já existe mas está sem cuidadora. Um NUNCA faz o trabalho
do outro — ver `docs/ai/AGENT-TOPOLOGY.md` §2, nota de desenho original (Missão 002), agora
confirmada em código real.

## 2. Domínio e Services reais (reuso, zero duplicação)

- **Detecção de necessidade**: `escalaEngine.generator.precisaCobertura(paciente, dataStr)` — a
 **mesma função real** já usada por `iopsAgent.js` desde a Missão 004. IESC não reimplementa nem
 varia essa lógica.
- **Simulação de recomendação**: `carregarContexto`/`avaliarTurno`, importados **diretamente** de
 `apps/agent-runtime/src/iopsAgent.js` — o núcleo de decisão do IOPS (GATE 4, Missão 004) é
 reutilizado tal como está, nunca modificado, nunca duplicado.
- Nenhum novo Engine, nenhuma nova regra de negócio foi criada por esta missão.

## 3. Classificação de achado (a lógica própria do IESC)

Para cada (paciente, data, turno), IESC classifica:

| Resultado | Significado | Ação tomada |
|---|---|---|
| `sem_necessidade` | Grade não exige o turno | Descartado (não aparece no relatório final) |
| `alinhado` | Grade exige e o atendimento já tem cuidadora | Registrado, sem simulação |
| `lacuna_parcial` | Grade exige, atendimento existe, mas falta cuidadora | Registrado **com** `recomendacaoSimulada` (handoff ao núcleo do IOPS) |
| `ausencia_atendimento` | Grade exige, mas não existe nenhum atendimento registrado | Registrado — achado **exclusivo do IESC**, fora do alcance do IOPS (que só opera sobre atendimentos já existentes) |

`ausencia_atendimento` é o valor que só o IESC pode produzir — é a demonstração de que ele cobre uma
classe de problema estruturalmente diferente da do IOPS (planejamento vs. exceção), não apenas uma
cópia com nome diferente.

## 4. Contexto, memória e estado

Sem memória própria além do registro de auditoria (`agent_analises_escala`) — cada execução é
independente, idempotente por (paciente, data). Não há contexto conversacional (IESC não é um canal
de entrada, não interage com humanos diretamente nesta fase).

## 5. Tools

Nenhuma tool foi registrada no Tool Registry (`agent-os-core`) para o IESC nesta missão — mesma
decisão já tomada para o IOPS na Missão 005 (`docs/ai/TOOL-REGISTRY.md` §"Estado de uso"): a chamada
real continua direta (`import` de `iopsAgent.js`/`escalaEngine`/`coverageEngine`), para não construir
uma camada de indireção sem um segundo consumidor real que a justifique.

## 6. Eventos e Workflows

Não dispara nem consome workflow algum. Escreve em `timeline_events` (auditoria, `event_type:
'agente_iesc_analise_shadow'`) — nunca lê nem reage a eventos de outros módulos.

## 7. Permissões (`iescScope.js`)

Leitura: `atendimentos`, `pacientes`, `cuidadoras`, `profissional_clientes`, `turnos`,
`tipos_atendimento`, `tipos_escala`, `regras_escala` — **idênticas às 8 do IOPS**, porque IESC invoca
diretamente o núcleo do IOPS para a simulação (§2). Escrita: `agent_analises_escala` (create + read
para a própria checagem de idempotência), `timeline_events` (create). **Nunca**
`agent_fila_analise`/`agent_decisoes_cobertura` — exclusivas do IOPS, omissão deliberada verificada
por teste (`test/iescFoundation.test.js`, `test/iesc-iops-integration.test.js`).

## 8. Autonomia

`autonomiaAtual = autonomiaMaxima = LOW`, registrado em `iescFoundation.js::registrarIESC()`. Nasce
em LOW por desenho estrutural do `agent-os-core` (Missão 005) — não há função pública que permita
registrar um agente já acima do próprio teto. Nenhuma escrita em collection operacional
(`atendimentos`, `pacientes`, etc.) em nenhuma circunstância nesta fase.

## 9. Escalação

Achados `ausencia_atendimento` não são resolvidos automaticamente por nenhum agente nesta fase — é
um relatório para revisão humana (coordenação), não uma ação. Isso é intencional: preencher
automaticamente um atendimento ausente é uma decisão de escrita operacional, fora do escopo LOW.

## 10. Auditoria e Observabilidade

Cada análise gera exatamente um registro em `agent_analises_escala` (write-once, índice único em
paciente+data — migration 224) e um em `timeline_events`, ambos com `actor_id`/`actor: 'agente:iesc'`
e `correlation_id` — nunca reutiliza o `actorId`/`correlationId` do IOPS mesmo quando invoca o núcleo
dele para simulação (identidade sempre preservada por agente).

## 11. Conta técnica

`agentes_tecnicos` (collection já existente desde a Missão 004) ganhou um novo campo
`is_agente_iesc` (migration 222) e uma nova conta seed (migration 223) — **reuso da mesma
collection**, não uma nova, por decisão explícita (`DECISIONS.md` D-022).

## 12. Execução

`apps/agent-runtime/src/iescIndex.js` — runner em lote (não contínuo): recebe uma lista explícita de
pacientes + um intervalo de datas via variáveis de ambiente (`IESC_PACIENTE_IDS`,
`IESC_DATA_INICIO`/`IESC_DATA_FIM`) e processa uma rodada. Execução contínua/agendada é candidato de
próxima missão (§ "Próxima Missão" do relatório final) — possivelmente via cron nativo do OpenClaw,
uma vez que o SDK real seja confirmado (`OPENCLAW-INTEGRATION.md`), ou via `pb_hook` cron do próprio
PocketBase.

## 13. Testes

34 testes cobrindo IESC: `test/iescAgent.test.js` (11 — classificação pura, handoff, idempotência,
zero efeito colateral, propagação de erro), `test/iescFoundation.test.js` (12 — identidade, registro,
kill switch, Policy Layer, Client Guard/isolamento), `test/iesc-iops-integration.test.js` (3 —
consistência da simulação com o resultado real do IOPS, isolamento entre agentes, zero efeito
colateral de ponta a ponta). Mais 1 teste de regressão adicionado a `iopsFoundation.test.js` (ver
`DECISIONS.md` D-023) descoberto durante esta implementação.
