# HISTORY — Linha do Tempo do Agent OS

> Esta é a única pasta de `context/` que **é** fonte de verdade (não um ponteiro) — registra a
> sequência real de missões, o que cada uma decidiu/entregou, e por quê. Detalhe completo de cada
> missão permanece nos documentos originais linkados; este arquivo é o índice cronológico.

## Missão 002 — Discovery + Arquitetura-Alvo (READ-ONLY)

Discovery técnico completo do Salutis real (`DISCOVERY-SALUTIS.md`), proposta de arquitetura
IRMA/ISA (`ARCHITECTURE-IRMA-ISA.md`), topologia de agentes (`AGENT-TOPOLOGY.md`), modelo de
autonomia (`AUTONOMY-GOVERNANCE.md`), mapa de eventos/workflows (`EVENT-AND-WORKFLOW-MAP.md`),
oportunidades priorizadas (`AGENT-OPPORTUNITIES.md`). Nenhuma linha de código — puro design/discovery.

## Missão 003 — Pré-requisitos e Decisão de Runtime

`PREREQUISITES.md`, `RUNTIME-DECISION.md` (Opção C — híbrido `pb_hooks` + serviço backend dedicado,
decisão registrada em `DECISIONS.md`), `AUTONOMY-MATRIX.md`, `IOPS-SHADOW-DESIGN.md`,
`AGENT-SECURITY-GOVERNANCE.md`, `PILOT-ESCALAS.md` — desenho detalhado do piloto IOPS antes de
qualquer implementação.

## Missão 004 — Implementação do Agent Runtime + IOPS Shadow

Primeira infraestrutura de agente real: `pb_hooks` → fila (`agent_fila_analise`) → Agent Runtime
(Node, `apps/agent-runtime`) → `coverageEngine` real via Service → auditoria. 4 GATES obrigatórios
(Fila, Conta Técnica, Isolamento Shadow, Zero Side Effect). 20 testes. Documentado em
`IOPS-IMPLEMENTATION.md`. Pendência registrada: **PD-12** (build de `apps/web` não-determinístico via
ponte do dispositivo).

## Missão 004A — Fechamento do Build (validação, sem alteração de código)

Diagnosticou PD-12: ambiente de execução da ponte (`device_bash`) é uma VM Linux acessando a pasta
real do usuário (Windows) via **montagem FUSE** — falha não-determinística em pacote diferente a
cada tentativa (`tailwind-merge`, `@radix-ui/react-dialog`, `xlsx` x2), todos comprovadamente
instalados corretamente. Causa concluída: **I/O da ponte, não defeito de código**. Nenhuma alteração
funcional feita (conforme exigido). `DECISIONS.md` §12 e `IOPS-IMPLEMENTATION.md` §8.1 atualizados.

## Missão 005 — Salutis Agent OS Foundation + Context Foundation

- **Context Foundation** (`docs/ai/context/`): estrutura GLOBAL/SALUTIS/DOMAINS/AGENTS/GOVERNANCE/
 HISTORY com mecanismo de herança documental IRMA → ISA → domínio → especialista.
- **Agent OS Foundation** (`apps/agent-os-core`, novo workspace): Agent Registry, Permission Model,
 Tool Registry, Policy Layer, Client Guard — genéricos, sem dependência de domínio, modelados
 diretamente sobre convenções já existentes no código real (`workflowRegistry.js`, `permissions.js`).
 36 testes, 100% passando.
 - Fecha o gap **G-11** (Policy/Permission Layer inexistente) registrado em Missões 003/004.
- **IOPS adaptado à fundação** sem alterar o núcleo já testado (`iopsAgent.js`) — integração só nas
 bordas (`iopsFoundation.js`). 31/31 testes (20 originais + 11 novos), zero regressão, autonomia
 mantida em LOW.
- **Correção de topologia**: IWA deixa de ser subordinado a ICRM e passa a ser agente de entrada
 omnichannel (ver [`../AGENTS/IWA.md`](../AGENTS/IWA.md), `docs/ai/OMNICHANNEL-ARCHITECTURE.md`).
 (`DOMAIN-AGENTS-SPECIFICATION.md`), Omnichannel (`OMNICHANNEL-ARCHITECTURE.md`), governança
 consolidada (`AGENT-GOVERNANCE.md`).
