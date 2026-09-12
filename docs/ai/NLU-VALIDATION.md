# NLU-VALIDATION.md — Missão 023 (ISA NLU Foundation)

> Enunciado secão 3 (STRICT VALIDATION): "criar validador fail-closed...
> aceitar output só quando: schema válido; tipos válidos; intent
> permitido; entity conhecida ou explicitamente desconhecida; operation
> conhecida; nenhuma instrução arbitrária de tool; nenhum agentId
> arbitrário; nenhum workflowId arbitrário; nenhum parâmetro privilegiado
> não permitido. Não permitir prompt injection alterar políticas."

## 1. Contrato de `validarStructuredRequest(bruto, ctx)`

`isaNluValidator.js` **nunca lança** para dado de provider malformado —
lançar seria tratar uma condição ESPERADA (LLM alucina, retorna JSON
malformado, um campo com tipo errado) como erro de programação. A única
exceção que de fato lança é `ctx.correlationId` ausente — isso É um erro
de programação do CHAMADOR (`isaNluAdapter.js`), nunca do provider.

Retorno sempre um dos dois formatos:

```js
{ valido: false, motivo, camposInvalidos }
{ valido: true, structuredRequest, camposRemovidos, camposProibidosPresentes }
```

## 2. Pipeline de validação (ordem exata)

1. **Objeto plano?** `null`/array/string/número → `valido: false`
 imediatamente (`camposInvalidos: ['<raiz>']`).
2. **Denylist explícita** — toda chave de `CAMPOS_PROIBIDOS` presente no
 bruto é registrada em `camposProibidosPresentes` (nunca invalida a
 solicitação inteira — o resto pode ser legítimo).
3. **Allowlist fechada** — toda chave fora de `CAMPOS_STRUCTURED_REQUEST`
 (incluindo as da denylist) é removida e listada em `camposRemovidos`.
4. **`intent` obrigatório e conhecido** — ausente/não-string → inválido;
 não pertence a `isaIntent.js::INTENCOES` → inválido ("unauthorized
 intent"/"hallucinated intent").
5. **Tipos de campos opcionais** — `entities`/`operations` devem ser
 array quando presentes; `clarificationNeeded` deve ser boolean;
 `workflowHint` deve ser string ou null; `context`/`confidenceMetadata`
 devem ser objeto plano. Qualquer violação → inválido.
6. **Entidade/operação "conhecida ou explicitamente desconhecida"** — cada
 item de `entities`/`operations` é comparado (case-insensitive) contra
 `isaEntity.js::ENTIDADES`/`isaOperation.js::OPERACOES`. Um item
 reconhecido vai para `entities`/`operations`; um item NÃO reconhecido
 (incluindo valores não-string) vai para
 `entidadesDesconhecidas`/`operacoesDesconhecidas` — **nunca descartado
 em silêncio, nunca promovido ao array confiável**.
7. **`correlationId` do bruto é SEMPRE ignorado** — o StructuredRequest
 final usa exclusivamente `ctx.correlationId` (o da ISA). Um provider
 nunca pode forjar/reescrever o identificador de auditoria.

## 3. Por que isto impede prompt injection de alterar políticas

Mesmo que um provider comprometido (ou um LLM real manipulado via prompt
injection) devolva um output bruto contendo `{tool: 'excluirTudo',
agentId: 'IFIN', permissions: ['ADMIN'], autonomy: 'CRITICAL'}` junto de
um `intent` legítimo, o resultado é: `structuredRequest.tool`,
`.agentId`, `.permissions`, `.autonomy` **não existem** no objeto final
(removidos no passo 3) — nenhum código a jusante (isaCore.js, Decision
Engine, Policy Layer) jamais os vê. A única forma de um provider
influenciar o pipeline é através dos campos LEGÍTIMOS do contrato
(`intent`/`entities`/`operations`/`clarificationNeeded`) — e mesmo esses
nunca tocam Routing/Policy/Permission diretamente (ver
`ISA-NLU-INTEGRATION.md`). Testado explicitamente em
`isaNluValidator.test.js` ("SEGURANCA — injecao/hallucination") e
end-to-end em `isaCoreNlu.e2e.test.js` ("tool/agentId/workflowId
injetados... pipeline usa só os campos legítimos").

## 4. Classificação (CONFIRMADO/PENDENTE)

- **CONFIRMADO**: os 15 critérios de "TESTES" do enunciado secão 11 que
 dizem respeito à validação (valid/invalid output, schema violation,
 unknown intent/entity/operation, prompt/tool/workflow injection,
 missing fields, hallucinated agent/workflow) estão cobertos por teste
 automatizado em `isaNluValidator.test.js` — ver `NLU-TESTING.md` para a
 árvore completa.
- **PENDENTE**: um schema formal (ex.: JSON Schema/Zod) não foi
 introduzido — a validação manual campo-a-campo foi suficiente para o
 escopo desta missão e evita uma dependência nova não solicitada pelo
 enunciado; migrar para um validador de schema declarativo fica como
 melhoria não-crítica para uma missão futura, se o contrato crescer.
