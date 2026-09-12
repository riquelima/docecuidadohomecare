# Identidade do Agente ICRM

## 1. Agent Registry

| Campo | Valor |
|---|---|
| agentId | `ICRM` |
| nome | Intelligence CRM |
| camada | dominio |
| domínio | CRM (Leads, Estudo Comercial, Propostas, Follow-up) |
| parent | ISA |
| actorId | `agente:icrm` |
| autonomiaAtual / autonomiaMaxima | LOW / LOW |
| ação padrão | `consultar_lead` |
| kill switch | `agentes_tecnicos.ativo` (banco = fonte de verdade), sincronizado via `sincronizarAtivo` |

Registrado via `criarFundacaoAgente` — idempotente (`registrarICRM()` chamado mais de uma vez
retorna o registro existente).

## 2. Network Identity

ICRM utiliza identidade de rede PRÓPRIA — nunca reutiliza credenciais de IOPS/IESC/ICON/IPAD/IWA.
O mecanismo genérico (`networkIdentityRegistry.js`/`networkIdentityClient.js`) é reutilizado sem
nenhuma modificação:

- `icrmIndex.js` chama `criarClienteAgente({ techEmailVar: 'AGENT_ICRM_TECH_EMAIL', techPasswordVar:
 'AGENT_ICRM_TECH_PASSWORD' })` — nomes de variável PRÓPRIOS.
- `registrarClienteDeRede('ICRM', { pb, ensureAuthenticated })` associa o cliente PocketBase do
 ICRM ao seu `agentId` no registro paralelo de identidade de rede.
- `agentCredentialsCatalog.js` ganha a 5ª entrada (`ICRM`), com os mesmos dois nomes de variável.

**PENDENTE**: o mecanismo de provisionamento está implementado; a conta técnica REAL
(`AGENT_ICRM_TECH_EMAIL`/`AGENT_ICRM_TECH_PASSWORD` em `agentes_tecnicos`, com valor real em
`.env`) **não está provisionada** — mesma situação, pela mesma razão operacional, de ICON e IPAD.

## 3. Distinção de identidades (3 conceitos, nunca confundidos)

1. **Identidade do agente** (`agentId: 'ICRM'`, `actorId: 'agente:icrm'`) — quem executa a ação no
 Agent Registry/Policy Layer.
2. **Identidade de rede** (`networkIdentityRegistry.js`) — qual cliente PocketBase autenticado um
 Service usa ao fazer uma chamada real.
3. **Identidade do USUÁRIO/entidade** (`isaIdentity.js`, resolvida pela ISA) — quem está fazendo a
 pergunta (paciente/cliente/colaborador/...), consumida por `icrmAuthorization.js` para decidir
 se ESSA pessoa pode ver ESTE lead/estudo/proposta. O ICRM nunca confunde (2) com (3) — a
 identidade de rede autentica o Service; a identidade do usuário autoriza o dado.

## 4. Contexto recebido

`GLOBAL → SALUTIS → CRM → identidade do usuário` — o ICRM não carrega contexto de outros domínios
sem necessidade: nenhum dos seus arquivos importa
`context/DOMAINS/PACIENTES-ASSISTENCIAL.md`/`CONTRATOS.md` ou equivalentes. Ver
`context/DOMAINS/CRM.md` e `context/AGENTS/ICRM.md`.
