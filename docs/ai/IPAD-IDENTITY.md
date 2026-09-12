# IPAD-IDENTITY.md — Identidade do Agente IPAD (Missão 018)

> Enunciado, seções 2/3. Cobre as DUAS identidades distintas que todo
> agente de domínio carrega desde a Missão 016/017 — Agent Identity
> (quem executa) e Network Identity (com qual credencial de rede) — mesma
> separação de conceitos já formalizada para IOPS/IESC/ICON/IWA.

## 1. Agent Identity — registro no Agent Registry

IPAD é registrado através da fábrica compartilhada
(`agent-os-core::criarFundacaoAgente`, Missão 016, estendida na Missão
017 para aceitar `escopo`/`parent` opcionais) — **nenhuma fundação
própria foi criada** (enunciado, seção 2). `ipadFoundation.js` só declara
os dados específicos do IPAD e delega todo o resto (registro, kill
switch, Policy Layer, Client Guard) para a fábrica:

```js
criarFundacaoAgente({
 agentId: 'IPAD', nome: 'Intelligence Patient Agent', camada: 'dominio',
 dominio: 'Pacientes (PATIENTS) — cadastro, status, documentos vinculados',
 actorId: 'agente:ipad', escopo: IPAD_ESCOPO, parent: 'ISA',
 autonomiaAtual: 'LOW', autonomiaMaxima: 'LOW',
 acaoPadrao: 'consultar_paciente',
})
```

| Campo | Valor |
|---|---|
| agentId | `IPAD` |
| parent | `ISA` |
| actorId | `agente:ipad` |
| papelRbac | `agente_sistema` (mesma identidade RBAC formal de IOPS/IESC/ICON/IWA) |
| autonomiaAtual / autonomiaMaxima | `LOW` / `LOW` — nasce no teto, nunca acima (mesma disciplina de ICON, Missão 015) |
| kill switch | `sincronizarAtivo(false)` desativa IPAD imediatamente; `autorizarExecucaoIpad` lança `PolicyDenyError` antes de qualquer tool ser chamada (mesmo mecanismo do Policy Layer, inalterado desde a Missão 005) |

## 2. Network Identity — identidade de rede PRÓPRIA (enunciado, seção 3)

**Requisito explícito da missão**: "IPAD deve utilizar identidade de rede
própria. Não reutilizar credenciais de IOPS, IESC, ICON, IWA." O mecanismo
que torna isso possível já existe desde a Missão 017
(`NETWORK-IDENTITY.md`) — nenhum código novo de dispatcher foi necessário,
apenas o wiring do IPAD nele:

1. `agentCredentialsCatalog.js` ganhou uma 4ª entrada (`IPAD`, ao lado de
 IOPS/IESC/ICON) — nomes de variável de ambiente PRÓPRIOS
 (`AGENT_IPAD_TECH_EMAIL`/`AGENT_IPAD_TECH_PASSWORD`), nunca os de outro
 agente.
2. `ipadIndex.js` (bootstrap real) chama
 `criarClienteAgente({ techEmailVar: 'AGENT_IPAD_TECH_EMAIL', techPasswordVar: 'AGENT_IPAD_TECH_PASSWORD' })`
 — mesma fábrica genérica de cliente já usada por IESC/ICON/IWA (Missão
 016), nunca uma cópia manual de outro bootstrap.
3. `registrarClienteDeRede(IPAD_AGENT_ID, { pb, ensureAuthenticated })`
 associa esse cliente ao `agentId` do IPAD no
 `networkIdentityRegistry.js` (Missão 017) — qualquer Service/Engine
 chamado DENTRO de uma execução do IPAD (`executarComoAgente('IPAD',...)`,
 Missão 016/017) resolve automaticamente para este cliente, nunca para o
 de IOPS/IESC/ICON/IWA.

## 3. Provisionamento real — CONFIRMADO pendente, mecanismo pronto (enunciado, seção 3)

**Discovery honesto**: nenhum arquivo `.env` real (gitignored) varrido
nesta missão contém `AGENT_IPAD_TECH_EMAIL`/`AGENT_IPAD_TECH_PASSWORD` —
mesma situação já documentada para o ICON (`AGENT-CREDENTIALS.md` §7,
PD-45). Isso é **separado, deliberadamente, do mecanismo em si**
(enunciado: "separar claramente: mecanismo implementado de
provisionamento operacional pendente"):

- **Mecanismo**: 100% implementado e testado —
 `networkIdentity.e2e.test.js` (Missão 017, reconfirmado sem regressão
 nesta missão) já prova que QUALQUER agente registrado com seu próprio
 cliente de rede nunca toca o cliente de outro agente; o IPAD só precisa
 aparecer no catálogo (`agentCredentialsCatalog.js`) e no registro
 (`networkIdentityRegistry.js`) para herdar essa garantia — o que já foi
 feito nesta missão.
- **Provisionamento operacional**: **PENDENTE** — criar a conta técnica
 real do IPAD em `agentes_tecnicos` (ou equivalente de infraestrutura) e
 popular as 2 variáveis de ambiente é uma ação de operação, fora do
 alcance de qualquer sandbox de desenvolvimento (mesma pendência já
 registrada para o ICON, PD-45 — nova entrada equivalente para o IPAD
 registrada em `DECISIONS.md` como PD-46).

## 4. Defesa em profundidade (herdada da Missão 017, sem nenhuma exceção nova)

AGENT IDENTITY (Policy Layer) + NETWORK IDENTITY (dispatcher) + DOMAIN
AUTHORIZATION (`ipadAuthorization.js`) + POLICY + PERMISSION (Client
Guard/escopo) + TOOL (Tool Registry) — qualquer inconsistência é DENY,
nunca fallback silencioso para outra identidade. O IPAD não introduz
nenhuma exceção a essa regra; apenas herda o mecanismo já validado.

## 5. Estado de implementação

Agent Identity e Network Identity ambas implementadas e testadas
(`ipadFoundation.test.js`, `isaPatientScaleFlow.test.js` — cadeia real
verificando que cada agente na cadeia multiagente executa sob seu próprio
`executarComoAgente`). Provisionamento real da conta técnica: PENDENTE
(PD-46).
