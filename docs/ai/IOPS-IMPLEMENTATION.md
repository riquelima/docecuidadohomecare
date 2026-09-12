# IOPS-IMPLEMENTATION.md — Implementação Real do Agent Runtime + IOPS Shadow

> Missão 004 — "IMPLEMENTAÇÃO DO AGENT RUNTIME E IOPS SHADOW". Primeira missão de código deste
> programa (as Missões 002/003 foram somente leitura/design). Este documento descreve **o que foi
> efetivamente construído**, cruzado com o desenho da Missão 003 (`RUNTIME-DECISION.md`,
> `AGENT-OS-ARCHITECTURE.md`, `IOPS-SHADOW-DESIGN.md`, `AUTONOMY-MATRIX.md`,
> `AGENT-SECURITY-GOVERNANCE.md`). Convenção CONFIRMADO/INFERIDO/PENDENTE mantida (`MAPA.md`).
> Todas as afirmações CONFIRMADO abaixo foram verificadas por execução real contra um PocketBase
> v0.38.0 de teste (não o banco de produção) nesta sessão — não apenas por leitura de código.

## 1. Resumo Executivo

Implementado o **v0 mínimo** do Agent Runtime (Opção C — Híbrido, `RUNTIME-DECISION.md`) e o primeiro
agente, **IOPS em modo Shadow**, escopo Cobertura de plantões. O piloto: (1) detecta mutações em
`atendimentos` via `pb_hook`; (2) enfileira o evento; (3) um processo Node separado consome a fila,
carrega o contexto real, chama o `escalaEngine`/`coverageEngine` **reais e sem alteração**, e (4)
grava a recomendação em duas collections de auditoria (nunca em collections operacionais). As 4 GATES
da missão (Fila, Conta Técnica, Isolamento Shadow, Zero Efeito Colateral) foram implementadas e
verificadas — ver §7/§9. Todos os 11 critérios de DONE da missão estão satisfeitos, com uma ressalva
documentada em §8 (verificação de build do `apps/web` via a ponte remota do dispositivo).

## 2. Componentes e Arquivos

| # | Arquivo | Papel | Novo/Alterado |
|---|---|---|---|
| 1 | `apps/pocketbase/pb_migrations/1787100000_217_created_agentes_tecnicos.js` | GATE 2 — collection auth separada para identidades técnicas (não estende `users.role`) | Novo |
| 2 | `apps/pocketbase/pb_migrations/1787100100_218_seed_agente_tecnico_iops.js` | Cria a única conta `agente:iops`, senha via `$os.getenv`, nunca hardcoded | Novo |
| 3 | `apps/pocketbase/pb_migrations/1787100200_219_created_agent_fila_analise.js` | GATE 1 — fila persistida, índice único em `event_id` (idempotência na origem) | Novo |
| 4 | `apps/pocketbase/pb_migrations/1787100300_220_created_agent_decisoes_cobertura.js` | Auditoria estruturada write-once (`updateRule`/`deleteRule = null`) | Novo |
| 5 | `apps/pocketbase/pb_migrations/1787100400_221_agent_iops_read_rules.js` | GATE 2/3 — concede leitura mínima à conta técnica, envolvendo (nunca substituindo) as rules humanas existentes | Novo |
| 6 | `apps/pocketbase/pb_hooks/agent-watcher-cobertura.pb.js` | GATE 1 — produtor da fila; enfileira toda mutação de `atendimentos`, não decide nada (nunca duplica regra de negócio) | Novo |
| 7 | `apps/agent-runtime/src/env.js` | Validação de configuração — falha alto se faltar variável obrigatória | Novo |
| 8 | `apps/agent-runtime/src/pocketbaseClientOverride.js` | Cliente PocketBase Node autenticado como a conta técnica; autenticação explícita e preguiçosa (não top-level await) | Novo |
| 9 | `apps/agent-runtime/src/aliasLoader.mjs` + `registerLoader.mjs` | Loader ESM que resolve `@/...` (alias do Vite) em Node puro, e substitui **somente** `@/lib/pocketbaseClient` pelo item 8 | Novo |
| 10 | `apps/agent-runtime/src/iopsAgent.js` | Núcleo de decisão: carrega contexto, chama `escalaEngine.precisaCobertura` + `coverageEngine` reais, grava decisão | Novo |
| 11 | `apps/agent-runtime/src/queue.js` | Consumo da fila por polling; retry/terminal; loop respeita o kill switch | Novo |
| 12 | `apps/agent-runtime/src/metrics.js` | Contadores em memória (GATE Observabilidade) | Novo |
| 13 | `apps/agent-runtime/src/index.js` | Bootstrap: autentica, importa os engines reais via alias loader, inicia loop + servidor HTTP de métricas | Novo |
| 14 |, `test/iopsAgent.test.js`, `test/queue.test.js` | Suíte Vitest — ver §7 | Novo |
| 15 | `apps/agent-runtime/package.json`, `.env.example` | Manifesto do novo workspace `apps/agent-runtime` (auto-incluído por `"workspaces": ["apps/*"]`, nenhuma alteração no `package.json` raiz) | Novo |

