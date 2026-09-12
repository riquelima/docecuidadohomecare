# AGENT-ID-PROPAGATION.md — Propagação de Identidade ISA → Agente (Missão 016)

> Enunciado, seção 5 (IDENTITY PROPAGATION). Resolve PD-40 (Missão 015): "a ISA resolve identidade
> na ETAPA 2 (`isaIdentity.js`) mas nunca a repassava para o agente de domínio invocado — quem
> chamava `processarSolicitacao` precisava duplicar manualmente essa identidade dentro de
> `opts.argsPorAgente`".

## 1. O problema (achado da Missão 015, D-084/PD-40)

Antes desta missão, `isaCore.js::processarSolicitacao` computava `identidade` na ETAPA 2 e a
devolvia no envelope de resposta (`resultado.identidade`), mas **nunca a passava para
`isaOrchestration.invocarAgentes`** — apenas `opts.argsPorAgente` (fornecido manualmente pelo
chamador) chegava à tool de domínio. Isso significava que, mesmo a ISA já tendo resolvido QUEM está
perguntando, o desenvolvedor que chama a ISA precisava saber, de antemão, que o ICON precisa de
`identidade` dentro do seu primeiro argumento — uma duplicação manual do que a própria ISA já sabia.

## 2. A solução — aditiva, opt-in por tool

Três mudanças, todas aditivas (nenhuma quebra comportamento existente):

1. **`toolRegistry.js`** — `registrarTool(agentId, nome, executar, { modo, descricao,
 recebeIdentidade = false })`. Novo metadado OPCIONAL, default `false`. Nenhuma chamada existente
 de `registrarTool` (IOPS/IESC, via `engineTools.js`) passa este campo — para elas, o valor é
 `false`, exatamente como se o campo não existisse. Nova função `obterTool(agentId, nome)` expõe
 o registro completo (incluindo o metadado) para quem precisar decidir com base nele.
2. **`iconTools.js`** — as 5 tools do ICON agora declaram `recebeIdentidade: true`, porque TODAS já
 aceitavam `{ identidade,... }` como primeiro argumento desde a Missão 015 (`iconAgent.js`) — a
 ÚNICA mudança é o metadado; nenhuma função de `iconAgent.js` mudou.
3. **`isaOrchestration.js::invocarAgentes`** — novo parâmetro opcional `opts.identidade`. Para cada
 destino, se a tool escolhida (`obterTool`) tem `recebeIdentidade: true` e `opts.identidade` foi
 informado, a identidade é injetada automaticamente no primeiro argumento — **mas apenas quando o
 chamador não já incluiu uma `identidade` explícita** nesse primeiro argumento. Um valor explícito
 SEMPRE vence, nunca é sobrescrito.
4. **`isaCore.js`** — `identidade` (já computada na ETAPA 2) agora é passada como
 `opts.identidade` na chamada a `invocarAgentes`. Esta é a única linha nova desta função.

## 3. Regra de precedência (a parte que importa para não quebrar nada)

```
args = argsPorAgente[agentId] (se fornecido, senão [])
se tool.recebeIdentidade E opts.identidade presente:
 se args vazio → args = [{ identidade }]
 se args[0] é objeto simples E args[0].identidade === undefined
 → args = [{ identidade,...args[0] },...resto]
 caso contrário (identidade já presente, ou args[0] não é objeto)
 → args inalterado
```

Isso garante: (a) uma tool sem `recebeIdentidade` NUNCA recebe nada novo — comportamento
bit-a-bit idêntico ao anterior a esta missão (IOPS/IESC intocados, verificado por teste); (b) um
chamador que já passa `identidade` manualmente (todo o código/testes da Missão 015) continua
funcionando exatamente igual — a identidade explícita nunca é substituída; (c) um chamador que NÃO
passa `identidade` manualmente (o caso que motivou esta missão) agora recebe automaticamente a
identidade que a ISA já resolveu.

## 4. Prova — antes e depois, mesmo resultado

`test/iconIsaIdentityPropagation.e2e.test.js` (novo) demonstra que chamar `processarSolicitacao`
informando `identity` no ENVELOPE, mas **sem** incluir `identidade` em `argsPorAgente.ICON`
(apenas `contratoId`, o único dado que a ISA não tem como derivar sozinha nesta fundação), produz
exatamente o mesmo resultado de autorização (`PROPRIO`/`INTERNO`/`ACESSO_NEGADO`, conforme o caso)
que os testes da Missão 015 já produziam passando `identidade` manualmente. O último teste do
arquivo confirma explicitamente a retrocompatibilidade: passar `identidade` explícita continua
funcionando, mesmo sem `identity` no envelope.

## 5. O que esta missão NÃO propaga

Apenas `identidade` é propagada automaticamente. Qualquer outro dado que uma tool de domínio precise
(ex.: `contratoId`, que a ISA não tem como derivar do texto da mensagem nesta fundação — isso seria
INTENT/entity extraction, fora do escopo de qualquer missão até agora) continua exigindo
`argsPorAgente` explícito. Isso é intencional — a ISA propaga o que ela mesma já resolveu com
certeza (identidade, ETAPA 2), nunca infere dado de domínio que não possui.
