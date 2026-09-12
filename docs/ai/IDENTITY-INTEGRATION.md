# IDENTITY-INTEGRATION.md — Integração de Identidade do Canal com a ISA (Missão 012)

> Ver `ISA-IDENTITY.md` (Missão 011, `isaIdentity.resolverIdentidade`, inalterado) para a resolução
> em si. Este documento cobre APENAS a fronteira nova: como a entrada de um canal chega até aquela
> resolução, e os 4 comportamentos exigidos pelo enunciado (seção 4): válida, desconhecida,
> ambígua, não autorizada.

## 1. Dois níveis de "autorização" — nunca confundidos

| Nível | O que decide | Onde |
|---|---|---|
| **Requisição** | Este CHAMADOR (o processo/integração que fala com a API) tem credencial válida? | `apiChannelAdapter.autenticar` — Bearer token, seção 8. Falha = **401**, a requisição inteira é recusada, nunca chega a `channelContract`/ISA. |
| **Identidade do remetente** | Quem é a PESSOA/ENTIDADE em nome de quem a mensagem foi enviada? | `isaIdentity.resolverIdentidade` (Missão 011) — CONFIRMADO/PENDENTE, nunca inferido. |

**Nunca inferir identidade sem evidência (enunciado, princípio herdado da Missão 011).** O
adaptador de canal não tenta adivinhar identidade a partir de token de API, IP, ou qualquer outro
metadado de transporte — só repassa o que o PAYLOAD trouxe explicitamente em `identity`/`sender`.

## 2. Os 4 comportamentos exigidos

| Caso | Onde é decidido | Resultado |
|---|---|---|
| **Válida** | `identity: {tipo, id}` completo no payload → `channelContract.classificarIdentidadeCanal` = `'valida'` | Atravessa para `isaIngress`/`isaIdentity` normalmente → `STATUS_IDENTIDADE.CONFIRMADO` (Missão 011). |
| **Desconhecida** | Só `sender` (sem `identity`) | Atravessa normalmente → `STATUS_IDENTIDADE.PENDENTE` (Missão 011, sem alteração). |
| **Ambígua** | `identity` presente mas incompleto (só `tipo` OU só `id`) | **Rejeitado no CANAL** — `ChannelValidationError`, HTTP 400, `status: 'entrada_invalida'`. Nunca repassado como identidade parcial para a ISA (impediria `isaIdentity` de decidir corretamente entre CONFIRMADO/PENDENTE com um dado malformado). Testado explicitamente (`apiChannelAdapter.test.js`: "identidade ambígua é recusada... nunca repassada adiante"). |
| **Usuário não autorizado** | A REQUISIÇÃO teve token válido, mas o AGENTE de domínio nega a ação (Policy Layer, ex.: agente inativo) | Não é um caso de IDENTIDADE — é o Policy Layer (Missão 005/011) negando a ação em si. Aparece como `resposta.tipo = ERRO` (erro `PolicyDenyError`) ou `NEGADO` (ISA inteira desativada), nunca uma categoria nova inventada nesta missão. |

## 3. Estado de implementação

Comportamento implementado e testado (`apiChannelAdapter.test.js` "identidade (seção 4)": válida
atravessa e confirma; ambígua é recusada; desconhecida processa normalmente como PENDENTE).
`isaIdentity.js` (Missão 011) permanece **sem nenhuma alteração de código**.