- **Nenhum aumento de autonomia operacional** nesta missão — restrição explícita do enunciado,
 verificável em código: `agent-os-core` estruturalmente impede autonomia acima do nível registrado.

Ver relatório final da Missão 005 (entregue na conversa) para ESTADO/ARQUITETURA/IMPLEMENTAÇÕES/
TESTES/RISCOS/PENDÊNCIAS/DECISÕES/PRÓXIMA MISSÃO completos.

## Missão 006 — OpenClaw Runtime + Salutis Agent OS + IESC (esta missão)

- **Decisão de runtime**: OpenClaw adotado como runtime-base dos agentes (harness/gateway externo),
 **sem substituir** a arquitetura própria do Salutis Agent OS — discovery completo em
, incluindo o achado central de que "agente OpenClaw" (persona
 conversacional) e "agente Salutis" (unidade de domínio) são conceitos estruturalmente diferentes e
 nunca devem ser fundidos.
- **Salutis Agent Adapter** (`apps/agent-os-core/src/salutisAgentAdapter.js`, novo sexto componente
 da fundação, 10 testes): contrato próprio (`executarAcaoDeAgente`) para um harness externo executar
 ações de agente Salutis, sem depender de nenhum schema não confirmado do OpenClaw. Shim de tradução
 real permanece PENDENTE.
- **Identidade de agente (Etapa 3)**: reavaliada — nenhuma alteração de código necessária ao Agent
 Registry (metadado arbitrário já suportado desde a Missão 005).
- **IESC implementado** (`apps/agent-runtime/src/iescAgent.js` + `iescFoundation.js` + `iescScope.js`
 + `iescIndex.js`, novo), segundo agente de domínio, primeiro a nascer já usando `agent-os-core`
 desde o início. Shadow/read-only, `autonomiaAtual = autonomiaMaxima = LOW`. Reusa 100% do domínio
 real (`escalaEngine`, núcleo puro do IOPS) — zero Engine/regra de negócio nova. Ver
 [`../AGENTS/IESC.md`](../AGENTS/IESC.md), `docs/ai/IESC-SPECIFICATION.md`.
- **Integração IESC↔IOPS**: fluxo escala → IESC → necessidade → simulação via núcleo real do IOPS →
 auditoria própria, provado por teste como fiel ao resultado real do IOPS, sem nunca gravar na
 auditoria do IOPS nem aumentar sua autonomia (`docs/ai/IESC-IOPS-INTEGRATION.md`).
- **Achado de governança auto-descoberto (D-023)**: `iopsScope.js` não concedia leitura em
 `agent_decisoes_cobertura`, necessária para a própria checagem de idempotência do IOPS — bug
 latente desde a Missão 004/005, corrigido com teste de regressão.
- **58/58 testes em `apps/agent-runtime`, 46/46 em `apps/agent-os-core`** — zero teste pré-existente
 alterado ou removido, zero aumento de autonomia operacional (IOPS e IESC permanecem LOW/LOW).
- **Regras explícitas do enunciado respeitadas**: IWA não criado, WhatsApp não implementado, ISA
 operacional completa não criada, agentes de Marketing/RH/Jurídico não criados.

Ver relatório final da Missão 006 (entregue na conversa) para ESTADO/ARQUITETURA/IMPLEMENTAÇÕES/
TESTES/RISCOS/PENDÊNCIAS/DECISÕES/PRÓXIMA MISSÃO completos.

## Missão 007 — Governança Multiagente + Tool Registry + HITL (esta missão)

