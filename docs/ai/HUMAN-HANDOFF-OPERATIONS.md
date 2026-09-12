# HUMAN-HANDOFF-OPERATIONS.md — Alerta Real de Handoff Humano (Missão 029, RT-002)

> **DOCUMENTO AUTORITATIVO PARA A OPERAÇÃO DO HANDOFF HUMANO.** Fecha RT-002
> (`ARCHITECTURAL-RISKS.md`, ALTO — "handoff humano sem notificação real") registrado na Missão
> 028A. Documenta o que foi implementado, o que continua igual, e as limitações conhecidas —
> nenhuma reescrita de `HUMAN-HANDOFF.md` (Missão 014), que permanece válido para o ciclo de vida do
> handoff em si; este documento cobre especificamente a camada de **alerta**, que não existia antes.

## 1. Achado (RT-002)

`iwaHandoff.js` (Missão 014) sempre abriu um registro de handoff em memória
(`ESTADOS_HANDOFF.ABERTO`) quando o canal WhatsApp precisava de aprovação humana, mas nunca
notificava ninguém — o único jeito de um humano saber que havia um handoff pendente era consultar
`listarHandoffs`/`obterHandoff` ativamente. Isso torna o HITL (human-in-the-loop) efetivamente
decorativo como controle de segurança em qualquer cenário real de operação (ninguém fica olhando um
painel o tempo todo). Classificado **ALTO/P0** — antes do piloto, não antes da produção — porque é o
controle central para qualquer ação que dependa de aprovação humana.

## 2. Causa raiz

Ausência de qualquer infraestrutura real de notificação em todo o repositório — confirmado por
auditoria exaustiva nesta missão (grep em `apps/web/src/services` e `apps/agent-runtime/src` por
`nodemailer`, `email`, `slack`, `webhook`, SDK de SMS/push): **zero ocorrências**. O sistema nunca
teve um canal de saída de notificação, só canais de entrada (WhatsApp) e registro passivo (auditoria
em memória).

## 3. Correção implementada

Novo módulo **`iwaHandoffAlert.js`**, deliberadamente separado de `iwaHandoff.js` — mesmo padrão já
usado no projeto para separar registro puro de I/O real (`isaAudit.js` vs. o que consome auditoria;
`channelAudit.js` como registro vs. o que dispara efeito). `iwaHandoff.js` continua sendo o registro
de estado puro (`Map` em memória, nenhuma mudança de comportamento); `iwaHandoffAlert.js` é quem
efetivamente tenta notificar um humano.

