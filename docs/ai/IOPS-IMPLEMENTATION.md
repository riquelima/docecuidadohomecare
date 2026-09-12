# Agent Runtime + IOPS Shadow — Implementação

> Descreve o que está construído, cruzado com o desenho de referência
> (`RUNTIME-DECISION.md`, `AGENT-OS-ARCHITECTURE.md`, `IOPS-SHADOW-DESIGN.md`,
> `AUTONOMY-MATRIX.md`, `AGENT-SECURITY-GOVERNANCE.md`). A convenção
> CONFIRMADO/INFERIDO/PENDENTE é usada em todo o documento.

## 1. Resumo Executivo

O **v0 mínimo** do Agent Runtime (Opção C — Híbrido, `RUNTIME-DECISION.md`) opera com um agente,
**IOPS em modo Shadow**, escopo Cobertura de plantões. O piloto: (1) detecta mutações em
`atendimentos` via `pb_hook`; (2) enfileira o evento; (3) um processo Node separado consome a fila,
carrega o contexto real, chama o `escalaEngine`/`coverageEngine` **reais e sem alteração**, e (4)
grava a recomendação em duas collections de auditoria (nunca em collections operacionais). As 4
GATES (Fila, Conta Técnica, Isolamento Shadow, Zero Efeito Colateral) estão implementadas — ver §4
a §6.

## 2. Componentes e Arquivos

| # | Arquivo | Papel |
|---|---|---|
| 1 | `apps/pocketbase/pb_migrations/1787100000_217_created_agentes_tecnicos.js` | GATE 2 — collection auth separada para identidades técnicas (não estende `users.role`) |
| 2 | `apps/pocketbase/pb_migrations/1787100100_218_seed_agente_tecnico_iops.js` | Cria a única conta `agente:iops`, senha via `$os.getenv`, nunca hardcoded |
| 3 | `apps/pocketbase/pb_migrations/1787100200_219_created_agent_fila_analise.js` | GATE 1 — fila persistida, índice único em `event_id` (idempotência na origem) |
| 4 | `apps/pocketbase/pb_migrations/1787100300_220_created_agent_decisoes_cobertura.js` | Auditoria estruturada write-once (`updateRule`/`deleteRule = null`) |
| 5 | `apps/pocketbase/pb_migrations/1787100400_221_agent_iops_read_rules.js` | GATE 2/3 — concede leitura mínima à conta técnica, envolvendo (nunca substituindo) as rules humanas existentes |
| 6 | `apps/pocketbase/pb_hooks/agent-watcher-cobertura.pb.js` | GATE 1 — produtor da fila; enfileira toda mutação de `atendimentos`, não decide nada (nunca duplica regra de negócio) |
| 7 | `apps/agent-runtime/src/env.js` | Validação de configuração — falha alto se faltar variável obrigatória |
| 8 | `apps/agent-runtime/src/pocketbaseClientOverride.js` | Cliente PocketBase Node autenticado como a conta técnica; autenticação explícita e preguiçosa (não top-level await) |
| 9 | `apps/agent-runtime/src/aliasLoader.mjs` + `registerLoader.mjs` | Loader ESM que resolve `@/...` (alias do Vite) em Node puro, e substitui **somente** `@/lib/pocketbaseClient` pelo item 8 |
| 10 | `apps/agent-runtime/src/iopsAgent.js` | Núcleo de decisão: carrega contexto, chama `escalaEngine.precisaCobertura` + `coverageEngine` reais, grava decisão |
| 11 | `apps/agent-runtime/src/queue.js` | Consumo da fila por polling; retry/terminal; loop respeita o kill switch |
| 12 | `apps/agent-runtime/src/metrics.js` | Contadores em memória (GATE Observabilidade) |
| 13 | `apps/agent-runtime/src/index.js` | Bootstrap: autentica, importa os engines reais via alias loader, inicia loop + servidor HTTP de métricas |
| 14 | `apps/agent-runtime/package.json`, `.env.example` | Manifesto do workspace `apps/agent-runtime` (auto-incluído por `"workspaces": ["apps/*"]`, sem exigir alteração no `package.json` raiz) |

