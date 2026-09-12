# Matriz Prática de Autonomia

> Versão operacional de `AUTONOMY-GOVERNANCE.md`, especializada no limite inicial de cada agente em
> shadow e nos critérios exatos de avanço. Os níveis (LOW/MEDIUM/HIGH/CRITICAL) e suas definições
> gerais vêm de `AUTONOMY-GOVERNANCE.md` §1; este documento aplica a matriz de forma concreta e
> acionável.

## 1. Matriz Prática (ação × nível × gate técnico)

| Nível | O que o agente pode fazer sozinho | Gate técnico obrigatório antes de habilitar |
|---|---|---|
| **LOW** | Ler dados via Tool Registry (Services), calcular, registrar resultado em collection própria de auditoria. Nunca escreve em collection operacional (`atendimentos`, `escalas_padrao`, etc.) | Tool Registry + Policy Layer implementados (`AGENT-OS-ARCHITECTURE.md` §3/§7); RBAC de agente escopado (`AGENT-RBAC.md`) |
| **MEDIUM** | Escreve em collection operacional, mas só dentro de uma policy numérica explícita (ex.: score ≥ limiar definido pelo PO) e sempre com aprovação humana obrigatória por item nesta fase inicial | TD-001 + TD-002 resolvidos; 9º papel RBAC formal (G-04) em produção; adaptador do Workflow Orchestrator pronto |
| **HIGH** | Mesma escrita de MEDIUM, mas sem exigir aprovação item-a-item — decide sozinho dentro de uma faixa de risco pré-aprovada pelo PO | Métrica de precisão coletada durante MEDIUM (mínimo de amostra definido pelo PO); rollback comprovado para a ação (workflow com `temRollback: true`) |
| **CRITICAL** | Nunca automático — sempre aprovação humana dupla + controles adicionais (`AUTONOMY-GOVERNANCE.md` §1) | N/A — este nível nunca é "habilitado", é sempre executado sob aprovação |

## 2. Limite Inicial Especificamente Definido para o IOPS Shadow

**O IOPS em modo shadow opera exclusivamente em LOW, com um teto ainda mais estrito do que o LOW
genérico da tabela acima**: nenhuma notificação a humano, nenhuma sugestão visível em tela de
produção, nenhuma escrita fora das duas collections novas de auditoria
(`agent_fila_analise`/`agent_decisoes_cobertura`). Isso é deliberado — o objetivo da Fase 1 não é
"ajudar o coordenador ainda", é **validar se a sugestão do agente concorda com o que um humano faria**
antes de expor a sugestão a ninguém. Ver `IOPS-SHADOW-DESIGN.md` para o desenho completo.

## 3. O Que É Necessário Para Avançar (Shadow → Execução Real)

Avanço é sempre **sequencial e condicionado**, nunca automático por tempo decorrido:

| Etapa | Nível-alvo | Condição de saída da etapa anterior |
|---|---|---|
| **Fase 1 — Shadow** (atual) | LOW (silencioso) | N/A — ponto de partida |
| **Fase 2 — Sugestão Visível + Aprovação Obrigatória** | Tecnicamente MEDIUM, mas com aprovação item-a-item (na prática, comporta-se como HIGH até haver métrica) | (a) Volume mínimo de decisões shadow definido pelo PO (ex.: ≥100 casos reais); (b) taxa de concordância mínima entre sugestão do agente e decisão humana real, definida pelo PO; (c) zero escrita indevida confirmada por auditoria (`timeline_events` sem nenhuma ação do `actorId` do agente fora das 2 collections permitidas) |
| **Fase 3 — Execução Automática Restrita** (subconjunto de casos de baixo risco, ex.: score "excelente" ≥90) | MEDIUM automático, só para o subconjunto aprovado pelo PO | (a) TD-001 e TD-002 resolvidos; (b) 9º papel RBAC formal em produção (`AGENT-RBAC.md`); (c) critério de negócio exato do limiar definido pelo PO (PD-06, ainda pendente); (d) histórico de Fase 2 sem incidente de aprovação incorreta que exigisse rollback |
| **Além da Fase 3** | HIGH/CRITICAL conforme a ação (ex.: cancelamento de atendimento) | Decisão futura, não antecipada aqui |

**Nenhuma fase pula a anterior.** Um eventual pedido para "pular direto para Fase 2" é uma decisão
explícita de aceitação de risco pelo PO — débito aceito temporariamente só com decisão formal —
nunca um ajuste técnico desta arquitetura.

