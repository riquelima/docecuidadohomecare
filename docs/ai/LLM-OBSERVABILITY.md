# LLM Observability

> O que a integração com LLM registra: provider; model; latency;
> success/failure; token usage quando disponível; request correlationId;
> NLU status — sem registrar conteúdo sensível desnecessariamente.

## 1. O que é registrado

Todo campo abaixo entra no envelope de auditoria
(`isaAudit.js::registrarAuditoria`) como campo aditivo `null`-seguro —
nenhum campo do envelope é removido ou alterado para acomodá-los.

| Campo | Significado |
|---|---|
| `nluEstado` | Um dos `ESTADOS_NLU`: `OK`, `INDISPONIVEL`, `FALHA`, `INVALIDO`. |
| `nluMotivo` | Motivo textual curto do estado (nunca conteúdo da mensagem). |
| `nluProvider` | Id do provider consultado (ex.: `'anthropic'`), ou `null` se nenhum provider foi consultado (NLU desativado ou já em fallback lexical). |
| `nluModelo` | Id do modelo usado (ex.: `'claude-haiku-4-5-20251001'`), ou `null`. |
| `nluLatenciaMs` | Latência da chamada ao provider em milissegundos, ou `null`. |

Adicionalmente, o objeto `metricas` produzido por
`isaNluProviderAnthropic.js` (propagado por `isaNluAdapter.js`, mas não
persistido integralmente na auditoria — apenas os 3 campos acima são
promovidos ao envelope) também contém, disponível para quem consumir o
retorno de `interpretarMensagem` diretamente: `tentativas` (número de
tentativas HTTP), `tokensEntrada`/`tokensSaida` (uso de tokens quando
disponível na resposta da Anthropic), `requestId` (id da requisição do
lado do vendor — apenas para suporte técnico junto à Anthropic, nunca
correlacionado externamente ao `correlationId` interno da ISA).

`correlationId` — presente no envelope de auditoria e no
`StructuredRequest` — é o identificador que amarra: mensagem original → interpretação NLU → decisão → execução →
auditoria, permitindo rastrear uma solicitação ponta a ponta sem nunca
expor o conteúdo da mensagem em nenhum sistema de métricas agregadas.

## 2. O que NUNCA é registrado

- Conteúdo da mensagem do usuário (texto livre) — nem na auditoria, nem em log, nem em métrica.
- A chave de API (`ISA_NLU_ANTHROPIC_API_KEY`) — nunca em log, erro,
 auditoria ou métrica (ver `LLM-CREDENTIALS.md` §4).
- O corpo completo da resposta do provider — apenas os campos
 estruturados extraídos e as métricas numéricas/identificadoras chegam à
 auditoria; o JSON bruto da resposta HTTP nunca é persistido.
- Qualquer campo da denylist de `isaStructuredRequest.js` — mesmo que o
 provider tentasse produzi-los, nunca chegariam à auditoria porque nunca
 passam do validador (`isaNluValidator.js`).

## 3. Onde fica o log de observabilidade

A observabilidade do NLU são os campos no próprio envelope de auditoria
persistido por `registrarAuditoria` — não há um canal de telemetria
separado. Nenhum sistema de métricas externo (Prometheus, Datadog, etc.)
está integrado; uma integração futura consumiria os mesmos campos já
estruturados aqui, sem exigir mudança no código de captura.
