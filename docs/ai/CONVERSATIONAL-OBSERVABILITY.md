# CONVERSATIONAL-OBSERVABILITY.md — Missão 025 (ISA Conversational Runtime + Session Real)

Enunciado secão 13: latência por turno, NLU latency, execution latency,
session errors, context resolution errors, token usage, provider, model,
failures. Toda métrica reusa campos JÁ existentes desde as Missões
011/023/024 — nenhum sistema de métricas novo foi criado; a novidade
desta missão é a CORRELAÇÃO por `sessionId`/`turn`.

## 1. Duas trilhas de auditoria, correlacionadas

| Trilha | Módulo | Nível | Novo nesta missão |
|---|---|---|---|
| Canal | `channelAudit.js` | por REQUISIÇÃO HTTP (inclui as que nunca chegam à ISA — auth negada, replay, rate limit) | 3 campos aditivos: `sessionId`, `turn`, `referenciasContextoUsadas` (contagem apenas) |
| ISA | `isaAudit.js` | por solicitação PROCESSADA (`intent`, `route`, `decisao`, `nluEstado`/`nluProvider`/`nluModelo`/`nluLatenciaMs`, Missões 020/022/023/024) | nenhum campo novo — só agora alcançável via `auditRefIsa` a partir de um evento de canal com `sessionId`/`turn` |

Correlação: `channelAudit` evento `PROCESSADO_ISA` → `auditRefIsa` →
`isaAudit.obterAuditoria(evento.correlationId)` → registro completo com
latência/provider/modelo. Verificado turno a turno em
`test/isaConversationalApiObservability.test.js`.

## 2. Latência

- **NLU latency**: `nluLatenciaMs` (Missão 024) — populada quando o
 provider ativo reporta `metricas.latenciaMs` no envelope
 `{resultado, metricas}`; `null` quando não há provider ativo
 (`INDISPONIVEL`) ou o provider falhou antes de medir.
- **Execution latency**: `duracaoMs` por sub-invocação, já em
 `resultadosInvocacao[i].duracaoMs` (Missão 020) — não duplicado no
 nível de auditoria de canal (evitar redundância de trilhas).
- **Latência por turno** (ponta-a-ponta): não há um campo único
 dedicado — reconstruível a partir de `timestamp` de dois eventos de
 canal consecutivos do mesmo `correlationId`/turno. PENDÊNCIA — ver
 `DECISIONS.md` PD-55 para um campo explícito `latenciaTurnoMs` numa
 missão futura.

## 3. Provider/modelo/token usage

`nluProvider`/`nluModelo` (Missão 024) continuam sendo os únicos campos
de identificação de provider/modelo — token usage (`tokensEntrada`/
`tokensSaida`) já existe no envelope de métricas do provider
(`isaNluAdapter.js`) mas NUNCA foi promovido a campo de auditoria em
nenhuma missão anterior a esta; permanece assim (fora de escopo desta
missão alterar `isaAudit.js`).

## 4. Falhas

- **Session errors**: nunca lançam exceção — `resolverSessao` sempre
 devolve uma sessão (nova, se a solicitada for inválida/expirada/de
 outro dono), com o motivo em `motivoNovaSessao` (auditável).
- **Context resolution errors**: não existem como uma categoria de erro
 — uma referência ausente/não aplicável simplesmente não preenche
 nenhum argumento (o turno segue para o pipeline normal de
 pendência/clarificação da ISA, nunca uma exceção).
- **NLU failures**: `nluEstado` (`FALHA`/`INVALIDO`/`INDISPONIVEL`,
 Missão 023) — fallback determinístico sempre aplicado, turno sempre
 avança normalmente (`test/isaConversationalApiObservability.test.js`
 "provider FALHA... turno continua e sessao avanca").

## 5. O que é PROPOSITALMENTE nunca registrado

Texto de mensagem, nome/documento/telefone, conteúdo de proposta/
contrato/paciente, a chave de API do provider, o array de referências de
contexto (só a contagem) — ver `SESSION-SECURITY.md` item 9.

## 6. Arquivos

`apps/agent-runtime/src/isa/channel/channelAudit.js` ·
`apps/agent-runtime/src/isa/isaAudit.js` ·
.
