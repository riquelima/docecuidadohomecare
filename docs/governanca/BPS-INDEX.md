# Salutis Care OS — Business Process Specifications (Índice)

A partir do Architecture Baseline v1.0, o projeto muda de pergunta: não mais "como o sistema deve ser construído", mas "quais capacidades de negócio entregamos com a arquitetura já congelada". Os ADRs continuam existindo, mas passam a ser exceção — usados só quando um processo exigir tocar uma das doze invariantes (ADR-TOBE-004.9). O artefato principal a partir de agora é o **BPS (Business Process Specification)**.

**Regra ativa em todo BPS:** nenhum processo pode introduzir uma entidade de domínio nova. Se isso surgir durante a especificação, o trabalho para, um ADR é aberto, e só depois de resolvido o BPS continua.

**Contrato fixo de 14 seções (v1.2)** — ver `BPS-TEMPLATE.md` para o padrão completo, a hierarquia de identificadores (`tenant_id → case_id [reservado] → jornada_id → workflow_id → correlation_id → task_id`, com `jornada_origem_id` formalizado como relação N:1 — um DAG, não uma árvore), a regra de escopo (um BPS descreve um único processo coeso) e a prática recomendada de registrar a Consistência Esperada (síncrona/eventual/assíncrona) de cada evento a partir do BPS-003.

| BPS | Nome | Jornada | Status |
|---|---|---|---|
| **BPS-001** | Jornada Comercial | Pessoa → Lead → Necessidade Assistencial → Cenário → Proposta → Contrato → Ativação | Especificado (padrão v1.1, referência de template — revisado em 17/07/2026 para mover Cliente/Paciente/Cobertura Contratual/Responsabilidade Financeira para o BPS-002) |
| **BPS-002** | Admissão | Contrato Ativado → Ativação de Cliente/Paciente → Criação de Serviço/Blocos Iniciais → Serviço Pronto | Especificado (padrão v1.1) — primeiro processo a atravessar Comercial → Operacional → Assistencial |
| **BPS-003** | Geração Operacional | Serviço Pronto → Recurrence Engine → Ocorrências → Necessidades Operacionais | Especificado (padrão v1.2) — documento central da coleção; inclui contrato de Janela/Regeneração/Determinismo/Performance do Recurrence Engine |
| **BPS-004** | Execução do Atendimento | Ocorrência já materializada → Alocação → Check-in → Check-out → Conclusão | Especificado (padrão v1.2) — fechado dentro do escopo atual; registros assistenciais (evoluções/anexos) reservados no backlog arquitetural, não modelados |
| **BPS-005** | Cobertura / Substituição | Necessidade Operacional Aberta (gap inicial, ausência ou recusa) → Divulgação/Negociação → Reconciliação | Especificado (padrão v1.2) — gerencia desvios entre BPS-003 (planejado) e BPS-004 (executado), não planeja nem executa atendimentos |
| **BPS-006** | Faturamento | Competência fechada / solicitação extraordinária → Lançamento Financeiro → Fatura emitida | Especificado (padrão v1.2) — primeiro BPS de domínio Financeiro; não produz fatos operacionais, só consome |
| **BPS-007** | Pagamento | Lançamento Financeiro emitido → Aprovado/Glosado (+ estorno/ajuste compensatório) | Especificado (padrão v1.2) — escopo deliberadamente estreito; recebimento bancário e repasse ao profissional ficaram no backlog arquitetural |
| **BPS-008** | Encerramento | Suspensão/Cancelamento → Desligamento | **Especificado e implementado** (08/08/2026, GO-LIVE-READINESS-001 Etapa 5 — corrige divergência: estava marcado "Pendente" apesar de `BPS-ENC-001_CANCELAMENTO_ENCERRAMENTO_ATENDIMENTOS_2026-08-07.md` já especificar o processo e `ADR-LIFECYCLE-001` já implementá-lo no mesmo dia — cancelamento avulso + encerramento manual) |

BPS-001 vai primeiro porque fecha o funil já validado nas Etapas 1-2 e serve de padrão de qualidade para os outros sete — vale a pena confirmar que o formato está certo antes de replicá-lo sete vezes.

**Backlog Arquitetural:** necessidades identificadas durante um BPS, mas deliberadamente não modeladas por falta de demanda funcional suficiente para decidir sem risco de antecipação, ficam registradas em `Salutis-CareOS_Backlog-Arquitetural.md` — não como ADR, não como lacuna esquecida. Primeiro item: Registro Assistencial (evoluções/anexos), identificado no BPS-004.
