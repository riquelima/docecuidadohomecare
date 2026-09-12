# HUMAN-IN-THE-LOOP.md — Fundação de Aprovação para HIGH/CRITICAL (Missão 007, Etapa 4)

> **FUNDAÇÃO IMPLEMENTADA — não uma tela de aprovação real, nem nenhuma ação HIGH/CRITICAL sendo
> executada.** Resolve PD-15 (Missão 005): "Construir o fluxo de Human-in-the-loop... depende de
> decisão de produto (onde/como o aprovador vê a fila) — fora do escopo técnico puro". Esta missão
> entrega o contrato de dados e ciclo de vida; a UI de aprovação e a promoção para collection
> persistida continuam PENDENTES, por desenho. Código:
> `apps/agent-os-core/src/approvalLayer.js` (12 testes).

## 1. Por que esta é a etapa mais sensível da missão (e como o enunciado foi respeitado)

O enunciado exige simultaneamente: "implementar fundação de aprovação para HIGH/CRITICAL" (Etapa 4) e
"não implementar HIGH/CRITICAL" (NÃO FAZER) e "não conceder HIGH/CRITICAL a IOPS ou IESC" (Etapa 4).
A resolução: a fundação **formaliza a rejeição**, nunca a concessão. `approvalLayer.solicitarAprovacao`
é chamada automaticamente pelo Policy Layer **somente dentro do caminho de negação** — o
`PolicyDenyError` é lançado de qualquer forma, sempre; o registro de aprovação existe apenas para que
um humano tenha, mais tarde, um artefato consultável e auditável do que foi pedido e negado. Nenhuma
chamada desta missão executa a ação solicitada.

## 2. Modelo de dados (`ESTADOS_APROVACAO`, `solicitarAprovacao`)

| Campo | Obrigatório | Descrição |
|---|---|---|
| `approvalId` | gerado | `apv:<agentId>:<uuid>` — único, gerado no momento da solicitação |
| `agentId` | sim | agente que teve a ação negada |
| `acao` | sim | nome/identificador da ação classificada HIGH/CRITICAL |
| `motivo` | sim | texto gerado automaticamente pelo Policy Layer (por que a ação excede a autonomia atual) |
| `dadosRelevantes` | não (default `{}`) | contexto adicional (ex.: `{nivelAcao, autonomiaAtual}`) |
| `risco` | sim, `'HIGH'\|'CRITICAL'` | fail-closed: qualquer outro valor lança erro na criação |
| `correlationId` | não | para correlacionar com a auditoria de execução, quando existir |
| `status` | gerido internamente | `PENDENTE → APROVADO\|REJEITADO\|EXPIRADO` (nunca volta a `PENDENTE`) |
| `aprovadorId` | preenchido só na decisão | fail-closed: `decidirAprovacao` lança se ausente — nunca uma decisão anônima |
| `criadoEm`/`expiraEm`/`decisaoEm` | geridos internamente | timestamps ISO; `expiraEm` default 24h (`ttlMs` configurável por chamada) |

## 3. Ciclo de vida

```
solicitarAprovacao → PENDENTE
 │
 ├── decidirAprovacao({decisao:'APROVADO'}) → APROVADO (terminal)
 ├── decidirAprovacao({decisao:'REJEITADO'}) → REJEITADO (terminal)
 └── passou expiraEm sem decisão → EXPIRADO (terminal, automático)
```

- **Fail-closed em toda transição**: `decidirAprovacao` lança se a aprovação não existir, já estiver
 em estado terminal (nenhuma decisão sobrescreve outra, nem para "corrigir"), ou se `aprovadorId`
 estiver ausente.
- **Expiração automática e lazy**: não há timer/cron — `obterAprovacao`/`listarAprovacoesPendentes`
 aplicam a expiração no momento da leitura (`expirarSeNecessario`), comparando `expiraEm` com o
 relógio atual. Testado com `vi.useFakeTimers`.

## 4. Onde a fundação se conecta (e onde não se conecta)

**Conecta-se em**: `policyLayer.js::autorizarExecucaoAutomatica`, exclusivamente no ramo
`idxAcao > idxAtual` (ação excede autonomia), e exclusivamente quando `nivelAcao` está em
`['HIGH', 'CRITICAL']`. Uma falha ao registrar a solicitação (`try/catch`) é logada mas **nunca**
mascara a negação original — o `PolicyDenyError` é sempre lançado, com ou sem `approvalId` disponível.