**Decisão de desenho**: como nenhuma infraestrutura real e adequada foi encontrada (enunciado,
seção 1, "caso nenhuma infraestrutura real existente seja adequada: criar somente a camada mínima
necessária e documentar limitações"), foi criado um **dispatcher de webhook HTTP genérico** — POST
JSON para uma URL configurável — no mesmo padrão arquitetural já em produção em
`whatsappProvider.js::enviarMensagem` (`fetchImpl` sempre injetável, default `globalThis.fetch`,
nenhuma dependência de pacote nova). Um webhook genérico pode apontar para um Incoming Webhook do
Slack, um endpoint de e-mail-via-webhook, ou o n8n já citado como integração futura do próprio
projeto — sem acoplar este módulo a nenhum provedor específico.

### 3.1 Fluxo implementado

```
AGENT → HANDOFF (solicitarHandoff) → PENDING (ESTADOS_HANDOFF.ABERTO)
 → ALERT (dispatcherAlertaHandoff.enviar) → HUMAN
 → DECISION/RESOLUTION (resolverHandoff / registrarResultadoAlerta)
```

1. `whatsappChannelAdapter.js` detecta `STATUS_SAIDA.APROVACAO_NECESSARIA` e chama
 `solicitarHandoff({ correlationId, motivo, prioridade, contextoTransferido, canal, waId, agentId
 })` — `agentId` é novo nesta missão, derivado de `resultadoIsa.roteamento.destinos[0].agentId`
 (default `'ISA'` se o roteamento não resolveu nenhum destino).
2. Imediatamente após, o adapter chama `dispatcherAlertaHandoff.enviar(handoff)` — o dispatcher é
 construído com `config.handoffAlertWebhookUrl`/`config.handoffAlertFetchImpl`, **injetáveis e
 deliberadamente separados** do `fetchImpl` principal do envio de mensagem WhatsApp (para nunca
 quebrar as asserções de teste pré-existentes que contam chamadas do fetch de mensagem).
3. O resultado do alerta é gravado de volta no registro via `registrarResultadoAlerta(handoffId,
 resultadoAlerta)` — novo campo `alertaStatus`.
4. Um humano, ao ver o alerta (fora do sistema — no Slack/e-mail/n8n de destino do webhook), decide
 e resolve via `resolverHandoff(handoffId, { retornoAoAgente, resolucao })` — `resolucao` é um novo
 parâmetro opcional para registrar o que foi decidido.

### 3.2 Campos registrados (contrato de dados)

| Campo do enunciado | Campo real em `iwaHandoff.js`/`iwaHandoffAlert.js` |
|---|---|
| handoffId | `handoffId` |
| correlationId | `correlationId` |
| agentId | `agentId` (novo nesta missão — antes não existia no registro) |
| motivo | `motivo` |
| prioridade | `prioridade` (`derivarPrioridade`, nunca auto-`CRITICA`) |
| status | `estadoConversa` (`ESTADOS_HANDOFF`: ABERTO/EM_ATENDIMENTO/RESOLVIDO/RETORNADO_AO_AGENTE) |
| createdAt | `criadoEm` |
| alert status | `alertaStatus` (novo nesta missão — `STATUS_ALERTA`: NAO_CONFIGURADO/ENVIADO/FALHA) |
| resolution | `resolucao` (novo nesta missão — opcional, `null` por padrão) |

## 4. Garantias (nunca violadas por este mecanismo)

1. **Alerta nunca vira aprovação automática** — `registrarResultadoAlerta` só grava
 `alertaStatus`/`alertaDetalhe`; nunca toca `estadoConversa` nem `agenteResponsavel`. Verificado
 por teste explícito (`iwaHandoff.test.js`, descrição "Missao 029 (RT-002)").
2. **Alerta nunca lança e nunca bloqueia a resposta ao usuário** — falha de rede/timeout no envio do
 alerta é um resultado esperado (`STATUS_ALERTA.FALHA`), nunca uma exceção. A resposta ao usuário
 via WhatsApp acontece de forma totalmente independente do resultado do alerta. Verificado por
 teste explícito (`whatsappEscalation.test.js`, cenário 3 — alerta falha, resposta ao usuário
 continua HTTP 200).
3. **Payload do alerta é mínimo e não-sensível** — nunca inclui `contextoTransferido` nem qualquer
 dado de negócio (paciente, contrato, valor financeiro); apenas metadados de roteamento
 (`handoffId, correlationId, agentId, motivo, prioridade, canal, criadoEm`). Mesma disciplina de
 não-vazamento já usada em `channelAudit.js`/`isaAudit.js`.
4. **100% retrocompatível** — `AGENT_HANDOFF_ALERT_WEBHOOK_URL` é uma variável de ambiente
 **opcional** (nunca adicionada ao array `required` de `env.js`); sem ela, o dispatcher retorna
 `NAO_CONFIGURADO` sem nenhuma tentativa de rede. Todo ambiente/teste pré-existente que não
 configura alerta continua funcionando exatamente como antes. Verificado por teste explícito
 (`whatsappEscalation.test.js`, cenário 1).
5. **Nenhuma elevação de autonomia** — o mecanismo de alerta é puramente informativo; nenhuma
 decisão de negócio passa a ser tomada automaticamente por causa dele.

## 5. Limitações conhecidas (documentadas conforme exigido pelo enunciado)

- **Sem retry/backoff automático** — uma falha de entrega (`STATUS_ALERTA.FALHA`) não é reprocessada
 automaticamente; o handoff continua visível via `listarHandoffs`/`obterHandoff` como
 mecanismo de segurança de segunda camada (nunca dependência única).
- **Sem confirmação de entrega além do HTTP 2xx** — um webhook que aceita a requisição (200) mas
 falha a jusante (ex.: canal do Slack mal configurado) não é detectado por este módulo.
- **Webhook genérico, não um provedor específico** — o operador precisa apontar
 `AGENT_HANDOFF_ALERT_WEBHOOK_URL` para um endpoint real (Slack Incoming Webhook, gateway de
 e-mail, n8n) — nenhuma integração de canal específico foi construída nesta missão (fora de
 escopo: "não integrar WhatsApp em produção").
- **Não conectado a nenhum bootstrap de produção** — o canal WhatsApp (`whatsappChannelAdapter.js`)
 permanece foundation-only; `criarAdapterWhatsapp` não tem nenhum chamador em produção hoje
 (confirmado por leitura de código), então este mecanismo de alerta, embora real e testado, ainda
 não está "ligado" em nenhum ambiente ao vivo — coerente com a restrição da missão de não integrar
 WhatsApp em produção.
- **Sem observabilidade agregada** — cada alerta é um evento isolado; não existe painel/dashboard de
 handoffs pendentes (fora de escopo desta missão, mesmo gap já registrado como P-027-4/RT-001).

## 6. Arquivos

| Arquivo | Papel |
|---|---|
| `apps/agent-runtime/src/isa/channel/whatsapp/iwaHandoff.js` | Registro de estado puro (existente, Missão 014; estendido nesta missão com `agentId`, `resolucao`, `alertaStatus`, `registrarResultadoAlerta`) |
| `apps/agent-runtime/src/isa/channel/whatsapp/iwaHandoffAlert.js` | Novo — dispatcher de alerta real (webhook HTTP genérico) |
| `apps/agent-runtime/src/isa/channel/whatsapp/whatsappChannelAdapter.js` | Ponto de integração — dispara o alerta logo após abrir o handoff |
| `apps/agent-runtime/src/isa/channel/whatsapp/index.js` | Exports públicos atualizados |
| | Novo — 8 testes do dispatcher isolado |
| | Estendido — 8 testes novos do registro (`agentId`/`alertaStatus`/`resolucao`) |
| | Estendido — 3 testes novos de integração ponta a ponta |

## 7. Como validar

1. `cd apps/agent-runtime && npx vitest run test/iwaHandoff.test.js test/iwaHandoffAlert.test.js test/whatsappEscalation.test.js`.
2. Cenário manual (ambiente real futuro): configurar `AGENT_HANDOFF_ALERT_WEBHOOK_URL` apontando
 para um Incoming Webhook de teste (ex.: `https://hooks.slack.com/services/...` ou um endpoint de
 captura como `webhook.site`); provocar um handoff (mensagem que force
 `STATUS_SAIDA.APROVACAO_NECESSARIA`); confirmar recebimento do payload mínimo no destino.
3. Cenário de falha: apontar para uma URL inválida/indisponível; confirmar que a resposta ao usuário
 no WhatsApp continua normal e que `alertaStatus` do handoff fica `FALHA`.
