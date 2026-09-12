# ISA-CHANNEL-INTEGRATION.md — Como o Canal se Conecta à Fundação ISA (Missão 012)

> Ver `ISA-IMPLEMENTATION.md` (Missão 011) para a fundação em si. Este documento é o "mapa de
> emenda" entre a camada nova (`isa/channel/*.js`) e a camada congelada (`isa/*.js`).

## 1. Regra de ouro: zero alteração na Missão 011

Nenhum dos 11 módulos de `apps/agent-runtime/src/isa/*.js` foi tocado nesta missão. Toda a
integração acontece por COMPOSIÇÃO: o adaptador de canal chama as funções públicas já existentes,
exatamente como qualquer outro chamador (ex.: um teste) chamaria.

## 2. Pontos de integração exatos

| Camada de canal | Chama | Módulo Missão 011 |
|---|---|---|
| `channelContract.CANAIS_SUPORTADOS` | reexporta | `isaIngress.CANAIS_SUPORTADOS` — uma lista única, nunca duplicada. |
| `channelContract.paraIsaIngress(envelopeCanal)` | produz o payload de | `isaIngress.normalizarIngress` (chamado dentro de `isaCore.processarSolicitacao`). |
| `apiChannelAdapter.processarRequisicao` | chama diretamente | `isaCore.processarSolicitacao(payload, isaOpts)` — o ÚNICO ponto de entrada público da Missão 011. |
| `channelResponse.consolidarRespostaCanal` | traduz o retorno de | `isaCore.processarSolicitacao` (`ESTADOS_PROCESSAMENTO`) + `isaResponse.consolidarResposta` (`TIPOS_RESPOSTA`). |
| `channelSession` | usa como chave | `resultadoIsa.identidade` (o objeto já resolvido por `isaIdentity.resolverIdentidade`, nunca recalculado). |

## 3. `correlationId` — dois identificadores, nunca confundidos

- `envelopeCanal.correlationId` (formato `isa:channel:<uuid>`, ou o valor que o chamador informou)
 — é o correlationId de NÍVEL DE CANAL, devolvido como `correlationId` no contrato de saída
 (seção 7) e usado como chave estável de idempotência/replay.
- `resultadoIsa.correlationId` (formato `corr:ISA:<...>`, gerado pelo Policy Layer dentro de
 `isaFoundation.autorizarExecucaoIsa`, Missão 011) — é o correlationId INTERNO da ISA, exposto
 apenas dentro de `auditRef.correlationId` no contrato de saída, para quem precisar cruzar com
 `isa/isaAudit.js`.

Esta distinção existe porque uma resposta de REPLAY (que nunca chega a chamar a ISA de novo) ainda
precisa devolver o MESMO `correlationId` de canal da primeira vez — o que só é possível se o
`correlationId` de nível superior nunca depender de a ISA ter sido de fato invocada.

## 4. Duas trilhas de auditoria, uma referenciando a outra

`isa/isaAudit.js` (Missão 011) audita o NÍVEL ISA — só é alcançável quando o pipeline chega pelo
menos a INGRESS. `isa/channel/channelAudit.js` (Missão 012) audita o NÍVEL CANAL — cobre também
desfechos que NUNCA alcançam a ISA (autenticação negada, rate limit, duplicata, entrada de canal
inválida). Quando um evento de canal de fato chama a ISA, o registro de `channelAudit.js` carrega
`auditRefIsa` apontando para o `auditId` correspondente em `isaAudit.js` — nunca duplica o conteúdo
da trilha ISA, apenas referencia. Ver `OMNICHANNEL-SECURITY.md` §5.

## 5. Estado de implementação

Integração completa e testada — `channel.e2e.test.js` (8 casos) exercita o caminho inteiro
Canal→ISA→Resposta, incluindo os dois correlationIds e as duas trilhas de auditoria, sem nenhuma
alteração no código da Missão 011 (confirmado por zero regressão nos 66 testes daquela missão).
