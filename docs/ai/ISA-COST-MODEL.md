# ISA Cost Model — Missão 038

> Modelo de custo do NLU da ISA. Preços **verificados na fonte oficial** em 30/08/2026 (não
> assumidos de memória — exigência explícita do enunciado, seção 26), via
> `platform.claude.com/docs/en/about-claude/pricing` (destino canônico do redirecionamento de
> `docs.claude.com/en/docs/about-claude/pricing`).

## 1. Preço oficial confirmado (30/08/2026)

| Modelo | Input | Output | Cache write (5m) | Cache write (1h) | Cache read/hit | Batch input | Batch output |
|---|---|---|---|---|---|---|---|
| **Claude Haiku 4.5** (`claude-haiku-4-5-20251001`, provider atual da ISA) | $1,00 / MTok | $5,00 / MTok | $1,25 / MTok | $2,00 / MTok | $0,10 / MTok | $0,50 / MTok | $2,50 / MTok |
| Claude Sonnet 4.5 (referência, não usado hoje) | $3,00 / MTok | $15,00 / MTok | $3,75 / MTok | $6,00 / MTok | $0,30 / MTok | $1,50 / MTok | $7,50 / MTok |
| Claude Opus 4.5 (referência, não usado hoje) | $5,00 / MTok | $25,00 / MTok | $6,25 / MTok | $10,00 / MTok | $0,50 / MTok | $2,50 / MTok | $12,50 / MTok |

**MTok = milhão de tokens.** A ISA usa exclusivamente Haiku 4.5 hoje (`isaNluProviderRegistry.js`,
confirmado na Missão 037C) — as linhas Sonnet/Opus são só referência para uma eventual decisão
futura de upgrade de modelo (nenhuma decisão desse tipo é tomada aqui).

## 2. Por que não há uma estimativa de custo mensal real neste documento

O enunciado pede um modelo de custo, não uma fatura projetada — e uma projeção de volume mensal
exigiria dado de produção real (quantas mensagens/dia, quantos tokens médios por chamada) que **não
existe hoje**: o sistema está em piloto supervisionado, não em produção pública
(`ARCHITECTURAL-REVIEW-V1.md`, Missão 033, PILOT NO-GO). `ARCHITECTURAL-RISKS.md` RT-012 já
registra que `tokensEntrada`/`tokensSaida` são capturados pela chamada à Anthropic mas **descartados
antes de chegar à auditoria** — ou seja, não existe hoje nenhum dado real medido de consumo de
tokens para basear uma projeção. Inventar um número de volume seria exatamente o tipo de "métrica
inventada" que o enunciado proíbe explicitamente (seção 36).

## 3. Fórmula do modelo (para quando o dado real existir)

```
custo_mensal = (tokens_entrada_mensais / 1_000_000 × preço_input)
 + (tokens_saida_mensais / 1_000_000 × preço_output)
 + (tokens_cache_write_mensais / 1_000_000 × preço_cache_write)
 − (economia_de_cache_hit)
```

Pré-requisito técnico para popular esta fórmula com dado real: resolver RT-012 (propagar
`tokensEntrada`/`tokensSaida` de `isaNluProviderAnthropic.js` até `isaAudit.js`) — já recomendado
como correção de baixo esforço/alto valor antes desta missão, reafirmado aqui como bloqueio
concreto para qualquer projeção de custo confiável.

## 4. Rastreabilidade

- Fonte de preço: `platform.claude.com/docs/en/about-claude/pricing`, verificada nesta missão via
 busca ativa (não memória de treinamento) — WebFetch em 30/08/2026.
- Gap de instrumentação: `ARCHITECTURAL-RISKS.md` RT-012.
- Provider real: `isaNluProviderRegistry.js` (Missão 027).
- Autorização: Missão 038 seção 26 (explícita: "verificar preço oficial atual, não assumir").
- Decisão: `DECISIONS.md` §95 (D-289).
