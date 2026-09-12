# SESSION-PRIVACY.md — Missão 025 (ISA Conversational Runtime + Session Real)

## 1. O que a sessão armazena (e o que nunca armazena)

Armazena: metadados de ciclo de vida (`channel`, `externalConversationId`,
`actorTipo`/`actorId`/`actorStatus`, timestamps, `turnCount`, `status`) e
um array pequeno (≤5, `MAX_REFERENCIAS`) de referências OPACAS
`{tipo, id, agentId, turno, resolvidoEm}`.

Nunca armazena: nome, CPF/documento, telefone, endereço, texto de
mensagem, conteúdo de proposta/contrato/paciente, ou qualquer campo de
negócio além do `id` opaco. Ver `MULTI-TURN-CONTEXT.md` §2-3.

## 2. Retenção — TTL de inatividade, não retenção indefinida

`TTL_PADRAO_MS = 30 minutos` de inatividade (`isaSession.js`) — uma
sessão sem nenhum turno novo por 30 minutos é marcada `EXPIRADA` na
PRÓXIMA tentativa de reuso (verificação preguiçosa, não um job
agendado) e nunca mais reutilizada; um novo turno com o mesmo
`sessionId` cria uma sessão nova, sem herdar `context`.

**Isto NÃO é uma política de retenção de dados definitiva.** É um limite
técnico de "por quanto tempo uma conversa é considerada a MESMA
conversa" — não decide por quanto tempo o REGISTRO `agent_isa_sessoes`
(mesmo `EXPIRADA`/`ENCERRADA`) permanece no PocketBase, nem estabelece
uma política de exclusão automática de registros antigos.

## 3. PENDENTE — decisão jurídica/DPO de retenção definitiva

Marcado explicitamente **PENDENTE**, conforme enunciado secão 12 ("se a
decisão jurídica/DPO ainda estiver pendente: marcar PENDENTE" — nunca
assumir retenção indefinida por omissão):

- Por quanto tempo um registro `agent_isa_sessoes` `ENCERRADA`/`EXPIRADA`
 deve ser mantido antes de exclusão definitiva (ex.: 30/90/180 dias)?
- Existe uma obrigação legal (LGPD, contrato de Home Care) de reter
 trilha de conversação por um período mínimo, ou de excluir a pedido do
 titular?
- Um mecanismo de exclusão em lote (job agendado) não existe nesta
 missão — nenhum foi pedido pelo enunciado, e criar um sem uma política
 de retenção definida seria "inventar capacidade" fora de escopo.

Nenhuma decisão foi tomada nem assumida sobre estes pontos. Ver
`DECISIONS.md` D-153 e a tabela de pendências (PD-56).

## 4. Reset/encerramento a pedido do usuário (enunciado secão 7)

`action: 'reset'` e `action: 'end'` (via `POST /api/isa/message`, ver
`ISA-API.md`) dão ao usuário controle explícito e imediato sobre o
próprio contexto — reset cria uma sessão nova (isolamento completo por
construção: nunca "limpa" a linha atual, sempre uma linha nova); end
encerra sem criar substituta. Ambos operam apenas sobre uma sessão que o
CHAMADOR realmente possui (ver `SESSION-SECURITY.md` "Ownership").

## 5. Minimização de dados na trilha de auditoria

`channelAudit.js` (canal) e `isaAudit.js` (nível ISA) nunca gravam
conteúdo de mensagem, nome, ou dado de negócio resolvido — apenas
metadados e contagens (`referenciasContextoUsadas` é um NÚMERO, nunca o
array). Ver `SESSION-SECURITY.md` item 9 e `CONVERSATIONAL-OBSERVABILITY.md`.

## 6. Arquivos

`apps/agent-runtime/src/isa/isaSession.js` (`TTL_PADRAO_MS`,
`resetarSessao`, `encerrarSessao`) ·
`apps/pocketbase/pb_migrations/1787600200_233_created_agent_isa_sessoes.js`.
