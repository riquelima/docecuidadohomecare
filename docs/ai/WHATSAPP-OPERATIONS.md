# WHATSAPP-OPERATIONS.md — Observabilidade Operacional (Missão 014)

> Enunciado, seção 9. Complementa `IWA-OBSERVABILITY.md` (Missão 013) com
> o que é específico desta missão (identidade, sessão, handoff).

## 1. Eventos de auditoria de canal — visão consolidada

| Evento | Missão | Cobre |
|---|---|---|
| `RECEBIDO` | 012 | Mensagem aceita; agora carrega `identidadeStatus` REAL (CONHECIDO/DESCONHECIDO/AMBIGUO/DESABILITADO/NAO_AUTORIZADO) em vez do texto fixo da Missão 013 |
| `ENTRADA_INVALIDA` / `AUTENTICACAO_NEGADA` / `LIMITE_EXCEDIDO` / `DUPLICATA` / `PROCESSADO_ISA` | 012 | Inalterados |
| `STATUS_RECEBIDO` / `OUTBOUND_ENVIADO` / `OUTBOUND_FALHA` / `ESCALONAMENTO_HUMANO` | 013 | `ESCALONAMENTO_HUMANO` agora carrega `handoffId`/`prioridade`/`estadoConversa` (Missão 014) |
| `AUTORIZACAO_NEGADA` | **014 (novo)** | Gate de identidade negou (`iwaAuthorization.js`) — carrega `identidadeStatus` e o motivo genérico |

## 2. O que registrar por mensagem (enunciado, seção 9)

Cada mensagem processada deixa, no mínimo: `correlationId` (cruzável
entre `channelAudit.js` e `isaAudit.js`), `agentId` (`IWA`), status de
identidade, `route`/`resultado` (via `isaAudit.js`, quando alcançado),
status de envio (`OUTBOUND_ENVIADO`/`OUTBOUND_FALHA`), e, quando aplicável,
`handoffId` de escalonamento. Nenhum conteúdo de mensagem em nenhum
desses registros (verificado por teste em múltiplas suítes).

## 3. Handoffs e sessões — observabilidade adicional

`iwaHandoff.listarHandoffs()` e `iwaSession.obterContextoConversa(chave)`
são, nesta fundação, as únicas formas de consultar o estado atual de
handoffs abertos e da janela de conversa — não há painel/UI. Uma missão
futura que construa observabilidade real (dashboard, alertas) deve ler
destas funções e da trilha de `channelAudit.js`, nunca duplicar o estado
em um novo mecanismo paralelo.

## 4. Métricas ainda não implementadas (reafirmado de `IWA-OBSERVABILITY.md` §3, Missão 013)

Latência ponta-a-ponta calculada, cruzamento de status de entrega com
envio, e agora também: taxa de negação por status de identidade (ex.:
"quantos % das mensagens são de números desabilitados") e tempo médio de
resolução de handoff — todos **PENDENTES**, sem consumidor/painel
definido nesta missão. Os dados brutos para calculá-los já existem na
trilha de auditoria.

## 5. Nunca registrar conteúdo sensível desnecessariamente (enunciado)

Reafirmado e testado em todas as suítes desta e da Missão 013: nem
`channelAudit.js`, nem `isaAudit.js`, nem `iwaSession.js`, nem
`iwaHandoff.js` armazenam texto de mensagem. `iwaHandoff.contextoTransferido`
carrega apenas metadados de roteamento (domínios, status de identidade) —
nunca o conteúdo que motivou a necessidade de aprovação.

## 6. Estado de implementação

Implementado e testado — 1 evento novo de auditoria (`AUTORIZACAO_NEGADA`),
enriquecimento do payload de `ESCALONAMENTO_HUMANO`, e `identidadeStatus`
real (antes um texto fixo) em `RECEBIDO`. Painéis/alertas reais continuam
fora do escopo desta missão.