O IOPS Shadow é estritamente aditivo: vive em 5 migrations, 1 hook e o workspace
`apps/agent-runtime/`, sem tocar em nenhum arquivo de `apps/web` nem no restante de
`apps/pocketbase`.

## 3. Fluxo Real

```
atendimentos: create OU update (QUALQUER mutação — o hook não filtra por status)
 │
 ▼ onRecordAfterCreateSuccess / onRecordAfterUpdateSuccess ("atendimentos")
 │ event_id = atendimentoId + ":" + updated ← dedup na origem (índice único)
 ▼
agent_fila_analise { status: "pending", tipo: "cobertura_atendimento",
 payload: { atendimentoId }, correlation_id, actor_id: "hook:..." }
 │
 ▼ Agent Runtime (processo Node separado) — loop de polling (default 5s)
 │ 1. buscarProximoPendente → marcarProcessando
 │ 2. carregarContexto(pb, atendimentoId) — GET atendimento+paciente, LIST cuidadoras
 │ ativas + vínculos + atendimentos do dia (mesmo padrão de workflowExecutor.js)
 │ 3. precisaCobertura(paciente, dataStr) — escalaEngine REAL → {diurno, noturno}
 │ 4. para cada turno necessário sem cuidadora já alocada:
 │ - verifica se já existe decisão para atendimento+turno+data (idempotência,
 │ ver §6) — se sim, pula (não recalcula, não duplica)
 │ - ce.buscarDisponiveis → ce.calcularRanking → ce.explicar (coverageEngine REAL)
 ▼
agent_decisoes_cobertura (INSERT, write-once) + timeline_events (INSERT, ator "agente:iops")
 │
 ▼
marcarSucesso(fila) OU marcarFalha(fila, retry até maxAttempts, depois status=error terminal)
```

## 4. Permissões e Conta Técnica (GATE 2)

- Collection `agentes_tecnicos` **separada** de `users` — nenhum papel humano (`roles.js`,
 `sec-01-role-guard`) precisa saber que ela existe.
- `authRule: "ativo = true"` — a conta só autentica enquanto `ativo=true`. **Atenção**: `authRule` é
 avaliada sobre os campos do próprio registro, nunca sobre `@request.auth` (que ainda não existe
 durante o login) — uma regra como `"@request.auth.id = id"` quebra 100% dos logins.
- `listRule`/`viewRule`/`createRule`/`updateRule`/`deleteRule` de `agentes_tecnicos` = `null` — nem o
 próprio agente pode listar contas técnicas (não precisa disso para operar); só um superusuário
 pode gerenciar essa collection.
- Migration 221 **nunca reescreve** uma rule humana existente — lê a regra atual em tempo de
 execução e envolve como `(regra_atual) || (is_agente_iops = true)`. O acesso humano pré-existente
 continua valendo, e um `VIEW` direto de um `contrato` (fora do escopo do agente) pela conta técnica
 retorna 404. Vale distinguir "sem dado" (LIST, 200 + vazio) de "sem acesso" (VIEW, 404/403).
- Escopo de leitura concedido: `atendimentos`, `pacientes`, `cuidadoras`, `profissional_clientes`,
 `turnos`, `tipos_atendimento`, `tipos_escala`, `regras_escala`. Escopo de escrita: `agent_fila_analise`
 (leitura+update de status), `agent_decisoes_cobertura` (insert), `timeline_events` (insert). Nenhum
 outro acesso.

## 5. Fila e Idempotência (GATE 1)

Schema de `agent_fila_analise`: `event_id` (= `eventId`), `correlation_id`, `actor_id`, `tipo`,
`payload`, `status`, `created`/`processed_at`, `attempt_count`, `error`.

- **Duplicidade na origem**: `event_id = atendimentoId + ":" + updated` colide no índice único — a
 segunda inserção do mesmo `event_id` falha com violação de constraint única, e o hook captura e
 ignora silenciosamente esse erro específico.
- **Retry**: `attempt_count` incrementado a cada falha; abaixo de `maxAttempts` volta para `pending`; ao atingir `maxAttempts` vai para `status="error"` (terminal — nunca mais retry automático, exige revisão humana).
- **Consumo**: **polling**, não a assinatura Realtime recomendada em
 `RUNTIME-DECISION.md`/`AGENT-OS-ARCHITECTURE.md` §5 — ver o desvio documentado em §8.