## 4. Matriz de Ação Detalhada

A tabela completa ação-a-ação para todos os agentes (IOPS, IFIN, ICRM, IDOC, IESC, IRMA) está em
`AUTONOMY-GOVERNANCE.md` §3 e não é repetida aqui. Este documento apenas especializa a
aplicação ao piloto ativo.

## 5. Estado Real do Piloto IOPS

O IOPS Shadow está **implementado** (`docs/ai/IOPS-IMPLEMENTATION.md`), mas **ainda não ligado
continuamente contra o banco de produção** — a decisão de quando iniciar a coleta de métricas de
Fase 1 é do PO (`IOPS-SHADOW-DESIGN.md` §7). O piloto permanece estritamente em **LOW/Shadow**
exatamente como definido em §2: nenhuma escrita fora de
`agent_fila_analise`/`agent_decisoes_cobertura`, nenhuma notificação, nenhuma sugestão visível.

**Nenhum critério de saída da Fase 1 (§3) foi avaliado ainda** — não há volume de
decisões reais coletado (o processo não rodou continuamente em produção). O avanço para Fase 2
continua condicionado às 3 condições registradas em §3.

## 6. IESC em Shadow (mesma disciplina do IOPS, teto ainda mais estrito)

IESC (`IESC-SPECIFICATION.md`) nasce, como o IOPS antes dele, em **LOW/Shadow** — mas com um teto
estruturalmente **mais restrito** que o próprio LOW genérico da tabela do §1, porque IESC nem sequer
tem uma collection de fila operacional própria a acompanhar: apenas registra achados em
`agent_analises_escala` (write-once, sem `updateRule`) e eventos em `timeline_events`. Nenhuma
notificação, nenhuma sugestão visível, nenhuma escrita fora dessas duas collections, e **nenhuma
escrita nas collections de auditoria do IOPS** (`agent_fila_analise`/`agent_decisoes_cobertura`) —
mesmo quando IESC invoca o núcleo do IOPS para simular uma recomendação (a recomendação é sempre
rotulada `recomendacaoSimulada`, nunca gravada como decisão real — ver `IESC-IOPS-INTEGRATION.md`
§1/§6). `autonomiaAtual = autonomiaMaxima = LOW` para IESC, idêntico ao IOPS, sem exceção.

**Handoff IESC→IOPS não é uma nova fase de autonomia para nenhum dos dois agentes.** A simulação calculada por IESC nunca é lida nem consumida automaticamente pelo IOPS real — o IOPS continua autorizando e gravando sua própria decisão de forma completamente independente, no seu próprio fluxo de fila (`agent_fila_analise`, alimentada exclusivamente pelo `pb_hook` real).

**Nenhuma Fase 2/3 está definida para IESC** — diferente do IOPS, que tem os critérios do §3. Defini-las
depende de volume real de análises coletado em shadow.

## 7. Critérios numéricos de saída do shadow

`SHADOW-EXIT-CRITERIA.md` preenche a lacuna apontada no §6 acima e em PD-09
e PD-06 (limiar MEDIUM do IOPS): volume mínimo, taxa de concordância, falsos
positivos/negativos, cobertura de execução, latência, falhas e janela de calendário — para **ambos**
IOPS e IESC, cada um com seus próprios limiares numéricos propostos. **Nenhum destes critérios foi
avaliado com dado real** (nenhuma coleta contínua em produção existe — PD-11
permanece a decisão pendente do PO que destrava essa coleta): IOPS e IESC permanecem `LOW/LOW`,
exatamente como no §5/§6.

O 9º papel RBAC formal (`agente_sistema`, PD-13) está formalizado em
`AGENT-RBAC.md` — um dos pré-requisitos técnicos citados no §3 acima para autonomia acima de LOW.
Isso **não antecipa** o avanço de fase: TD-001/TD-002 continuam pendentes, e a formalização do papel
RBAC sozinha não satisfaz nenhum dos critérios numéricos de `SHADOW-EXIT-CRITERIA.md`. A
fundação de Human-in-the-loop (`HUMAN-IN-THE-LOOP.md`) existe, mas — pelo mesmo
motivo — só passa a ser exercitada quando um agente real for elevado a MEDIUM/HIGH.

## 8. ICON em LOW (primeiro agente de domínio operacional sob a ISA)

