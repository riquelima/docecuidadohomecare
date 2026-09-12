# Governança Consolidada do Agent OS

> Síntese que aponta para (não substitui) `AUTONOMY-GOVERNANCE.md`, `AUTONOMY-MATRIX.md` e
> `AGENT-SECURITY-GOVERNANCE.md`, e descreve como o **Policy Layer** e o **Permission Model**
> tornam essa governança executável em código, não apenas documental. Ver também
> [`context/GOVERNANCE/README.md`](context/GOVERNANCE/README.md) (versão resumida para herança de
> agente).

## 1. De documento a código

Autonomia e permissão poderiam ser apenas regras **documentadas e aplicadas por disciplina de
código** (um worker que simplesmente nunca chama nada fora do escopo, por construção manual), mais
as API Rules do banco. Isso funciona, mas não escala para múltiplos agentes escritos por
pessoas/momentos diferentes. Duas dessas garantias são, por isso, **componentes verificáveis e
reutilizáveis**:

- **Policy Layer** (`agent-os-core/src/policyLayer.js`) — ponto único de decisão "esta execução pode
 acontecer agora?". `autorizarExecucaoAutomatica({agentId, acao, nivelAcao})` nega
 estruturalmente (`PolicyDenyError`) se: o agente não está registrado; o agente está inativo (kill
 switch); ou `nivelAcao` excede a `autonomiaAtual` do agente no Agent Registry. A autorização inclui
 `correlationId`/`actorId` gerados na borda, prontos para o envelope de auditoria
 (`AUTONOMY-GOVERNANCE.md` §5).
- **Permission Model + Client Guard** (`permissionModel.js` + `clientGuard.js`) — espelho de
 enforcement no lado do código para a matriz `agente × collection → ações`. **Não substitui** as
 API Rules do PocketBase (fonte de verdade real de acesso) — um escopo aqui mais permissivo do que
 a API Rule real nunca concede acesso de fato (a API Rule ainda barra); um escopo aqui mais
 restritivo barra **antes** da chamada de rede, que é o ganho real.

## 2. Os 4 níveis de autonomia

LOW / MEDIUM / HIGH / CRITICAL — definição completa em `AUTONOMY-GOVERNANCE.md` §1. O Policy Layer
aplica em código o teto declarado no Agent Registry; não redefine nenhum nível.

## 3. Pré-requisitos de infraestrutura antes de qualquer autonomia acima de LOW

Bloqueadores em aberto: TD-001 (WorkflowEngine sem idempotência nativa), TD-002 (histórico do
WorkflowEngine só em memória), gap de execução backend fora do navegador (parcialmente endereçado
por `apps/agent-runtime`, mas só para o caso IOPS), 9º papel RBAC dedicado a agente
(`agente_sistema` — **ainda não criado**; o IOPS usa hoje uma conta técnica dedicada, mas não um
papel RBAC formal de 9ª categoria — ver `IOPS-IMPLEMENTATION.md` §"Conta técnica").

## 4. Least privilege — aplicado, não apenas declarado

Cada agente declara um `escopo` (`definirEscopo({collection: ['read',...]})`) e todo acesso a dado passa pelo `clientGuard.js` antes de tocar a rede. Caso real: `iopsScope.js` espelha exatamente as API Rules das migrations 219-221 — leitura em 8 collections operacionais, escrita apenas nas 3 collections de auditoria/fila do piloto (`agent_fila_analise` read/update, `agent_decisoes_cobertura` create, `timeline_events` create).

## 5. Human-in-the-loop

`approvalLayer.js` é a fundação — ver `HUMAN-IN-THE-LOOP.md` para o detalhe completo. O Policy Layer
garante a metade estrutural (ação acima de LOW é sempre negada, nunca executada por omissão); toda
negação classificada HIGH/CRITICAL também gera uma solicitação de aprovação auditável
(`solicitarAprovacao`), sem nunca conceder a execução. A tela real de aprovação e a promoção do
registro para uma collection persistida continuam trabalho futuro, condicionado a um agente real ser
elevado a MEDIUM/HIGH.

