# AGENT-LIFECYCLE.md — Ciclo de Vida Formal de um Agente (Missão 009, CONGELADO na Missão 010)

> **CONGELADO — GATE OFICIAL DE GOVERNANÇA (resolve PD-26, ver `GOVERNANCE-FREEZE.md` §13).** Criado
> na Missão 009 como consolidação; esta missão valida e congela E0→E8 como o lifecycle oficial de
> qualquer agente do Salutis Agent OS, expandindo cada estágio com definição/entrada/critérios/saída/
> autonomia permitida/aprovação/evidências, conforme exigido pelo enunciado. Nenhuma regra de
> substância muda em relação à Missão 009 — apenas a estrutura fica completa e o estágio passa a ser
> **gate obrigatório**, não apenas descritivo.

## 1. Princípio central

Todo agente nasce em **E1** e só avança um estágio de cada vez, **nunca por auto-modificação** —
sempre por decisão explícita de IRMA/Agent Factory, documentada em `DECISIONS.md`. Pular um estágio
não é otimização — é falha de governança, porque cada estágio prova exatamente o risco que o próximo
assume. Nenhuma transição concede autonomia por si só — a autonomia efetiva de cada estágio é a
listada na coluna "Autonomia permitida" abaixo, nunca superior, verificada em código pelo Policy
Layer (`GOVERNANCE-FREEZE.md` §3).

## 2. Os estágios

### E0 — NÃO NASCIDO

- **Definição**: o agente nem sequer foi especificado.
- **Entrada** (como se chega a E0): qualquer ideia de agente começa aqui, implicitamente.
- **Critérios para permanecer em E0**: o Service/feature de negócio subjacente ainda não existe em
 código real.
- **Saída (para E1)**: o Service/feature de negócio subjacente passa a existir em código real E o
 checklist de taxonomia (`AGENT-TAXONOMY.md` §3) confirma que se trata de fato de um `AGENT`/
 `SUB-AGENT`, não de uma TOOL/SKILL/WORKFLOW.
- **Autonomia permitida**: não aplicável (não existe).
- **Aprovação**: nenhuma — não há proposta formal ainda.
- **Evidências**: nenhuma (estado padrão de qualquer conceito não proposto). Exemplos hoje: ICOB,
 ICOBRA.

### E1 — ESPECIFICAÇÃO (status no Registry: `SPECIFICATION ONLY`)

- **Definição**: arquitetura e fronteiras documentadas — domínio, tools previstas, ações mapeadas por
 nível de autonomia — zero código.
- **Entrada**: saída de E0 (§ acima) aprovada por IRMA.
- **Critérios para permanecer em E1**: especificação existe e é coerente com a taxonomia/hierarquia
 vigentes; nenhuma implementação real ainda.
- **Saída (para E2)**: implementação real completa — registro no Agent Registry, escopo de permissão
 real, tools reais, auditoria real, zero side effect comprovado, suíte de testes automatizados
 passando.
- **Autonomia permitida**: **LOW declarada** na especificação (nenhuma especificação é aceita com
 autonomia inicial diferente de LOW) — mas ainda não executável (não há código).
- **Aprovação**: IRMA aprova a especificação (Agent Factory, `IRMA-SPECIFICATION.md` §8).
- **Evidências**: documento de especificação no repositório (`context/AGENTS/<agente>.md` +
 especificação detalhada). Exemplos hoje: ICRM, IPAD, ICON, IDOC, IFIN, IRMA, ISA, IWA.

### E2 — IMPLEMENTADO SHADOW

- **Definição**: código real existe e roda em modo shadow — sem efeito colateral sobre operação real.
- **Entrada**: saída de E1 aprovada + implementação completa.
- **Critérios para permanecer em E2**: `autonomiaAtual = autonomiaMaxima = LOW` real e verificável;
 zero escrita fora das collections de auditoria/shadow do próprio agente; suíte de testes
 automatizados 100% passando; validação até aqui é inteiramente contra PocketBase mockado/testes de
 unidade — nenhuma execução real ainda exigida.
