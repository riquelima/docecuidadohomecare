# Salutis Care OS — Architecture Baseline v1.0

**Architecture Freeze declarado em 17/07/2026.**

A partir deste marco, o núcleo de domínio, eventos, estados e orquestração do Salutis Care OS está congelado. As Etapas 5 a 8 do AFD-COM-002 — e qualquer funcionalidade construída depois delas — são **instanciações** desta arquitetura, não novas fundações. Se qualquer trabalho futuro precisar quebrar algo definido aqui, isso deixa de ser implementação e passa a ser decisão arquitetural, exigindo um ADR próprio antes de prosseguir.

---

## O que compõe esta baseline

| Documento | Conteúdo | Status |
|---|---|---|
| **ADR-TOBE-003** | Núcleo Operacional — Serviço, Bloco Operacional, Recurrence Engine, fronteira Declarativo/Operacional, Monotonicidade, Direção Única Operação→Financeiro. | Aprovado |
| **ADR-TOBE-003.5** | Catálogo de Eventos de Domínio — 28+ eventos classificados por Categoria e Natureza, esclarecimento formal "não é Event Sourcing", propriedade única das máquinas de estado. | Aprovado |
| **ADR-TOBE-004** | Máquinas de Estado — diagrama, matriz formal de transições (guard/action/proibições) e invariantes para as seis entidades donas de estado. | Aprovado |
| **ADR-TOBE-004.5** | Contratos de Orquestração — Evento, Policy, Workflow, Task; contratos de dependência permitidos/proibidos; idempotência; falhas/timeouts/compensações; observabilidade; barreira contra regra de negócio na camada de orquestração. | Aprovado |
| **ADR-TOBE-004.9** | Contratos Arquiteturais (Invariantes) — AI-01 a AI-12, consolidando e elevando a decisões já tomadas ao status de regra permanente. | Aprovado |
| **Architecture Fitness Tests** | AT-001 a AT-045 — verificação objetiva de cada invariante, candidata a suíte de testes automatizados. | Proposto |

(Etapas 1 e 2 — Modelo de Domínio e Fluxo Comercial — permanecem parte da baseline por herança; foram consolidadas nas decisões incorporadas ao ADR-TOBE-003 e não geraram ADR numerado próprio nesta série.)

---

## As doze invariantes (resumo — ver ADR-TOBE-004.9 para justificativa e origem completas)

1. **AI-01** Single Source of Truth
2. **AI-02** Monotonicidade
3. **AI-03** Imutabilidade Estrutural
4. **AI-04** Operação precede Financeiro
5. **AI-05** Evento precede Estado
6. **AI-06** Workflow não contém regra de negócio
7. **AI-07** Engines são determinísticos
8. **AI-08** Policies são independentes
9. **AI-09** Tasks são idempotentes
10. **AI-10** Dependências unidirecionais (Domínio → Eventos → Policies → Workflows → Tasks)
11. **AI-11** Propriedade única da máquina de estados
12. **AI-12** Fronteira Declarativo/Operacional

---

## Regra de governança a partir deste marco

> **Toda mudança estrutural posterior a este marco deve ser tratada por ADR específico.** Nenhuma alteração que toque uma das doze invariantes acima — mesmo pequena, mesmo aparentemente inócua — deve ser implementada como um ajuste silencioso. Ela precisa nascer como proposta de ADR, discutida e aprovada, exatamente com o mesmo rigor usado para construir esta baseline.

### Regra metodológica específica para a Etapa 5 em diante

> **Se, durante a modelagem de um Workflow (ou de qualquer processo futuro), surgir a necessidade de alterar a arquitetura de domínio — uma entidade, um estado, um evento ou um dos doze invariantes —, a modelagem deve ser interrompida imediatamente e um ADR deve ser aberto e resolvido antes da continuidade.**

Essa regra existe especificamente para evitar que a arquitetura "escorregue" durante a fase de modelagem de processos — que tende a ser mais rápida e mais orientada a resultado imediato do que a fase de fundação que este marco encerra.

---

## O que vem depois

A Etapa 5 (Orquestração e Workflows — aplicação) começa a partir daqui como instanciação direta dos contratos já fechados: identificar os processos reais do núcleo Comercial e Operacional (fechamento de faturamento, cobertura de ausência, notificações, expiração de autorização, entre outros já citados ao longo desta série de ADRs) e modelá-los como Policies + Workflows + Tasks, dentro dos limites definidos por esta baseline — não como oportunidade de revisitar decisões já tomadas.
