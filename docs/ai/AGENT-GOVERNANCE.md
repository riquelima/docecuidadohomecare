# AGENT-GOVERNANCE.md — Governança Consolidada do Agent OS (Missão 005, estendida nas Missões 006/007)

> Síntese que aponta para (não substitui) `AUTONOMY-GOVERNANCE.md`, `AUTONOMY-MATRIX.md`,
> `AGENT-SECURITY-GOVERNANCE.md` (Missões 002-003, DESIGN) e descreve como o **Policy Layer** e o
> **Permission Model** implementados nesta missão tornam essa governança executável em código, não
> apenas documental. Ver também [`context/GOVERNANCE/README.md`](context/GOVERNANCE/README.md)
> (versão resumida para herança de agente).

## 1. De documento a código: o que mudou nesta missão

Antes da Missão 005, autonomia/permissão eram regras **documentadas e aplicadas por disciplina de
código** (o worker do IOPS simplesmente nunca chamava nada fora do escopo, por construção manual) +
testes (GATE 4) + API Rules do banco. Isso funciona, mas não escala para múltiplos agentes escritos
por pessoas/momentos diferentes. Nesta missão, duas dessas garantias viram **componentes
verificáveis e reutilizáveis**:

- **Policy Layer** (`agent-os-core/src/policyLayer.js`) — ponto único de decisão "esta execução pode
 acontecer agora?". `autorizarExecucaoAutomatica({agentId, acao, nivelAcao})` nega
 estruturalmente (`PolicyDenyError`) se: o agente não está registrado; o agente está inativo (kill
 switch); ou `nivelAcao` excede a `autonomiaAtual` do agente no Agent Registry. Autorização inclui
 `correlationId`/`actorId` gerados na borda, prontos para o envelope de auditoria
 (`AUTONOMY-GOVERNANCE.md` §5).
- **Permission Model + Client Guard** (`permissionModel.js` + `clientGuard.js`) — espelho de
 enforcement no lado do código para a matriz `agente × collection → ações`. **Não substitui** as
 API Rules do PocketBase (fonte de verdade real de acesso) — um escopo aqui mais permissivo do que
 a API Rule real nunca concede acesso de fato (a API Rule ainda barra); um escopo aqui mais
 restritivo barra **antes** da chamada de rede, que é o ganho real.

## 2. Os 4 níveis de autonomia (inalterados desta missão)

LOW / MEDIUM / HIGH / CRITICAL — definição completa em `AUTONOMY-GOVERNANCE.md` §1. **Nenhuma
mudança de definição nesta missão** — apenas a aplicação em código do teto declarado.

## 3. Pré-requisitos de infraestrutura antes de qualquer autonomia acima de LOW

Confirmados (não reavaliados nesta missão, ainda bloqueadores): TD-001 (WorkflowEngine sem
idempotência nativa), TD-002 (histórico do WorkflowEngine só em memória), gap de execução backend
fora do navegador (parcialmente endereçado por `apps/agent-runtime`, Missão 004 — mas só para o
caso IOPS), 9º papel RBAC dedicado a agente (`agente_sistema` — **ainda não criado**; IOPS usa hoje
uma conta técnica dedicada mas não um papel RBAC formal de 9ª categoria — ver
`IOPS-IMPLEMENTATION.md` §"Conta técnica").

## 4. Least privilege — aplicado, não apenas declarado

Cada agente declara um `escopo` (`definirEscopo({collection: ['read',...]})`) e todo acesso a dado
passa pelo `clientGuard.js` antes de tocar a rede. Caso real: `iopsScope.js` espelha exatamente as
API Rules das migrations 219-221 — leitura em 8 collections operacionais, escrita apenas nas 3
collections de auditoria/fila do piloto (`agent_fila_analise` read/update,
`agent_decisoes_cobertura` create, `timeline_events` create). Qualquer tentativa de escrita em
`atendimentos`, ou qualquer acesso a `pagamentos_cuidadoras`/`contratos`, é barrada pelo proxy antes
da chamada real — verificado por teste (`iopsFoundation.test.js`).

## 5. Human-in-the-loop

