# AGENT-RBAC.md — Papel RBAC `agente_sistema` (Missão 007, Etapa 1)

> **IMPLEMENTADO.** Resolve PD-13 (aberta desde a Missão 005, `docs/governanca/DECISIONS.md` §14): "9º papel
> RBAC formal `agente_sistema` (ainda não criado)". Código: migration
> `1787300000_226_add_papel_rbac_agentes_tecnicos.js`.

## 1. Decisão de desenho: metadado explícito sobre a collection isolada, não um 9º valor de `users.role`

O RBAC humano do Salutis (`apps/web/src/lib/permissions.js`) tem 8 papéis (confirmado por leitura de
código nesta e em missões anteriores), todos representando pessoas reais autenticadas na collection
`users`. Desde a Missão 004 (migration 217), agentes de automação **nunca** usam essa collection —
vivem isolados em `agentes_tecnicos`, uma collection de auth separada, verificada e enforced pelas
próprias API Rules do banco (`is_agente_iops`/`is_agente_iesc`), nunca pelo hook `sec-01-role-guard`
nem por `roles.js`.

Duas formas de "formalizar" o papel `agente_sistema` foram avaliadas:

| Opção | Trade-off |
|---|---|
| **(A) Adicionar `"agente_sistema"` ao enum `role` de `users`** | Reabriria a fusão RBAC humano/agente que a Missão 004 deliberadamente evitou — um agente passaria a ser, estruturalmente, "um tipo de usuário", sujeito às mesmas rotas de `sec-01-role-guard` desenhadas para humanos. Rejeitada. |
| **(B) Campo literal `papel_rbac`/`agent_id` em `agentes_tecnicos`** (escolhida) | Mantém o isolamento já decidido (D-013/Missão 004, D-016/Missão 005) e dá nome/consulta explícitos ao papel sem alterar o mecanismo de enforcement real. |

**Decisão: (B).** Ver migration 226 para a justificativa completa em comentário de código.

## 2. Definição do papel `agente_sistema`

- **Quem pode ter este papel**: exclusivamente contas em `agentes_tecnicos` — nunca uma conta em
 `users`. Um registro de `agentes_tecnicos` sem `papel_rbac="agente_sistema"` é uma inconsistência a
 ser corrigida (a migration 226 faz backfill das 2 contas existentes; qualquer conta técnica nova
 deve setar o campo na própria migration de criação).
- **O que o papel concede**: nada por si só — `papel_rbac`/`agent_id` são **metadado descritivo**,
 não usados por nenhuma API Rule para decidir acesso (o mecanismo real continua sendo
 `is_agente_iops`/`is_agente_iesc`, um booleano por agente). Isso é deliberado: o papel identifica
 "isto é uma identidade não-humana de sistema", a permissão concreta continua sendo escopada por
 agente individual (least privilege — ver §3).
- **Um papel, N agentes**: o mesmo `papel_rbac="agente_sistema"` é compartilhado por IOPS e IESC (e
 por qualquer futuro agente técnico) — a distinção entre eles é `agent_id`, nunca o papel.

## 3. Least privilege — por que não existe uma permissão ampla "de agente"

Nenhuma API Rule do sistema verifica `papel_rbac = "agente_sistema"` diretamente — isso concederia
acesso amplo a **qualquer** conta técnica presente ou futura, violando least privilege. Em vez disso,
cada collection sensível (`agent_fila_analise`, `agent_decisoes_cobertura`, `agent_analises_escala`,
`agent_gatilho_iesc`) continua checando o booleano específico daquele agente
(`is_agente_iops`/`is_agente_iesc`), exatamente como desde a Missão 004. O papel RBAC formal é
identidade, não autorização — a autorização granular continua em duas camadas independentes: API
Rules do banco (acesso a dado) e Policy Layer (`agent-os-core`, autonomia por ação).

## 4. Relação com o Permission Model (`agent-os-core`)

`permissionModel.js`/`iopsScope.js`/`iescScope.js` continuam sendo a fonte de verdade de **quais
collections e ações** cada `agentId` pode exercer em código (camada acima das API Rules — defesa em
profundidade, `AGENT-GOVERNANCE.md` §10). O papel RBAC formal desta etapa não substitui nem duplica
esse escopo — apenas nomeia a categoria de identidade à qual esses escopos se aplicam.

## 5. Auditoria e verificação

- `git log`/migration 226: campos aditivos, idempotentes (`fields.getByName` antes de adicionar),
 com rollback (`down`) que remove ambos os campos sem afetar `is_agente_*`.
- Backfill verificado por leitura de migration: as duas contas existentes (IOPS/IESC) recebem
 `papel_rbac`/`agent_id` automaticamente ao rodar a migration — nenhuma conta técnica fica sem
 classificação.

## 6. O que esta etapa explicitamente NÃO fez (restrições do enunciado respeitadas)

Não foi concedida nenhuma permissão ampla "por conveniência" ao novo papel; nenhuma API Rule
existente foi reescrita para usar `agent_id`/`papel_rbac` em vez do booleano dedicado (mudança de
alto raio de impacto, cosmética, não justificada nesta missão); nenhum novo agente técnico foi
criado além dos dois já existentes (IOPS, IESC).