## 6. Auditoria e "Zero Efeito Colateral" (GATE 3/4)

`agent_decisoes_cobertura` é write-once (`updateRule`/`deleteRule = null`) e guarda apenas
referências (IDs) + score + texto de explicação — nunca dado clínico (minimização de dado,
`AGENT-SECURITY-GOVERNANCE.md` §4). Cada decisão também gera uma entrada em `timeline_events`
(`event_type: "agente_iops_decisao_shadow"`, `actor: "agente:iops"`) usando o schema real do banco
(`actor`, `entity_id`, `entity_type`, `event_type`, `payload`).

**Zero efeito colateral, por estrutura**: `iopsAgent.js` nunca importa nem chama
`pb.collection('atendimentos'|'pacientes'|'cuidadoras'|'profissional_clientes'|...).{create,update,delete}`
— as únicas escritas do arquivo são `agent_fila_analise` (status), `agent_decisoes_cobertura`
(insert) e `timeline_events` (insert).

Idempotência adicional, além do índice único da fila: antes de gravar uma decisão,
`processarItemFila` verifica se já existe
uma decisão para o mesmo `atendimento_id`+`turno`+`data_referencia`; se sim, não recalcula nem duplica
(apenas conta como "duplicado" na métrica). Isso protege tanto contra reenfileiramento do mesmo evento
quanto contra reprocessamento após uma falha parcial — complementa (não substitui) o índice único de
`event_id` da fila.

## 7. Rollback

**Sem tocar em nenhum dado operacional, em 3 camadas independentes (da mais rápida à mais lenta):**

1. **Kill switch imediato (sem deploy, sem reiniciar processo)**: um superusuário do PocketBase
 define `agentes_tecnicos.ativo = false` no único registro da conta `agente:iops`. Efeito: (a) o
 próprio loop do worker (`queue.js::iniciarLoop`) chama `isAtivo` a cada iteração — que faz
 `authRefresh` e checa `pb.authStore.record?.ativo !== false` — e para de processar novos itens
 dentro de, no máximo, 1 intervalo de polling (default 5s); (b) mesmo que o processo não percebesse
 isso a tempo, a `authRule: "ativo = true"` da própria collection bloqueia qualquer nova
 autenticação, e as rules `is_agente_iops = true` das collections de leitura/escrita deixam de
 validar assim que o token atual expirar/for revalidado — a conta perde acesso de leitura e escrita
 de forma independente do processo Node estar rodando ou não.
2. **Parar o processo** (opcional, mais definitivo): `SIGINT`/`SIGTERM` no processo
 `node --import./src/registerLoader.mjs src/index.js` — o handler já registrado
 (`index.js`) aborta o `AbortController`, o loop sai de forma limpa e o servidor HTTP de métricas é
 fechado antes do processo terminar.
3. **Reverter o schema** (só se necessário desfazer a infraestrutura por completo — não é rollback
 operacional, é desinstalação): `pocketbase migrate down` nas migrations 217–221, na ordem inversa —
 cada uma tem uma função `down` testada (delete idempotente, tolera "no rows").

**Em nenhum dos 3 níveis qualquer dado de `atendimentos`, `pacientes`, `cuidadoras`,
`profissional_clientes`, financeiro ou contratual é tocado** — o rollback só afeta a própria
infraestrutura de agente, nunca a operação normal do Salutis.

## 8. Desvios do desenho de referência (documentados, com justificativa)