ICON (`CONTRACTS`) é o primeiro agente de domínio, além de IOPS/IESC, a
ganhar código real — e o primeiro a ser invocado através da fundação ISA,
não por um bootstrap próprio. Mesma disciplina
de IOPS/IESC (§5/§6): **LOW/LOW**, sem nenhum critério numérico
de avanço definido (não há `SHADOW-EXIT-CRITERIA.md` para ICON — ele
ainda não coletou volume de uso real para propor limiares).

Diferença estrutural importante em relação a IOPS/IESC: ICON opera
**exclusivamente em modo de consulta síncrona via ISA** (nunca um
worker/loop de fila próprio) — todas as suas 5 tools são `modo:'read'`, e
sua autonomia é restrita a consultar, localizar, analisar estado e
retornar informações autorizadas, proibindo qualquer escrita (alterar/gerar/enviar/
assinar/cancelar/excluir contrato) e qualquer ação HIGH/CRITICAL. Não há,
portanto, uma "Fase 2" de escrita item-a-item equivalente à do IOPS (§3) — uma
eventual evolução de ICON para MEDIUM (escrita supervisionada, ex.: gerar documento vivo) é
decisão de arquitetura e produto, ainda não tomada.

## 9. IPAD em LOW (segundo agente de domínio; primeira cadeia dependente entre agentes)

IPAD (`PATIENTS`) segue exatamente a mesma disciplina do ICON (§8):
**LOW/LOW**, operando exclusivamente em modo de consulta síncrona via
ISA, todas as suas 5 tools em `modo:'read'`, com autonomia restrita a
consultar, localizar e analisar — proibida qualquer escrita de cadastro e qualquer ação
HIGH/CRITICAL. Não há `SHADOW-EXIT-CRITERIA.md` para IPAD — mesma pendência honesta já
registrada para o ICON (§8): nenhum volume de uso real foi coletado para propor limiares.

**Nenhum aumento de autonomia para IESC/IOPS no fluxo multiagente.** O fluxo dependente (`MULTIAGENT-PATIENT-SCALE-FLOW.md`) invoca IESC e IOPS através de 2 tools ADITIVAS (`identificarLacunasEscala`/`analisarCoberturaAtendimento`), ambas classificadas `nivelAcao: 'LOW'` e `modo:'read'` — IESC e IOPS permanecem exatamente em `LOW/LOW`, sem nenhuma mudança de teto.

## 10. ICRM em LOW (terceiro agente de domínio; domínio comercial multi-entidade)

ICRM (`CRM`) é o terceiro agente de domínio, além de ICON/IPAD, a ganhar
código real sob a fundação ISA. Mesma disciplina (§8/§9):
**LOW/LOW**, somente leitura, sem nenhum critério numérico de avanço
definido (nenhum `SHADOW-EXIT-CRITERIA.md` para ICRM — mesma
pendência honesta de ICON/IPAD: nenhum volume de uso real foi coletado para propor limiares).

Diferença estrutural em relação a ICON/IPAD: o domínio comercial tem 3
entidades de autorização distintas (`lead`/`estudo_comercial`/`proposta`),
não 1 — `icrmAuthorization.js::autorizarAcessoComercial` recebe um
terceiro parâmetro (`tipoEntidade`) e aplica regras DIFERENTES por tipo
(duas entidades sem nenhum caminho PROPRIO externo possível; uma com um
único caminho comprovável via relation real). A autonomia do ICRM é
restrita a consultar, localizar, status e histórico, proibindo qualquer escrita (gerar/enviar
proposta, criar contrato, alterar lead/cliente) e qualquer ação HIGH/CRITICAL — não
há, portanto, uma "Fase 2" de escrita; uma eventual evolução do ICRM para MEDIUM é decisão de
arquitetura e produto, ainda não tomada.

## 11. Regra permanente

> **Nenhum agente eleva a própria autonomia.** Policy Layer e Permission Model continuam
> determinando execução — nenhum agente contorna essas duas camadas para se auto-autorizar. Toda
> mudança de nível é decisão registrada em `DECISIONS.md`, nunca automática.

Tiers: **LOW → MEDIUM → HIGH → CRITICAL**
(`agent-os-core/agentRegistry.js::NIVEIS_AUTONOMIA`/`ORDEM_AUTONOMIA`). Todos os 7 agentes
implementados estão em LOW/LOW.