**Nenhum arquivo existente de `apps/web` ou `apps/pocketbase` (fora dos itens acima) foi alterado.**
Confirmado por `git status --short` na raiz do repositório: as únicas mudanças são os 5 arquivos novos
de `pb_migrations`, o 1 hook novo, o diretório `apps/agent-runtime/` inteiro (novo), `docs/ai/`, e
`package-lock.json` (só entradas novas do `npm install` do novo workspace — nenhuma versão de
dependência de `apps/web` mudou, verificado programaticamente comparando o lockfile antes/depois).

## 3. Fluxo Real (confirmado por execução, não só por desenho)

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
- `authRule: "ativo = true"` — a conta só autentica enquanto `ativo=true`. **Descoberta empírica
 desta missão**: `authRule` é avaliada sobre os campos do próprio registro, nunca sobre
 `@request.auth` (que ainda não existe durante o login) — uma primeira tentativa com
 `"@request.auth.id = id"` quebrava 100% dos logins; corrigido e confirmado com testes reais de
 login aceito/recusado contra um servidor de teste.
- `listRule`/`viewRule`/`createRule`/`updateRule`/`deleteRule` de `agentes_tecnicos` = `null` — nem o
 próprio agente pode listar contas técnicas (não precisa disso para operar); só um superusuário
 pode gerenciar essa collection.
- Migration 221 **nunca reescreve** uma rule humana existente — lê a regra atual em tempo de
 execução e envolve como `(regra_atual) || (is_agente_iops = true)`. Confirmado por teste real:
 acesso humano pré-existente continuou funcionando após a migration, e uma tentativa de `VIEW`
 direto de um `contrato` (fora do escopo do agente) pela conta técnica retornou 404 — a distinção
 entre "sem dado" (LIST, 200+vazio) e "sem acesso" (VIEW, 404/403) foi testada explicitamente.
- Escopo de leitura concedido: `atendimentos`, `pacientes`, `cuidadoras`, `profissional_clientes`,
 `turnos`, `tipos_atendimento`, `tipos_escala`, `regras_escala`. Escopo de escrita: `agent_fila_analise`
 (leitura+update de status), `agent_decisoes_cobertura` (insert), `timeline_events` (insert). Nenhum
 outro acesso.

## 5. Fila e Idempotência (GATE 1)

Schema de `agent_fila_analise` cobre exatamente os campos mínimos exigidos pela missão: `event_id`
(= `eventId`), `correlation_id`, `actor_id`, `tipo`, `payload`, `status`, `created`/`processed_at`,
`attempt_count`, `error`.

- **Duplicidade na origem**: `event_id = atendimentoId + ":" + updated` colide no índice único —
 confirmado por teste real (segunda inserção do mesmo `event_id` falhou com violação de constraint
 única; o hook captura e ignora silenciosamente esse erro específico).
- **Retry**: `attempt_count` incrementado a cada falha; abaixo de `maxAttempts` volta para `pending`;
 ao atingir `maxAttempts` vai para `status="error"` (terminal — nunca mais retry automático, exige
 revisão humana). Coberto por teste unitário (`test/queue.test.js`).
- **Consumo**: **polling**, não a assinatura Realtime originalmente recomendada em
 `RUNTIME-DECISION.md`/`AGENT-OS-ARCHITECTURE.md` §5 — ver desvio documentado em §10.

## 6. Auditoria e "Zero Efeito Colateral" (GATE 3/4)

