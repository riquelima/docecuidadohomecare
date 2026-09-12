# AUTONOMY-GOVERNANCE.md — Modelo de Autonomia e Governança do Agent OS

> DESIGN. Modelo pedido pela missão (LOW/MEDIUM/HIGH/CRITICAL), aplicado a ações concretas dos
> agentes definidos em `AGENT-TOPOLOGY.md`, com pré-requisitos de infraestrutura amarrados aos gaps
> reais descobertos (`GAPS-DEPENDENCIES-RISKS.md`).

## 1. Definição dos Níveis

| Nível | Execução | Critério de enquadramento |
|---|---|---|
| **LOW** | Automático, sem aprovação prévia | Reversível trivialmente, sem impacto financeiro, sem impacto em dado clínico/pessoal sensível, sem escrita em collection crítica — só leitura, sugestão, notificação interna ou registro de auditoria |
| **MEDIUM** | Automático dentro de policy explícita + validação | Escreve em collection operacional não-financeira, mas dentro de uma policy com limites numéricos/qualitativos claros (ex.: score de ranking acima de um limiar definido pelo PO) e sempre com trilha de auditoria completa |
| **HIGH** | Requer aprovação humana antes de executar | Impacto financeiro direto mesmo que pequeno, impacto em dado clínico/pessoal do paciente, ou ação que altera o ciclo de vida formal de uma entidade (ex.: encerrar um atendimento, alterar estado de contrato) |
| **CRITICAL** | Aprovação humana obrigatória + controles adicionais | Impacto financeiro relevante, ação irreversível sobre dado de produção, qualquer ação que toque segurança/RBAC/credenciais, qualquer ação sobre múltiplos registros em lote |

**Controles adicionais de CRITICAL** (DESIGN): dupla aprovação (dois papéis humanos distintos,
nunca o mesmo usuário que solicitou), janela de confirmação com timeout (a ação expira se não
confirmada), registro obrigatório do `correlationId`/`actorId` completo (pré-requisito: `ADR-002 v2`
§9.6-9.7 implementado), e proibição explícita de o próprio agente reexecutar automaticamente uma
ação CRITICAL que falhou (sempre volta para fila humana, nunca retry automático).

## 2. Pré-requisitos de Governança Antes de Qualquer Autonomia Acima de LOW

**CONFIRMADO como bloqueadores reais** (não avaliação subjetiva — evidência em
`DISCOVERY-SALUTIS.md`):

1. **TD-001 (WorkflowEngine sem idempotência nativa)** — sem isso, MEDIUM/HIGH/CRITICAL correm risco
 real de duplicação de ação (paciente, contrato, escala, pagamento) em caso de retry de agente.
2. **TD-002 (histórico do WorkflowEngine só em memória)** — sem persistência de auditoria, nenhuma
 ação MEDIUM ou acima é auditável de forma confiável após um restart do processo.
3. **Gap de infraestrutura de execução backend** (`ARCHITECTURE-IRMA-ISA.md` §4) — sem um processo
 que rode fora do navegador de um usuário, não há como um agente operar de forma contínua
 (watcher) nem tomar decisão MEDIUM+ sem depender de uma aba aberta.
4. **9º papel RBAC dedicado a agente** (`ARCHITECTURE-IRMA-ISA.md` §5) — sem isso, qualquer ação de
 agente herdaria credenciais humanas ou de superusuário, repetindo a classe de risco do achado
 S-001 (`DISCOVERY-SALUTIS.md` §8).

**Recomendação**: nenhum agente deve operar acima de LOW (modo shadow/observador) até os 4 itens
acima estarem resolvidos. Isso não bloqueia o início do piloto (`PILOT-ESCALAS.md` propõe começar em
shadow), apenas define o teto de autonomia enquanto os pré-requisitos não avançam.

## 3. Matriz de Autonomia por Ação (exemplos concretos, não exaustivo)

