# Domain Onboarding Model — Missão 047

> Processo padronizado e reutilizável para incorporar qualquer novo domínio de negócio (ou nova
> capability dentro de um domínio já existente) à fundação ISA/IRMA. Não é um documento teórico:
> cada um dos 14 passos abaixo é extraído do que já foi comprovadamente exercitado em produção real
> ou em teste real por um domínio existente — nunca um padrão inventado sem precedente. Onde um
> passo não tem precedente real ainda, isso é dito explicitamente, não preenchido por suposição.
>
> Princípio central (reafirmado do enunciado da Missão 047): nenhum passo abaixo cria um mecanismo
> novo de policy/permission/entity resolution/idempotency/audit/approval/session/response
> intelligence — todos os 14 passos **reusam** a mesma fundação já implementada. "Onboarding de
> domínio" significa configurar/declarar contra essa fundação, nunca duplicá-la.

## Como usar este documento

Para cada novo domínio (ex.: IFIN, IRH, IDOC) ou nova capability dentro de um domínio existente
(ex.: uma 2ª escrita do ICRM), percorrer os 14 passos em ordem. Um domínio só é considerado "pronto
para roteamento conversacional real" depois que os 14 passos tiverem, cada um, uma resposta
concreta e evidenciada (nunca "N/A" por omissão — se um passo genuinely não se aplica, isso deve
ser justificado, ex.: "IDEMPOTENCY: não se aplica, capability é somente leitura").

### 1. ENTITY MODEL

Que entidade(s) de negócio real este domínio manipula, e como a ISA resolve uma referência em
linguagem natural para o ID real dessa entidade? Precedente real: `isaEntityResolution.js`
(genérico, reusado por todos os domínios) + a decisão específica de cada domínio sobre **qual**
identificador é seguro expor em linguagem natural (ICRM/ICON usam IDs de negócio já não-sensíveis;
IPAD **não tem** identificador humano-legível seguro hoje — Opção B deriva de outra entidade já
resolvida, Opção A, criar `pacientes.codigo`, está desenhada e aprovada em design mas não
implementada). Nunca inventar uma busca por nome/CPF/telefone livre — isso é enumeration/PII leak.

### 2. CAPABILITY MODEL

Listar cada capability como uma linha da Capability Matrix (`MISSAO-047-RELATORIO-FINAL.md` §
Capability Map): domínio, nome, CRUD, risco, agente responsável. Precedente real: toda capability
hoje existente nasceu como `modo:'read'` primeiro; a única exceção de escrita (`icrmTools.js::
atualizarObservacoesLead`) só foi proposta depois de o domínio já ter uma base de leitura madura e
testada (7 tools read antes da 1ª write). Nunca propor uma capability de escrita como o primeiro
passo de um domínio novo.

### 3. TOOL MODEL

Cada capability vira uma tool no Tool Registry (`toolRegistry.js`), com `modo` (`read`/`write`),
`intent`/`entity` (Tool Capability Model, Missão 045, necessário para roteamento por linguagem
natural) e `nivelAcao` explícito. Precedente real: `icrmTools.js` é o único arquivo do repositório
com uma tool `write` completa — usar sua estrutura literal como template (comentário de
`nivelAcao`, extração de parâmetro via `isaWriteParameterExtraction.js`).

### 4. WORKFLOW MODEL

Se a capability depende de outro agente (cross-domain), declarar no `isaWorkflowRegistry.js`
(catálogo `missionId → steps`), nunca como lógica hardcoded fora do motor — a única exceção
histórica (`isaPatientScaleFlow.js`) foi criada **antes** do motor genérico existir e já foi
formalmente comparada linha-a-linha ao workflow genérico equivalente para provar paridade (Missão
041); não repetir esse padrão de hardcode para domínios novos, ele existe apenas por razão
histórica. Precedente real: `ICRM_CONTRATO_VIA_PROPOSTA` e `PATIENT_SCALE_COVERAGE_CHAIN`, os 2
únicos workflows hoje registrados.

### 5. POLICY

Nenhum código novo — o Policy Layer (`policyLayer.js`, agent-os-core) já é genérico e independente
de domínio. O passo real aqui é garantir que o novo agente/capability está registrado corretamente
na cadeia `AGENT → POLICY → PERMISSION → TOOL`, nunca criar um caminho de decisão alternativo.

### 6. PERMISSION

Criar `<agente>Scope.js` (padrão de todos os 6 agentes de domínio hoje existentes) declarando
exatamente as collections e operações permitidas — nunca mais amplo que o necessário para as
capabilities do passo 2. Regra dura, confirmada por achado real de honestidade em mais de uma
missão: **o escopo de código é defesa em profundidade, o enforcement real de escrita é a API Rule
do PocketBase** — qualquer capability de escrita precisa de uma migration RBAC correspondente
(mesmo padrão idempotente/reversível das migrations 221/225/248/252/253), nunca presumir que o
escopo de código sozinho impede a escrita se o Service usa o cliente PocketBase direto.