`agent_decisoes_cobertura` é write-once (`updateRule`/`deleteRule = null`) e guarda apenas
referências (IDs) + score + texto de explicação — nunca dado clínico (minimização de dado,
`AGENT-SECURITY-GOVERNANCE.md` §4). Cada decisão também gera uma entrada em `timeline_events`
(`event_type: "agente_iops_decisao_shadow"`, `actor: "agente:iops"`) usando o schema real confirmado
por inspeção direta do banco (`actor`, `entity_id`, `entity_type`, `event_type`, `payload` — os nomes
de campo usados na primeira versão do código eram inventados/incorretos e foram corrigidos antes de
qualquer execução real).

**Prova de zero efeito colateral** — duas camadas independentes:
1. **Estrutural**: `iopsAgent.js` nunca importa nem chama `pb.collection('atendimentos'|'pacientes'|
 'cuidadoras'|'profissional_clientes'|...).{create,update,delete}` — as únicas escritas do arquivo
 são `agent_fila_analise` (status), `agent_decisoes_cobertura` (insert) e `timeline_events`
 (insert).
2. **Testada automaticamente**: `test/iopsAgent.test.js`, teste "[GATE 4 - zero efeito colateral]" —
 um cliente PocketBase espião (`test/helpers.js::makeMockPb`) que **lança exceção** se qualquer
 método de escrita (`create`/`update`/`delete`) for chamado em uma collection fora da lista
 permitida. Rodado com sucesso contra o fluxo completo (`processarItemFila`).

Idempotência adicional (não estava no desenho original da Missão 003, adicionada nesta implementação
— ver D-011 em `DECISIONS.md`): antes de gravar uma decisão, `processarItemFila` verifica se já existe
uma decisão para o mesmo `atendimento_id`+`turno`+`data_referencia`; se sim, não recalcula nem duplica
(apenas conta como "duplicado" na métrica). Isso protege tanto contra reenfileiramento do mesmo evento
quanto contra reprocessamento após uma falha parcial — complementa (não substitui) o índice único de
`event_id` da fila.

## 7. Testes (Vitest)

Comando: `cd apps/agent-runtime && npm test` (ou `npx vitest run`). **Resultado real desta sessão: 20/20
testes passando**, 2 arquivos (`test/queue.test.js`, `test/iopsAgent.test.js`), 100% via mocks em
memória (nenhuma rede, nenhum PocketBase real necessário para rodar a suíte — os testes exercitam o
código de produção real via injeção de dependência, que é como `iopsAgent.js`/`queue.js` já são
escritos, sem precisar de nenhum mock de framework).

| Cenário exigido pela missão | Teste(s) | Resultado |
|---|---|---|
| Evento válido | `processarItemFila` "[evento valido + auditoria completa]" | ✅ |
| Evento duplicado | `processarItemFila` "[evento duplicado + execução idempotente]" | ✅ |
| Payload inválido | `processarItemFila` "[payload invalido]" | ✅ |
| Falha do engine | `avaliarTurno`/`processarItemFila` "[falha do engine]" | ✅ |
| Retry | `marcarFalha` "[retry]" (2 casos: abaixo/no limite de `maxAttempts`) | ✅ |
| Execução idempotente | mesmo teste de "evento duplicado" (reprocessar não re-executa o engine nem lança erro) | ✅ |
| Ausência de candidato | `avaliarTurno`/`processarItemFila` "[ausência de candidato]" | ✅ |
| Execução sem efeito colateral | "[GATE 4 - zero efeito colateral]" | ✅ |
| Auditoria completa | "[evento válido + auditoria completa]" (verifica todos os campos de `agent_decisoes_cobertura` + `timeline_events`) | ✅ |

Além dos 9 cenários, `test/queue.test.js` cobre `buscarProximoPendente` (item encontrado / fila vazia /
erro propagado) e `iniciarLoop` (respeita `isAtivo=false` — GATE de rollback — e respeita
`AbortSignal`).

**Validação empírica adicional** (fora da suíte automatizada, feita durante a construção, contra um
PocketBase v0.38.0 de teste descartável): migrations aplicando limpo sobre as 291 migrations reais já
existentes; login da conta técnica aceito/recusado corretamente; hook disparando e gerando `event_id`
distintos em create/update; `escalaEngine.precisaCobertura` e `ce.calcularRanking` executando dentro do
processo Node via o alias loader, tanto com dados sintéticos quanto contra o servidor de teste real.

## 8. Build

