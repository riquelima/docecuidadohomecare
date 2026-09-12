# LLM Cost Control — Missão 024

> Enunciado 8: "Implementar timeout; limite de tokens; rate limit; retry
> seguro; controle de tamanho de contexto; identificação do modelo;
> métricas por chamada. Não implementar otimização prematura complexa."
> Este documento mapeia cada exigência ao mecanismo real implementado.

| Exigência | Mecanismo | Onde | Default |
|---|---|---|---|
| Timeout | `AbortSignal.timeout(timeoutMs)` na chamada `fetch` | `isaNluProviderAnthropic.js` | 8000ms (`ISA_NLU_ANTHROPIC_TIMEOUT_MS`) |
| Limite de tokens | `max_tokens` no corpo da requisição Anthropic | `isaNluProviderAnthropic.js` | 512 (`ISA_NLU_ANTHROPIC_MAX_TOKENS`) — suficiente para o schema de extração, nunca para texto longo |
| Rate limit (client-side) | Janela deslizante local, bloqueia a chamada ANTES de sair | `isaNluRateLimiter.js::comLimiteDeTaxa` | 30 chamadas/min (`ISA_NLU_ANTHROPIC_MAX_CHAMADAS_MINUTO`) |
| Retry seguro | Retry apenas em 429/5xx/erro de rede; 4xx é terminal; `maxRetries` finito | `isaNluProviderAnthropic.js::chamarComRetry` | 1 retentativa (`ISA_NLU_ANTHROPIC_MAX_RETRIES`) |
| Controle de tamanho de contexto | Prompt deliberadamente mínimo (sem contexto institucional/Salutis/ISA nesta integração); mensagem do usuário enviada como está, sem histórico acumulado | `isaNluProviderAnthropic.js::interpretar` | N/A — sem otimização de truncamento implementada (ver "Não fazer" abaixo) |
| Identificação do modelo | `modelo` explícito em toda chamada e em toda métrica registrada | `isaNluProviderAnthropic.js` | `claude-haiku-4-5-20251001` (`ISA_NLU_ANTHROPIC_MODEL`) |
| Métricas por chamada | Objeto `metricas` retornado em toda chamada (sucesso ou falha após tentativas esgotadas) | `isaNluProviderAnthropic.js` → `isaNluAdapter.js` → `isaAudit.js` | `{provider, modelo, latenciaMs, tentativas, tokensEntrada, tokensSaida, requestId}` |

## Estimativa de custo (ver `LLM-PROVIDER-DECISION.md` para a fonte de preço)

Claude Haiku 4.5: US$1 / US$5 por milhão de tokens (entrada/saída,
ago/2026). Com um volume estimado conservador de ~15M tokens/mês para a
ISA (baseado no volume operacional esperado do Home Care, não medido em
produção real ainda), o custo mensal estimado fica na faixa de
US$45–75/mês — considerado negligível frente ao valor operacional, o que
foi o principal argumento na decisão de provider (custo não foi o fator
decisivo entre os 3 candidatos comparados). Esta é uma ESTIMATIVA, não uma
medição — nenhum tráfego real de produção existe ainda.

## O que foi deliberadamente NÃO implementado ("não otimização prematura")

- Cache de resposta do LLM entre mensagens semelhantes — não implementado;
 se o volume real justificar, é uma melhoria futura isolada, sem
 necessidade de mudar a arquitetura atual.
- Truncamento/sumarização automática de contexto — não necessário porque
 o prompt atual já é mínimo (sem histórico acumulado, sem contexto
 institucional extenso).
- Roteamento dinâmico entre múltiplos modelos por custo/complexidade da
 mensagem — não implementado; a arquitetura de registry
 (`isaNluProviderRegistry.js`) já suporta múltiplos providers
 registrados simultaneamente, então essa otimização, se necessária no
 futuro, não exige mudança estrutural.
- Orçamento (budget) agregado mensal com corte automático — não
 implementado nesta missão; o rate limiter atual é por minuto, não por
 mês. PENDÊNCIA explícita para uma missão futura, se o volume real
 justificar.

## Testes relevantes

`isaNluProviderAnthropic.test.js` (timeout via AbortSignal; max_tokens no
corpo da requisição; retry limitado a `maxRetries`; erro 4xx terminal sem
retry) e `isaNluRateLimiter.test.js` (limite por janela; bloqueio antes da
chamada de rede; expiração da janela deslizante) — ver `NLU-TESTING.md`.