| Agente | Ação | Nível | Justificativa |
|---|---|---|---|
| IOPS | Calcular ranking de candidatos a cobertura e registrar em log de auditoria (sem notificar ninguém) | **LOW** | Puramente leitura + registro; `ce.buscarCobertura`/`ce.explicar` já são fail-open e sem efeito colateral |
| IOPS | Notificar coordenador sobre sugestão de cobertura (sem executar) | **LOW** | Reversível, não escreve em `atendimentos` |
| IOPS | Confirmar substituição de cobertura para score ≥ 90 ("excelente"), dentro de uma janela de horário pré-aprovada | **MEDIUM** | Escreve em `atendimentos`, mas dentro de policy explícita (limiar de score definido pelo PO) — nunca antes de TD-001/TD-002 resolvidos |
| IOPS | Cancelar ou encerrar um atendimento (`CANCELAMENTO_ATENDIMENTO`/`ENCERRAMENTO_ATENDIMENTO`) | **HIGH** | Altera ciclo de vida formal da entidade (`ADR-LIFECYCLE-001`) — impacto operacional e potencialmente financeiro |
| IFIN | Sinalizar divergência entre cache financeiro e valor real (vigilância) | **LOW** | Só leitura/alerta, não decide nada |
| IFIN | Propor fechamento de competência com lista de divergências | **HIGH** | Dado financeiro sensível, mas não executa sozinho |
| IFIN | Emitir/registrar pagamento | **CRITICAL** | Impacto financeiro direto e potencialmente irreversível; sujeito a TD-003/TD-004 (competência ainda não é ciclo real, sem lotes) |
| ICRM | Registrar interação/atividade comercial (`atividades_comerciais`) a partir de mensagem recebida | **LOW** | Já é o padrão de dado mais "log-like" do sistema |
| ICRM | Qualificar Lead automaticamente para Estudo Comercial | **MEDIUM** | Decisão reversível (Lead nunca é destrutivo até virar Cliente), mas move o pipeline comercial — precisa de policy clara |
| ICRM/IWA | Enviar mensagem proativa a um cliente/lead | **MEDIUM/HIGH conforme conteúdo** | Mensagem informativa (lembrete de documento) = MEDIUM; mensagem com conteúdo comercial/contratual = HIGH |
| IDOC | Gerar documento (recibo, relatório) a partir de evento confirmado | **LOW/MEDIUM** | Geração em si é de baixo risco (documento pode ser revisado antes de envio); envio automático ao cliente sobe para MEDIUM |
| IDOC | Assinar/enviar documento com efeito contratual | **HIGH** | Efeito legal |
| IESC | Sugerir ajuste de grade padrão a partir de simulação (`ce.simularCobertura`/`escalaEngine/simulator.js`) | **LOW** | Simulação já é "sem gravar no banco" por desenho do próprio Engine |
| Qualquer agente | Qualquer escrita em lote (múltiplos registros de uma vez) | **CRITICAL**, sempre | Risco de amplificação de erro; mesmo padrão de cautela já registrado pelo próprio sistema para `workflowExecutor.js` em operações de escala (`Promise.all` sobre milhares de itens, achado de performance do `DISCOVERY-001`) |
| IRMA | Criar/alterar definição de um agente (Agent Factory) | **CRITICAL** (para o próprio Agent OS, não para o negócio) | Mudança estrutural na malha de agentes — sempre com aprovação de governança |

## 4. Aplicação ao Piloto (Escalas/Cobertura)

Ver `PILOT-ESCALAS.md` §10 para a sequência recomendada — reafirmada aqui em termos de nível de
autonomia: **Fase 1 = LOW (shadow)** → **Fase 2 = MEDIUM com aprovação humana obrigatória por item**
(tecnicamente ainda HIGH na prática, pois toda ação exige aprovação — a diferença para MEDIUM real só
se justifica após métrica de precisão coletada) → **Fase 3 (condicional, só após TD-001/TD-002
resolvidos e critério de negócio do PO definido) = MEDIUM automático para o subconjunto de casos de
menor risco**.

## 5. Auditoria e Reversibilidade

Toda ação MEDIUM+ deve gerar registro em `timeline_events` (append-only) com o `envelope canônico`
(`type/version/aggregate/aggregateId/occurredAt/actorId/correlationId/source`, `EVENT-AND-WORKFLOW-
MAP.md` §1) — nunca apenas um log de aplicação. Toda ação HIGH/CRITICAL deve ter um "botão de
desfazer" explícito sempre que a operação subjacente já suportar rollback (vários workflows já
declaram `temRollback: true` — reaproveitar, não recriar). Onde o rollback não existir
(`APROVACAO_SIMULACAO`, hoje deprecado, é um lembrete de que nem todo workflow tem esse cuidado),
a ação correspondente não deveria ser elegível a autonomia MEDIUM+ até o rollback existir.

## 6. LGPD e Dados Sensíveis

Nenhum agente deve expor dado de saúde/pessoal de paciente por um canal externo (WhatsApp, e-mail)
sem que isso tenha sido avaliado por responsável jurídico/DPO do produto — **PENDENTE**, fora do
escopo técnico desta missão. Recomenda-se que qualquer payload de agente que trafegue externamente
seja auditado quanto a campos sensíveis antes de qualquer piloto com IWA (ver `PILOT-ESCALAS.md` §9,
mesmo risco identificado ali para explicação de cobertura).
