# Ciclo de Vida Formal de um Agente

> **CONGELADO — GATE OFICIAL DE GOVERNANÇA (resolve PD-26, ver `GOVERNANCE-FREEZE.md` §13).**
> E0→E8 é o lifecycle oficial de qualquer agente do Salutis Agent OS. Cada estágio tem
> definição, entrada, critérios, saída, autonomia permitida, aprovação e evidências. O estágio é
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
- **Autonomia permitida**: **LOW declarada** na especificação (nenhuma especificação é aceita com
 autonomia inicial diferente de LOW) — mas ainda não executável (não há código).
- **Aprovação**: IRMA aprova a especificação (Agent Factory, `IRMA-SPECIFICATION.md` §8).
- **Evidências**: documento de especificação no repositório (`context/AGENTS/<agente>.md` +
 especificação detalhada). Exemplos hoje: ICRM, IPAD, ICON, IDOC, IFIN, IRMA, ISA, IWA.

### E2 — IMPLEMENTADO SHADOW

- **Definição**: código real existe e roda em modo shadow — sem efeito colateral sobre operação real.
- **Entrada**: saída de E1 aprovada + implementação completa.
- **Saída (para E3)**: uma ou mais execuções reais, contra um ambiente controlado (nunca produção),
 com evidência direta (logs reais, `timeline_events` real).
- **Autonomia permitida**: **LOW real**.
- **Aprovação**: nenhuma aprovação humana adicional além da revisão de código normal (LOW não exige
 Human-in-the-loop).

### E3 — SHADOW VALIDADO PONTUALMENTE (execução real controlada)

- **Definição**: o pipeline funciona ponta a ponta contra um ambiente real controlado, com evidência
 direta — nunca apenas contra duplos de teste.
- **Entrada**: saída de E2 aprovada + execução real bem-sucedida documentada.
- **Critérios para permanecer em E3**: a validação é **pontual**, não estatística — volume
 inerentemente pequeno; nenhum critério numérico de `SHADOW-EXIT-CRITERIA.md` é considerado avaliado
 neste estágio.
- **Saída (para E4)**: volume real de produção atinge os limiares numéricos de
 `SHADOW-EXIT-CRITERIA.md` (≥100 decisões/análises reais, taxas de concordância/falso positivo/
 negativo dentro do limiar).
- **Autonomia permitida**: **LOW real**, idêntica a E2 — nenhum aumento por estar em E3.
- **Aprovação**: nenhuma aprovação humana adicional — E3 ainda não habilita nada além de LOW.
- **Evidências**: logs reais, `timeline_events` real e um relatório da execução real contra o
 ambiente controlado. **IOPS e IESC estão neste estágio** — nenhum outro agente chegou aqui.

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
| E1 | E2 | Implementação real + Zero Side Effect provado |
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

## 4. Posição atual de cada agente real

| Agente | Estágio atual | Observação |
|---|---|---|
| IOPS | **E3** — Shadow validado pontualmente | Execução real contra ambiente controlado, com evidência direta |
| IESC | **E3** — Shadow validado pontualmente | Execução real contra ambiente controlado, com evidência direta |
| ISA | **E2** — fundação implementada | Não implantada em processo real (canal único, autonomia LOW) |
| ICRM | **E2** — fundação implementada | — |
| IPAD | **E2** — implementado | — |
| ICON | **E2** — implementado | — |
| IWA | **E2** — implementado (fundação) | — |
| IDOC, IFIN, IRMA | **E1** — Especificação | Nenhum código |
| ICOB, ICOBRA | **E0** — Não nascido | Sem Service de negócio subjacente |

Nenhum agente está em E4 ou além. `autonomiaAtual`/`autonomiaMaxima` de todos os agentes acima é
LOW/LOW.