`apps/agent-runtime` não tem etapa de build própria (Node puro, sem bundler) — os 8 arquivos-fonte
foram validados com `node --check` (sintaxe válida) e exercitados de ponta a ponta pela suíte de
testes (`processarItemFila` chama exatamente o mesmo código que `index.js` chamaria em produção).

Para `apps/web` (não alterado por esta missão): a tentativa de rodar `npm run build` através da ponte
remota (`device_bash`) apresentou **falhas não determinísticas e inconsistentes entre tentativas**
(`EMFILE: too many open files` em arquivos pré-existentes não relacionados a esta missão em duas
tentativas; depois, em outras duas tentativas, "Rollup failed to resolve" para `tailwind-merge` e depois
`@radix-ui/react-dialog` — ambas dependências **já declaradas e já instaladas antes desta missão**,
confirmado por inspeção direta de `node_modules`/`package-lock.json`). O número de módulos
transformados também variou enormemente entre tentativas (119, 162, 1104, 160) sem nenhuma mudança de
código entre elas. Este padrão é consistente com contenção de I/O na pasta conectada (montagem remota
usada pela ponte do dispositivo) sob a carga de leitura concorrente de um build Vite/Tailwind, não com
um defeito real de código — reforçado pelo fato de que **nenhum arquivo de `apps/web` foi tocado por
esta missão** (`git status --short` confirma). Recomenda-se ao usuário rodar `npm run build` (ou
`npm run build --workspace=web`) diretamente no seu ambiente normal (fora desta ponte) para uma
confirmação definitiva — o risco de regressão é baixo pela natureza estritamente aditiva das mudanças,
mas fica registrado aqui como uma verificação não fechada por esta missão, e não como uma alegação de
"build passou".

## 8.1. Missão 004A — Diagnóstico Fechado (PD-12)

Missão dedicada a confirmar/refutar PD-12. Resultado: **ambiental, não código** — detalhe completo em
`DECISIONS.md` §12. Achado-chave: a ponte usada para rodar comandos nesta sessão liga uma VM Linux ao
Windows real do usuário (`get_device_info` → `platform: "win32"`) através de um **mount FUSE**
(confirmado via `mount`), o que introduz uma camada de I/O que o build normal do usuário (nativo,
Windows) não tem. 3 tentativas adicionais de `npm run build`, sempre falhando em um pacote diferente
(`xlsx` desta vez, 2x seguidas, após `tailwind-merge` e `@radix-ui/react-dialog` na Missão 004) —
todos os 3 pacotes confirmados corretamente instalados e resolvíveis via Node puro. Nenhuma alteração
de código foi feita para tentar fazer o build passar. PD-12 permanece tecnicamente aberta apenas no
sentido de "confirmar 1x no Windows nativo do usuário" — não como suspeita de defeito.

## 9. Rollback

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

## 10. Desvios do Desenho da Missão 003 (documentados, com justificativa)

| Desenho (Missão 003) | Implementado (Missão 004) | Por quê |
|---|---|---|
| Consumo via assinatura Realtime (`pb.collection('agent_fila_analise').subscribe(...)`, `AGENT-OS-ARCHITECTURE.md` §5) | Polling simples (default 5s) | Reduz risco/complexidade da primeira entrega (menos estado de conexão para testar); a fila é de trabalho, não um feed de alto volume, e não há SLA de tempo real para um piloto shadow. Trocar para Realtime no futuro **não exige mudar `iopsAgent.js`** — só `queue.js`. |
| Idempotência de decisão não estava explicitada como responsabilidade do worker (só do índice único da fila, `IOPS-SHADOW-DESIGN.md`) | Adicionada uma checagem extra em `processarItemFila` (existe decisão para atendimento+turno+data?) | Reforça o GATE 1 numa segunda camada (defesa em profundidade), cobrindo o caso de reenfileiramento por mutações próximas no tempo que gerariam `event_id`s diferentes mas o mesmo turno/gap real. |
| Tool Registry como um módulo de gateway/allowlist explícito dentro do runtime (`AGENT-OS-ARCHITECTURE.md` §3) | Não construído como módulo separado nesta v0 — o "allowlist" de leitura é imposto pelas API Rules do PocketBase (migration 221) e, no nível de código, pelo fato de `iopsAgent.js` simplesmente nunca importar nada além de `escalaEngine`/`coverageEngine` | Simplificação deliberada para o menor conjunto possível de componentes (instrução explícita da missão). Sem um segundo agente ainda, um módulo de allowlist genérico seria especulativo. **Registrado como gap real** (G-11, ver `GAPS-DEPENDENCIES-RISKS.md`) a resolver antes do 2º agente de domínio. |
| Agent Registry como registro em código (`AGENT-OS-ARCHITECTURE.md` §2) | Não construído — há apenas 1 agente, referenciado diretamente em `index.js` | Mesma razão acima — especulativo com 1 agente só. Gap G-11. |
| Policy/Permission Layer como componente explícito que gera `correlationId`/recusa chamadas fora de escopo (`AGENT-OS-ARCHITECTURE.md` §7) | `correlationId` é gerado inline em `index.js` (`processarComMetricas`); não há um objeto "Policy Layer" separado que recuse chamadas — a garantia de escopo vem da estrutura do código + testes (GATE 4), não de uma barreira em runtime que rejeitaria uma tentativa indevida | Mesmo racional de simplificação; se um bug futuro tentasse escrever fora do escopo, a **API Rule do banco** (camada 3 de `AGENT-SECURITY-GOVERNANCE.md` §3) ainda barraria — a ausência é da camada 1 (Policy), não de todas as camadas. Gap G-11. |