### 7. RISK

Classificar cada capability em LOW/MEDIUM/HIGH/CRITICAL via `ISA-RISK-MODEL.md` — nunca assumir
LOW só porque é leitura (precedente real de alerta: IRH é candidato a MEDIUM mesmo em leitura, por
tratar dado pessoal sensível de funcionário) e nunca assumir que uma escrita pequena é
automaticamente LOW sem checar o roadmap correspondente (`ISA-RISK-MODEL.md` já classifica
pagamento/assinatura/delete como CRITICAL por definição, independente do tamanho do payload).

### 8. AUTONOMY

Todo agente novo nasce em `autonomiaAtual = autonomiaMaxima = LOW` — sem exceção, confirmado por
código real em todos os 7 agentes implementados hoje. Elevar autonomia não é um passo deste
onboarding — é uma decisão de produto futura e separada, com seu próprio gate.

### 9. IDEMPOTENCY

Toda capability de escrita usa `domainWriteIdempotency.js::construirIdempotencyKeyEscrita` (a
mesma função para qualquer domínio, nunca uma chave própria por agente) — este mecanismo só existe
desde a Missão 041 (Frente A) e foi identificado, antes disso, como o gap bloqueador nº1 para
qualquer escrita real (`ISA-MASTER-ROADMAP.md`, Missão 040). Capability somente leitura: não se
aplica, declarar explicitamente.

### 10. AUDIT

Duas camadas obrigatórias, nunca uma só: (a) `isaAudit.js` para a via conversacional (rastro de
nível ISA); (b) o `Service` real do domínio grava seu próprio rastro de negócio em `timeline_events`
quando aplicável. **Gap real conhecido e ainda não fechado nesta missão**: a via de invocação
DIRETA de uma tool de escrita (fora do roteamento conversacional) hoje não passa por `isaAudit.js`
— um novo domínio de escrita herda esse mesmo gap até ele ser corrigido de forma centralizada (ver
bloco de decisões do relatório da Missão 047).

### 11. RESPONSE

Toda capability de sucesso (`BUSINESS_OUTCOME.SUCCESS`) deveria idealmente ter uma entrada na
tabela fechada de `isaResultModel.js::construirMensagemNegocioConfirmacao` — tabela fechada por
formato conhecido, nunca por heurística de domínio (mesma disciplina usada para proposta/contrato).
Formato desconhecido → resposta cai no fallback genérico automaticamente (zero regressão, mas
também zero "resposta rica" até alguém cadastrar o formato).

### 12. TESTS

Seguir a matriz reutilizável descrita em `MISSAO-047-RELATORIO-FINAL.md` § Test Factory: por
capability (SUCCESS/DENY/NOT_FOUND/AMBIGUOUS/MISSING/DUPLICATE/RETRY/CONCURRENT/FORBIDDEN
FIELD/TECHNICAL ERROR), por agente (ISOLATION/AUTHORIZATION/IDENTITY/SCOPE), por workflow
(SUCCESS/PARTIAL/FAILURE/RECOVERY). Nenhuma tool de escrita deve ser considerada pronta sem, no
mínimo, o precedente já estabelecido pelo ICRM: teste de Service real (não fake), teste e2e
conversacional, teste de não-vazamento de campo interno na resposta.

### 13. CHANNEL

Nenhuma regra de negócio nova por canal — CLI/API/WhatsApp/Telegram/Web só diferem em
`authentication`/`identity`/`transport`/`formatting`/`authorization` (`channelResponse.js`,
`channelContract.js` já são genéricos). Um domínio novo nunca precisa de código específico de canal
além do que os adaptadores já genéricos exigem.

### 14. OBSERVABILITY

`correlationId` propagado automaticamente desde a borda (nenhuma ação do domínio); custo de LLM só
existe se o domínio introduzir uma nova chamada de NLU (hoje a única fonte de custo real é a
classificação de intenção, comum a todos). Nenhum domínio deve implementar seu próprio sistema de
trace — sempre `traceQuery.js`.

## Rastreabilidade

Extraído por auditoria real (Missão 047) do padrão já seguido, sem uniformidade central antes
desta missão, pelas Missões 004-046 para os agentes IOPS/IESC/ICRM/IPAD/ICON/IWA. Ver
`MISSAO-047-RELATORIO-FINAL.md` para a Capability Matrix completa e o Agent Map que fundamentam
cada passo acima.