- **Objetivo explícito**: fortalecer o Salutis Agent OS **antes** de criar novos agentes — nenhum
 agente novo foi criado nesta missão.
 `agente_sistema` (PD-13, aberta desde a Missão 005) como campo literal em `agentes_tecnicos`
 (migration 226), preservando o isolamento RBAC humano/agente decidido na Missão 004 — não um 9º
 valor do enum `role` de `users`.
 restantes a Engine (`buscarDisponiveis`/`calcularRanking`/`explicar`/`precisaCobertura`) passam a
 ser tools registradas e chamadas via `chamarTool` — migração inteiramente de bootstrap
 (`index.js`/`iescIndex.js`), habilitada pela injeção de dependência já existente desde a Missão
 004; **zero alteração** a `iopsAgent.js`/`iescAgent.js` para a migração em si.
- **Achado auto-descoberto (D-028)**: mismatch síncrono/assíncrono entre o Tool Registry (sempre
 `async`) e chamadas sem `await` em `iopsAgent.js::avaliarTurno` — capturado pelo próprio teste de
 regressão desta missão antes de qualquer execução real, corrigido com um `await` mínimo e seguro.
 wirado exclusivamente no ramo de negação do Policy Layer para ações HIGH/CRITICAL — nunca concede
 execução, MEDIUM permanece inalterado.
 `IESC-IOPS-INTEGRATION.md` §7): `analise_id`/`decisao_id` em `timeline_events`, sem alterar o fluxo
 de decisão original da Missão 006.
- **Gatilho automático seguro para o IESC**: `cronAdd` nativo do PocketBase (mecanismo já confirmado
 em produção real neste repositório) + fila persistida `agent_gatilho_iesc` consumida por polling
 (`queue.js` generalizado de forma aditiva) — resolve PD-18 (Missão 006), modo SHADOW mantido.
 e IESC — definição, não avaliação (nenhum dado real de produção coletado ainda).
- **131/131 testes passando** (69/69 `apps/agent-runtime`, 62/62 `apps/agent-os-core`) — zero teste
 pré-existente alterado ou removido, zero aumento de autonomia operacional (IOPS e IESC permanecem
 LOW/LOW).
- **Regras explícitas do enunciado respeitadas**: IWA não criado, WhatsApp não implementado, ICRM
 operacional não criado, Marketing/RH/Jurídico não criados, OpenClaw não tocado.

Ver relatório final da Missão 007 (entregue na conversa) para ESTADO/IMPLEMENTAÇÕES/TESTES/
EVIDÊNCIAS/RISCOS/PENDÊNCIAS/DECISÕES/PRÓXIMA MISSÃO completos.

## Missão 008 — Execução Real Controlada do IOPS/IESC Shadow (esta missão)

- **Objetivo explícito**: validar, ponta a ponta, num ambiente real controlado (cópia isolada do
 banco de teste descartável oficial do projeto, nunca `pb_data/` real), o Agent Runtime + Agent OS +
 IESC + IOPS em modo SHADOW — sem aumentar autonomia, sem alterar operação.
- **Restrição de ambiente diagnosticada**: `device_bash` roda sob `bwrap --die-with-parent
 --unshare-pid` — nenhum processo em segundo plano sobrevive ao fim de uma chamada de ferramenta.
 Contornado reiniciando o servidor real a cada chamada contra o mesmo diretório de dados persistente
 (migrations idempotentes preservam o estado).
- **Primeira execução real do Agent Runtime desde a Missão 004** contra um PocketBase real (binário
 real, não mockado) — todos os 8 GATEs do enunciado avaliados com evidência direta (logs reais,
 `timeline_events` real), não simulados. Ver,
,,.
- **Dois achados reais corrigidos** (root-cause, não sintoma): **D-035** — `coverageEngine` perdia o
 `this` ao ser chamado via `tool.executar(...)` no Tool Registry (`Cannot add property _chamadas,
 object is not extensible`), corrigido com `.bind(ce)` em `engineTools.js`. **D-036** — `iescScope.js`
 nunca fora atualizado (Missão 007) para incluir `agent_gatilho_iesc`, apesar de a API Rule do banco
 já permitir — mesma classe de bug do D-023 (Missão 006). Ambos corrigidos, verificados contra a
 suíte completa (131/131, zero regressão) e contra uma nova execução real (sucesso).