- **Saída (para E3)**: uma ou mais execuções reais, contra um ambiente controlado (nunca produção),
 com evidência direta (logs reais, `timeline_events` real).
- **Autonomia permitida**: **LOW real**, comprovada por teste automatizado.
- **Aprovação**: nenhuma aprovação humana adicional além da revisão de código normal (LOW não exige
 Human-in-the-loop).
- **Evidências**: suíte de testes do workspace correspondente, 100% passando; código do agente e de
 seu escopo de permissão no repositório.

### E3 — SHADOW VALIDADO PONTUALMENTE (execução real controlada)

- **Definição**: o pipeline funciona ponta a ponta contra um ambiente real controlado, com evidência
 direta — não apenas testes automatizados com duplos.
- **Entrada**: saída de E2 aprovada + execução real bem-sucedida documentada.
- **Critérios para permanecer em E3**: a validação é **pontual**, não estatística — volume
 inerentemente pequeno; nenhum critério numérico de `SHADOW-EXIT-CRITERIA.md` é considerado avaliado
 neste estágio.
- **Saída (para E4)**: volume real de produção atinge os limiares numéricos de
 `SHADOW-EXIT-CRITERIA.md` (≥100 decisões/análises reais, taxas de concordância/falso positivo/
 negativo dentro do limiar).
- **Autonomia permitida**: **LOW real**, idêntica a E2 — nenhum aumento por estar em E3.
- **Aprovação**: nenhuma aprovação humana adicional — E3 ainda não habilita nada além de LOW.
- **Evidências**: logs reais, `timeline_events` real, relatório de execução real (ex.:
 `REAL-RUNTIME-VALIDATION.md`, `IOPS-SHADOW-E2E.md`, `SHADOW-METRICS.md`). **IOPS e IESC estão neste
 estágio desde a Missão 008** — nenhum outro agente chegou aqui.

### E4 — SHADOW ESTATISTICAMENTE VALIDADO

- **Definição**: os limiares numéricos de `SHADOW-EXIT-CRITERIA.md` são atingidos com dado real de
 produção contínua (não mais um piloto controlado).
- **Entrada**: saída de E3 aprovada + coleta contínua em produção autorizada (depende de PD-11,
 decisão do PO).
- **Critérios para permanecer em E4**: métricas reais coletadas e documentadas; nenhum critério
 "quase atingido" é arredondado para aprovado.
- **Saída (para E5)**: os 4 pré-requisitos de infraestrutura de `GOVERNANCE-FREEZE.md` §4 resolvidos
 (hoje 2 de 4 resolvidos — TD-001/TD-002 ainda pendentes) **e** decisão explícita de IRMA.
- **Autonomia permitida**: **LOW real** — atingir os números de E4 não promove autonomia
 automaticamente (regra explícita, nunca um gate automático em código).
- **Aprovação**: IRMA avalia o relatório estatístico e decide se os pré-requisitos de E5 estão de
 fato satisfeitos.
- **Evidências**: relatório estatístico com volume, taxa de concordância, falsos positivos/negativos,
 cobertura de execução, falhas, janela de calendário — todos vs. os limiares de
 `SHADOW-EXIT-CRITERIA.md`. **Nenhum agente chegou a este estágio ainda.**

### E5 — AUTONOMIA MEDIUM

- **Definição**: a ação executa automaticamente dentro de policy + validação, sem aprovação humana
 prévia, mas com auditoria completa e reversibilidade garantida.
- **Entrada**: saída de E4 aprovada por IRMA para a ação específica (uma ação pode estar em E5 e
 outra ação do mesmo agente permanecer em E3/E4 — a autonomia é por ação, não só por agente,
 `AUTONOMY-GOVERNANCE.md` §3).