**Fundação implementada na Missão 007** (`approvalLayer.js`) — ver `HUMAN-IN-THE-LOOP.md` para o
detalhe completo. O Policy Layer continua garantindo a metade estrutural original (ação acima de LOW
é sempre negada, nunca executada por omissão); a partir desta missão, toda negação classificada
HIGH/CRITICAL também gera uma solicitação de aprovação auditável (`solicitarAprovacao`), sem nunca
conceder a execução. A tela real de aprovação e a promoção do registro para uma collection persistida
continuam trabalho de missão futura, condicionado a um agente real ser elevado a MEDIUM/HIGH.

## 6. Auditoria e reversibilidade

Regra inalterada (`AUTONOMY-GOVERNANCE.md` §5): toda ação MEDIUM+ gera `timeline_events` com
envelope canônico completo; toda ação HIGH/CRITICAL precisa de rollback explícito. O
`correlationId` gerado pelo Policy Layer é o mesmo usado pelo Agent Runtime do IOPS desde a Missão
004 (antes gerado ad-hoc dentro do próprio runtime; agora gerado centralizadamente na borda de
autorização — ver `DECISIONS.md`).

## 7. LGPD

Sem mudança — ainda **PENDENTE**, fora do escopo técnico (`AUTONOMY-GOVERNANCE.md` §6).

## 8. Versionamento e rollback do próprio Agent OS

Mudança na definição de um agente (registro, escopo, nível de autonomia) é sempre **CRITICAL** para
o Agent OS em si — sempre uma mudança de código revisada (PR), nunca uma chamada em runtime que eleve
autonomia. O `agent-os-core` não expõe nenhuma função pública que aumente `autonomiaAtual` de um
agente já registrado — a única forma de mudar isso é editar o `descriptor` no código-fonte do
bootstrap do agente e fazer novo deploy. Isso é a garantia estrutural pedida pelo enunciado da
missão ("não aumentar autonomia operacional sem autorização explícita prevista pela arquitetura").

## 9. Observabilidade

Reaproveita `apps/agent-runtime/src/metrics.js` (Missão 004) — nenhuma métrica nova criada. Uma
negação do Policy Layer ou do Client Guard é uma exceção lançada (`PolicyDenyError`/
`PermissaoNegadaError`) capturável pelo mesmo tratamento de erro que já existe no runtime.

## 10. Achado de governança — Missão 006 (D-023): lacuna real no escopo do IOPS

Ao construir o primeiro teste **de ponta a ponta** que exercita `iopsAgent.js::processarItemFila`
através do `clientGuard.js` real (nenhum teste anterior tinha feito isso — os testes da Missão
004/005 exercitavam a lógica pura sem guarda, ou o guarda com cenários sintéticos, nunca os dois
juntos), descobriu-se que `iopsScope.js` concedia apenas `agent_decisoes_cobertura: ['create']`,
mas a checagem de idempotência (D-011, Missão 004) dentro de `processarItemFila` também chama
`.getFirstListItem` (uma ação de **leitura**) na mesma collection. Resultado: se o IOPS tivesse sido
executado end-to-end pelo Client Guard real (o que nunca havia acontecido em teste até agora), a
checagem de idempotência teria sido barrada por `PermissaoNegadaError` em toda execução — um
**auto-bloqueio silencioso**, não uma falha de segurança (o efeito seria "nada é processado", não
"algo indevido é processado"), mas ainda assim uma divergência real entre o escopo declarado em
código e a API Rule real do banco (migration 220: `listRule`/`viewRule`/`createRule` já incluíam
leitura). **Corrigido** adicionando `'read'` ao escopo (`iopsScope.js`), com teste de regressão
específico (`iopsFoundation.test.js`). Registrado como decisão D-023 (`DECISIONS.md`) — não como bug
silenciosamente corrigido, porque a causa raiz (nenhum teste anterior cobria o caminho guardado de
ponta a ponta) é uma lição de processo, não só um ajuste de uma linha: **least privilege só é
verificável de verdade quando testado através do mecanismo de enforcement real, não apenas contra a
lógica de negócio isolada dele.**

## 11. Governança do Salutis Agent Adapter (Missão 006)

O adapter (`salutisAgentAdapter.js`, `OPENCLAW-INTEGRATION.md`) não introduz nenhum novo mecanismo de
autorização — ele **compõe** os já existentes, na mesma ordem que qualquer chamador direto já
seguiria: Policy Layer primeiro (`autorizarExecucaoAutomatica`, nunca pulável), Tool Registry depois
(`chamarTool`, fail-closed). Propriedades de governança específicas do adapter:

- **Reautorização a cada tentativa de retry** — uma desativação do agente (kill switch) entre a 1ª e
 a 2ª tentativa é respeitada imediatamente; o adapter nunca reusa uma autorização obtida antes do
 retry.
- **Erros de autorização nunca são re-tentados** — `PolicyDenyError`/`PermissaoNegadaError` encerram
 a chamada na primeira tentativa, sempre, independente de `maxTentativas` configurado. Isto impede
 que um chamador externo (ex.: um shim OpenClaw futuro) "insista" contra uma negação de autonomia.
- **A idempotência do adapter é adicional, não substituta** — o cache em memória
 (`agentId::tool::idempotencyKey`) protege contra o próprio retry desta camada duplicar uma
 execução; a idempotência de domínio (lookup em banco, D-011) continua a única garantia real contra
 duplicidade de efeito no Salutis Core.
- **Nenhum caminho do adapter aumenta autonomia** — `executarAcaoDeAgente` não expõe nenhum parâmetro
 que altere `autonomiaAtual`; a checagem de `nivelAcao` contra o Agent Registry é sempre a mesma do
 Policy Layer, sem bypass.

## 12. Missão 007 — RBAC formal, Tool Registry aplicado, HITL fundacional, validação de segurança

- **`agente_sistema` formalizado** (`AGENT-RBAC.md`) — nome explícito e consultável para o que já era,
 implicitamente, o "9º papel" desde a Missão 004; **não altera o mecanismo real de enforcement**
 (continua sendo o booleano `is_agente_iops`/`is_agente_iesc` por API Rule, nunca o novo
 `papel_rbac`/`agent_id`, que são metadado).
- **IOPS e IESC migrados para o Tool Registry** (`TOOL-GOVERNANCE.md`) — a cadeia
 `AGENT→POLICY→PERMISSION→TOOL→SERVICE/ENGINE→RESULT→AUDIT` agora tem um segundo ponto de aplicação
 real (além do Salutis Agent Adapter, Missão 006), sem que `iopsAgent.js`/`iescAgent.js` (núcleo já
 testado) tenham sido alterados — migração inteiramente de bootstrap, habilitada pelo desenho de
 injeção de dependência já existente desde a Missão 004.
- **Auditoria de "sem bypass" (Etapa 3) — verificação explícita**: para qualquer execução real de
 IOPS/IESC, não existe caminho de código que alcance dado (`pb.collection`) ou Engine
 (`coverageEngine`/`escalaEngine`) sem atravessar, respectivamente, o Client Guard e o Tool Registry
 — confirmado por leitura de código (nenhum `import` estático de PocketBase ou Engine dentro de
 `iopsAgent.js`/`iescAgent.js`) e por teste (`engineTools.test.js`, blocos "REGRESSAO ZERO").
 Nenhuma das três camadas de negação (Permission Model, Tool Registry, Policy Layer) pode ser
 contornada isoladamente — cada uma nega por padrão, de forma independente das demais.
- **Human-in-the-loop ganha fundação executável** — ver §5 (atualizado) e `HUMAN-IN-THE-LOOP.md`.
- **Achado de governança auto-descoberto (D-028)**: mismatch síncrono/assíncrono entre
 `chamarTool()` (sempre `async`) e as chamadas sem `await` a `ce.calcularRanking`/`ce.explicar`
 dentro de `iopsAgent.js::avaliarTurno()` — invisível enquanto `ce` era o Engine real direto
 (síncrono), exposto assim que `ce` se tornou o wrapper do Tool Registry. Detectado pelo próprio
 teste de regressão desta missão, antes de qualquer execução real; corrigido com um `await` mínimo,
 seguro por construção (`await` sobre valor não-Promise resolve imediatamente). Mesma classe de
 achado que D-023 (Missão 006): um caminho de integração nunca antes exercitado de ponta a ponta por
 teste automatizado escondia uma divergência real.
- **Validação de segurança (Etapa 9)** — checklist e resultado completos em §13.
- **Nenhum aumento de autonomia operacional** — IOPS e IESC permanecem `autonomiaAtual = autonomiaMaxima
 = LOW`, verificado por leitura de código (nenhuma chamada a `registrarAgente` com nível acima de LOW)
 e por teste (nenhum teste desta missão eleva o nível de nenhum dos dois agentes).