- **Kill switch confirmado numa camada mais forte que a esperada**: `agentes_tecnicos.ativo=false` faz
 o próprio PocketBase recusar a autenticação do agente, não apenas o processamento aplicativo.
- **Zero side effect provado com evidência real** (before/after) sobre as collections operacionais —
 nenhuma escrita fora de `agent_fila_analise`/`agent_gatilho_iesc`/`agent_decisoes_cobertura`/
 `agent_analises_escala`/`timeline_events`.
- **GATE 7 (comparação com decisão humana histórica) honestamente marcado NÃO VERIFICADO** — o
 ambiente de teste isolado não tem dado histórico real; nenhum resultado foi fabricado para simular
 essa comparação.
- **Nenhum aumento de autonomia** — IOPS e IESC permanecem LOW/LOW. A validação real desta missão é
 **pontual e controlada** — não uma amostra estatística; nenhum critério de `SHADOW-EXIT-CRITERIA.md`
 pode ser considerado avaliado a partir dela (ver §"Nota sobre
 representatividade").
- **Regras explícitas do enunciado respeitadas**: nenhuma alteração de operação real, nenhum bypass de
 segurança, nenhuma correção fora do escopo mínimo necessário para a execução segura do piloto.

Ver relatório final da Missão 008 (entregue na conversa) para ESTADO/EVIDÊNCIAS/MÉTRICAS/FALHAS/
RISCOS/DECISÕES/PENDÊNCIAS/RECOMENDAÇÃO DE PRÓXIMA MISSÃO completos.

## Missão 009 — Consolidação da Arquitetura Agêntica + Context Foundation V2 (esta missão)

- **Objetivo explícito**: consolidar o conhecimento histórico/técnico acumulado desde a Missão 002 em
 uma arquitetura agêntica oficial — documentação + arquitetura + registry, **sem nenhuma alteração de
 código funcional, sem aumento de autonomia, sem novo agente operacional, sem integrar WhatsApp**.
 AGENT/SUB-AGENT/SERVICE/SKILL/TOOL/WORKFLOW/EVENT/DOMAIN) com checklist de decisão e a
 reclassificação formal das 9 frentes corporativas de IRMA com códigos de 4 letras (IEN/IOP/IQA/IMG/
 IRH/IJUR/IDAT/ISEC/IADM) — nenhuma registrada como `AGENT`.
 `ARCHITECTURE-IRMA-ISA.md` (M002) e `ISA-SPECIFICATION.md` (M005) com o estado real das Missões
 006-008 — elimina duplicidade crescente sem apagar os originais (ponteiro de "supersedido").
 (9 AGENT — 2 implementados, 7 SPECIFICATION ONLY; 1 SUB-AGENT especificado; 9 frentes
 corporativas), preservando a Parte 1 (referência de código) inalterada.
 IOPS e IESC confirmados em **E3** (Shadow validado pontualmente, Missão 008), nenhum outro agente
 além de E1, nenhuma mudança de estágio nesta missão.
 E-mail, SMS, Formulários, Portal, API, Webhook) formalmente tabelados com estado real — apenas
 WhatsApp/IWA especificado, nenhum implementado.
 ausência de duplicidade; achado de completude corrigido — esta própria pasta (`HISTORY/`) não tinha
 a entrada da Missão 008, retroativamente adicionada nesta missão antes desta entrada.
 o fim da Missão 008 e o início desta — corrigido, não ocultado.
- **IOPS/IESC permanecem SHADOW, LOW/LOW** — reafirmado em todos os documentos novos que a validação
 real da Missão 008 é pontual, não estatística.
- **Zero alteração de código** — nenhuma migration, collection, ou arquivo de
 `apps/agent-runtime`/`apps/agent-os-core`/`apps/web`/`apps/pocketbase` tocado. 131/131 testes
 permanecem intactos (não re-executados por não haver mudança capaz de afetá-los).
- **Regras explícitas do enunciado respeitadas**: nenhum aumento de autonomia, nenhuma ativação de
 produção, nenhum agente operacional novo, WhatsApp não integrado, nenhum runtime adicional
 implementado.

