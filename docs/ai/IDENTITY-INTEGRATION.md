# Integração de Identidade do Canal com a ISA

> Ver `ISA-IDENTITY.md` (`isaIdentity.resolverIdentidade`) para a resolução em si. Este documento
> cobre APENAS a fronteira: como a entrada de um canal chega até aquela resolução, e como cada
> desfecho de identidade é tratado.

## 1. Dois níveis de "autorização" — nunca confundidos

| Nível | O que decide | Onde |
|---|---|---|
| **Requisição** | Este CHAMADOR (o processo/integração que fala com a API) tem credencial válida? | `apiChannelAdapter.autenticar` — Bearer token, seção 8. Falha = **401**, a requisição inteira é recusada, nunca chega a `channelContract`/ISA. |
| **Identidade do remetente** | Quem é a PESSOA/ENTIDADE em nome de quem a mensagem foi enviada? | `isaIdentity.resolverIdentidade` — CONFIRMADO/PENDENTE, nunca inferido. |

**Nunca inferir identidade sem evidência.** O adaptador de canal não tenta adivinhar identidade a
partir de token de API, IP, ou qualquer outro metadado de transporte — só repassa o que o PAYLOAD
trouxe explicitamente em `identity`/`sender`.

## 2. Comportamento por desfecho de identidade

| Caso | Onde é decidido | Resultado |
|---|---|---|
| **Válida** | `identity: {tipo, id}` completo no payload → `channelContract.classificarIdentidadeCanal` = `'valida'` | Atravessa para `isaIngress`/`isaIdentity` normalmente → `STATUS_IDENTIDADE.CONFIRMADO`. |
| **Desconhecida** | Só `sender` (sem `identity`) | Atravessa normalmente → `STATUS_IDENTIDADE.PENDENTE`. |
| **Usuário não autorizado** | A REQUISIÇÃO teve token válido, mas o AGENTE de domínio nega a ação (Policy Layer, ex.: agente inativo) | Não é um caso de IDENTIDADE — é o Policy Layer negando a ação em si. Aparece como `resposta.tipo = ERRO` (erro `PolicyDenyError`) ou `NEGADO` (ISA inteira desativada), nunca como uma categoria própria de identidade. |

## 3. Fronteira de responsabilidade

Toda a lógica de resolução vive em `isaIdentity.js`; a camada de canal não a duplica nem a
modifica.