| Desenho de referência | O que existe no código | Por quê |
|---|---|---|
| Consumo via assinatura Realtime (`pb.collection('agent_fila_analise').subscribe(...)`, `AGENT-OS-ARCHITECTURE.md` §5) | Polling simples (default 5s) | Reduz risco/complexidade da primeira entrega (menos estado de conexão para testar); a fila é de trabalho, não um feed de alto volume, e não há SLA de tempo real para um piloto shadow. Trocar para Realtime no futuro **não exige mudar `iopsAgent.js`** — só `queue.js`. |
| Idempotência de decisão não estava explicitada como responsabilidade do worker (só do índice único da fila, `IOPS-SHADOW-DESIGN.md`) | Adicionada uma checagem extra em `processarItemFila` (existe decisão para atendimento+turno+data?) | Reforça o GATE 1 numa segunda camada (defesa em profundidade), cobrindo o caso de reenfileiramento por mutações próximas no tempo que gerariam `event_id`s diferentes mas o mesmo turno/gap real. |
| Tool Registry como um módulo de gateway/allowlist explícito dentro do runtime (`AGENT-OS-ARCHITECTURE.md` §3) | Não existe como módulo separado nesta v0 — o "allowlist" de leitura é imposto pelas API Rules do PocketBase (migration 221) e, no nível de código, pelo fato de `iopsAgent.js` simplesmente nunca importar nada além de `escalaEngine`/`coverageEngine` | Simplificação deliberada para o menor conjunto possível de componentes. Com um único agente, um módulo de allowlist genérico seria especulativo. **Registrado como gap real (G-11)** a resolver antes do 2º agente de domínio. |
| Agent Registry como registro em código (`AGENT-OS-ARCHITECTURE.md` §2) | Não existe — há apenas 1 agente, referenciado diretamente em `index.js` | Mesma razão acima — especulativo com 1 agente só. Gap G-11. |
| Policy/Permission Layer como componente explícito que gera `correlationId`/recusa chamadas fora de escopo (`AGENT-OS-ARCHITECTURE.md` §7) | `correlationId` é gerado inline em `index.js` (`processarComMetricas`); não há um objeto "Policy Layer" separado que recuse chamadas — a garantia de escopo vem da estrutura do código (GATE 4), não de uma barreira em runtime que rejeitaria uma tentativa indevida | Mesmo racional de simplificação; se um bug futuro tentasse escrever fora do escopo, a **API Rule do banco** (camada 3 de `AGENT-SECURITY-GOVERNANCE.md` §3) ainda barraria — a ausência é da camada 1 (Policy), não de todas as camadas. Gap G-11. |

## 9. Limitações Conhecidas

- `ce.explicar` é chamado com `disponibilidade: true` e `compatibilidade: melhor.score` como
 melhor esforço — a função real (`explicarDecisao`) não valida esses 2 campos especificamente (só
 usa `paciente.id` internamente conforme leitura do código-fonte), mas o contrato exato de todos os
 parâmetros que `explicarDecisao` idealmente esperaria não está mapeado linha a linha. Risco: baixo
 (o texto de explicação pode ser genérico/menos rico em alguns casos, nunca incorreto
 operacionalmente, já que o resultado não é usado para nenhuma ação).
- O "nome exato do campo de status de `atendimentos` que indica gap de cobertura" é **irrelevante
 por desenho**: o hook não filtra por nenhum campo de status (enfileira toda mutação), e quem decide
 se há lacuna real é o `escalaEngine.precisaCobertura` + a checagem de `cuidadora_{turno}_id` vazio,
 executados no worker Node. Nenhuma suposição sobre um campo de status é necessária.
- O piloto **não roda continuamente em produção**. A infraestrutura existe; iniciar o período de
 coleta de métricas de Fase 1 (`IOPS-SHADOW-DESIGN.md` §7) é uma decisão operacional do PO.
- Gap **G-11**: Tool Registry, Agent Registry e Policy Layer como módulos formais e reutilizáveis
 não existem — a v0 funciona com 1 agente porque o escopo está "cravado" no próprio código-fonte;
 **antes do 2º agente de domínio**, esses 3 componentes precisam deixar de ser implícitos.

## 10. Próximos Gates (o que precisa acontecer antes de cada avanço)

1. **Antes de ligar o processo contra produção**: decisão do PO sobre quando iniciar a coleta
 (`IOPS-SHADOW-DESIGN.md` §7), e definição das variáveis de ambiente reais (`.env`, nunca
 commitado) com a senha gerada para a conta técnica de produção.
2. **Antes da Fase 2** (sugestão visível + aprovação): critérios de saída de `AUTONOMY-MATRIX.md` §3
 (volume mínimo, taxa de concordância definida a priori, zero violação de escopo), TD-001/TD-002 e
 o 9º papel RBAC formal (G-04) — todos fora do escopo do IOPS Shadow.
3. **Antes de um 2º agente de domínio**: resolver G-11 (Tool Registry/Agent Registry/Policy Layer
 como módulos formais).