Ver relatório final da Missão 009 (entregue na conversa) para ESTADO/ARQUITETURA/REGISTRY/CONTEXT
FOUNDATION/DECISÕES/RISCOS/PENDÊNCIAS/PRÓXIMA MISSÃO completos.

## Missão 010 — Governance Freeze + ISA Foundation (esta missão)

- **Objetivo explícito**: congelar a arquitetura agêntica oficial antes da criação de novos agentes
 operacionais — resolver PD-26/PD-27, congelar taxonomia/nomenclatura, formalizar IRMA e ISA, definir
 fronteiras entre camadas, preparar a implementação futura da ISA (sem implementá-la).
 Missão 002 (`AUTONOMY-GOVERNANCE.md`, `AUTONOMY-MATRIX.md`, `AGENT-SECURITY-GOVERNANCE.md`,
 `AGENT-GOVERNANCE.md`, `AGENT-IDENTITY.md`, `AGENT-RBAC.md`, `HUMAN-IN-THE-LOOP.md`,
 `SHADOW-EXIT-CRITERIA.md`) numa única fonte congelada; formaliza a regra "nenhum agente eleva a
 própria autonomia"; resolve **PD-26** (lifecycle E0→E8 congelado como gate oficial) e **PD-27**
 (frentes corporativas = registry lógico por padrão, ISEC como exceção já coberta por código real).
 relação com ISA e com as 9 frentes corporativas, Agent Factory, governança, priorização, escalada,
 auditoria, observabilidade — IRMA confirmada como nível máximo de governança dos agentes.
 domínio, responsabilidades, limites, contexto, memória, tools, events, workflows, permissões,
 autonomia, HITL, auditoria, observabilidade, canais; ISA definida explicitamente como "inteligência
 operacional principal do Salutis e futura interface principal com humanos", com lista explícita de
 capacidades (compreender intenção, identificar contexto, selecionar domínio, orquestrar agentes,
 coordenar workflows, consolidar resultados, responder ao usuário) e não-capacidades (duplicar regra
 de negócio, substituir engine, ignorar policy, permissão irrestrita, virar monólito). Supersede o
 detalhe de ISA em `IRMA-ISA-ARCHITECTURE.md` §3; **não implementada em código**.
 para a fronteira IRMA↔ISA (operação de caso concreto → ISA; mudança na malha/regras de agentes →
 IRMA), com exemplos de cada lado extraídos do enunciado.
 autonomia permitida/aprovação/evidências por estágio — passa de consolidação descritiva (Missão 009)
 a gate oficial de governança. IOPS/IESC reconfirmados em **E3**, nenhuma mudança de estágio.
 arquitetura (agentes, frentes, componentes de código, engines, tools, events, workflows, domínios)
 em exatamente uma das 9 categorias — nenhum elemento em mais de uma.
 de substância**: pipeline/canais congelados; herança IRMA→ISA→domínio→especialista confirmada
 intacta, sem duplicação, código como fonte primária do estado atual.
- **Achado de processo (transparência)**: o mirror de trabalho desta sessão estava desatualizado em
 10 arquivos reais das Missões 007/008 — identificado e corrigido (ressincronização a partir do
 repositório real) antes de escrever `GOVERNANCE-FREEZE.md`, para que a consolidação de governança
 fosse feita a partir do conteúdo real, não de resumo.
- **Zero alteração de código** — nenhuma migration, collection, ou arquivo de
 `apps/agent-runtime`/`apps/agent-os-core`/`apps/web`/`apps/pocketbase` tocado.
- **Regras explícitas do enunciado respeitadas**: nenhum agente operacional novo criado; ISA não
 colocada em produção; WhatsApp não integrado; nenhuma autonomia aumentada; nenhum código
 desnecessário criado para as frentes corporativas.

Ver relatório final da Missão 010 (entregue na conversa) para ESTADO/DECISÕES/ARQUITETURA
CONGELADA/IRMA/ISA/OMNICHANNEL/TAXONOMIA/LIFECYCLE/GOVERNANÇA/PENDÊNCIAS/PRÓXIMA MISSÃO completos.
