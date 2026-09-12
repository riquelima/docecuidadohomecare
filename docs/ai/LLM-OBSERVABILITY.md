# LLM Observability — Missão 024

> Enunciado 9: "Registrar: provider; model; latency; success/failure;
> token usage quando disponível; request correlationId; NLU status. Não
> registrar conteúdo sensível desnecessariamente."

## 1. O que é registrado

Todo campo abaixo é adicionado ao envelope de auditoria já existente
(`isaAudit.js::registrarAuditoria`, Missão 023), como campos aditivos
`null`-seguros — nenhum campo pré-existente foi removido ou alterado.

| Campo | Origem | Significado |
|---|---|---|
| `nluEstado` | Missão 023 | Um dos `ESTADOS_NLU`: `OK`, `INDISPONIVEL`, `FALHA`, `INVALIDO`. |
| `nluMotivo` | Missão 023 | Motivo textual curto do estado (nunca conteúdo da mensagem). |
| `nluProvider` | Missão 024 | Id do provider consultado (ex.: `'anthropic'`), ou `null` se nenhum provider foi consultado (NLU desativado ou já em fallback lexical). |
| `nluModelo` | Missão 024 | Id do modelo usado (ex.: `'claude-haiku-4-5-20251001'`), ou `null`. |
| `nluLatenciaMs` | Missão 024 | Latência da chamada ao provider em milissegundos, ou `null`. |

Adicionalmente, o objeto `metricas` produzido por
`isaNluProviderAnthropic.js` (propagado por `isaNluAdapter.js`, mas não
persistido integralmente na auditoria — apenas os 3 campos acima são
promovidos ao envelope) também contém, disponível para quem consumir o
retorno de `interpretarMensagem` diretamente: `tentativas` (número de
tentativas HTTP), `tokensEntrada`/`tokensSaida` (uso de tokens quando
disponível na resposta da Anthropic), `requestId` (id da requisição do
lado do vendor — apenas para suporte técnico junto à Anthropic, nunca
correlacionado externamente ao `correlationId` interno da ISA).

`correlationId` — já existente desde a Missão 023 no envelope de
auditoria e no `StructuredRequest` — continua sendo o identificador que
amarra: mensagem original → interpretação NLU → decisão → execução →
auditoria, permitindo rastrear uma solicitação ponta a ponta sem nunca
expor o conteúdo da mensagem em nenhum sistema de métricas agregadas.

## 2. O que NUNCA é registrado

- Conteúdo da mensagem do usuário (texto livre) — nem na auditoria, nem
 em log, nem em métrica. Verificado por teste:
 `isaCoreNluRealProvider.e2e.test.js` afirma explicitamente que
 `JSON.stringify(auditoria)` nunca contém o texto original da mensagem
 de exemplo.
- A chave de API (`ISA_NLU_ANTHROPIC_API_KEY`) — nunca em log, erro,
 auditoria ou métrica (ver `LLM-CREDENTIALS.md` §4).
- O corpo completo da resposta do provider — apenas os campos
 estruturados extraídos e as métricas numéricas/identificadoras chegam à
 auditoria; o JSON bruto da resposta HTTP nunca é persistido.
- Qualquer campo da denylist de `isaStructuredRequest.js` — mesmo que o
 provider tentasse produzi-los, nunca chegariam à auditoria porque nunca
 passam do validador (`isaNluValidator.js`).

## 3. Onde fica o log de observabilidade

Nesta missão, observabilidade = campos no próprio envelope de auditoria
já persistido por `registrarAuditoria` (Missão 023 — mecanismo de
persistência inalterado, fora de escopo desta missão trocar). Nenhum
sistema de métricas externo (Prometheus, Datadog, etc.) foi integrado —
PENDÊNCIA explícita, natural extensão futura que consumiria os mesmos
campos já estruturados aqui, sem exigir mudança no código de captura.

## 4. Testes relevantes

`isaNluBootstrap.test.js`, `isaNluProviderAnthropic.test.js` (métricas
corretas em sucesso e falha), `isaNluAdapter.test.js` (propagação de
`provider`/`metricas` nos 4 estados), `isaCoreNluRealProvider.e2e.test.js`
(auditoria contém `nluProvider`/`nluLatenciaMs`, nunca o texto da
mensagem) — ver `NLU-TESTING.md`.
