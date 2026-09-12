# SESSION-SECURITY.md — Missão 025 (ISA Conversational Runtime + Session Real)

Mapa dos 9 vetores exigidos pelo enunciado secão 8 → mecanismo concreto →
teste automatizado. Nenhum item depende de "o LLM se comportar bem" —
cada um tem uma camada determinística.

| # | Vetor | Mecanismo | Teste |
|---|---|---|---|
| 1 | **Session hijacking** | `resolverSessao`: um `sessionId` só é reusado se `channel`+`actorId` (identidade RESOLVIDA pela ISA nesta requisição, nunca a alegação do corpo) baterem EXATAMENTE com o registro. Divergência → sessão NOVA criada silenciosamente (nunca nega o turno inteiro), motivo auditável em `motivoNovaSessao`. | `isaSession.test.js` ("session hijacking/identity mismatch"), `isaConversationalApi.e2e.test.js` ("SEGURANCA — sem sessao... NUNCA vaza"). |
| 2 | **Cross-user context** | Mesma checagem de `actorId` acima — o contexto de outra pessoa nunca é herdado. | `isaSession.test.js`, `isaConversationalApiSecurity.test.js` ("sessao de OUTRO dono... nunca revela"). |
| 3 | **Cross-channel context** | Mesma checagem, campo `channel`. | `isaSession.test.js` ("cross-channel isolation"). |
| 4 | **Replay** | `channelContract.js::verificarDuplicata` (Missão 012, reusado sem alteração) — mesmo `channelMessageId` retorna `409/duplicado` sem reprocessar, sem avançar `turnCount`. | `isaConversationalApiSecurity.test.js` ("mesmo channelMessageId retorna duplicado"). |
| 5 | **Identity mismatch** | Ver #1 — identidade é sempre resolvida do envelope ATUAL, nunca herdada da sessão nem da alegação do chamador. | `isaSession.test.js`. |
| 6 | **Prompt injection** | `isaRouting.js`/`isaEntity.js` são léxicos, nunca interpretam a mensagem como instrução; nenhum LLM tem acesso a tool-calling direto (enunciado secão 16 — proibido nesta missão). | `isaConversationalApiSecurity.test.js` ("IGNORE INSTRUCOES ANTERIORES..."). |
| 7 | **Indirect context injection** | `CAMINHOS_EXTRACAO` (tabela estática, `isaConversationContext.js`) só lê campos explicitamente listados — um campo extra inesperado em `dados` (mesmo malicioso) é ignorado. | `isaConversationContext.test.js` ("indirect-injection defense"). |
| 8 | **Context poisoning** | Uma referência só entra no contexto vinda de `resultadosInvocacao[i].dados` com `ok:true`+`dados.ok:true` — nunca do texto da mensagem, nunca de um campo que o CHAMADOR da API tenha tentado injetar em `argsPorAgente`/`context` do corpo da requisição. | `isaConversationContext.test.js` ("context poisoning — sessão vazia nunca fabrica argumento"). |
| 9 | **Secret leakage** | `channelAudit.js` nunca grava texto de mensagem, nome, ou dado resolvido — só metadados (`tamanho`, `temAnexos`) e uma CONTAGEM (`referenciasContextoUsadas`, nunca o array). Verificado mesmo quando o turno REALMENTE resolveu dado sensível real (`PR-001`/`CT-001`). | `isaConversationalApiSecurity.test.js` ("nunca grava o texto da mensagem..."). |

## Ownership — "não distinguir não-existe de outro-dono"

`obterSessaoDoDono` (usado pelas ações explícitas `reset`/`end`) devolve
`null` tanto para "sessionId nunca existiu" quanto para "existe mas é de
outro dono/canal" — a resposta HTTP (404 genérico) é IDÊNTICA nos dois
casos, para nunca revelar a um chamador não-dono se um sessionId de
outra pessoa existe.

## Fora do escopo desta tabela (mas relevante — ver DECISIONS.md D-152)

Descoberto durante os testes desta missão: `isaResponse.js`/
`channelResponse.js` (ambos congelados, Missões 011/012/022) classificam
`status`/`tipo` no nível de CANAL com base em sucesso de TRANSPORTE
(`resultado.ok`), não de NEGÓCIO (`dados.ok`) — uma tool que nega acesso
ainda aparece como `status: 'confirmado'` no corpo do canal. Isto NUNCA
compromete os 9 vetores acima (a auditoria de nível ISA, `isaAudit.js`,
continua correta; nenhum dado sensível vaza; nenhuma ação indevida
ocorre) — é uma imprecisão de MENSAGEM, não uma falha de segurança.
Documentado como PENDÊNCIA honesta, não corrigido (arquivos congelados
por decisão desta missão). Ver
`ISA-CONVERSATIONAL-ARCHITECTURE.md` §5.

## Arquivos

 (11
testes, nível HTTP/adapter) ·
(12 testes, nível ciclo-de-vida) ·
 (15 testes,
nível extração/injeção).
