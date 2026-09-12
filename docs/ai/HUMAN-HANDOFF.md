# HUMAN-HANDOFF.md — Contrato IWA → ISA → HUMANO (Missão 014)

> Enunciado, seção 4. Módulo: `apps/agent-runtime/src/isa/channel/whatsapp/
> iwaHandoff.js`. Substitui o sinalizador plano de `WHATSAPP-INBOUND.md` §4
> (Missão 013) por um contrato completo — mesmo evento de auditoria
> (`ESCALONAMENTO_HUMANO`), payload enriquecido.

## 1. Por que um módulo separado de `approvalLayer.js`

`agent-os-core/approvalLayer.js` (Missão 007) registra um **pedido de
aprovação de AÇÃO** (HIGH/CRITICAL excedendo a autonomia de um agente).
`iwaHandoff.js` registra que uma **CONVERSA** precisa de atenção humana —
um conceito diferente. Fundir os dois violaria o NÃO FAZER desta missão
("não aumentar autonomia da ISA") ao sugerir que um handoff de conversa é
uma via de elevação de autonomia — não é. Nenhuma linha deste módulo
concede execução de nenhuma ação; ele apenas registra, atribui e resolve
um pedido de atenção humana, no mesmo espírito de "fundação, não
infraestrutura completa" já usado por `approvalLayer.js` (Missão 007) e
reafirmado pelo próprio enunciado desta missão ("não implementar
atendimento humano completo se não existir infraestrutura").

## 2. Contrato (enunciado, seção 4)

| Campo do enunciado | Campo no código | Observação |
|---|---|---|
| Motivo da escalada | `motivo` | Obrigatório — nunca um handoff sem motivo |
| Prioridade | `prioridade` | `BAIXA`/`MEDIA`/`ALTA`/`CRITICA` — nunca inventada: derivada do(s) domínio(s) roteados (`derivarPrioridade`, §3) ou explícita |
| Contexto transferido | `contextoTransferido` | Objeto livre, mas nesta missão só carrega metadados de roteamento (domínios, status de identidade) — nunca texto de mensagem |
| Agente responsável | `agenteResponsavel` | `null` até `atribuirHandoff` ser chamado — nenhuma atribuição automática (não existe fila/UI real) |
| Estado da conversa | `estadoConversa` | `ABERTO` → `EM_ATENDIMENTO` → `RESOLVIDO`/`RETORNADO_AO_AGENTE` |
| Retorno ao agente | `retornoAoAgente` | `null`/`false`/`true` — `resolverHandoff(id, {retornoAoAgente:true})` sinaliza que a conversa pode voltar ao fluxo automático |
| Auditoria | evento `ESCALONAMENTO_HUMANO` (`channelAudit.js`) | Payload inclui `handoffId`, permitindo cruzar a trilha de canal com o registro de handoff |

## 3. Quando um handoff é aberto

Único gatilho desta fundação: `respostaCanal.status ===
STATUS_SAIDA.APROVACAO_NECESSARIA` (mesmo gatilho da Missão 013) — a ISA
identificou que a ação exigiria autonomia MEDIUM/HIGH, além do teto LOW
desta fundação. `derivarPrioridade(dominios)` é uma heurística
DOCUMENTADA, não uma regra de negócio inventada: domínios com implicação
financeira/contratual direta (`FINANCE`, `CONTRACTS`) recebem `ALTA`, os
demais `MEDIA`. **Nenhum handoff é classificado `CRITICA`
automaticamente** — essa prioridade fica reservada para escalonamento
manual futuro, quando houver de fato um humano/UI decidindo isso; esta
fundação nunca se auto-atribui o nível mais alto.

### "Casos críticos nunca devem permanecer somente com IA" (enunciado)

Nesta fundação, "crítico" é operacionalizado como: qualquer resultado
`APROVACAO_NECESSARIA` SEMPRE abre um handoff (nunca é apenas informado ao
usuário e esquecido) — a mensagem de resposta ainda é enviada (o usuário
sabe que há uma pendência), e o registro do handoff garante que a
pendência é rastreável e não desaparece silenciosamente. A vinculação a
um humano REAL (fila, notificação, SLA) é infraestrutura que não existe
neste projeto — fica **PENDENTE**, registrada explicitamente, nunca
simulada como se existisse.

## 4. Ciclo de vida (v0 — em memória de processo)

Mesmo racional de `approvalLayer.js` (Missão 007): promover para uma
collection real do PocketBase (com UI de fila de atendimento) é trabalho
de uma missão futura, quando houver de fato infraestrutura de atendimento
humano. `solicitarHandoff` → `atribuirHandoff` (quando um humano assume) →
`resolverHandoff` (com ou sem retorno ao agente automático). Nenhuma
função executa a ação de negócio original — isso segue bloqueado pela
mesma `APROVACAO_NECESSARIA` que gerou o handoff.

## 5. Estado de implementação

Implementado e testado — 11 testes unitários (`iwaHandoff.test.js`:
contrato completo, validações fail-closed, ciclo de vida, heurística de
prioridade) + integração real em `whatsappEscalation.test.js` (verifica
que o handoff é aberto com os campos corretos a partir de um resultado
`APROVACAO_NECESSARIA` real do pipeline, e que o audit de canal referencia
o `handoffId`).
