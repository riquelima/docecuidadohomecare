# LLM Credentials — Missão 024

> Documenta APENAS nome, tipo e finalidade das variáveis de ambiente do
> provider Anthropic. **Nunca contém valores reais, exemplos de chave, nem
> qualquer credencial** — nem aqui, nem em nenhum outro arquivo versionado
> (enunciado 2: "nunca no código; nunca em documentação; nunca em logs;
> nunca hardcoded").

## 1. Regra absoluta

Nenhuma credencial de LLM é armazenada em código, documentação, log, ou
mensagem de erro. Toda leitura de variável de ambiente relacionada ao NLU
está concentrada em um único módulo: `src/isa/isaNluBootstrap.js`
(ver `LLM-PROVIDER-ARCHITECTURE.md` §5 para a justificativa dessa
concentração). Nenhum outro arquivo do repositório lê `process.env` para
fins de NLU.

## 2. Variáveis de ambiente

| Variável | Tipo | Obrigatória | Finalidade |
|---|---|---|---|
| `ISA_NLU_ANTHROPIC_API_KEY` | string | Sim, para ativar o provider real | Chave de API da conta Anthropic (Console > API Keys). Sua ausência é um estado seguro e esperado: o provider simplesmente não é ativado e o sistema permanece no fallback determinístico (ver `NLU-FALLBACK.md`) — nunca um erro fatal. |
| `ISA_NLU_ANTHROPIC_MODEL` | string | Não | Sobrescreve o modelo padrão (`claude-haiku-4-5-20251001` — ver `LLM-PROVIDER-DECISION.md`). Permite trocar de modelo/tier sem alterar código. |
| `ISA_NLU_ANTHROPIC_TIMEOUT_MS` | number | Não | Timeout por chamada HTTP, em milissegundos. Default no código: 8000. |
| `ISA_NLU_ANTHROPIC_MAX_TOKENS` | number | Não | Teto de tokens de SAÍDA por chamada (controle de custo — ver `LLM-COST-CONTROL.md`). Default no código: 512. |
| `ISA_NLU_ANTHROPIC_MAX_RETRIES` | number | Não | Número de retentativas em erros transitórios (429/5xx/rede). Default no código: 1. Cada retentativa aguarda um atraso antes de disparar (ISA-055 Frente AA/AB): respeita o header `retry-after` da Anthropic quando presente, senão backoff exponencial curto — sempre capado em 2000ms. Erros 4xx não-transitórios (ex.: 401) nunca retentam nem esperam. |
| `ISA_NLU_ANTHROPIC_MAX_CHAMADAS_MINUTO` | number | Não | Limite de taxa client-side (janela deslizante, `isaNluRateLimiter.js`), independente do rate limit do próprio vendor. Default no código: 30. |

Nenhuma outra variável de ambiente é lida por este subsistema.

## 3. Onde configurar

- **Desenvolvimento local**: arquivo `.env.local` (já no `.gitignore` do
 projeto, seguindo o padrão pré-existente de `env.js`/`.env.example`) —
 nunca commitado.
- **`.env.example`**: contém apenas os NOMES das variáveis, comentados,
 com um aviso explícito de que nunca deve ser preenchido com valor real
 neste arquivo nem em nenhum arquivo versionado.
- **Produção**: mecanismo de secret management do ambiente de implantação
 (fora do escopo desta missão definir qual — nenhuma infraestrutura de
 produção foi provisionada ainda; este documento apenas define o
 contrato de nome/tipo/finalidade que qualquer mecanismo de secret
 precisa satisfazer).

## 4. Nunca fazer

- Nunca imprimir o valor de `ISA_NLU_ANTHROPIC_API_KEY` em log, erro,
 auditoria ou resposta de API — verificado por teste
 (`isaNluBootstrap.test.js`: o retorno de
 `configurarProviderAnthropicSeDisponivel` nunca contém a string literal
 da chave; `isaNluProviderAnthropic.test.js`: mensagens de erro de HTTP
 401 nunca contêm a chave).
- Nunca passar a chave como parte do corpo (`body`) da requisição — ela
 vai exclusivamente no header `x-api-key` (verificado por teste).
- Nunca versionar um `.env.local` ou qualquer arquivo com valor real.
- Nunca logar o `metricas.requestId` correlacionado ao `correlationId`
 interno da ISA em nenhum sistema externo (ver `LLM-OBSERVABILITY.md`).

## 5. Rotação e revogação

Fora do escopo desta missão (nenhum processo de rotação foi implementado
— PENDÊNCIA explícita, não bloqueante para PD-51 porque a arquitetura de
credencial única e externa já permite rotação manual simples: gerar nova
chave no Console Anthropic, atualizar a variável de ambiente, reiniciar o
processo — nenhuma mudança de código necessária).
