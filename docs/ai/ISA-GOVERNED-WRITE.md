# ISA Governed Write — Missão 041, Frente B (Primeira Escrita Governada)

> DESIGN + PLANO DE IMPLEMENTAÇÃO, aguardando aprovação explícita antes do código. Frente B está
> desbloqueada (o pré-requisito técnico do §4 de `ISA-WRITE-CAPABILITY-ROADMAP.md` — idempotência
> de escrita de domínio — está resolvido, ver `ISA-WRITE-IDEMPOTENCY.md`), mas a implementação real
> exige uma **mudança de RBAC** (expandir o escopo do ICRM de somente-leitura para incluir uma
> escrita) — categoria que o enunciado da Missão 041 (e as instruções gerais do projeto) exigem
> discovery + design + alternativas + recomendação, nunca implementação silenciosa. Este documento
> é essa entrega; a implementação real fica para depois da decisão do responsável do projeto.

## 1. Por que isto exige aprovação (nunca implementação automática)

`apps/agent-runtime/src/icrmScope.js` declara o ICRM **somente leitura** hoje —
`definirEscopo({ leads: ['read'],... })`, documentado explicitamente como Least Privilege desde a
Missão 019. Qualquer escrita real, mesmo em `observacoes` de um lead de teste, exige mudar essa
linha para `leads: ['read', 'update']`. Isto é uma mudança de RBAC/permissão real — a primeira
desde que a fundação da ISA existe — e se enquadra explicitamente na lista de itens do enunciado da
Missão 041 que "exige discovery + design + alternativas + recomendação, nunca implementação
silenciosa", e nas instruções gerais do projeto ("aguarde aprovação antes de alterações
estruturais"). Por isso este documento apresenta o desenho completo e aguarda uma decisão, em vez
de já entregar o código.

## 2. Candidato (reafirmado de `ISA-WRITE-CAPABILITY-ROADMAP.md`)

**Ação**: atualizar o campo `observacoes` do lead sintético `ISA-PILOT-TEST-001`
(`id: 9tny1f0fr7zc95b`, fixture do piloto, nunca um lead real). Risco **LOW** pelo teste objetivo de
`ISA-RISK-MODEL.md` §1 (reversível, sem impacto financeiro, sem impacto em terceiro, sem dado
sensível de paciente).

## 3. Cadeia completa (enunciado, mapeada a módulos REAIS já existentes)

```text
IDENTITY -> isaIdentity.js (identidade já resolvida, propagada pelo pipeline)
ROLE -> os 8 papéis reais de permissions.js (apps/web) — nenhum papel novo
CAPABILITY -> nova entrada 'ATUALIZAR_OBSERVACOES_LEAD' no Capability Catalog
 (isaCapabilityCatalog.js) — hoje só lista capabilities de leitura
ACTION -> nova tool ICRM: 'atualizarObservacoesLead' (icrmAgent.js/icrmTools.js)
POLICY -> policyLayer.js::autorizarExecucaoAutomatica (inalterado — já cobre
 qualquer tool via executarAcaoDeAgente)
PERMISSION -> permissionModel.js + escopo do ICRM (icrmScope.js) — PRECISA da
 mudança de escopo descrita no §1 (leads: ['read','update'])
PRECONDITION -> a própria tool: lead deve existir (reusa buscarPorId já existente);
 NOT_FOUND se não existir — nunca cria um lead novo
RISK -> LOW (fixo para esta capability específica — ver §5 sobre o limite
 disto para provar APPROVAL_REQUIRED)
APPROVAL? -> isaAutonomyProfileModel.js::resolverAutorizacaoEfetiva (Missão 039,
 hoje um modelo puro/não plugado) decidiria ALLOW/DENY/
 APPROVAL_REQUIRED por papel; se APPROVAL_REQUIRED, approvalLayer.js
 (Missão 007, real) já registra a solicitação
IDEMPOTENCY -> construirIdempotencyKeyEscrita (Missão 041, Frente A) gera a chave;
 passada como idempotencyKey para executarAcaoDeAgente (Missão 030,
 real) — zero código novo de idempotência necessário
EXECUTION -> executarAcaoDeAgente (inalterado)
AUDIT -> isaAudit.js — GAP confirmado pós-implementação, ver correção no final deste
 documento (§ "Correção pós-implementação", DECISIONS.md §110/D-357)
RESPONSE -> isaResultModel.js::construirMensagemNegocioConfirmacao (Missão 040)
 — precisaria de uma 3ª entrada de formato (lead com observacoes)
```

