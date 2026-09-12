# AGENT-HIERARCHY.md — Hierarquia Formal e Fronteira IRMA↔ISA (Missão 010)

> **NOVO — CONGELADO.** Formaliza a árvore completa de agentes/frentes e, principalmente, o critério
> objetivo de quando uma solicitação pertence a ISA e quando deve subir para IRMA — exigido
> explicitamente pelo enunciado desta missão. Complementa `IRMA-ISA-ARCHITECTURE.md` (topologia geral)
> sem duplicá-lo — este documento é a referência específica de fronteira/escalada.

## 1. Árvore completa (congelada — nomenclatura oficial desde `AGENT-TAXONOMY.md`)

```
IRMA (Master)
 │
 ├── Frentes corporativas diretas (nenhuma é AGENT — GOVERNANCE-FREEZE.md §14):
 │ IEN · IOP · IQA · IMG · IRH · IJUR · IDAT · ISEC · IADM
 │
 └── ISA (Mãe operacional)
 │
 ├── ICRM (Domínio — CRM)
 ├── IPAD (Domínio — Pacientes/Assistencial)
 ├── ICON (Domínio — Contratual)
 ├── IDOC (Domínio — Documental)
 ├── IESC (Domínio — Escalas) [IMPLEMENTADO, shadow, E3]
 ├── IOPS (Domínio — Cobertura) [IMPLEMENTADO, shadow, E3]
 ├── IFIN (Domínio — Financeiro)
 │
 └── IWA (SUB-AGENT — entrada omnichannel, reporta a ISA, NÃO a ICRM)
 └── futuros agentes de canal (ex.: ITEL/Telegram) — mesmo padrão de IWA

Especialistas de domínio futuros, não obrigatórios (E0 — não nascidos):
 ICOB (subordinado a IOPS), ICOBRA (subordinado a IFIN)
```

## 2. Regras de composição (congeladas, herdadas de `AGENT-TOPOLOGY.md` §5-6)

- Um agente de domínio nunca chama outro agente de domínio diretamente — toda ação cross-domínio é um
 Workflow orquestrado por ISA.
- Um agente de canal (IWA e futuros) nunca decide o domínio final — apenas prepara a intenção para ISA
 rotear; nunca escreve diretamente numa collection de domínio.
- Uma frente corporativa nunca se insere na cadeia operacional (não chama nem é chamada por nenhum
 agente de domínio em runtime) — sua relação com o resto da árvore é inteiramente de governança
 (IRMA a consulta/aplica), nunca de execução.
- IOPS nunca decide valor financeiro (consulta IFIN via leitura); ICRM nunca decide escala/cobertura;
 IFIN nunca recalcula preço comercial — fronteiras de domínio inalteradas desde a Missão 002.

## 3. Fronteira IRMA↔ISA — critérios objetivos

**Regra central**: ISA resolve tudo que é **operação de um caso concreto dentro de fronteiras já
definidas**; IRMA resolve tudo que é **mudança na própria malha de agentes ou nas regras que a
governam**. O teste objetivo: *"esta solicitação muda como o Salutis atende um paciente/cliente hoje,
ou muda como o próprio sistema de agentes é construído/governado?"* — a primeira resposta é ISA, a
segunda é IRMA.

### 3.1 Exemplos que pertencem a ISA (operação, dentro de fronteiras já definidas)

- Operação do Salutis no dia a dia (qualquer caso que um dos 7 agentes de domínio já cobre).
- Processos assistenciais (IPAD), CRM (ICRM), pacientes (IPAD), contratos (ICON), escalas (IESC),
 cobertura/operação (IOPS), financeiro (IFIN), documentos (IDOC).
- Orquestração de um Workflow que combina 2+ desses domínios para um caso concreto (ex.: substituição
 de cobertura com impacto de custo visível ao cliente — IOPS + IFIN via Workflow de ISA).
- Uma solicitação de um canal (WhatsApp, Portal, API,...) sobre qualquer um dos domínios acima.

### 3.2 Exemplos que pertencem a IRMA (meta-nível, mudança na malha de agentes)

- Estratégia — decidir a ordem de prioridade de implementação de agentes futuros.
- Arquitetura — mudar a topologia (`AGENT-HIERARCHY.md`, este documento), a taxonomia
 (`AGENT-TAXONOMY.md`), ou o Registry (`AGENT-REGISTRY.md`).