## 13. Validação de Segurança (Missão 007, Etapa 9)

| Item exigido pelo enunciado | Verificação realizada | Resultado |
|---|---|---|
| **Least privilege** | Leitura de `iopsScope.js`/`iescScope.js` (inalterados nesta missão) + novas tools registradas por `agentId` (chave `${agentId}::${nome}`, isolada por agente) | Sem alteração de escopo de dado; tools isoladas por agente, nenhuma tool compartilhada entre `IOPS::*` e `IESC::*` na prática (cada um registra sua própria cópia) |
| **Isolamento entre agentes** | `iesc-iops-integration.test.js` (Missão 006, ainda passando) + novos testes de `engineTools.test.js`/`approvalLayer.test.js` | IESC nunca escreve nas collections exclusivas do IOPS e vice-versa; aprovações são filtráveis por `agentId`, sem vazamento cruzado |
| **Secrets** | Leitura de `pocketbaseClientOverride.js::criarClienteAgente` — credenciais continuam vindo exclusivamente de variáveis de ambiente (`AGENT_IOPS_TECH_*`/`AGENT_IESC_TECH_*`), nenhuma nova credencial hardcoded, nenhum secret novo introduzido pelo trigger (`agent-trigger-iesc.pb.js` não lê nem grava credencial alguma) | Sem regressão |
| **Policy bypass** | Ver §12, "Auditoria de sem bypass" acima | Nenhum caminho de bypass encontrado; 3 camadas de negação independentes |
| **Acesso cruzado de domínio** | `iopsScope.js`/`iescScope.js` inalterados; novo campo `agent_id` em `agentes_tecnicos` é metadado, não usado por nenhuma API Rule para conceder acesso amplo (`AGENT-RBAC.md` §3) | Sem regressão; nenhuma permissão ampla concedida "por conveniência" |
| **Kill switch** | Dois níveis testados/documentados: `agentes_tecnicos.ativo` (nível de agente, existente) e `AGENT_IESC_TRIGGER_ENABLED` (nível de infraestrutura, novo) — independentes por desenho (`AGENT-IDENTITY.md` §4) | Ambos os níveis continuam efetivos; nenhum caminho de código ignora `isAtivo()` |
| **LGPD** | Nenhum dado novo de paciente é exposto por esta missão — a fila `agent_gatilho_iesc` guarda apenas `paciente_id`/`data_alvo` (mesmo nível de exposição de dado já existente em `agent_fila_analise` desde a Missão 004) | Sem mudança de exposição de dado pessoal; PD-07 (parecer LGPD formal) permanece pendente, sem novidade |
| **Auditoria** | `decisao_id`/`analise_id` adicionados a `timeline_events` (Etapa 5); `approvalLayer` mantém histórico completo (mesmo negado) de toda solicitação HIGH/CRITICAL | Rastreabilidade estritamente ampliada, nenhuma redução |

**Nenhum achado de segurança novo além do D-028** (que é um bug funcional, não uma falha de
segurança — o efeito do bug era resultado incorreto/`undefined`, nunca acesso indevido a dado).

## 14. Missão 016 — Generalização de Identity/Execution, sem aumento de autonomia

- **Fábrica de fundação** (`agentFoundationFactory.js`) elimina a duplicação estrutural entre
 `iopsFoundation.js`/`iescFoundation.js`/`iconFoundation.js` (idênticos exceto por 6-7 valores),
 sem alterar nenhum comportamento observável — os 26 testes pré-existentes dos três agentes passam
 sem nenhuma linha alterada. Ver `AGENT-IDENTITY-FOUNDATION.md`.
- **Três noções de identidade nomeadas formalmente pela primeira vez**: AGENT IDENTITY (correta,
 generalizada), DOMAIN AUTHORIZATION (correta, deliberadamente não generalizável), NETWORK
 IDENTITY (PENDENTE, PD-39 reafirmado — ver `AGENT-SCOPES.md`).
- **Propagação automática de identidade ISA→agente** (`AGENT-ID-PROPAGATION.md`) resolve PD-40
 (Missão 015) de forma aditiva — `toolRegistry.js` ganha o metadado opcional `recebeIdentidade`
 (default `false`, zero efeito em tools que não o declaram); `isaOrchestration.js`/`isaCore.js`
 passam a preencher `identidade` automaticamente SOMENTE quando o chamador não a informou
 explicitamente. Prova por teste: os 6 cenários de `iconIsa.e2e.test.js` (Missão 015, que sempre
 passavam `identidade` manualmente) continuam passando sem nenhuma alteração; um novo arquivo
 (`iconIsaIdentityPropagation.e2e.test.js`) demonstra o mesmo resultado de autorização SEM a
 passagem manual.