**Achado importante**: quase toda a cadeia já existe e não precisa de nenhum código novo — a
Missão 030 (idempotência), a Missão 007 (approval), a Missão 041 Frente A (chave de escrita) e a
Missão 040 (resposta rica) já cobrem 10 dos 13 elos. Os únicos elos genuinamente novos são
CAPABILITY (uma entrada de catálogo), ACTION (uma tool nova, mas seguindo o padrão exato de
`icrmTools.js`) e a mudança de PERMISSION/escopo do §1.

## 4. Rollback específico deste caso (não um mecanismo universal, enunciado seção 11)

`observacoes` é sobrescrito, não anexado — o rollback é **ler o valor anterior antes de escrever e
devolvê-lo como parte do resultado da tool** (nunca uma segunda escrita "corretiva" automática, que
duplicaria o risco). Se o chamador precisar desfazer, a mesma tool é chamada de novo com o valor
anterior como novo `observacoes` — uma ação humana explícita, nunca automática. Isto é suficiente
e proporcional PORQUE o campo é texto livre sem relação/efeito colateral em nenhuma outra collection
— um rollback genérico (ex.: um log de "escritas reversíveis" para qualquer capability futura) seria
over-engineering para este caso único e está fora de escopo desta frente.

## 5. Limite honesto do candidato para provar APPROVAL_REQUIRED