- **Critérios para permanecer em E5**: TD-001/TD-002/gap backend/9º papel RBAC resolvidos (todos —
 `GOVERNANCE-FREEZE.md` §4); rollback comprovado quando a operação subjacente suportar.
- **Saída (para E6)**: a ação é reclassificada HIGH (impacto financeiro direto, dado clínico/pessoal,
 ou alteração de ciclo de vida formal de entidade).
- **Autonomia permitida**: **MEDIUM**, aplicada em código pelo Policy Layer — uma tentativa de
 execução MEDIUM por um agente ainda `autonomiaMaxima=LOW` é negada estruturalmente.
- **Aprovação**: decisão explícita de IRMA no momento da promoção; execução em si não exige aprovação
 humana por item (é automática dentro de policy).
- **Evidências**: `timeline_events` com envelope canônico completo por execução; policy numérica
 documentada (ex.: limiar de score).

### E6 — AUTONOMIA HIGH

- **Definição**: requer aprovação humana explícita antes de executar.
- **Entrada**: ação classificada HIGH, agente com os pré-requisitos de E5 satisfeitos.
- **Critérios para permanecer em E6**: toda execução passa por `approvalLayer` (`solicitarAprovacao`
 → `PENDENTE` → decisão humana); nunca aprovação implícita por ausência de veto.
- **Saída (para E7)**: a ação é reclassificada CRITICAL.
- **Autonomia permitida**: **HIGH** — só executa após `decidirAprovacao({decisao:'APROVADO'})` com
 `aprovadorId` explícito.
- **Aprovação**: humana, obrigatória, por item, registrada e auditável.
- **Evidências**: registro de aprovação (`approvalId`, `aprovadorId`, `decisaoEm`) vinculado ao
 `correlationId` da execução.

### E7 — AUTONOMIA CRITICAL

- **Definição**: aprovação humana obrigatória + controles adicionais.
- **Entrada**: ação classificada CRITICAL (impacto financeiro relevante, ação irreversível, ação
 sobre segurança/RBAC/credenciais, ou escrita em lote).
- **Critérios para permanecer em E7**: dupla aprovação (dois papéis humanos distintos, nunca o
 solicitante); janela de confirmação com timeout; proibição de retry automático após falha (sempre
 volta para fila humana).
- **Saída**: não há E8 "para cima" por ação — E7 é o teto de autonomia por ação; a única saída
 seguinte na tabela é o descomissionamento do agente inteiro (E8, não desta ação).
- **Autonomia permitida**: **CRITICAL** — a mais alta definida; nunca automática.
- **Aprovação**: dupla aprovação humana obrigatória, sempre.
- **Evidências**: registro completo de ambas as aprovações, janela de confirmação, e ausência de
 qualquer retry automático em caso de falha (auditado).

### E8 — DESCOMISSIONADO

- **Definição**: agente desativado permanentemente (kill switch definitivo + remoção do Registry) —
 não confundir com o kill switch operacional reversível (`agentes_tecnicos.ativo=false`), que é uma
 pausa, não um descomissionamento.
- **Entrada**: decisão de IRMA de encerrar definitivamente um agente (qualquer estágio anterior pode
 levar a E8).
- **Critérios**: decisão documentada, dados de auditoria preservados (nunca apagados), remoção do
 Registry só após confirmação de que nenhum processo depende mais do agente.
- **Saída**: nenhuma — estado terminal.
- **Autonomia permitida**: nenhuma — o agente não executa mais nada.
- **Aprovação**: sempre CRITICAL para o próprio Agent OS (`GOVERNANCE-FREEZE.md` §9).
- **Evidências**: decisão em `DECISIONS.md`, registro histórico preservado em `context/HISTORY/`.
 **Nenhum agente chegou a este estágio ainda.**

## 3. Tabela de transição (resumo)

