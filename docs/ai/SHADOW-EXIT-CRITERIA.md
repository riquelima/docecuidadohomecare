# SHADOW-EXIT-CRITERIA.md — Critérios Numéricos de Saída do Shadow (Missão 007, Etapa 7)

> **CRITÉRIOS DEFINIDOS, NENHUMA AUTONOMIA ALTERADA.** Resolve PD-09 (Missão 002/003, nunca antes
> quantificado: "período de calendário e taxa de concordância mínima para sair da Fase Shadow") e
> PD-19 (Missão 006: "critério de volume/qualidade para avaliar a Fase 1 do IESC"). Esta etapa **só
> define os números** — não avalia nenhum dado real (nenhuma coleta de produção ainda existe, ver
> §5) e não altera `autonomiaAtual` de IOPS ou IESC, que permanecem LOW.

## 1. Por que critérios numéricos, e não apenas qualitativos

`AUTONOMY-MATRIX.md` §3 já definia a **sequência** de fases (Shadow → Sugestão com Aprovação →
Execução Restrita) e os **tipos** de condição (volume mínimo, taxa de concordância, zero efeito
colateral) — mas deixava os números como pendência explícita do PO (PD-06, PD-09). Esta etapa propõe
valores concretos, **como recomendação técnica de arquitetura**, sujeitos a aprovação final do PO
(nenhum destes números é auto-aplicado por código nesta missão — são um contrato de decisão, não um
gate automático ainda implementado).

## 2. Critérios — IOPS (Cobertura)

| Métrica | Fonte de dado | Limiar mínimo proposto | Racional |
|---|---|---|---|
| **Volume de decisões shadow** | `count(agent_decisoes_cobertura)` | ≥ 100 decisões reais | amostra mínima para uma taxa de concordância ter significância estatística razoável num domínio de baixo volume diário |
| **Taxa de concordância com decisão humana** | comparação manual/amostral entre `melhor_candidato_id` sugerido e quem o coordenador de fato acionou | ≥ 85% | abaixo disso, o modelo de ranking determinístico atual (`coverageEngine`) não é confiável o bastante para reduzir supervisão humana |
| **Falsos positivos** (sugeriu candidato disponível que na prática não estava) | auditoria cruzada `agent_decisoes_cobertura` × registro real de escala | ≤ 5% das decisões | evita erosão de confiança do coordenador na ferramenta |
| **Falsos negativos** (não identificou lacuna real que existia) | comparação com `agent_analises_escala` do IESC (mesma janela) ou auditoria manual | ≤ 5% das lacunas reais no período | uma lacuna não detectada é o pior tipo de falha (risco ao paciente), custo assimétrico maior que falso positivo |
| **Cobertura de execução** | `dias com pb_hook ativo / dias no período de avaliação` | ≥ 95% uptime do produtor (`agent-watcher-cobertura.pb.js`) | dado insuficiente invalida as demais métricas |
| **Latência de detecção** | `timeline_events.created − atendimento.evento_gatilho` | p95 ≤ 1 intervalo de poll configurado (`pollIntervalMs`, hoje 5s) + tempo do `pb_hook` | shadow não tem SLA de tempo real, mas latência alta indicaria problema de infraestrutura, não de modelo |
| **Falhas de processamento** | `agent_fila_analise.status = 'error'` após esgotar `maxAttempts` | ≤ 1% dos itens da fila | acima disso, indica bug sistemático a corrigir antes de avançar |
| **Zero efeitos colaterais** | auditoria de escrita — nenhum registro fora de `agent_fila_analise`/`agent_decisoes_cobertura`/`timeline_events` atribuído ao `actorId` do IOPS | 0 (obrigatório, não negociável) | violação aqui é bloqueador absoluto, independente de qualquer outra métrica estar ótima |
| **Janela de calendário mínima** | tempo decorrido desde o início da coleta contínua | ≥ 30 dias corridos | evita decisão por amostra viesada por sazonalidade curta (ex.: uma única semana atípica) |

## 3. Critérios — IESC (Escalas)

Mesma estrutura, adaptada ao domínio de planejamento (proativo, não reativo):