**Não se conecta em**: negações de nível `MEDIUM` (essas seguem exatamente como antes da Missão 007 —
sem criar nenhuma solicitação de aprovação; MEDIUM tem um desenho de aprovação item-a-item próprio,
Fase 2 de `AUTONOMY-MATRIX.md` §3, ainda não construído e não antecipado aqui). Verificado por teste
(`policyLayer.test.js`: uma negação MEDIUM não cria nenhuma entrada em
`listarAprovacoesPendentes`).

## 5. Escopo v0 — em memória, não persistido (mesmo racional de D-017)

Assim como `agentRegistry.js` (Missão 005), `approvalLayer.js` usa um `Map` em memória de processo,
não uma collection do PocketBase. Justificativa idêntica à D-017: nenhum agente real hoje (IOPS/IESC,
ambos LOW) chega a gerar uma solicitação real, então uma collection com UI de aprovação seria
infraestrutura especulativa sem consumidor. Promover para collection persistida (com histórico entre
reinícios do processo e uma tela real para um coordenador decidir) é candidato explícito de próxima
missão, quando houver um agente elevado a MEDIUM/HIGH de fato aguardando decisão.

## 6. Testes (12 testes)

Cobrem: criação e validação de campos obrigatórios; fail-closed de `risco` fora de HIGH/CRITICAL;
expiração determinística via fake timers; todas as regras fail-closed de `decidirAprovacao`
(inexistente, estado terminal, aprovador ausente, decisão inválida); filtragem de
`listarAprovacoesPendentes` por `agentId`. Mais 4 testes de integração em `policyLayer.test.js`
provando o acoplamento correto com o Policy Layer (cria aprovação para HIGH/CRITICAL negados, não
cria para MEDIUM, nunca mascara a negação). 62/62 testes de `apps/agent-os-core` passando
(verificado nesta sessão).

## 7. O que esta etapa explicitamente NÃO fez

Nenhuma ação HIGH/CRITICAL foi implementada ou concedida a nenhum agente; nenhuma UI de aprovação foi
construída; nenhuma collection persistida de aprovação foi criada; IOPS e IESC continuam LOW/LOW,
nunca chegando a acionar `solicitarAprovacao` na prática (só testes sintéticos exercitam o caminho
HIGH/CRITICAL, porque nenhuma ação real desses dois agentes é classificada acima de LOW).

## 8. Atualização (Missão 049) — Approval Mirror ligado (ainda sem UI)

**Achado real (DISCOVER da Missão 049)**: a collection `approval` (migration 240) e o mirror
(`approvalStore.js::criarMirrorApproval`) já existiam desde a Missão 030 (§5 acima), prontos, mas
com zero teste e nunca ligados em nenhum bootstrap de produção. A Missão 049 ligou
`definirMirrorPersistenteApproval(criarMirrorApproval(sessao.pb))` em `isaRealApiBootstrap.mjs` e
entregou 9 testes novos provando os
estados REQUESTED/APPROVED/REJECTED/EXPIRED/CONSUMED espelhados, e que a persistência é
verdadeiramente fire-and-forget (uma falha de escrita nunca altera nem impede nenhuma decisão real —
o `Map` em memória de `approvalLayer.js` continua sendo a ÚNICA fonte de verdade síncrona, exatamente
como antes desta missão). **O que isto NÃO muda**: continua não existindo nenhuma UI/API/rota real
que exponha a fila de aprovações pendentes a um humano — `listarAprovacoesPendentes` só é
consumida por teste/script, exatamente como documentado na §5. Construir essa tela/rota é trabalho de
uma missão futura explícita, quando houver decisão de produto sobre onde/como o aprovador decide.
**Gap real, documentado, não corrigido nesta rodada** (exigiria uma decisão de schema, fora do escopo
aprovado "não criar collection nova"): o payload persistido pelo mirror não inclui o campo
`consumida` — uma aprovação `APROVADO` e já consumida fica indistinguível, na collection `approval`,
de uma `APROVADO` ainda não consumida. Detalhe completo em `DECISIONS.md` §128.
