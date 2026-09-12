# ISA-INGRESS-CONTRACT.md — Contrato de entrada normalizado (Missão 011)

> **NOVO.** Código: `apps/agent-runtime/src/isa/isaIngress.js`. Testes:
> (9 testes). Implementa o enunciado seção 2.

## 1. Objetivo

Um contrato **único e independente de canal** — o mesmo formato de envelope serve para
WhatsApp, Telegram, e-mail, SMS, formulário, portal, API, webhook ou um evento interno de sistema
(`channel: 'internal'`). "Canal nunca define domínio" (`OMNICHANNEL-ARCHITECTURE.md`) começa aqui:
nenhuma etapa posterior do pipeline sabe ou se importa de qual canal o envelope veio.

## 2. Campos do contrato

| Campo | Obrigatório | Default se ausente | Observação |
|---|---|---|---|
| `channel` | Sim | — (rejeita) | Deve ser um de `CANAIS_SUPORTADOS` (9 valores — os 8 do enunciado + `internal`) |
| `sender` | Não | `null` | Endereço bruto do canal (telefone, e-mail,...) — não é identidade resolvida |
| `identity` | Não | `null` | Identidade já resolvida por quem produziu o envelope (`{tipo, id, organizacaoId}`) |
| `message` | Condicional | `''` | Obrigatório message OU attachments não-vazio |
| `attachments` | Não | `[]` | Array livre |
| `intent` | Não | `null` | Pré-classificação opcional — tem precedência sobre a heurística lexical (`isaIntent.js`) |
| `context` | Não | `null` | Semente de contexto opcional do chamador — não confundir com `isaContext.js` (camada de referência) |
| `correlationId` | Não | gerado (`isa:ingress:<uuid>`) | Preservado se informado |
| `timestamp` | Não | gerado (ISO agora) | Preservado se informado |

## 3. Validação (fail-closed)

`normalizarIngress` lança `IngressValidationError` (nunca um "melhor esforço" silencioso)
quando: `channel` ausente ou não suportado; nem `message` nem `attachments` não-vazio presentes.
O erro carrega `camposFaltando` para diagnóstico. Payload nulo/`undefined`/não-objeto é tratado
como objeto vazio antes da validação (nunca lança `TypeError`).

## 4. Comportamento em falha de ingress

`isaCore.js` captura `IngressValidationError`, gera um `correlationId` de fallback
(`isa:ingress-invalido:<uuid>` — nunca reaproveitado como `correlationId` de uma solicitação
válida), registra a tentativa em auditoria mesmo assim, e retorna
`{ estado: 'ERRO_INGRESS', erro, correlationId }` — nunca lança para o chamador.

## 5. O que este contrato explicitamente NÃO faz

Não autentica (autenticação é responsabilidade do canal antes de produzir o envelope, ou do
Policy/Permission Layer depois); não resolve identidade a partir do `sender` (isso é
`isaIdentity.js`, e a resposta é sempre PENDENTE quando só há `sender`); não valida o conteúdo de
`message` além de presença/formato de string — validação de conteúdo de domínio é sempre
responsabilidade do agente de domínio.