Por ser LOW risk (critério objetivo, não escolhido para "caber" na demonstração), esta capability
específica, com papéis reais, só produzirá **ALLOW** (papel com a capability no escopo e teto ≥ LOW
— ex.: comercial, coordenação) ou **DENY** (papel sem a capability no escopo — ex.: cuidador,
visualização) em uso real — nunca APPROVAL_REQUIRED, porque nenhum papel real tem teto de autonomia
abaixo de LOW. Forçar um risco mais alto só para exercitar APPROVAL_REQUIRED seria inventar um fato
sobre a ação (ela não passa a ter mais impacto financeiro/de terceiro só porque queremos testar um
caminho de código) — violaria a mesma disciplina de "nunca inventar fatos" já aplicada em
`ISA-RESPONSE-INTELLIGENCE.md`. O caminho ALLOW/DENY/APPROVAL_REQUIRED completo (o "mesmo capability,
usuários diferentes, decisões diferentes" do enunciado da Missão 039) já está provado — com risco
sintético, nunca contra registros reais — em `isaAutonomyProfileModel.test.js` (Missão 039) e
continua a fonte de verdade para essa prova; a Frente B prova a cadeia de EXECUÇÃO real de um ALLOW/
DENY, não reprova o modelo de autorização em si.

## 6. Alternativas consideradas

- **A — Implementar exatamente como acima** (nova tool, escopo expandido, capability nova,
 registrada mas NUNCA wired ao roteamento real de `isaCore.js`/`isaDecisionEngine.js` — só
 chamável explicitamente via `chamarTool('ICRM', 'atualizarObservacoesLead',...)`, o mesmo
 tratamento que `isaCapabilityCatalog.js` e `isaAutonomyProfileModel.js` já recebem). Prova a
 cadeia completa com testes reais (mocks de Service, nunca PocketBase real — ver §7), sem colocar
 a escrita ao alcance de uma conversa real do piloto ainda. **Recomendada.**
- **B — Implementar E já ligar ao roteamento real** (uma mensagem real do WhatsApp/piloto poderia
 disparar a escrita). Rejeitada nesta frente: a GATE PRODUCTION do próprio enunciado exige
 distinguir DEV/PILOT/STAGING/PRODUCTION explicitamente antes disso, e nenhuma decisão de produto
 sobre "a ISA pode escrever no piloto real" foi tomada — isto seria um aumento de autonomia real,
 a própria condição de parada da missão.
- **C — Não implementar nada ainda, manter só o design.** Rejeitada: desperdiça o trabalho já
 pronto (Frente A) e adia sem necessidade a validação real da cadeia, que é justamente o valor
 central desta frente segundo o próprio enunciado.

**Recomendação**: A.

## 7. Limite de verificação real (honestidade de evidência)

Confirmado em missões anteriores: o ambiente que executa esta missão (contêiner Linux na nuvem) NÃO
tem rota de rede até o PocketBase real do Windows (`127.0.0.1:8091` recusado). Qualquer teste da
Opção A será **TESTED** com mocks de `servicos.leads` (mesmo padrão de todos os testes de tool
existentes), nunca uma escrita de ponta a ponta contra o banco real — isso permaneceria **UNKNOWN**
até ser verificado pelo responsável do projeto no próprio terminal do Windows.

## 8. Decisão pendente

Aprovar a Opção A (implementação com escopo expandido apenas para `leads: update`, capability nova,
tool nova, nunca wired ao roteamento real) para a próxima etapa desta mesma missão, ou manter Frente
B como DESIGN apenas nesta missão e reavaliar depois.

## 9. Rastreabilidade

- Base: `ISA-WRITE-CAPABILITY-ROADMAP.md` (Missão 040), `ISA-WRITE-IDEMPOTENCY.md` (Missão 041,
 Frente A), `isaAutonomyProfileModel.js`/teste (Missão 039), `ISA-RISK-MODEL.md` (Missão 037C).
- Autorização: enunciado da Missão 041, Frente B ("gated on A") + regra de RBAC do próprio
 enunciado + instruções gerais do projeto ("aguarde aprovação antes de alterações estruturais").

## 10. Implementação — Missão 041, Frente B (aprovada e executada)

Aprovada a Opção A (§6) pelo responsável do projeto. Implementado exatamente como desenhado:

- `apps/agent-runtime/src/icrmScope.js` — `leads: ['read', 'update']` (única mudança de escopo).
- `apps/agent-runtime/src/icrmAgent.js` — nova tool `atualizarObservacoesLead` (8ª tool do ICRM);
 novo estado `ESTADOS_ICRM.LEAD_CONGELADO` (nunca confunde a regra de negócio EPIC-CRM-002 com
 erro técnico). Reusa `buscarEAutorizar`/`autorizarAcessoComercial` — nenhuma checagem de
 autorização duplicada. Reusa `leadService.js::atualizarLead` real — nenhuma escrita nova ao
 PocketBase. Retorna `observacoesAnterior` (rollback, §4) e `observacoesAtual` (o whitelist de
 leitura `resumirLead` nunca incluiu `observacoes` — exposto à parte, sem alterar esse whitelist).
- `apps/agent-runtime/src/icrmTools.js` — registrada **sem** `intent`/`entity`/`operation` (Tool
 Capability Model), `modo: 'write'`. Confirmado por leitura de código e por teste: sem essa
 omissão deliberada, uma mensagem real como "atualize a observação do lead X" já seria roteável
 de verdade (`isaIntent.js::INTENCOES.ALTERAR` já reconhece "atualizar" como palavra-chave) — a
 omissão é o que garante a inalcançabilidade pelo roteamento genérico de conversa.

### Achado de honestidade sobre a camada PERMISSION (correção ao §3 acima)

A mudança de escopo (`icrmScope.js`) só é **efetivamente enforçada** quando uma chamada passa pelo
cliente PocketBase envolvido por `protegerClienteIcrm` (`clientGuard.js`). Investigação de código
mostrou que `leadService.js` — como TODOS os Services reais hoje usados pelas 8 tools do ICRM —
importa seu **próprio** cliente PocketBase (`@/lib/pocketbaseClient`, o singleton do app), nunca o
cliente envolvido do agente. Isto **não é uma lacuna introduzida por esta frente** — é uma
característica pré-existente de toda a fundação ICRM/ICON/IPAD desde a Missão 019 (o próprio
`icrmIndex.js` já documenta isso: "os Services são chamados via import dinâmico direto"). A
declaração de escopo (`ICRM_ESCOPO`) permanece uma camada de defesa em profundidade testada — prova
que o código NUNCA tentaria uma escrita fora do escopo declarado — mas o enforcement real de "isto
não pode escrever em `X`" hoje é a API Rule do próprio PocketBase, exatamente como já era para as 7
tools de leitura anteriores. Nenhuma mudança foi feita para esta frente além de registrar o
`update` no escopo declarado (consistente com o padrão já estabelecido); esta é uma observação para
uma eventual Frente P (Security Hardening) — considerar rotear os Services do ICRM através do
cliente protegido — não um bloqueador desta entrega.

### Regressão (testes novos + ajustados)

- Novo: (5 testes — ALLOW real, DENY estrutural,
 idempotência com cache-hit, replay seguro com payload diferente, confirmação estrutural de
 inalcançabilidade pelo roteamento genérico).
- Estendido: `icrmAgent.test.js` (+8 testes unitários da tool nova), `icrmTools.test.js` (+1 teste
 via Tool Registry; 2 testes existentes atualizados de "7 tools, todas read" para "8 tools, só a
 nova é write").
- Ajustados (regressão pré-existente que testava explicitamente "ICRM nunca escreve" — correção
 necessária, nunca enfraquecimento: o "nunca" virou "nunca, exceto a única exceção aprovada"):
 `crossAgentAccessIsolation.test.js` (a asserção de update-sempre-bloqueado foi separada da de
 create/delete-sempre-bloqueado, com a exceção ICRM/leads explícita e comentada), `icrmFoundation.
 test.js` (mesmo racional, teste local).
- Regressão completa: `agent-os-core` 137/137 (inalterado — nada neste pacote foi tocado por esta
 frente); `agent-runtime` 114 arquivos / 1251 passed + 1 skip (de 113/1234+1 — +17, zero
 regressão real; os 2 testes "falhos" no meio do processo eram exatamente as regressões
 ESPERADAS e corrigidas, nunca removidas ou enfraquecidas).

### Verificação real (honestidade de evidência, §7 revisitado)

TESTED (mocks) nesta missão: toda a cadeia de autorização/idempotência/execução, incluindo a
regra EPIC-CRM-002 (frozen lead) e a inalcançabilidade estrutural pelo roteamento. UNKNOWN (não
verificável neste ambiente): uma escrita de ponta a ponta contra o PocketBase real do Windows —
seguindo a mesma limitação de rede já documentada em missões anteriores. Nenhum dado de piloto
real foi tocado; a fixture `ISA-PILOT-TEST-001` nunca foi de fato escrita nesta missão (todos os
testes usam Services fake, nunca o banco real).

## Correção pós-implementação (após Missão 041, Seção 30 — Data Governance)

> Esta seção corrige, sem apagar, a linha AUDIT da cadeia do §3 acima. Aquela linha foi escrita em
> tempo de DESENHO, antes da implementação real, e presumia que `isaAudit.js` cobriria qualquer
> invocação desta tool. A implementação real (ver §"Verificação real" acima e a auditoria de Data
> Governance da Missão 041, `DECISIONS.md` §110, D-357/D-358) mostrou que isso não se confirmou.

**O que é real hoje**: `atualizarObservacoesLead` foi implementada deliberadamente INALCANÇÁVEL
pelo roteamento conversacional genérico (`isaCore.js`) — só é chamável via `chamarTool`/
`executarAcaoDeAgente` direto (comentário explícito em `icrmAgent.js`). `registrarAuditoria`/
`isaAudit.js` só é invocado a partir de `isaCore.js`. `executarAcaoDeAgente`
(`apps/agent-os-core/src/salutisAgentAdapter.js`) não contém nenhuma chamada a `isaAudit.js` —
devolve apenas um envelope estruturado em memória (`correlationId`/`actorId`/`duracaoMs`), nunca
persistido como registro de auditoria de nível ISA. O único rastro real desta escrita é o efeito
colateral de domínio já existente em `leadService.js::atualizarLead` (fire-and-forget de um evento
em `timeline_events`) — um rastro de domínio, não uma auditoria de nível ISA.

**Status**: GAP real, não uma simples imprecisão textual — a capability está em produção (via
Services fake/simulação) sem um registro de auditoria de nível ISA para essa via de invocação
direta. Decisão de produto pendente: plugar `isaAudit.js` (ou equivalente) neste caminho, ou aceitar
o rastro de domínio (`timeline_events`) como suficiente para este caso específico (campo de texto
livre, risco LOW, sem dado sensível). Nenhum código alterado por esta correção — apenas a
terminologia deste documento, seguindo o mesmo padrão de rigor da correção da Frente B
(`DECISIONS.md` §103).

## Gate 5 — Missão 042 (Primeira Escrita Real): 404 e correção de enforcement de banco

> Esta seção é aditiva — nada acima foi apagado ou reescrito. Ela cobre o que aconteceu quando a
> Opção A (§10 acima) foi finalmente exercitada de ponta a ponta pela primeira vez, no ambiente
> real de desenvolvimento do responsável do projeto, via `npm run gate5:real-write`.

### O que a primeira tentativa real revelou

A tentativa real de `atualizarObservacoesLead` contra o PocketBase real do usuário falhou com
**HTTP 404** dentro de `leadService.js::atualizarLead` (linha do `pb.collection('leads').update(...)`),
mesmo com pré-checagens (health check, ICRM ativo, kill-switch, fixture encontrada) todas
passando. Diagnóstico por leitura de código/migrations (nenhuma escrita nova, nenhuma leitura nova
contra o banco real — conforme exigido) confirmou a causa: a "Achado de honestidade" acima já
apontava corretamente que o **enforcement real** de escopo é a API Rule do PocketBase, não a
declaração `icrmScope.js`. O que faltava documentar até este ponto é que essa API Rule nunca tinha
sido de fato estendida para update — a migration 248 (Missão 033, anterior à própria Missão 041)
estendeu deliberadamente só `listRule`/`viewRule`, com o comentário explícito da época "ICRM não
escreve nada". Ou seja: `icrmScope.js` foi expandido para `['read','update']` na Frente B, mas
nenhuma migration correspondente jamais acompanhou essa expansão no PocketBase real — um gap que
ficou invisível até a primeira escrita real ser tentada, porque todos os testes desta frente (§10,
"Regressão") usam Services fake, nunca o PocketBase real.

### Correção aplicada (aprovada explicitamente antes de qualquer implementação)

Nova migration `1787701800_252_agent_icrm_write_rule_leads_observacoes.js`, criada em
`apps/pocketbase/pb_migrations/` e espelhada em `apps/pocketbase-homolog/pb_migrations/`, seguindo
o mesmo padrão seguro/idempotente/reversível da 248: estende **somente** `leads.updateRule`,
preserva integralmente a regra existente (`(regra_atual) || (regra_do_agente)`), e adiciona defesa
de campo real via `@request.body.<campo>:isset` — o agente só pode gravar quando `observacoes` está
presente e nenhum outro campo real de `leads` está no corpo da requisição. `createRule`,
`deleteRule`, `listRule`, `viewRule` e qualquer outra collection permanecem intocadas. Detalhamento
completo (causa raiz, decisão de sintaxe, limitação honesta da lista de campos, os 8 cenários de
teste e a separação IMPLEMENTED/TESTED/APPLIED/REAL WRITE) está em `DECISIONS.md` §120 e
`MAPA.md` #270 — não duplicado aqui para evitar divergência entre documentos.

### Estado desta frente após a correção

A cadeia do §3 acima permanece válida com uma atualização: a camada PERMISSION agora tem
enforcement real tanto em código (`icrmScope.js`, desde a Frente B) quanto em banco (`leads.
updateRule`, migration 252, desde o Gate 5). O `Correção pós-implementação` sobre o GAP de
auditoria (`isaAudit.js`) permanece um GAP real e pendente de decisão — não foi afetado por esta
correção. O Gate 5 (primeira escrita real de fato bem-sucedida, com idempotência e rollback
provados contra o banco real) continua **pendente** até o responsável do projeto reiniciar o
PocketBase real (para aplicar a migration 252 via automigrate) e reexecutar
`npm run gate5:real-write`.

### Atualização (Missão 043) — `timeline_events.createRule` estendida para o ICRM

O primeiro rollback real do Gate 5 revelou que o registro complementar em `timeline_events`
(chamado por `leadService.js::atualizarLead`, fire-and-forget) falhava com HTTP 400 para o ICRM —
`timeline_events.createRule` (migration 176) nunca havia sido estendida para o agente, decisão
deliberada e documentada desde a migration 248 ("ICRM não escreve nada"), diferente do padrão já
real para IOPS/IESC (migrations 221/225). Aprovada e implementada a migration
`1787701900_253_agent_icrm_write_rule_timeline_events.js` (mesmo padrão seguro/idempotente/
reversível), que soma `@request.auth.is_agente_icrm = true` ao `createRule` via OR — nenhuma outra
regra da collection foi tocada, nenhuma regra humana alterada. Testado em sandbox descartável (5
cenários + idempotência, ver `DECISIONS.md` §122); ainda não aplicado ao PocketBase real do
usuário. Nota registrada (não corrigida nesta migration): `icrmScope.js` continua declarando
`timeline_events: ['read']` — o espelho de código fica temporariamente desatualizado em relação ao
banco nesta collection, sem efeito prático hoje (Services usam o cliente PocketBase direto, não o
cliente protegido por esse escopo), mas é uma inconsistência documental para uma missão futura
resolver.

### Atualização (Missão 046A/046B) — Session Reset real do CLI (`/nova`) e Rich Business Response no `CONFIRMADO`

> Esta seção é aditiva — nada acima foi apagado ou reescrito. Ela cobre dois bugs encontrados na
> primeira operação real do CLI do piloto (`isaRealPilotCli.mjs`) sobre uma escrita governada já
> confirmada e bem-sucedida (lead ISA-PILOT-TEST-001), não uma falha do próprio mecanismo de
> governança em si (aprovação, RBAC, idempotência e auditoria continuaram corretos).

Diagnóstico 046A (somente leitura): (A) `/nova` só limpava `sessionId` local no CLI, nunca chamava
o servidor — a mensagem seguinte reaproveitava a sessão anterior (mesma chave `channel+actorId`,
`turn` continuado) em vez de iniciar uma sessão realmente nova; (B) a resposta de sucesso exibida
ao operador (`channelResponse.js::resumoLegivel`, ramo `CONFIRMADO`) nunca usava a
`mensagemNegocio` já produzida por `isaResultModel.js` (Missão 040, ver
`ISA-RESPONSE-INTELLIGENCE.md`) — sempre mostrava o texto técnico genérico `"1 acao(oes)
confirmada(s)"` em vez de, por exemplo, "Atualizei a observação do lead ISA-PILOT-TEST-001 com
sucesso."

Correção 046B: `/nova` agora chama `POST /api/isa/message` com `{action:'reset', sessionId,
identity}` — usa o endpoint de reset e `isaSession.js::resetarSessao` já existentes, nenhum dos
dois alterado — antes de limpar o estado local; qualquer falha do reset (HTTP, timeout de 20s,
rede) é não-bloqueante, apenas avisada, nunca trava o CLI. `resumoLegivel/CONFIRMADO` agora
prioriza `primeiraMensagemNegocio`, mesmo padrão já usado pelos outros 5 tipos de resposta. Nuance
real (confirmada por teste, não assumida): a mensagem imediatamente após o reset chega com
`novaSessao: false` — `resetarSessao` já cria a sessão nova de forma síncrona dentro do próprio
reset — a prova de que funcionou é `turn === 1` e `sessionId` novo, igual ao devolvido pelo próprio
reset. Evidência completa (testes, arquivos, regressão) em `DECISIONS.md` §123 e `MAPA.md` §273 —
não duplicada aqui para evitar divergência entre documentos. Nenhuma alteração em `isaSession.js`,
na política de reutilização por `channel+actorId`, ou em qualquer canal WhatsApp/API/futuro.
