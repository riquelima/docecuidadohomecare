# Identidade do Agente IPAD

> Cobre as DUAS identidades distintas que todo agente de domínio carrega —
> Agent Identity (quem executa) e Network Identity (com qual credencial de
> rede) — mesma separação de conceitos formalizada para IOPS/IESC/ICON/IWA.

## 1. Agent Identity — registro no Agent Registry

IPAD é registrado através da fábrica compartilhada
(`agent-os-core::criarFundacaoAgente`, que aceita `escopo`/`parent`
opcionais) — **sem fundação própria**. `ipadFoundation.js` só declara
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
| autonomiaAtual / autonomiaMaxima | `LOW` / `LOW` — nasce no teto, nunca acima (mesma disciplina do ICON) |
| kill switch | `sincronizarAtivo(false)` desativa IPAD imediatamente; `autorizarExecucaoIpad` lança `PolicyDenyError` antes de qualquer tool ser chamada (mesmo mecanismo do Policy Layer) |

## 2. Network Identity — identidade de rede PRÓPRIA

O IPAD utiliza identidade de rede própria e não reutiliza credenciais de
IOPS, IESC, ICON ou IWA. O mecanismo que torna isso possível é o
dispatcher genérico descrito em `NETWORK-IDENTITY.md`; o IPAD apenas se
liga a ele:

1. `agentCredentialsCatalog.js` tem uma entrada `IPAD` (ao lado de
 IOPS/IESC/ICON) — nomes de variável de ambiente PRÓPRIOS
 (`AGENT_IPAD_TECH_EMAIL`/`AGENT_IPAD_TECH_PASSWORD`), nunca os de outro
 agente.
2. `ipadIndex.js` (bootstrap real) chama
 `criarClienteAgente({ techEmailVar: 'AGENT_IPAD_TECH_EMAIL', techPasswordVar: 'AGENT_IPAD_TECH_PASSWORD' })`
 — mesma fábrica genérica de cliente usada por IESC/ICON/IWA, nunca uma
 cópia manual de outro bootstrap.
3. `registrarClienteDeRede(IPAD_AGENT_ID, { pb, ensureAuthenticated })`
 associa esse cliente ao `agentId` do IPAD no
 `networkIdentityRegistry.js` — qualquer Service/Engine chamado DENTRO de
 uma execução do IPAD (`executarComoAgente('IPAD',...)`) resolve
 automaticamente para este cliente, nunca para o de IOPS/IESC/ICON/IWA.

## 3. Provisionamento real — pendente, mecanismo pronto

Mecanismo e provisionamento são coisas separadas:

- **Mecanismo**: **IMPLEMENTADO** — os 3 pontos de wiring do §2 estão no
 código e resolvem a credencial do IPAD sem fallback para outro agente.
- **Provisionamento operacional**: **PENDENTE** — criar a conta técnica
 real do IPAD em `agentes_tecnicos` (ou equivalente de infraestrutura) e
 popular as 2 variáveis de ambiente é uma ação de operação. Nenhum `.env`
 do repositório contém `AGENT_IPAD_TECH_EMAIL`/`AGENT_IPAD_TECH_PASSWORD`
 — mesma situação documentada para o ICON em `AGENT-CREDENTIALS.md` §7.

## 4. Defesa em profundidade (sem nenhuma exceção própria do IPAD)

AGENT IDENTITY (Policy Layer) + NETWORK IDENTITY (dispatcher) + DOMAIN
AUTHORIZATION (`ipadAuthorization.js`) + POLICY + PERMISSION (Client
Guard/escopo) + TOOL (Tool Registry) — qualquer inconsistência é DENY,
nunca fallback silencioso para outra identidade. O IPAD não introduz
nenhuma exceção a essa regra; apenas herda o mecanismo compartilhado.

## 5. Estado de implementação

Mecanismo de identidade: IMPLEMENTADO. Provisionamento real da conta
técnica: PENDENTE (ver §3).
