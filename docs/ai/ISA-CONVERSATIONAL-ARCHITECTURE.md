# ISA-CONVERSATIONAL-ARCHITECTURE.md — Missão 025 (ISA Conversational Runtime + Session Real)

## 1. Objetivo e arquitetura de ponta a ponta

Transformar a ISA numa interface conversacional real, multi-turno,
preservando a separação entre CONVERSATION CONTEXT e SALUTIS
TRANSACTIONAL STATE. A ISA permanece LOW/READ-ONLY.

```
MESSAGE -> CHANNEL -> SESSION -> NLU -> STRUCTURED REQUEST -> VALIDATOR
 -> ISA -> DECISION ENGINE -> TOOL/WORKFLOW -> RESULT -> RESPONSE
 -> SESSION UPDATE -> AUDIT
```

Implementado inteiramente numa camada NOVA
(`apps/agent-runtime/src/isa/channel/isaConversationalApi.js`) que fica
ACIMA de `isaCore.js` (pipeline NLU→ISA→Decision Engine→Tool/Workflow,
Missões 011/020/022/023/024) e ACIMA das peças de canal da Missão 012
(`channelContract.js`/`channelResponse.js`/`channelAudit.js`/
`criarRateLimiter`) — nenhuma delas foi alterada.

## 2. Decisão arquitetural central: `isaCore.js` permanece byte-a-byte
 inalterado nesta missão

Verificado (não assumido): nenhuma linha de `isaCore.js` foi tocada.
Toda a lógica de SESSION/CONTEXT desta missão usa apenas capacidades
JÁ EXPOSTAS por `processarSolicitacao` desde as Missões 020/022
(`opts.argsPorAgente`, `opts.entradaWorkflow`, `opts.usarDecisionEngine`,
`opts.usarNlu`) — o pré-preenchimento de contexto de sessão só DECIDE
valores para essas mesmas opções, nunca abre um caminho de código novo
dentro da ISA. Isto reduz drasticamente o risco de regressão sobre um
pipeline já testado por 4 missões anteriores — confirmado pela suíte
completa (ver `CONVERSATIONAL-TESTING.md` §4, zero regressão).

## 3. A tensão com `ISA-SPECIFICATION-V2.md` §7 / TD-002, e sua resolução

`ISA-SPECIFICATION-V2.md` §7 proíbe a ISA de ter memória persistente
própria até que TD-002 (histórico de execução do WorkflowEngine, hoje só
em memória de processo) seja resolvido. O enunciado desta missão exige
explicitamente o oposto: "nunca usar apenas memória do processo como
fonte única de verdade para sessão real" (secão 1).

**Resolução**: a preocupação real de TD-002 é idempotência/duplicação de
AÇÕES DE ESCRITA do WorkflowEngine após reinício de processo — irrelevante
para uma sessão de conversa estritamente READ-ONLY, onde toda referência
reusada é SEMPRE reautorizada do zero pela tool de domínio real (nunca
um atalho de autorização). Há precedente já aceito no código
(`agent_fila_analise`/`agent_analises_escala`, Missões 004/007) para
collections de bookkeeping de agente distintas do histórico de execução
que TD-002 endereça. Detalhe completo em `SESSION-MODEL.md` §5 e
`DECISIONS.md` D-151.

Esta é uma SUPERSESSÃO explícita e documentada de
`ISA-SPECIFICATION-V2.md` §7 para o caso específico de sessão
conversacional READ-ONLY — não uma violação silenciosa. `ISA-SPECIFICATION-V2.md`
§7 continua valendo integralmente para qualquer memória de EXECUÇÃO/
ESCRITA futura (TD-002 continua PENDENTE, sem alteração).

## 4. Reuso de funções puras, nunca uma segunda fonte de verdade

O adaptador chama `normalizarIngress`/`classificarEntidades`/`rotear`
(todas puras, já exportadas por `isaIngress.js`/`isaEntity.js`/
`isaRouting.js`) uma SEGUNDA vez, exclusivamente para pré-computar
`entidadesDetectadas`/`destinosAgentIds` e DECIDIR o pré-preenchimento de
contexto. `isaCore.js` recalcula os mesmos valores internamente,
independentemente, como a ÚNICA fonte de verdade real para
roteamento/execução — o reuso é seguro porque as funções são
determinísticas e sem efeito colateral, nunca uma competição de fontes
de verdade.

## 5. PENDÊNCIA descoberta nesta missão: `isaResponse.js`/
 `channelResponse.js` misturam sucesso de transporte com sucesso de
 negócio

Descoberto via inspeção direta (`node -e`) do código real, congelado,
pré-existente desde as Missões 011/012/022 — nunca "corrigido" aqui
(alterar esses arquivos exigiria aprovação prévia, per a instrução geral
do projeto, e está fora do escopo desta missão):

1. **Transporte vs. negócio**: `status`/`tipo` no nível de canal
 (`CONFIRMADO`/`erro`/etc.) é decidido SOMENTE por `resultado.ok`
 (a tool foi CHAMADA com sucesso), nunca por `dados.ok` (o RESULTADO de
 negócio da tool). Uma tool que nega acesso por `CRITERIO_AUSENTE`/
 `ACESSO_NEGADO` ainda aparece como `status: 'confirmado'` no canal.
 Isto NUNCA compromete segurança (nenhum dado vaza, nenhuma ação
 indevida ocorre) — é uma imprecisão de MENSAGEM ao usuário final.
2. **WORKFLOW nunca aparece em `actions`/`response.mensagem`**:
 `channelResponse.js::consolidarRespostaCanal` (Missão 012, anterior ao
 Workflow Engine da Missão 022) só espelha `resposta.confirmados` — que
 é SEMPRE `[]` no caminho WORKFLOW, mesmo quando `resultadoWorkflow.status
 === 'COMPLETED'` com todos os steps OK. Um WORKFLOW bem-sucedido via
 canal aparece como `"0 acao(oes) confirmada(s)"`. Confirmado com o
 Cenário B desta missão: o encadeamento IPAD→IESC→IOPS realmente
 completa (verificado por instrumentação direta), mas o corpo HTTP não
 reflete isso — só `status: 'confirmado'` (correto) sem detalhe.

Ambos nunca antes exercitados ponta-a-ponta pelo canal, porque nenhuma
missão anterior invocava um caminho WORKFLOW/de-negócio através de
`consolidarRespostaCanal` num teste real. Registrado como PD-56/PD-57
(ver `DECISIONS.md`) — candidato natural para uma missão futura que
estenda `channelResponse.js` a espelhar `resultadoWorkflow`/`dados.ok`,
mas essa alteração toca um arquivo congelado de outra missão e portanto
exige aprovação explícita antes de ser feita.

## 6. Autonomia

Nenhuma alteração de autonomia. A ISA continua LOW/READ-ONLY — nenhuma
ação de escrita foi criada, nenhum tool-calling direto pelo LLM, nenhum
agente novo, nenhum ICRM adicional, nenhuma integração de WhatsApp em
produção. `BPS-005` não foi tocado.

## 7. Índice dos demais documentos desta missão

`SESSION-MODEL.md` · `MULTI-TURN-CONTEXT.md` · `SESSION-SECURITY.md` ·
`SESSION-PRIVACY.md` · `ISA-API.md` · `CONVERSATIONAL-TESTING.md` ·
`CONVERSATIONAL-OBSERVABILITY.md` · `ISA-NLU-PRODUCTION.md` §7
(atualizado) · `DECISIONS.md` §71-72 · `MAPA.md` ("Como ler a Missão
025").
