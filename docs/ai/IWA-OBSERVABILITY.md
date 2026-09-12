# IWA-OBSERVABILITY.md — Observabilidade do Canal WhatsApp (Missão 013)

> Enunciado, seção 9: mensagens recebidas; mensagens processadas; duplicidades; falhas; latência;
> status de envio; correlationId; agentId; provider; route; resultado.

## 1. Eventos de auditoria de canal (`channelAudit.js`, estendido)

| Evento | Quando | Novo nesta missão? |
|---|---|---|
| `RECEBIDO` | Mensagem de entrada aceita, antes de chamar a ISA | Não (Missão 012) |
| `ENTRADA_INVALIDA` | Payload malformado | Não |
| `AUTENTICACAO_NEGADA` | Assinatura do webhook inválida | Não |
| `LIMITE_EXCEDIDO` | Rate limit estourado | Não |
| `DUPLICATA` | wamid já processado (dedup) | Não |
| `PROCESSADO_ISA` | ISA devolveu um resultado (qualquer estado) | Não |
| `STATUS_RECEBIDO` | Callback de status de entrega (`sent`/`delivered`/`read`/`failed`) recebido | **Sim** |
| `OUTBOUND_ENVIADO` | Resposta enviada com sucesso ao usuário via Graph API | **Sim** |
| `OUTBOUND_FALHA` | Tentativa de envio falhou (cada tentativa, com classificação) | **Sim** |
| `ESCALONAMENTO_HUMANO` | Resposta da ISA exigiu aprovação humana (contrato, `WHATSAPP-INBOUND.md` §4) | **Sim** |

Cada registro carrega: `correlationId` (nível de canal, casável com `auditRef.correlationId` da
ISA), `agentId` (`IWA`), canal (`'whatsapp'`), `identidadeStatus` (nunca o objeto completo),
`mensagemMetadata` (`{tamanho, temAnexos}` — nunca o texto), resultado, erro (quando houver),
timestamp — mesma forma de registro já usada pela Missão 012, apenas com os 4 eventos novos acima.

## 2. Duplicidade

Cada replay do mesmo wamid gera exatamente 1 registro `DUPLICATA` adicional — nunca reprocessa a
mensagem nem gera um novo `RECEBIDO`/`PROCESSADO_ISA`. Testado com verificação de contagem exata de
eventos (`whatsappChannelAdapter.test.js`).

## 3. Falhas e latência

Falhas de envio (`OUTBOUND_FALHA`) carregam a classificação (`PERMANENTE`/`TRANSITÓRIO`) e o número
da tentativa — permite reconstruir, a partir da trilha de auditoria, quantas tentativas de retry
ocorreram para uma mensagem específica. Latência de ponta-a-ponta (webhook recebido → resposta
enviada) não tem um campo dedicado nesta missão — pode ser derivada dos `timestamp`s de `RECEBIDO`
e `OUTBOUND_ENVIADO`/`OUTBOUND_FALHA` para a mesma `correlationId`; um campo de latência calculado
explicitamente fica **PENDENTE** para quando houver um painel de observabilidade real consumindo
esta trilha (nenhum painel existe hoje — fora do escopo desta missão).

## 4. Status de envio (delivery)

Callbacks de status (`sent`/`delivered`/`read`/`failed`) do provider são auditados
(`STATUS_RECEBIDO`) mas **nunca roteados para a ISA** — não são uma mensagem de um usuário, são um
retorno assíncrono sobre uma mensagem que nós enviamos (ver `WHATSAPP-INBOUND.md` §1, passo 4).
Cruzar esse status com o `OUTBOUND_ENVIADO` correspondente (usando o wamid de saída) para produzir
uma métrica de "taxa de entrega" fica **PENDENTE** — não implementado nesta missão, sem consumidor
definido.

## 5. `provider` / `route` / `resultado`

`provider` é implicitamente `'whatsapp-cloud-api'` em todo registro desta missão (não há
multiplicidade de provider a distinguir ainda — ver `WHATSAPP-PROVIDER-DECISION.md` §1). `route` e
`resultado` continuam vindo da trilha de auditoria da própria ISA (`isaAudit.js`, Missão 011,
inalterado) — `route.dominios` (ex.: `['OPERATIONS']`) e `resultado.tipo`
(`CONFIRMADO`/`PENDENCIA`/`ERRO`/`APROVACAO_NECESSARIA`), acessíveis pela mesma `correlationId` que
casa as duas trilhas.

## 6. Estado de implementação

Implementado e testado — 4 eventos novos de auditoria de canal, duplicidade com contagem exata,
classificação de falha em cada tentativa, correlationId consistente entre as duas trilhas
(`whatsapp.e2e.test.js`, `whatsappChannelAdapter.test.js`). Latência calculada e cruzamento
status-de-entrega×envio ficam PENDENTES, sem consumidor/painel definido nesta missão.
