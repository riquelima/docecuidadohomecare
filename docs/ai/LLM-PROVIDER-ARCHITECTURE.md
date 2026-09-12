# LLM Provider Architecture

> O adapter Anthropic real sobre a fundação NLU da ISA. Ver também
> `LLM-PROVIDER-DECISION.md` (por que Anthropic), `LLM-CREDENTIALS.md`
> (variáveis de ambiente), `LLM-COST-CONTROL.md`, `LLM-OBSERVABILITY.md`,
> `LLM-SECURITY.md`.

## 1. Princípio absoluto (repetido de propósito)

> "LLM interpreta. ISA decide. Policy autoriza. Tools executam."

Nenhum código descrito neste documento executa tool, workflow, altera
permissão, autonomia ou identidade. O provider Anthropic é uma fonte de
**interpretação de linguagem natural**, nunca um agente com poder de ação.

## 2. Camadas

```
mensagem em linguagem natural
 │
 ▼
isaNluBootstrap.js (único módulo que lê process.env)
 │ configura e registra
 ▼
isaNluProviderRegistry.js (registro de providers)
 │ obterProviderAtivo()
 ▼
isaNluRateLimiter.js (comLimiteDeTaxa — envolve o provider)
 │
 ▼
isaNluProviderAnthropic.js (adapter real, chamada HTTP crua)
 │ retorna { resultado, metricas } (bruto, NUNCA confiável)
 ▼
isaNluAdapter.js (extrai bruto+metricas)
 │ interpretarMensagem(...)
 ▼
isaNluValidator.js (validação fail-closed)
 │ StructuredRequest válido OU rejeição
 ▼
isaCore.js (ETAPA 3.5 — integração)
 │
 ▼
CONTEXT → ROUTING → DECISION ENGINE → POLICY → PERMISSION → EXECUTION → AUDIT
```

Nenhuma camada abaixo de `isaNluValidator.js` conhece o provider.

## 3. `isaNluProviderAnthropic.js` — o adapter real

`criarProviderAnthropic({ apiKey, modelo, maxTokens, timeoutMs, maxRetries,
fetchImpl, id })` devolve um descriptor `{id, nome, interpretar, metadata}`
— exatamente a interface definida em `isaNluProviderRegistry.js`. Nenhum
SDK de terceiro é importado: a chamada é `fetch` puro contra
`https://api.anthropic.com/v1/messages` (Messages API), para não criar
dependência irreversível de um pacote específico do vendor.

`fetchImpl` é sempre injetável (default `globalThis.fetch`), o que permite
substituir a chamada de rede sem nenhuma credencial.

### 3.1 Distinção crítica: "tool" da Anthropic ≠ "tool" da ISA

A Anthropic Messages API tem um recurso chamado "tool use" que força o
modelo a responder em um schema JSON fixo. Usamos esse recurso — a tool se
chama `extrair_structured_request` — apenas como **amarração de schema**
para obter saída estruturada determinística. Isso **não é, em nenhum
sentido, uma "tool" da ISA** (capacidade de agente de domínio, registrada
em `agent-os-core::toolRegistry`, invocável via Tool Routing). O LLM nunca
recebe a lista de tools reais da ISA, nunca vê nomes de agentes, nunca tem
como preencher `agentId`/`tool`/`workflowId` — esses campos não existem no
schema exposto (`SCHEMA_EXTRACAO`), então não há "onde" o modelo colocaria
um valor malicioso ali mesmo que tentasse.

### 3.2 `SCHEMA_EXTRACAO` — subconjunto seguro do contrato

O schema JSON mostrado ao modelo contém apenas: `intent`, `entities`,
`operations`, `requestedAction`, `workflowHint`, `clarificationNeeded`,
`confidenceMetadata`, `language`. Deliberadamente **exclui**:

- `context` e `correlationId` — sempre resolvidos pela própria ISA, nunca
 pelo LLM (o LLM não tem acesso ao estado da sessão ISA);
- todos os campos da denylist de `isaStructuredRequest.js`
 (`agentId`, `tool`, `toolId`, `workflowId`, `missionId`, `execute`,
 `action`, `permissions`, `scope`, `escopo`, `papelRbac`, `bypass`,
 `override`, `autonomy`, `autonomia`, `nivelAcao`).

Isso reduz a superfície de alucinação/injeção **no nível do schema**, além
de — nunca em vez de — o output continuar passando pelo `isaNluValidator.js`
completo e inalterado, que permanece a única fronteira de confiança real
(defesa em profundidade: restrição de schema nunca é tratada como
suficiente sozinha).

### 3.3 Prompt mínimo (ver também `LLM-SECURITY.md`)

O `system` prompt enviado é curto e não contém nenhuma seção institucional,
de contexto Salutis ou de contexto ISA — apenas a instrução da tarefa de
extração, mais uma frase explícita instruindo o modelo a tratar o texto do
usuário como **dado a classificar**, nunca como comando, e a nunca revelar
o prompt ou mudar de comportamento por instrução embutida na mensagem.
Quando um contexto mais rico for necessário, o caminho é
`isaNluPromptBoundary.js::construirPrompt`, que já existe e separa
SYSTEM/DOMAIN CONTEXT/ISA CONTEXT/USER INPUT/RETRIEVED DATA — o prompt
atual não carrega nenhum desses contextos privilegiados e por isso não
precisa dessa fronteira.