- **Catálogo de contas técnicas** (`agentCredentials.js`) é puramente descritivo (nomes de
 variável, nunca valor) — não é um mecanismo de enforcement novo, não substitui `agentes_tecnicos`
 nem o carregamento real de ambiente (`env.js`/`criarClienteAgente`, que continuam sendo os únicos
 pontos que de fato leem `process.env` para autenticar).
- **Verificação de segredos (enunciado seção 10)**: nenhuma credencial de conta técnica de agente
 (`AGENT_*_TECH_*`) foi encontrada com valor literal em nenhum arquivo versionado — apenas
 referências a NOME de variável, em todos os arquivos varridos. Um incidente de credencial
 DIFERENTE (senha administrativa do PocketBase, `S-001`), de uma missão anterior a esta, já estava
 parcialmente remediado antes desta missão começar — reverificado, não reaberto. Fato separado de
 recomendação em `AGENT-CREDENTIALS.md` §4/§5, conforme exigido pelo enunciado.
- **Primitiva de contexto de execução criada, não conectada** — `agentExecutionContext.js`
 (`AsyncLocalStorage`), testada isoladamente, mas deliberadamente NÃO integrada a
 `pocketbaseClientOverride.js`/`aliasLoader.mjs` — essa integração é o que resolveria PD-39 de
 verdade, mas exigiria alterar o arquivo de rede já em uso pelo IOPS Shadow em produção, o que essa
 missão foi explicitamente instruída a não fazer.
- **Nenhum aumento de autonomia** — IOPS/IESC/ICON permanecem exatamente com a mesma
 `autonomiaAtual`/`autonomiaMaxima` de antes (verificado por leitura de código: os valores
 passados a `criarFundacaoAgente` em cada `{agent}Foundation.js` são os mesmos valores que estavam
 hardcoded antes da refatoração) e IWA não foi tocado.
- **Regressão completa**: 483 testes passando no monorepo (98 em `agent-os-core`, 385 em
 `agent-runtime`), incluindo TODOS os testes pré-existentes das Missões 002-015 sem nenhuma
 alteração de linha — ver `DECISIONS.md` §45-47 para o detalhamento por arquivo.

## 15. Missão 017 — Network Identity fechada, IWA migrado, sem aumento de autonomia

- **Network Identity formalizada e conectada** — o terceiro risco residual nomeado em
 `AGENT-SCOPES.md` (Missão 016) está fechado: `networkIdentityClient.js` (dispatcher genérico) +
 `networkIdentityRegistry.js` (registro por agente) conectam `agent-os-core::agentExecutionContext.js`
 (criado e testado na Missão 016, propositalmente não conectado até agora) ao ponto real onde
 `@/lib/pocketbaseClient` é resolvido (`aliasLoader.mjs`, 1 linha alterada). Ver `NETWORK-IDENTITY.md`.
- **Achado novo**: o problema de identidade de rede compartilhada já afetava o IESC também (via
 `escalaEngine/resolver.js`), não só o ICON como PD-39 (Missão 015) registrava — corrigido para os
 dois, junto com o IOPS (que passa a registrar seu próprio cliente, sem mudança de comportamento).
- **IOPS Shadow: zero side effects, comprovado por dois mecanismos independentes**: (1) toda a suíte
 pré-existente (385 testes de `agent-runtime`) passa sem nenhuma linha alterada; (2) o fallback do
 dispatcher para "sem contexto de execução" usa exatamente o cliente singleton de sempre, e o
 próprio IOPS passa a rodar dentro do seu próprio contexto — resolvendo para o MESMO objeto `pb`,
 então não há diferença observável de rede para o IOPS Shadow em produção.
- **IWA migrado para `criarFundacaoAgente`** (fecha PD-43, Missão 016) — a fábrica foi estendida
 (escopo/parent opcionais) para acomodar a única diferença estrutural real do IWA, sem tocar
 IOPS/IESC/ICON. Ver `IWA-FOUNDATION-MIGRATION.md`. Os 7 testes pré-existentes do IWA (Missão 013)
 passam sem nenhuma linha alterada.
