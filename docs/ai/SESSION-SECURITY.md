# SESSION-SECURITY.md — Missão 025 (ISA Conversational Runtime + Session Real)

Mapa dos 9 vetores exigidos pelo enunciado secão 8 → mecanismo concreto →
teste automatizado. Nenhum item depende de "o LLM se comportar bem" —
cada um tem uma camada determinística.

| # | Vetor | Mecanismo | Teste |
|---|---|---|---|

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
