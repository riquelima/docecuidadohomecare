# ICRM-IDENTITY.md — Missão 019 (ICRM Foundation)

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
| versão | Missão 019 (fundação do domínio comercial) |
| ação padrão | `consultar_lead` |
| kill switch | `agentes_tecnicos.ativo` (banco = fonte de verdade), sincronizado via `sincronizarAtivo` |

Registrado via `criarFundacaoAgente` — idempotente (`registrarICRM()` chamado mais de uma vez
retorna o registro existente).

## 2. Network Identity (enunciado, seção 3)

ICRM utiliza identidade de rede PRÓPRIA — nunca reutiliza credenciais de IOPS/IESC/ICON/IPAD/IWA.
Mecanismo genérico já implementado nas Missões 016/017 (`networkIdentityRegistry.js`/
`networkIdentityClient.js`), reutilizado sem nenhuma modificação:

- `icrmIndex.js` chama `criarClienteAgente({ techEmailVar: 'AGENT_ICRM_TECH_EMAIL', techPasswordVar:
 'AGENT_ICRM_TECH_PASSWORD' })` — nomes de variável PRÓPRIOS.
- `registrarClienteDeRede('ICRM', { pb, ensureAuthenticated })` associa o cliente PocketBase do
 ICRM ao seu `agentId` no registro paralelo de identidade de rede.
- `agentCredentialsCatalog.js` ganha a 5ª entrada (`ICRM`), com os mesmos dois nomes de variável.

**PENDENTE (separado explicitamente, enunciado seção 3)**: o mecanismo de provisionamento está
100% implementado e testado; a conta técnica REAL (`AGENT_ICRM_TECH_EMAIL`/
`AGENT_ICRM_TECH_PASSWORD` em `agentes_tecnicos`, com valor real em `.env`) **não foi provisionada
nesta missão** — mesma situação, pela mesma razão operacional, já registrada para ICON (PD-45) e
IPAD (PD-46). Ver `DECISIONS.md`, nova PD-48.

## 3. Distinção de identidades (3 conceitos, nunca confundidos)

1. **Identidade do agente** (`agentId: 'ICRM'`, `actorId: 'agente:icrm'`) — quem executa a ação no
 Agent Registry/Policy Layer.
2. **Identidade de rede** (`networkIdentityRegistry.js`) — qual cliente PocketBase autenticado um
 Service usa ao fazer uma chamada real.
3. **Identidade do USUÁRIO/entidade** (`isaIdentity.js`, resolvida pela ISA) — quem está fazendo a
 pergunta (paciente/cliente/colaborador/...), consumida por `icrmAuthorization.js` para decidir
 se ESSA pessoa pode ver ESTE lead/estudo/proposta. O ICRM nunca confunde (2) com (3) — a
 identidade de rede autentica o Service; a identidade do usuário autoriza o dado.

## 4. Contexto recebido (enunciado, seção 8)

`GLOBAL → SALUTIS → CRM → missão → identidade do usuário` — o ICRM não carrega contexto de outros
domínios sem necessidade (nenhum import de `context/DOMAINS/PATIENTS.md`/`CONTRACTS.md` etc. nos
arquivos desta missão). Ver `context/DOMAINS/CRM.md`/`context/AGENTS/ICRM.md` (ponteiros
pré-existentes desde a Missão 005, não alterados).