## 6. Auditoria e reversibilidade

Regra (`AUTONOMY-GOVERNANCE.md` §5): toda ação MEDIUM+ gera `timeline_events` com envelope canônico
completo; toda ação HIGH/CRITICAL precisa de rollback explícito. O `correlationId` é gerado
centralizadamente na borda de autorização, pelo Policy Layer, e é o mesmo que o Agent Runtime do
IOPS usa — ver `DECISIONS.md`.

## 7. LGPD

**PENDENTE**, fora do escopo técnico (`AUTONOMY-GOVERNANCE.md` §6).

## 8. Versionamento e rollback do próprio Agent OS

Mudança na definição de um agente (registro, escopo, nível de autonomia) é sempre **CRITICAL** para
o Agent OS em si — sempre uma mudança de código revisada (PR), nunca uma chamada em runtime que eleve
autonomia. O `agent-os-core` não expõe nenhuma função pública que aumente `autonomiaAtual` de um
agente já registrado — a única forma de mudar isso é editar o `descriptor` no código-fonte do
bootstrap do agente e fazer novo deploy. Essa é a garantia estrutural de que autonomia operacional
não aumenta sem autorização explícita prevista pela arquitetura.

## 9. Observabilidade

Reaproveita `apps/agent-runtime/src/metrics.js` — nenhuma métrica paralela. Uma negação do Policy
Layer ou do Client Guard é uma exceção lançada (`PolicyDenyError`/`PermissaoNegadaError`),
capturável pelo mesmo tratamento de erro que já existe no runtime.

## 10. Achado de governança (D-023): least privilege precisa ser exercitado pelo enforcement real

