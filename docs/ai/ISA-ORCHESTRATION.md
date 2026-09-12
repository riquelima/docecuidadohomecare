# ISA-ORCHESTRATION.md — Agent Invocation + Multi-Domain (Missão 011; seleção de tool refeita na Missão 020)

> Código: `apps/agent-runtime/src/isa/isaOrchestration.js`. Testes:
> (8, modo legado, inalterado),
> `isaOrchestrationIdentidade.test.js` (7, inalterado),
> `isaOrchestrationCapability.test.js` (13, NOVO — modo capability, Missão 020). Implementa o
> enunciado seções 7-8 (Missão 011) e a resolução de PD-49 (Missão 020, seção 3 do enunciado desta
> missão).

## 1. Fluxo obrigatório — reuso total, zero reimplementação

`ISA → POLICY → PERMISSION → AGENT → TOOL/WORKFLOW → RESULT → AUDIT` (enunciado seção 7) é
**exatamente** o mesmo fluxo já implementado e testado em
`agent-os-core/salutisAgentAdapter.js::executarAcaoDeAgente` desde a Missão 006. Este módulo não
reimplementa nada — só decide, para cada destino do roteamento, qual tool chamar, sempre através
dessa mesma função. Nenhum caminho de código aqui chama uma tool ou um Service diretamente.

## 2. Escolha de tool — dois modos, nunca hardcoded

Até a Missão 019, `escolherToolDeConsulta(agentId)` era o ÚNICO mecanismo: usa apenas o que já está
registrado no Tool Registry do próprio agente (`listarToolsDoAgente`) — prefere uma tool
`modo: 'read'` quando o metadado existe, senão a primeira disponível. Esta função **continua
existindo, inalterada** (ver `ISA-TOOL-SELECTION.md` §2 item 2 — `isaToolSelection.js`'s
`escolherToolLegado` é uma cópia byte-a-byte do seu corpo).

Desde a Missão 020, `invocarAgentes` decide qual dos dois modos usar por destino, olhando para
`opts.entidadesDetectadas`:

```js
const usaSelecaoPorCapability = Array.isArray(entidadesDetectadas);
```

- **Ausente** (`undefined`, o padrão para qualquer chamador que não passe o campo) → modo LEGADO,
 `escolherToolDeConsulta` — comportamento bit-a-bit idêntico ao anterior à Missão 020. Todo
 chamador pré-existente (testes de integração ICON/IPAD/ICRM anteriores, `isaOrchestration.test.js`,
 `isaOrchestrationIdentidade.test.js`) continua neste modo, sem nenhuma mudança.
- **Presente** (um array, mesmo vazio — sinal de que `isaCore.js` classificou de fato a mensagem) →
 modo CAPABILITY, `isaToolSelection.js::selecionarToolPorCapability` (`ISA-TOOL-SELECTION.md`).
 Único chamador real hoje: `isaCore.js` (ETAPA 3, sempre — ver `TOOL-ROUTING.md`).

Um agente registrado sem nenhuma tool produz `SEM_TOOL_DISPONIVEL` em AMBOS os modos (nunca uma
tentativa de chamada inventada).

## 3. Status de invocação

| Status | Significado | Desde |
|---|---|---|
| `OK` | Tool chamada com sucesso, `dados` é evidência real do resultado | Missão 011 |
| `AGENTE_NAO_IMPLEMENTADO` | Domínio roteado mas o agente é SPECIFICATION ONLY — nenhuma tentativa de chamada (enunciado: "não invente contratos") | Missão 011 |
| `SEM_TOOL_DISPONIVEL` | Agente registrado mas sem nenhuma tool no Tool Registry | Missão 011 |
| **`TOOL_NAO_IMPLEMENTADO`** | Intent/entidade reconhecidos, mas nenhuma tool do agente os atende — nunca a primeira tool disponível (só ocorre em modo CAPABILITY) | **Missão 020** |
| **`NEEDS_CLARIFICATION`** | Mais de uma tool plausível, nenhuma escolhida arbitrariamente — `candidatas` traz os nomes (só ocorre em modo CAPABILITY) | **Missão 020** |
| `ERRO` | Policy Layer negou (inativo, autonomia excedida), Tool Registry negou (tool inexistente), ou a tool falhou/expirou (timeout) | Missão 011 |

## 4. Multi-domínio — sequência, nunca paralelismo silencioso

Cada destino é invocado em sequência e é **independente** — a falha (ou, desde a Missão 020, a
ambiguidade/tool-não-implementada) de um nunca interrompe nem afeta o resultado dos demais (testado
explicitamente: `test/isaOrchestration.test.js` "a falha de um destino nunca interrompe os demais";
`isaOrchestrationCapability.test.js` para os cenários de ambiguidade multi-domínio). Um resultado
parcial é um resultado válido, nunca um erro fatal do pipeline inteiro. Ver `MULTIAGENT-ROUTING.md`
para o detalhe de como cada domínio de destino faz sua PRÓPRIA seleção de tool a partir da MESMA
classificação de entidade/operação da mensagem inteira.

## 5. Timeout, retry, idempotência

Herdados sem modificação de `executarAcaoDeAgente` — `opts.timeoutMs` é repassado por chamada;
retry e idempotência seguem os defaults daquele módulo. Inalterado pela Missão 020: a seleção de
tool acontece inteiramente ANTES desta etapa, em qualquer dos dois modos.

## 6. Governança — nada além de LOW; seleção de tool NUNCA concede autorização

Toda invocação desta fundação é classificada `nivelAcao: 'LOW'` por padrão (`isaCore.js`). A Policy
Layer (`autorizarExecucaoAutomatica`) é chamada DENTRO de `executarAcaoDeAgente` — ou seja, **depois**
que o nome da tool já foi determinado, em qualquer um dos dois modos. Isto garante, por construção
arquitetural (não por uma checagem adicional), que a Missão 020 nunca poderia ter introduzido um
bypass de Policy/Permission: a seleção de tool é um passo puramente sintático que produz um NOME de
string; ela não tem acesso, e nunca teve, ao mecanismo de autorização. Provado por teste dedicado
(`isaOrchestrationCapability.test.js`, describe "a seleção de tool NUNCA concede autorização" — kill
switch, `nivelAcao` acima da autonomia, timeout e erro de execução, todos com a tool corretamente
selecionada por capability).