- Engenharia — qualquer trabalho de construção/manutenção do próprio Agent OS
 (`apps/agent-os-core`/`apps/agent-runtime`).
- Governança — mudar qualquer regra congelada em `GOVERNANCE-FREEZE.md`.
- Segurança — mudar política de quais Services um agente pode chamar, ou os limites de RBAC herdados.
- Evolução da plataforma — decidir resolver TD-001/TD-002 ou mudar o runtime-base (ex.: a decisão
 OpenClaw da Missão 006).
- Criação de agentes — nascer um novo `AGENT`/`SUB-AGENT` (Agent Factory,
 `IRMA-SPECIFICATION.md` §8).
- Decisões organizacionais de alto impacto — ex.: fundir IESC/IOPS (PD-05, ainda em aberto), ou mudar
 o nível de autonomia congelado de um agente.

### 3.3 Teste de decisão (aplicar em ordem)

1. **A solicitação muda a definição, autonomia, escopo ou existência de um agente?** Sim → IRMA.
2. **A solicitação exige uma decisão sobre um caso concreto de negócio (um paciente, uma escala, um
 contrato, um pagamento específico)?** Sim → ISA (via o agente de domínio correto).
3. **A solicitação é sobre o próprio funcionamento/arquitetura do Agent OS (bug de governança,
 proposta de novo componente, mudança de regra congelada)?** Sim → IRMA.
4. **A solicitação atravessa dois ou mais domínios de negócio para um caso concreto?** Sim → ISA,
 modelada como Workflow — nunca IRMA (IRMA não orquestra operação, mesmo cross-domínio).
5. **Nenhuma das perguntas acima se aplica claramente?** → Escalar para IRMA como exceção — mesma
 regra de "conflito de fronteira não previsto é sempre escalado, nunca resolvido silenciosamente"
 já herdada de `AGENT-TOPOLOGY.md` §5.

## 4. Critério de escalada operacional (ISA → IRMA em runtime, quando ISA existir)

Mesmo com ISA implementada no futuro, ela **nunca** resolve um caso do tipo §3.2 sozinha — o desenho
correto é ISA **parar e sinalizar** (nunca decidir por conta própria) quando uma solicitação que
chega por um canal operacional na verdade pede algo de meta-nível (ex.: um usuário perguntando "por
que o sistema decidiu isso" pode ser operação — ISA responde consolidando o resultado já auditado —
mas "eu quero que o sistema pare de sugerir cobertura para esse tipo de caso" é mudança de regra,
IRMA). Esse sinalizador não está implementado (ISA em si não está implementada) — é um requisito de
desenho registrado aqui para quando a implementação futura da ISA for proposta.

## 5. Resolução de PD-27 (frentes corporativas) — referência

A decisão completa sobre o nível de formalização das 9 frentes corporativas (documental vs. registry
lógico vs. entidade própria vs. agente real) está em `GOVERNANCE-FREEZE.md` §14 — não duplicada aqui.
Resumo: **registry lógico para as 9, por padrão; nenhuma vira `AGENT`/`SUB-AGENT`**.

## 6. Auditoria de coerência (Missão 010)

Verificado nesta missão: nenhuma frente corporativa aparece como filha de ISA (todas reportam
diretamente a IRMA, §1); IWA aparece como filha de ISA, nunca de ICRM; nenhum agente de domínio
aparece como pai de outro agente de domínio; ICOB/ICOBRA aparecem como E0 (não nascidos), nunca como
entradas ativas da árvore.

## Atualização Missão 027 (Architecture Baseline V1)

A árvore do §1 acima (incluindo as 9 frentes corporativas diretamente sob IRMA) é confirmada como
**a base da árvore canônica única** consolidada em `ARCHITECTURE-BASELINE-V1.md` §3 — este arquivo
e `AGENT-TOPOLOGY.md` foram reconciliados nesta missão em torno dela. Confirmado por leitura de
código: IESC e IOPS permanecem **IMPLEMENTADO, shadow, E3** (sem mudança de estágio desde a Missão
008 — nenhum dado novo de produção avaliado nesta missão, consistente com a disciplina de
`AGENT-LIFECYCLE.md`); ICRM, IPAD e ICON estão **IMPLEMENTADOS** (E1→E2/E2), não mais em E1 puro.
IFIN é irmão de IOPS — nenhuma relação hierárquica no código ou nesta árvore os coloca um abaixo do
outro. IWA é `SUB-AGENT` filho de ISA (canal), nunca subordinado a ICRM.