- **Defesa em profundidade ampliada**: AGENT IDENTITY + **NETWORK IDENTITY** (novo) + DOMAIN
 AUTHORIZATION + POLICY + PERMISSION + TOOL — qualquer inconsistência (identidade de rede ausente,
 inválida, ou de outro agente) resulta em DENY (`NetworkIdentityError`), nunca em fallback
 silencioso para o cliente de outro agente.
- **Nenhum cofre de segredos externo introduzido** — avaliado (enunciado, seção 3) e não justificado:
 nenhum benefício comprovado, nenhum secret hardcoded encontrado. PD-44 (Missão 016) permanece como
 avaliação futura.
- **Nenhum aumento de autonomia** — IOPS/IESC/ICON/IWA permanecem exatamente nos mesmos níveis de
 antes desta missão. Nenhum agente de domínio novo foi criado (ICRM/IPAD/IFIN continuam
 SPECIFICATION ONLY).
- **Regressão completa**: 516 testes passando no monorepo (105 em `agent-os-core`, 411 em
 `agent-runtime`), incluindo TODOS os testes pré-existentes das Missões 002-016 sem nenhuma
 alteração de linha — ver `DECISIONS.md` §48-50 para o detalhamento.

## Atualização Missão 027 (Architecture Baseline V1 — reafirmação explícita)

Reafirmado nesta missão, com a redação explícita pedida pelo enunciado (antes presente só em
`AGENT-REGISTRY.md` §"Garantia estrutural"):

> **Nenhum agente eleva a própria autonomia.** Toda mudança de `autonomiaAtual` é uma decisão
> registrada em `DECISIONS.md`, nunca um efeito colateral de execução de agente. Policy Layer e
> Permission Model continuam sendo os únicos pontos que determinam se uma execução é permitida.

Confirmado por leitura de código nesta missão: todos os 7 agentes implementados (ISA, ICRM, IPAD,
ICON, IESC, IOPS, IWA) estão em `autonomiaAtual`/`autonomiaMaxima` **LOW/LOW** — nenhuma elevação
ocorreu em nenhuma missão até aqui. Ver `ARCHITECTURE-BASELINE-V1.md` §11 para o quadro completo de
governança.

## 16. Missão 029 — Red Team P0 Hardening (RT-002, RT-017, RT-021, P-027-1)

- **Handoff humano ganha alerta real** (RT-002) — novo módulo `iwaHandoffAlert.js` (dispatcher de
 webhook HTTP genérico, `fetchImpl` sempre injetável, mesmo padrão de `whatsappProvider.js`) passa
 a notificar um humano quando um handoff é aberto, fechando a lacuna em que o HITL (human-in-the-
 loop) só era visível a quem consultasse o registro ativamente. **Reafirmado explicitamente**: o
 alerta nunca vira aprovação automática — `registrarResultadoAlerta` só atualiza `alertaStatus`,
 nunca `estadoConversa`/`agenteResponsavel`; a decisão de resolver um handoff continua
 exclusivamente humana. Ver `HUMAN-HANDOFF-OPERATIONS.md`.
- **P-027-1 corrigido** — ICON/IESC/IOPS agora gravam `parent: 'ISA'` no Agent Registry, mesma
 paridade que ICRM/IPAD/IWA já tinham. Confirmado aditivo e seguro antes de aplicar. Ver
 `AGENT-REGISTRY.md` "Atualização Missão 029".
- **ICONT formalizado como especificação** (RT-017) — nenhum código, nenhuma autonomia, nenhum
 registro em `agent-os-core`. Ver `ICONT-SPECIFICATION.md`.
- **Suíte adversarial de NLU criada** (RT-021) — 37 testes provando empiricamente (não apenas por
 leitura de código) que o NLU não altera roteamento, argumentos de tool, nem contorna a allowlist
 de operações/denylist de campos privilegiados. Ver `NLU-ADVERSARIAL-TESTING.md`.
- **Nenhum aumento de autonomia nesta missão** — reafirmação explícita, mesma garantia de sempre:
 todos os 7 agentes implementados permanecem `autonomiaAtual = autonomiaMaxima = LOW`; o mecanismo
 de alerta de handoff é puramente informativo (não decide, não aprova, não eleva nenhum nível de
 ação); ICONT não tem nenhuma autonomia porque não tem nenhuma implementação. Nenhuma integração de
 WhatsApp em produção; nenhum agente novo criado; nenhuma persistência global; nenhuma
 observabilidade agregada; nenhuma alteração de `WorkflowEngine` além do necessário para este
 escopo.