## 11. Limitações Conhecidas (honestamente registradas)

- `ce.explicar` é chamado com `disponibilidade: true` e `compatibilidade: melhor.score` como
 melhor esforço — a função real (`explicarDecisao`) não valida esses 2 campos especificamente (só
 usa `paciente.id` internamente conforme leitura do código-fonte), mas o contrato exato de todos os
 parâmetros que `explicarDecisao` idealmente esperaria não foi 100% mapeado linha a linha nesta
 missão. Risco: baixo (o texto de explicação pode ser genérico/menos rico em alguns casos, nunca
 incorreto operacionalmente, já que o resultado não é usado para nenhuma ação).
- G-09/PD-10 (`GAPS-DEPENDENCIES-RISKS.md`, `DECISIONS.md`) — "nome exato do campo de status de
 `atendimentos` que indica gap de cobertura" — **tornou-se irrelevante por desenho**: o hook não
 filtra por nenhum campo de status (enfileira toda mutação), e quem decide se há lacuna real é o
 `escalaEngine.precisaCobertura` + a checagem de `cuidadora_{turno}_id` vazio, executados no worker
 Node. Nenhuma suposição sobre um campo de status foi necessária.
- O build de `apps/web` não foi confirmado nesta sessão por limitação do ambiente de execução (§8) —
 não é uma limitação do código entregue, é uma lacuna de verificação.
- O piloto ainda **não foi colocado para rodar continuamente em produção** — esta missão entrega a
 infraestrutura e a prova de que ela funciona (testes + validação manual contra um banco de teste),
 não o período de coleta de métricas de Fase 1 em si (`IOPS-SHADOW-DESIGN.md` §7), que é uma decisão
 operacional do PO (quando ligar o processo contra o banco real).
- Novo gap **G-11** (ver `GAPS-DEPENDENCIES-RISKS.md` §6): Tool Registry, Agent Registry e Policy
 Layer como módulos formais e reutilizáveis não existem ainda — a v0 funciona com 1 agente porque o
 escopo está "cravado" no próprio código-fonte; **antes do 2º agente de domínio**, esses 3
 componentes deveriam deixar de ser implícitos.

## 12. Próximos Gates (o que precisa acontecer antes de cada avanço)

1. **Antes de ligar o processo contra produção**: decisão do PO sobre quando iniciar a coleta
 (`IOPS-SHADOW-DESIGN.md` §7), e definição das variáveis de ambiente reais (`.env`, nunca
 commitado) com a senha gerada para a conta técnica de produção.
2. **Antes da Fase 2** (sugestão visível + aprovação): critérios de saída de `AUTONOMY-MATRIX.md` §3
 (volume mínimo, taxa de concordância definida a priori, zero violação de escopo) + TD-001/TD-002 +
 9º papel RBAC formal (G-04) — nenhum destes foi endereçado por esta missão de implementação
 (estava fora do escopo do IOPS Shadow, conforme `PREREQUISITES.md`).
3. **Antes de um 2º agente de domínio**: resolver G-11 (Tool Registry/Agent Registry/Policy Layer
 como módulos formais).
4. **Confirmação pendente**: rodar `npm run build` de `apps/web` no ambiente normal do usuário (fora
 desta sessão) para fechar a verificação de build com 100% de confiança.