| De | Para | Gate obrigatório |
|---|---|---|
| E0 | E1 | Service/feature de negócio subjacente existe em código real + checklist de taxonomia |
| E1 | E2 | Implementação real + testes automatizados passando + Zero Side Effect provado |
| E2 | E3 | Execução real contra ambiente controlado (não produção) com evidência direta |
| E3 | E4 | Volume real de produção ≥ limiares de `SHADOW-EXIT-CRITERIA.md` |
| E4 | E5 | 4 pré-requisitos de `GOVERNANCE-FREEZE.md` §4 resolvidos + aprovação IRMA (por ação) |
| E5 | E6 | Ação reclassificada HIGH; Approval Layer wired |
| E6 | E7 | Ação reclassificada CRITICAL; dupla aprovação implementada |
| Qualquer | E8 | Decisão de descomissionamento por IRMA (CRITICAL para o próprio Agent OS) |

**Nenhuma transição é automática ou decidida pelo próprio agente** — mudar a definição de um agente
(estágio, escopo, nível de autonomia) é sempre **CRITICAL para o Agent OS em si**
(`GOVERNANCE-FREEZE.md` §9), decidida por IRMA/Agent Factory, nunca por autoexecução
(`GOVERNANCE-FREEZE.md` §3).

## 4. Posição atual de cada agente real (Missão 010 — CONFIRMADO, sem mudança desde a Missão 009)

| Agente | Estágio atual | Desde |
|---|---|---|
| IOPS | **E3** — Shadow validado pontualmente | Missão 008 (implementado desde M004, E2 desde M004) |
| IESC | **E3** — Shadow validado pontualmente | Missão 008 (implementado desde M006, E2 desde M006) |
| ICRM, IPAD, ICON, IDOC, IFIN, IRMA, ISA, IWA | **E1** — Especificação | Missão 005 (IRMA/ISA aprofundadas na Missão 010) |
| ICOB, ICOBRA | **E0** — Não nascido | — |

Nenhum agente está em E4 ou além. Esta missão **não move nenhum agente de estágio** — congela o
lifecycle como gate oficial, não avalia dado novo de produção.

## 5. Atualização Missão 027 (Architecture Baseline V1 — refresh da posição por agente)

A tabela do §4 acima ficou congelada desde a Missão 010 e não refletia implementações posteriores.
**Posição atualizada, confirmada por leitura direta de código nesta missão:**

| Agente | Estágio atual | Desde | Observação |
|---|---|---|---|
| IOPS | **E3** — Shadow validado pontualmente | Missão 008 | Sem mudança — reconfirmado |
| IESC | **E3** — Shadow validado pontualmente | Missão 008 | Sem mudança — reconfirmado |
| ISA | **E1→E2** — fundação implementada e testada | Missão 011 | Não implantada em processo real (canal único, autonomia LOW) |
| ICRM | **E1→E2** — fundação implementada e testada | Missão 019 | Anteriormente listado em E1 — corrigido |
| IPAD | **E2** — implementado e testado | Missão 018 | Anteriormente listado em E1 — corrigido |
| ICON | **E2** — implementado e testado | Missão 015 | Anteriormente listado em E1 — corrigido |
| IWA | **E2** — implementado (fundação) | Missão 013/014 | Anteriormente listado em E1 — corrigido |
| IDOC, IFIN, IRMA | **E1** — Especificação | Missão 005 (IRMA aprofundada na Missão 010) | Sem mudança — nenhum código |
| ICOB, ICOBRA | **E0** — Não nascido | — | Sem mudança |

Nenhum agente está em E4 ou além. Esta missão, como a Missão 010, **não move nenhum agente de
estágio por decisão nova** — apenas corrige o registro para refletir avanços já ocorridos e
documentados em missões anteriores (015, 018, 019) que nunca haviam sido propagados a esta tabela.
Nenhuma elevação de autonomia ocorreu ou ocorre por esta correção — `autonomiaAtual`/
`autonomiaMaxima` de todos os agentes acima permanece LOW/LOW.