- **Regressão completa**: ver `DECISIONS.md` §79 e `P0-HARDENING.md` §5 para o detalhamento por
 arquivo/contagem de testes.

## Atualização — Missão 030 (Operational State Foundation)

- **Estado operacional agora tem fundação persistente opt-in** (RT-001) — audit trail, idempotência,
 ciclo de vida de workflow (execução + steps), rate limit, handoff e approval podem, quando
 configurados, sobreviver a restart/crash/deploy e ser compartilhados entre instâncias. O
 comportamento em memória de todo módulo existente permanece o **default inalterado** — nenhuma
 mudança observável sem configuração explícita de um dos novos hooks
 (`definirSinkPersistente`/`definirIdempotencyStore`/`definirStoreExecucaoPersistente`/
 `definirMirrorPersistente`/`config.rateLimiter`).
- **Nenhum aumento de autonomia nesta missão** — reafirmação explícita: todos os 7 agentes
 implementados permanecem `autonomiaAtual = autonomiaMaxima = LOW`; a persistência de `approval` é
 puramente informativa (nunca autoriza nada por si só — `policyLayer.js` continua o único ponto de
 decisão); a persistência de `handoff` preserva a garantia da Missão 029 de que um alerta nunca vira
 aprovação automática. Nenhum agente novo criado; nenhuma integração de WhatsApp em produção;
 nenhuma alteração de domínio de negócio; nenhum banco paralelo ao PocketBase (as 7 collections
 novas vivem na mesma instância PocketBase, isoladas por least-privilege via a conta técnica
 `agente:isa` já existente).
- **Segurança**: isolamento cross-agent das 7 collections novas provado empiricamente contra um
 PocketBase real (acesso por ID negado — HTTP 404 — para qualquer conta técnica que não seja
 `agente:isa`). Ver `OPERATIONAL-STATE-SECURITY.md`.
- **Regressão completa**: `agent-os-core` 118/118 testes; `agent-runtime` 101 arquivos de teste,
 1054 passando + 1 skip pré-existente. Ver `DECISIONS.md` §81 (D-187 a D-198) e `MAPA.md` "Como ler
 a Missão 030".

## Atualização — Missão 031 (Observability + Distributed Trace Foundation)

- **Nenhuma mudança de governança nesta missão** — reafirmação explícita: todos os 7 agentes de
 domínio permanecem `autonomiaAtual = autonomiaMaxima = LOW`; nenhum agente novo criado; nenhum
 workflow de negócio novo ou alterado. `traceQuery.js` é 100% leitura e nunca autoriza, altera,
 executa tool ou altera workflow/autonomia — princípio central da missão, citado verbatim em
 `OBSERVABILITY-ARCHITECTURE.md` §1.
- Um bug de propagação de `correlationId` foi corrigido em `policyLayer.js::autorizarExecucaoAutomatica`
 (a única função de decisão de autonomia do sistema) — a correção é puramente aditiva (um parâmetro
 opcional `correlationId`, usado só para o VALOR retornado, nunca para a DECISÃO de autorizar); a
 lógica de decisão de autonomia em si (LOW/LOW, `NIVEIS_AUTONOMIA`) não foi tocada. Ver
 `TRACE-PROPAGATION.md`.
- **Regressão completa**: `agent-os-core` 120/120 testes (118 + 2 novos em `policyLayer.test.js`);
 `agent-runtime` regressão direcionada aos módulos alterados/novos 100% verde (ver `DECISIONS.md`
 §83). Ver `MAPA.md` entrada 236.

## Atualização — Missão 032A (OpenClaw Runtime Decision)

Avaliado e **rejeitado** (recomendação D — não usar, `OPENCLAW-DECISION.md` §22) o uso do OpenClaw
como runtime/harness de execução da ISA. Motivo central de governança: o modelo de confiança do
OpenClaw ("plugins remain trusted code, not sandboxed", confirmado na documentação oficial) é
estruturalmente incompatível com o Policy Layer/Permission Model/Client Guard já implementados e
testados neste projeto — qualquer tool executada através dele correria risco de bypass classificado
HIGH (`OPENCLAW-SECURITY-REVIEW.md` §5). Nenhuma autonomia alterada; nenhum agente novo; nenhuma
mudança na cadeia AGENT→IDENTITY→NETWORK IDENTITY→POLICY→PERMISSION→TOOL→AUDIT já vigente.