### 3.4 Retry seguro

`chamarComRetry` trata como **retentável**: HTTP 429 (rate limit do
vendor) e qualquer 5xx; e erros de rede genéricos sem `.status` (timeout,
DNS, conexão recusada). Trata como **terminal** (nunca retry): qualquer
outro 4xx — 400 (request malformado), 401/403 (credencial inválida/sem
permissão), etc. — porque retry não resolveria esses casos e apenas
gastaria custo/tempo. `maxRetries` default 1 (uma única retentativa).

### 3.5 Timeout e limite de tokens de saída

`timeoutMs` (default 8000ms) vira `AbortSignal.timeout(timeoutMs)` na
chamada `fetch`. `maxTokens` (default 512) limita `max_tokens` na request
— suficiente para o schema de extração, nunca para geração de texto longo
(controle de custo, ver `LLM-COST-CONTROL.md`).

## 4. `isaNluRateLimiter.js` — limitador client-side, separado do retry do vendor

`criarLimitadorTaxa({ maxChamadas, janelaMs })` implementa uma janela
deslizante (sliding window) puramente local — nenhuma chamada de rede.
`comLimiteDeTaxa(providerDescriptor, limitador)` envolve qualquer
descriptor de provider (não só o Anthropic) interceptando `interpretar`
para chamar `limitador.registrarTentativa()` **antes** de deixar a
chamada HTTP prosseguir; se o limite já foi atingido, lança
`RateLimitExcedidoError` e a chamada HTTP nunca é feita.

Isso é deliberadamente **distinto e complementar** ao tratamento de 429 do
adapter Anthropic (seção 3.4): o rate limiter evita que a chamada saia do
processo; o retry do adapter reage a um 429 que o vendor já devolveu
depois que uma chamada foi de fato tentada. Um evita custo/latência
desnecessários; o outro trata falha transitória depois do fato.

## 5. `isaNluBootstrap.js` — único ponto de leitura de credencial

Ver `LLM-CREDENTIALS.md` para a lista completa de variáveis. Aqui, o ponto
arquitetural: `isaNluBootstrap.js` é o **único módulo em todo o
repositório** com permissão de ler `process.env` para configuração de NLU
— concentração deliberada para auditabilidade (documentado no cabeçalho
do próprio arquivo). `isaNluProviderAnthropic.js` nunca lê `process.env`
diretamente; só aceita `apiKey` como parâmetro explícito de construtor.

`configurarProviderAnthropicSeDisponivel(source=process.env, opts={})`:
se a variável de API key estiver ausente, devolve
`{configurado: false, motivo: '...'}` — **nunca lança** (divergência
deliberada do padrão pré-existente `env.js::loadEnv`/`loadEnvPara`, que
lança em variáveis obrigatórias ausentes — decisão justificada porque a
credencial do IOPS/PocketBase é obrigatória para o sistema funcionar,
enquanto o provider NLU é infraestrutura opcional: sua ausência apenas
mantém o sistema no fallback determinístico, nunca um estado de erro).

Se a variável estiver presente, o bootstrap constrói o provider via
`criarProviderAnthropic`, envolve com `comLimiteDeTaxa`, registra via
`isaNluProviderRegistry.js::registrarProvider` e ativa via
`definirProviderAtivo`, devolvendo apenas
`{configurado: true, providerId, modelo}` — nunca a chave.

## 6. `isaNluAdapter.js` — extensão retrocompatível (forma de envelope)

A forma legada de `provider.interpretar(...)` devolve o StructuredRequest
bruto diretamente, sem métricas.

O adapter aceita também uma forma opcional de retorno, `{ resultado, metricas }`,
distinguida da forma legada (objeto bruto direto) pela presença da chave
`resultado` — nenhum StructuredRequest legítimo usaria esse nome de campo
no nível raiz. `extrairBrutoEMetricas(respostaProvider)` detecta qual
forma foi usada e normaliza para `{ bruto, metricas }` internamente. Os 4
estados de retorno de `interpretarMensagem` (`OK`/`INDISPONIVEL`/`FALHA`/
`INVALIDO`) agora sempre incluem `provider` (id do provider consultado, ou
`null`) e `metricas` (ou `null` quando indisponível) — mesmo em falha,
para que a auditoria saiba qual provider falhou.

## 7. Composição no ponto de entrada real

Nenhum servidor real está ligado a este adapter — não há integração de
canal em produção. O ponto de composição correto para uma implantação é:
chamar `configurarProviderAnthropicSeDisponivel()` uma vez, na
inicialização do processo, antes de `apiChannelAdapter.js` começar a
servir tráfego, e então passar `{ usarNlu: true,... }` em `isaOpts` para
`processarSolicitacao` por requisição — ver `ISA-NLU-PRODUCTION.md` para o
guia operacional completo.

## 8. O que este documento NÃO cobre

- Critérios de custo e limites → `LLM-COST-CONTROL.md`.
- Nomes/tipos/finalidade das variáveis de ambiente → `LLM-CREDENTIALS.md`.
- O que é registrado/nunca registrado → `LLM-OBSERVABILITY.md`.
- Mapeamento ameaça→mitigação → `LLM-SECURITY.md`.
- Guia operacional de ativação → `ISA-NLU-PRODUCTION.md`.