| Métrica | Fonte de dado | Limiar mínimo proposto | Racional |
|---|---|---|---|
| **Volume de análises shadow** | `count(agent_analises_escala)` | ≥ 100 análises (todas as classificações) | mesma lógica de significância do IOPS |
| **Taxa de concordância da classificação** (`alinhado`/`lacuna_parcial`/`ausencia_atendimento`/`sem_necessidade`) vs. revisão humana amostral | auditoria manual sobre amostra ≥ 20% dos achados `lacuna_parcial`/`ausencia_atendimento` | ≥ 85% | mesmo limiar do IOPS — mesma família de risco (falha de detecção de lacuna) |
| **Fidelidade da simulação `recomendacaoSimulada` vs. IOPS real** (quando o mesmo caso ocorrer nos dois) | comparação `melhor_candidato_id`/`score` entre `agent_analises_escala` e `agent_decisoes_cobertura` do mesmo atendimento/turno | 100% idêntico | já **provado por teste automatizado** (`iesc-iops-integration.test.js`) que a função reusada produz resultado idêntico — este item mede se isso se sustenta também com dado de produção real, não só em teste |
| **Falsos negativos de `ausencia_atendimento`** | auditoria manual sobre amostra | ≤ 5% | achado exclusivo do IESC (planejamento) — mesmo racional de custo assimétrico do IOPS |
| **Cobertura de execução do trigger** | dias com `agent_trigger_iesc` executado com sucesso / dias no período | ≥ 95% | valida o mecanismo da Etapa 6 na prática, não só em teste |
| **Falhas de processamento** | `agent_gatilho_iesc.status = 'error'` após `maxAttempts` | ≤ 1% | mesmo racional do IOPS |
| **Zero efeitos colaterais** | nenhuma escrita fora de `agent_analises_escala`/`timeline_events`, e **nenhuma escrita em `agent_fila_analise`/`agent_decisoes_cobertura`** (exclusivas do IOPS) | 0 (obrigatório) | este último ponto é específico do IESC — prova de isolamento entre os dois agentes, já testado em `iesc-iops-integration.test.js`, mas deve seguir válido também em produção |
| **Janela de calendário mínima** | tempo decorrido desde o início do trigger automático (Etapa 6) | ≥ 30 dias corridos | mesma lógica do IOPS |

## 4. Regra de decisão (quando todos os critérios acima são atingidos)

Atingir os limiares numéricos **não promove autonomia automaticamente** — é condição necessária, não
suficiente. `AUTONOMY-MATRIX.md` §3 permanece a fonte de verdade: avanço de fase exige, além dos
números acima, (a) decisão explícita e registrada do PO (mesmo padrão de `TECH_DEBT.md`: "débito
aceito temporariamente só com decisão formal"), e (b) confirmação de que os pré-requisitos técnicos
de Fase 2/3 (TD-001/TD-002, 9º papel RBAC — agora resolvido nesta missão via `AGENT-RBAC.md`) estão
satisfeitos. Um eventual pedido de "pular direto para Fase 2" antes desses números serem atingidos
deve ser tratado como aceitação explícita de risco, nunca como ajuste técnico.

## 5. Estado atual da coleta (honestidade de limitação)

**Nenhuma das métricas acima tem dado real coletado até esta missão.** O IOPS não roda continuamente
contra produção desde a Missão 004 (PD-11, decisão do PO, ainda pendente); o IESC roda apenas
manualmente em lote desde a Missão 006, e seu trigger automático (Etapa 6 desta missão) ainda não foi
executado contra um PocketBase real. Esta etapa define **o que medir e o limiar de decisão** — a
coleta em si é responsabilidade de uma missão futura de operação, condicionada a PD-11 (quando ligar
a execução contínua em produção).

## 6. O que esta etapa explicitamente NÃO fez

Nenhuma métrica foi avaliada com dado real (não existe ainda); nenhuma autonomia foi aumentada;
nenhum destes limiares foi codificado como gate automático em `policyLayer.js` (a decisão de avanço
continua sendo humana e explícita, nunca automática por atingir um número).