`iopsScope.js` concedia apenas `agent_decisoes_cobertura: ['create']`, mas a checagem de
idempotência (D-011) dentro de `iopsAgent.js::processarItemFila` também chama `.getFirstListItem`
(uma ação de **leitura**) na mesma collection. Consequência: uma execução end-to-end do IOPS através
do `clientGuard.js` real teria a checagem de idempotência barrada por `PermissaoNegadaError` em toda
execução — um **auto-bloqueio silencioso**, não uma falha de segurança (o efeito seria "nada é
processado", não "algo indevido é processado"), mas ainda assim uma divergência real entre o escopo
declarado em código e a API Rule real do banco (migration 220: `listRule`/`viewRule`/`createRule` já
incluíam leitura). Registrado como decisão D-023 (`DECISIONS.md`) — não como bug silenciosamente
corrigido, porque a lição é de processo: **least privilege só é verificável de verdade quando o
caminho é exercitado através do mecanismo de enforcement real, não apenas contra a lógica de negócio
isolada dele.**

## 11. Governança do Salutis Agent Adapter

O adapter (`salutisAgentAdapter.js`) não introduz nenhum novo mecanismo de
autorização — ele **compõe** os já existentes, na mesma ordem que qualquer chamador direto já
seguiria: Policy Layer primeiro (`autorizarExecucaoAutomatica`, nunca pulável), Tool Registry depois
(`chamarTool`, fail-closed). Propriedades de governança específicas do adapter:

- **Reautorização a cada tentativa de retry** — uma desativação do agente (kill switch) entre a 1ª e
 a 2ª tentativa é respeitada imediatamente; o adapter nunca reusa uma autorização obtida antes do
 retry.
- **Erros de autorização nunca são re-tentados** — `PolicyDenyError`/`PermissaoNegadaError` encerram
 a chamada na primeira tentativa, sempre, independente de `maxTentativas` configurado. Isto impede
 que um chamador externo "insista" contra uma negação de autonomia.
- **A idempotência do adapter é adicional, não substituta** — o cache em memória
 (`agentId::tool::idempotencyKey`) protege contra o próprio retry desta camada duplicar uma
 execução; a idempotência de domínio (lookup em banco, D-011) continua a única garantia real contra
 duplicidade de efeito no Salutis Core.
- **Nenhum caminho do adapter aumenta autonomia** — `executarAcaoDeAgente` não expõe nenhum parâmetro
 que altere `autonomiaAtual`; a checagem de `nivelAcao` contra o Agent Registry é sempre a mesma do
 Policy Layer, sem bypass.

## 12. RBAC formal, Tool Registry aplicado, HITL fundacional

- **`agente_sistema` formalizado** (`AGENT-RBAC.md`) — nome explícito e consultável para o que já era
 implicitamente o "9º papel"; **não altera o mecanismo real de enforcement**
 (continua sendo o booleano `is_agente_iops`/`is_agente_iesc` por API Rule, nunca o
 `papel_rbac`/`agent_id`, que são metadado).
- **IOPS e IESC operam via Tool Registry** (`TOOL-GOVERNANCE.md`) — a cadeia
 `AGENT→POLICY→PERMISSION→TOOL→SERVICE/ENGINE→RESULT→AUDIT` tem aí um segundo ponto de aplicação
 real, além do Salutis Agent Adapter, sem que `iopsAgent.js`/`iescAgent.js` precisem ser alterados —
 a ligação é inteiramente de bootstrap, habilitada pelo desenho de injeção de dependência.
- Nenhuma das três camadas de negação (Permission Model, Tool Registry, Policy Layer) pode ser contornada isoladamente — cada uma nega por padrão, de forma independente das demais.
- **Achado D-028**: mismatch síncrono/assíncrono entre
 `chamarTool()` (sempre `async`) e as chamadas sem `await` a `ce.calcularRanking`/`ce.explicar`
 dentro de `iopsAgent.js::avaliarTurno()` — invisível enquanto `ce` era o Engine real direto
 (síncrono), exposto assim que `ce` se tornou o wrapper do Tool Registry. Corrigido com um `await`
 mínimo, seguro por construção (`await` sobre valor não-Promise resolve imediatamente). Mesma classe
 de achado que D-023: um caminho de integração nunca antes exercitado de ponta a ponta escondia uma
 divergência real.
- **IOPS e IESC permanecem `autonomiaAtual = autonomiaMaxima = LOW`** — nenhuma chamada a
 `registrarAgente` com nível acima de LOW existe no código.

## 13. Validação de Segurança

| Item | Verificação | Resultado |
|---|---|---|
| **Least privilege** | Leitura de `iopsScope.js`/`iescScope.js` + tools registradas por `agentId` (chave `${agentId}::${nome}`, isolada por agente) | Tools isoladas por agente, nenhuma tool compartilhada entre `IOPS::*` e `IESC::*` na prática (cada um registra sua própria cópia) |
| **Secrets** | Leitura de `pocketbaseClientOverride.js::criarClienteAgente` — credenciais vêm exclusivamente de variáveis de ambiente (`AGENT_IOPS_TECH_*`/`AGENT_IESC_TECH_*`), nenhuma credencial hardcoded; o trigger `agent-trigger-iesc.pb.js` não lê nem grava credencial alguma | Sem exposição |
| **Policy bypass** | Ver §12 | Nenhum caminho de bypass encontrado; 3 camadas de negação independentes |
| **Acesso cruzado de domínio** | `iopsScope.js`/`iescScope.js` fechados por agente; o campo `agent_id` em `agentes_tecnicos` é metadado, não usado por nenhuma API Rule para conceder acesso amplo (`AGENT-RBAC.md` §3) | Nenhuma permissão ampla concedida "por conveniência" |
| **Kill switch** | Dois níveis documentados: `agentes_tecnicos.ativo` (nível de agente) e `AGENT_IESC_TRIGGER_ENABLED` (nível de infraestrutura) — independentes por desenho (`AGENT-IDENTITY.md` §4) | Ambos os níveis efetivos; nenhum caminho de código ignora `isAtivo()` |
| **LGPD** | A fila `agent_gatilho_iesc` guarda apenas `paciente_id`/`data_alvo` — mesmo nível de exposição de dado já existente em `agent_fila_analise` | PD-07 (parecer LGPD formal) permanece pendente |
| **Auditoria** | `decisao_id`/`analise_id` presentes em `timeline_events`; `approvalLayer` mantém histórico completo (mesmo negado) de toda solicitação HIGH/CRITICAL | Rastreabilidade completa |

**Nenhum achado de segurança além do D-028** (que é um bug funcional, não uma falha de
segurança — o efeito do bug era resultado incorreto/`undefined`, nunca acesso indevido a dado).

## 14. Generalização de Identity/Execution

- **Fábrica de fundação** (`agentFoundationFactory.js`) elimina a duplicação estrutural entre
 `iopsFoundation.js`/`iescFoundation.js`/`iconFoundation.js` (idênticos exceto por 6-7 valores),
 sem alterar nenhum comportamento observável. Ver `AGENT-IDENTITY-FOUNDATION.md`.
- **Três noções de identidade nomeadas formalmente**: AGENT IDENTITY (correta,
 generalizada), DOMAIN AUTHORIZATION (correta, deliberadamente não generalizável), NETWORK
 IDENTITY — ver `AGENT-SCOPES.md`.
- **Propagação automática de identidade ISA→agente** (`AGENT-ID-PROPAGATION.md`) resolve PD-40 de forma aditiva — `toolRegistry.js` tem o metadado opcional `recebeIdentidade` (default `false`, zero efeito em tools que não o declaram); `isaOrchestration.js`/`isaCore.js` preenchem `identidade` automaticamente SOMENTE quando o chamador não a informou explicitamente.
- **Catálogo de contas técnicas** (`agentCredentials.js`) é puramente descritivo (nomes de
 variável, nunca valor) — não é um mecanismo de enforcement, não substitui `agentes_tecnicos`
 nem o carregamento real de ambiente (`env.js`/`criarClienteAgente`, que continuam sendo os únicos
 pontos que de fato leem `process.env` para autenticar).
- **Segredos**: nenhuma credencial de conta técnica de agente
 (`AGENT_*_TECH_*`) tem valor literal em nenhum arquivo versionado — apenas
 referências a NOME de variável. Um incidente de credencial DIFERENTE (senha administrativa do
 PocketBase, `S-001`) já estava parcialmente remediado. Fato separado de recomendação em
 `AGENT-CREDENTIALS.md` §4/§5.
- **`agentExecutionContext.js`** (`AsyncLocalStorage`) é a primitiva de contexto de execução que a
 identidade de rede consome — ver §15.

## 15. Network Identity

- **Network Identity está conectada** — `networkIdentityClient.js` (dispatcher genérico) +
 `networkIdentityRegistry.js` (registro por agente) ligam `agent-os-core::agentExecutionContext.js`
 ao ponto real onde `@/lib/pocketbaseClient` é resolvido (`aliasLoader.mjs`). Ver
 `NETWORK-IDENTITY.md`.
- O problema de identidade de rede compartilhada afetava o IESC (via
 `escalaEngine/resolver.js`) tanto quanto o ICON, que era o caso registrado por PD-39 — os dois
 estão cobertos, junto com o IOPS (que registra seu próprio cliente, sem mudança de comportamento).
- **IOPS Shadow continua sem side effects**: o fallback do dispatcher para "sem contexto de execução"
 usa exatamente o cliente singleton de sempre, e o próprio IOPS roda dentro do seu próprio contexto
 — resolvendo para o MESMO objeto `pb`, sem diferença observável de rede.
- **IWA usa `criarFundacaoAgente`** (fecha PD-43) — a fábrica é estendida com escopo/parent opcionais
 para acomodar a única diferença estrutural real do IWA, sem tocar IOPS/IESC/ICON. Ver
 `IWA-SPECIFICATION.md`.
- **Defesa em profundidade**: AGENT IDENTITY + NETWORK IDENTITY + DOMAIN
 AUTHORIZATION + POLICY + PERMISSION + TOOL — qualquer inconsistência (identidade de rede ausente,
 inválida, ou de outro agente) resulta em DENY (`NetworkIdentityError`), nunca em fallback
 silencioso para o cliente de outro agente.
- **Nenhum cofre de segredos externo** — avaliado e não justificado: nenhum benefício comprovado,
 nenhum secret hardcoded encontrado. PD-44 permanece como avaliação futura.

## 16. Regra permanente: nenhum agente eleva a própria autonomia

> **Nenhum agente eleva a própria autonomia.** Toda mudança de `autonomiaAtual` é uma decisão
> registrada em `DECISIONS.md`, nunca um efeito colateral de execução de agente. Policy Layer e
> Permission Model continuam sendo os únicos pontos que determinam se uma execução é permitida.

Todos os 7 agentes implementados (ISA, ICRM, IPAD, ICON, IESC, IOPS, IWA) estão em
`autonomiaAtual`/`autonomiaMaxima` **LOW/LOW**. Ver `ARCHITECTURE-BASELINE-V1.md` §11 para o quadro
completo de governança.

## 17. Hardening de riscos P0 (RT-002, RT-017, RT-021, P-027-1)

- **Handoff humano tem alerta real** (RT-002) — o módulo `iwaHandoffAlert.js` (dispatcher de
 webhook HTTP genérico, `fetchImpl` sempre injetável, mesmo padrão de `whatsappProvider.js`)
 notifica um humano quando um handoff é aberto, fechando a lacuna em que o HITL só era visível a
 quem consultasse o registro ativamente. **O alerta nunca vira aprovação automática** —
 `registrarResultadoAlerta` só atualiza `alertaStatus`, nunca `estadoConversa`/`agenteResponsavel`;
 a decisão de resolver um handoff continua exclusivamente humana. Ver
 `HUMAN-HANDOFF-OPERATIONS.md`.
- **P-027-1 corrigido** — ICON/IESC/IOPS gravam `parent: 'ISA'` no Agent Registry, mesma
 paridade que ICRM/IPAD/IWA. Ver `AGENT-REGISTRY.md`.
- **ICONT formalizado como especificação** (RT-017) — nenhum código, nenhuma autonomia, nenhum
 registro em `agent-os-core`. Ver `ICONT-SPECIFICATION.md`.
- **NLU adversarial** (RT-021) — o NLU não altera roteamento, argumentos de tool, nem contorna a
 allowlist de operações/denylist de campos privilegiados. Ver `NLU-SECURITY.md`.
- O mecanismo de alerta de handoff é puramente informativo (não decide, não aprova, não eleva nenhum
 nível de ação); ICONT não tem nenhuma autonomia porque não tem nenhuma implementação.

## 18. Operational State Foundation

- **Estado operacional tem fundação persistente opt-in** (RT-001) — audit trail, idempotência,
 ciclo de vida de workflow (execução + steps), rate limit, handoff e approval podem, quando
 configurados, sobreviver a restart/crash/deploy e ser compartilhados entre instâncias. O
 comportamento em memória de todo módulo existente permanece o **default inalterado** — nenhuma
 mudança observável sem configuração explícita de um dos hooks
 (`definirSinkPersistente`/`definirIdempotencyStore`/`definirStoreExecucaoPersistente`/
 `definirMirrorPersistente`/`config.rateLimiter`).
- A persistência de `approval` é puramente informativa (nunca autoriza nada por si só —
 `policyLayer.js` continua o único ponto de decisão); a persistência de `handoff` preserva a
 garantia de que um alerta nunca vira aprovação automática. Nenhum banco paralelo ao PocketBase: as
 7 collections vivem na mesma instância, isoladas por least-privilege via a conta técnica
 `agente:isa`.
- **Segurança**: o isolamento cross-agent das 7 collections foi provado empiricamente contra um
 PocketBase real (acesso por ID negado — HTTP 404 — para qualquer conta técnica que não seja
 `agente:isa`). Ver `OPERATIONAL-STATE-SECURITY.md`.

## 19. Observability + Distributed Trace

- `traceQuery.js` é 100% leitura e nunca autoriza, altera, executa tool ou altera
 workflow/autonomia — princípio central citado verbatim em `OBSERVABILITY-ARCHITECTURE.md` §1.
- `policyLayer.js::autorizarExecucaoAutomatica` (a única função de decisão de autonomia do sistema)
 aceita um parâmetro opcional `correlationId`, usado só para o VALOR retornado, nunca para a DECISÃO
 de autorizar — a lógica de decisão de autonomia em si (LOW/LOW, `NIVEIS_AUTONOMIA`) é independente
 dele. Ver `TRACE-PROPAGATION.md`.

## 20. Runtime externo (OpenClaw): avaliado e rejeitado

O uso de um harness externo de execução para a ISA foi avaliado e **rejeitado**. Motivo central de
governança: o modelo de confiança desse harness ("plugins remain trusted code, not sandboxed",
conforme a documentação oficial dele) é estruturalmente incompatível com o Policy
Layer/Permission Model/Client Guard deste projeto — qualquer tool executada através dele correria
risco de bypass classificado HIGH. Runtime oficial continua sendo `apps/agent-runtime`. A cadeia
AGENT→IDENTITY→NETWORK IDENTITY→POLICY→PERMISSION→TOOL→AUDIT não muda.

## 21. Piloto real da ISA

Os 6 agentes do piloto (ISA/ICRM/ICON/IPAD/IESC/IOPS) operam LOW/LOW, read-only. A zero-escrita de
negócio é garantida por 3 camadas independentes: Tool Capability Model, Client Guard e API Rules do
PocketBase. Ver `ISA-REAL-PILOT.md` para o escopo e o procedimento de operação do piloto.

## 22. Resolução de entidade

A etapa de resolução de entidade (`isaEntityResolution.js`) chama os MESMOS agentes/tools de sempre
(`ICRM.localizarLead`/`ICON.localizarContratos`), pela MESMA cadeia
`executarAcaoDeAgente`→Policy Layer→autorização de entidade, sem nenhum bypass e sem nenhuma tool
nova — `localizarLead`/`localizarContratos` já eram governadas. O escopo de resolução é
deliberadamente fechado a LEAD/CONTRATO — PACIENTE permanece excluído por desenho (privacidade), ver
`ENTITY-RESOLUTION-ICRM.md` §4. Ambiguidade nunca resolve arbitrariamente — mesma disciplina de
governança da seleção de tool, ver `ENTITY-RESOLUTION-SECURITY.md`.

## 23. Capability, risco e aprovação

`ISA-AUTONOMY-MODEL.md` formaliza a fórmula
CAPABILITY+IDENTITY+ROLE/PROFILE+POLICY+PERMISSION+RISK+CONTEXT+APPROVAL=PERMITTED ACTION, mapeando
cada termo a um mecanismo real, e registra um gap honesto: a granularidade "mesma capability,
política diferente por perfil humano do solicitante" ainda não tem exemplo real implementado —
depende de decisão de negócio (quais perfis, quais regras) ainda não tomada, não de limitação
arquitetural. `ISA-RISK-MODEL.md` traz o critério objetivo de classificação de risco, extraído de
`AUTONOMY-GOVERNANCE.md` §1 sem alterá-lo.

`ISA-APPROVAL-MODEL.md` aprofunda o gap de aprovação por perfil: `approvalLayer.js` é a fundação de
dados real (PENDENTE→APROVADO/REJEITADO/EXPIRADO, fail-closed, sem execução automática), mas não
valida o papel RBAC do aprovador nem dispara notificação real — RT-002 (ALTO, P0) é a lacuna
correspondente. ISEC (Segurança) já existe distribuído em
`policyLayer.js`/`clientGuard.js`/`permissionModel.js` — não é um "próximo agente" a ser criado, é
infraestrutura de governança já congelada e nomeada.
