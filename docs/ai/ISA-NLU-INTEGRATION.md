# ISA-NLU-INTEGRATION.md — Missão 023 (ISA NLU Foundation)

> Enunciado secão 5 (ISA INTEGRATION): "adicionar camada NATURAL LANGUAGE
> → NLU → STRUCTURED REQUEST → validação → ISA existente. Preservar
> totalmente: Tool Routing; Workflow Decision Engine; Policy; Permission;
> Identity; Audit. Não criar caminho paralelo."

## 1. Onde a integração acontece (`isaCore.js`)

Nova sub-etapa **3.5**, entre INTENT (ETAPA 3) e CONTEXT (ETAPA 4):

```
ETAPA 3: INTENT/ENTITY/OPERATION (lexical, SEMPRE roda, valor default seguro)
ETAPA 3.5 (NOVA, opt-in): NLU — só roda se opts.usarNlu === true
 → interpretarMensagem(...) [isaNluAdapter.js]
 → OK && !clarificationNeeded → substitui intencao/entidadesDetectadas/operacoesDetectadas
 → OK && clarificationNeeded → curto-circuito, retorna INFORMACAO_FALTANTE
 → INDISPONIVEL/FALHA/INVALIDO → fallback lexical (nenhuma ação)
ETAPA 4: CONTEXT (inalterada)
ETAPA 5: ROUTING (inalterada — lê envelope.message diretamente, nunca o resultado do NLU)
ETAPA 5.5: DECISION (Missão 022, inalterada — lê intencao/entidadesDetectadas/operacoesDetectadas,
 agora possivelmente vindos do NLU)
ETAPA 6/7: AGENT INVOCATION ou WORKFLOW EXECUTION (inalteradas)
ETAPA 8: RESPONSE + AUDIT (isaAudit.js ganha nluEstado/nluMotivo, aditivos)
```

## 2. `opts.usarNlu` / `opts.nluTimeoutMs`

Mesmo padrão de ativação opt-in já estabelecido por
`opts.usarDecisionEngine` (Missão 022): default ausente/`false` preserva
o comportamento IDÊNTICO ao pipeline das Missões 011-022. Quando ativo:

```js
resultadoNlu = await interpretarMensagem({
 mensagem: envelope.message,
 contexto: { identidade, canal: envelope.channel }, // enunciado secão 8
 correlationId: autorizacaoIsa.correlationId,
 timeoutMs: opts.nluTimeoutMs,
});
```

`contexto` é deliberadamente mínimo — apenas o necessário desta ÚNICA
solicitação (identidade já resolvida, canal). Nenhum histórico de
conversa, nenhum estado transacional (enunciado secão 8: "não implementar
memória conversacional persistente nesta missão... não armazenar estado
transacional em memória do LLM").

## 3. O que muda no envelope de retorno (aditivo)

| Campo | Quando presente | Valor sem `usarNlu` |
|---|---|---|
| `nlu` | Sempre que `opts.usarNlu === true` | `null` |
| `structuredRequest` | Quando `nlu.estado === 'OK'` | `null` |
| `auditoria.nluEstado` | Sempre que `opts.usarNlu === true` | `null` |
| `auditoria.nluMotivo` | Quando o estado do NLU tem motivo (`INDISPONIVEL`/`FALHA`/`INVALIDO`) | `null` |

Nenhum campo pré-existente do envelope de retorno mudou de forma/tipo —
apenas adições, seguindo o mesmo padrão já usado pelos campos de
`decisao`/`candidatosDecisao`/... da Missão 022.

## 4. Preservação total (verificação, não apenas alegação)

| Camada | Como foi preservada |
|---|---|
| Tool Routing (`isaRouting.js`) | Byte-a-byte inalterado — nunca lê `intencao`/`entidadesDetectadas`/`operacoesDetectadas`, então o NLU não pode influenciá-lo por construção. |
| Workflow Decision Engine (`isaDecisionEngine.js`/`isaWorkflowSelection.js`) | Byte-a-byte inalterado — continua recebendo `intent`/`entidadesDetectadas`/`operacoesDetectadas` pelos MESMOS parâmetros de sempre; não sabe se a origem foi lexical ou NLU. |
| Policy / Permission (`agent-os-core`) | Byte-a-byte inalterado — toda invocação real continua passando por `executarAcaoDeAgente` (IDENTITY → NETWORK IDENTITY → POLICY → PERMISSION → TOOL → AUDIT). |
| Identity (`isaIdentity.js`) | Byte-a-byte inalterado — resolvida ANTES do NLU (ETAPA 2) e repassada como contexto de leitura, nunca alterada pelo NLU. |
| Audit (`isaAudit.js`) | Estendido apenas de forma aditiva (2 campos opcionais, default `null`) — os 4 testes pré-existentes de `isaAudit.test.js` passam sem alteração. |

## 5. Nenhum caminho paralelo

Não existe nenhum segundo `processarSolicitacao`, nenhuma segunda função
de roteamento/decisão para "quando o NLU está ativo". O MESMO
`processarSolicitacao(...)` de sempre é chamado; o NLU apenas preenche,
opcionalmente, as MESMAS três variáveis que os classificadores lexicais
já preenchiam. Verificado por `isaCoreNlu.e2e.test.js` ("roteamento
permanece idêntico com ou sem NLU, mesmo quando o NLU 'inventa'
entidades diferentes").
