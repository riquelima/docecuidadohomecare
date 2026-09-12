# ISA Approval Model — Missão 038

> Formaliza o modelo de aprovação (Human-in-the-loop) exigido pela fórmula de autonomia de
> `ISA-AUTONOMY-MODEL.md` (Missão 037C: CAPABILITY+IDENTITY+ROLE+POLICY+PERMISSION+RISK+CONTEXT+
> **APPROVAL**=PERMITTED ACTION). Documento apenas — nenhum código foi alterado (fila real de
> aprovação/UI é mudança estrutural, fora da autorização da seção 33 desta missão).

## 1. O que já existe (fundação real, Missão 007, `approvalLayer.js`)

- `solicitarAprovacao({agentId, acao, motivo, dadosRelevantes, risco, correlationId, ttlMs})` —
 cria um registro `PENDENTE`; **fail-closed**: só aceita `risco` HIGH/CRITICAL (LOW/MEDIUM nunca
 entram na fila).
- `obterAprovacao(approvalId)` — aplica expiração automática (`EXPIRADO`) ao ler, se o prazo (TTL
 default 24h) já passou.
- `decidirAprovacao({approvalId, aprovadorId, decisao})` — `APROVADO`/`REJEITADO`; nunca sobrescreve
 um estado terminal; nunca aceita decisão anônima (`aprovadorId` obrigatório).
- Mirror persistente opcional (`approvalStore.js`, Missão 030) — best-effort, fire-and-forget,
 puramente informativo (nunca autoriza nada por si só).
- **Nenhuma função executa a ação solicitada.** Isso é responsabilidade exclusiva de quem chamou
 `policyLayer.js` e recebeu a negação — a aprovação apenas registra o pedido para revisão humana.

## 2. O gap real (por que este documento existe)

`approvalLayer.js` é a **fundação de dados**, não o fluxo de produto completo:

| Peça | Estado |
|---|---|
| Estrutura de dados + ciclo de vida (PENDENTE→APROVADO/REJEITADO/EXPIRADO) | ✅ Implementada e testada (12 testes, `approvalLayer.test.js`) |
| Chamada automática por `policyLayer.js` ao negar ação HIGH/CRITICAL | Ver `HUMAN-IN-THE-LOOP.md` — fluxo desenhado |
| Notificação real a um humano (e-mail/push/webhook) | ❌ Não existe — `ARCHITECTURAL-RISKS.md` RT-002 (ALTO, P0): "mecanismo de segurança central de HITL é hoje decorativo em termos de alerta" |
| Tela/fila onde um coordenador vê e decide pendências | ❌ Não existe — decisão de produto, fora do escopo técnico puro |
| **Aprovação por perfil de usuário** (quem pode aprovar o quê) | ❌ Não modelado — hoje `aprovadorId` é um identificador livre, sem checagem de papel/RBAC |
| Nenhum agente hoje classifica ação acima de LOW | Confirmado (`agentRegistry.js` — todos os agentes reais em produção/piloto são LOW) — a fila nunca foi exercitada com um pedido real |

## 3. Modelo formal proposto (design, não implementado)

Aprovação é acionada quando `policyLayer.js` classifica uma ação como excedendo a autonomia do
agente **e** o risco da capability (via `ISA-RISK-MODEL.md`) é HIGH/CRITICAL. O aprovador correto
não é um `aprovadorId` livre — deve ser resolvido pelo **Autonomy/Profile Model** (Missão 038 seção
8): um usuário com papel RBAC compatível com o domínio da capability (ex.: `financeiro` aprova
capacidades do domínio Financeiro; `coordenacao` aprova capacidades de Escalas/Pacientes). Isso
ainda não é verificado em `decidirAprovacao()` — é uma extensão aditiva futura (adicionar
`papeisAprovadoresPermitidos` à capability, validar `aprovadorId` contra o papel RBAC real do
usuário antes de aceitar a decisão), nunca uma reescrita da fundação atual.

## 4. Por que não foi implementado nesta missão

Enunciado, seção 33, lista explicitamente como algo que **NÃO** deve ser auto-implementado:
"aumento de autonomia automática" e "aprovação automática". Uma fila real de aprovação com
notificação e checagem de papel é infraestrutura operacional nova com efeito real sobre quem pode
autorizar o quê — exatamente o tipo de mudança que a seção 33 reserva para
DESIGN+SPECIFICATION+PLAN. RT-002 já está catalogado como P0 antes de qualquer piloto com
escalonamento habilitado; este documento não rebaixa nem eleva essa prioridade, apenas formaliza o
desenho do que falta.

## 5. Rastreabilidade

- Base real: `approvalLayer.js` (Missão 007), `approvalStore.js` (Missão 030), `HUMAN-IN-THE-LOOP.md`.
- Gap confirmado: `ARCHITECTURAL-RISKS.md` RT-002.
- Autorização: Missão 038 seção 8 (Autonomy/Profile) e seção 33 (não auto-implementar aprovação).
- Decisão: `DECISIONS.md` §95 (D-278).

## 6. Correção — Missão 039 (Governance Consistency Audit)

A caracterização de RT-002 na §2 acima ("Não existe — mecanismo de segurança central de HITL é hoje
decorativo") estava **desatualizada** — repetia o texto pré-Missão 029 de `ARCHITECTURAL-RISKS.md`
sem cruzar com `DECISIONS.md` §79-80. Status real, reverificado por código e teste na Missão 039: o
mecanismo (`iwaHandoffAlert.js`) **existe, está testado (8/8) e está com fiação real** em
`whatsappChannelAdapter.js` — o problema real é que `AGENT_HANDOFF_ALERT_WEBHOOK_URL` não está
configurada no `.env` real, então nenhum alerta é efetivamente enviado hoje. Isso não muda a
conclusão prática (nenhum humano é notificado hoje), mas muda o diagnóstico: falta configuração, não
falta código. Detalhe completo em `GOVERNANCE-CONSISTENCY-AUDIT.md` §2.