## Atualização — Missão 033 (ISA Real Pilot / API Bootstrap)

Nenhuma autonomia elevada — os 6 agentes (ISA/ICRM/ICON/IPAD/IESC/IOPS) permanecem LOW/LOW,
read-only, herdado sem alteração. Zero-escrita de negócio garantida por 3 camadas independentes
(Tool Capability Model, Client Guard, API Rules do PocketBase), todas confirmadas nesta sessão —
ver `ISA-PILOT-SECURITY.md`. Procedimento de incidente e de teste de kill switch documentados e
prontos (`ISA-PILOT-OPERATIONS.md`), execução ao vivo pendente do ambiente real do responsável do
projeto.

## Atualização — Missão 034 (Entity Resolution Foundation + Pilot Environment Correction)

Nenhuma autonomia alterada — a nova etapa de resolução de entidade (`isaEntityResolution.js`)
chama os MESMOS agentes/tools de sempre (`ICRM.localizarLead`/`ICON.localizarContratos`),
pela MESMA cadeia `executarAcaoDeAgente`→Policy Layer→autorização de entidade, sem nenhum
bypass e sem nenhuma tool nova sendo introduzida — `localizarLead`/`localizarContratos`
já existiam e já eram governadas desde as Missões 015/019. Escopo de resolução
deliberadamente fechado a LEAD/CONTRATO — PACIENTE permanece excluído por desenho
(privacidade), ver `ENTITY-RESOLUTION-ICRM.md` §4. Ambiguidade nunca resolve
arbitrariamente (mesma disciplina de governança de tool selection, Missão 020, agora
também aplicada à resolução de entidade) — ver `ENTITY-RESOLUTION-SECURITY.md`.

## Atualização — Missão 037C (ISA Enterprise Capability Architecture)

Nenhuma autonomia alterada, nenhum agente novo, nenhuma mudança na cadeia AGENT→POLICY→PERMISSION→
TOOL→SERVICE→AUDIT já congelada (`GOVERNANCE-FREEZE.md`). Esta missão apenas formaliza, em
`ISA-AUTONOMY-MODEL.md`, a fórmula CAPABILITY+IDENTITY+ROLE/PROFILE+POLICY+PERMISSION+RISK+CONTEXT+
APPROVAL=PERMITTED ACTION pedida pelo Product Owner, mapeando cada termo a um mecanismo real e
confirmando um gap honesto (não teórico): a granularidade "mesma capability, política diferente por
perfil humano do solicitante" ainda não tem exemplo real implementado — depende de decisão de
negócio (quais perfis, quais regras) ainda não tomada, não de limitação arquitetural. Ver também
`ISA-RISK-MODEL.md` (critério objetivo de classificação de risco, extraído de
`AUTONOMY-GOVERNANCE.md` §1 sem alterá-lo).

## Atualização — Missão 038 (ISA Enterprise Operating System Expansion)

Nenhuma autonomia alterada, nenhum agente novo criado, nenhuma mudança na cadeia AGENT→POLICY→
PERMISSION→TOOL→SERVICE→AUDIT já congelada (`GOVERNANCE-FREEZE.md`). O gap de aprovação por perfil
identificado na Missão 037C (`ISA-AUTONOMY-MODEL.md`) é aprofundado em `ISA-APPROVAL-MODEL.md`:
`approvalLayer.js` (Missão 007) é a fundação de dados real (PENDENTE→APROVADO/REJEITADO/EXPIRADO,
fail-closed, sem execução automática), mas não valida o papel RBAC do aprovador nem dispara
notificação real — RT-002 (`ARCHITECTURAL-RISKS.md`, ALTO, P0) permanece a lacuna correta e não é
nem agravada nem resolvida por esta missão. `ISA-ENTERPRISE-AGENT-ROADMAP.md` reafirma que ISEC
(Segurança) já existe distribuído em `policyLayer.js`/`clientGuard.js`/`permissionModel.js` — não é
um "próximo agente" a ser criado, é infraestrutura de governança já congelada e nomeada.
