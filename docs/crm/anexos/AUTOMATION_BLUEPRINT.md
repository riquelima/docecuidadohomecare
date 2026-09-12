# Mapa de Automações da Jornada

> **EPIC-DES-001**. Modelagem — nenhuma automação aqui é implementada por
> este documento. Onde a automação já existe (via `workflowEngine`),
> este documento aponta exatamente qual workflow reaproveitar.
>
> Versão: 1.0.0 · Criado em: 2026-07-05
>
> **Atualização (EPIC-CORE-001, 2026-07-05)**: correção de achado + novo
> núcleo. (a) O gatilho #5 abaixo ("Proposta aceita → Gerar Contrato") **já
> era acionado** por `PropostaConverterModal.jsx`/`useConverterProposta.js`
> antes desta EPIC — a afirmação anterior de que faltava "gatilho de tela
> real" estava incorreta (ver `USER_JOURNEYS.md`, nota de correção). (b)
> Todas as automações comerciais passam a ter como origem o Estudo
> Comercial (ver `ESTUDO_COMERCIAL.md`) — os 7 novos eventos de domínio
> (`EstudoComercialCriado`, `EstudoAtualizado`, `SimulacaoCriada`,
> `PlanoEstudoAlterado`, `PricingCalculado`, `PropostaPublicada`,
> `WorkflowConversaoIniciado`) já estão implementados e publicados.
>
> **Atualização (EPIC-CRM-001, 2026-07-05)**: os gatilhos #1 e #2 abaixo
> agora publicam eventos **reais** (`LeadCriado`/`LeadQualificado`, via
> `leadService.js`) em vez de nomes apenas planejados — mas nenhum
> **consumidor** automático foi implementado ainda (nenhuma tarefa
> comercial é criada de fato, nenhuma Avaliação é agendada
> automaticamente); a arquitetura de automação está preparada (evento já
> publicado no `bus.js`), a ação em si permanece ⚪. Ver
> `docs/crm/anexos/LEADS_ARCHITECTURE.md` e `docs/crm/WORKFLOW.md` §Seção 2.

## Convenção

Cada automação segue o formato `Gatilho → Ação`, com status:
🟢 já implementada (via workflow/evento real), ⚪ planejada.

## Mapa completo

| # | Gatilho | Ação | Status | Mecanismo |
|---|---|---|---|---|
| 1 | Lead criado (qualquer canal) | Avisar comercial responsável | ⚪ (evento 🟢 real) | Consumidor futuro do evento `LeadCriado` (já publicado por `leadService.criarLead`, EPIC-CRM-001) |
| 2 | Pré-triagem concluída | Transição Lead → `qualificado`; agendar Avaliação | ⚪ (evento 🟢 real) | Evento `LeadQualificado` (já publicado por `leadService.mudarStatus` quando `status='qualificado'`, EPIC-CRM-001) — "agendar Avaliação" segue ⚪ pois a entidade Avaliação Inicial ainda não existe |
| 3 | Avaliação Inicial concluída | Gerar Plano Assistencial Proposto (IA sugere `plano_itens`) | ⚪ | Evento `AvaliacaoConcluida` → futuro `sugestaoPlanoService` (ver `docs/crm/ARCHITECTURE.md` §Seção 1, bloco de IA/ISA) |
| 4 | Cenário de Simulação escolhido | Gerar Proposta com `pricingEngine.calcularPrecificacao` | ⚪ (Pricing Engine em si já 🟢) | `SimulacaoCriada` → `pricingService.calcularPrecificacaoProposta` (já existe) |
| 5 | **Proposta aceita** | **Gerar Contrato** | 🟢 **já implementado e já acionado** | Workflow `CONVERSAO_PROPOSTA` (`workflowDefinitions.js`) — 7 etapas, já cria paciente+contrato+plano, acionado por `PropostaConverterModal.jsx`. Desde EPIC-CORE-001, publica também `WorkflowConversaoIniciado` no início. |
| 6 | Contrato assinado | Criar Implantação | ⚪ | Evento `ContratoCriado` (já existe) → futuro `implantacaoService.criar()` |
| 7 | Implantação concluída | Criar/confirmar Paciente Oficial | 🟡 parcial | Hoje `AssistenteImplantacaoPage.jsx` cria paciente via `workflowEngine.IMPLANTACAO_PACIENTE` (já existe), mas sem vir de Contrato — realinhamento necessário (EPIC-IMPL-001) |
| 8 | Paciente criado | Promover Plano Assistencial (versão "proposta") para `vigente` | ⚪ (mecanismo 🟢) | Reusa `ativarVersao()` já existente em `usePlanoAssistencial.js` |
| 9 | Plano aprovado/vigente | Criar Escalas | 🟢 já implementado | Workflows `GERACAO_ESCALA_PLANO`/`GERACAO_ESCALA_PADRAO` já existem |
| 10 | Escalas iniciadas | Primeira Competência (abertura) | 🟢 já implementado | `competenciaService.criar()`/`abrir()` — ciclo já em produção |
| 11 | Competência fechada | Gerar Recebimentos/Pagamentos (Financeiro) | 🟢 já implementado | `competenciaGeracaoFinanceiraService` (ADR-D013) |
| 12 | `LeadCriado` | Criar tarefa comercial (lembrete de 1º contato) | ⚪ | Consumidor futuro do evento `LeadCriado` (já publicado, EPIC-CRM-001) — nenhuma collection de "tarefa" existe hoje |
| 13 | `LeadQualificado` | Sugerir/notificar criação de Estudo Comercial | ⚪ | Evento já publicado (EPIC-CRM-001). **Nota de arquitetura**: mesmo quando implementada, esta automação deve permanecer uma **sugestão/notificação** ao comercial, nunca uma criação silenciosa do Estudo Comercial — preserva a regra de "conversão sempre explícita" (ADR-D022, `LEADS_ARCHITECTURE.md` §6) |
| 14 | `LeadPerdido` (Lead com `status='perdido'`) | Encerrar Follow-ups em aberto do Lead | ⚪ | Consumidor futuro — hoje `lead_followups.status` não é alterado automaticamente quando o Lead vira `perdido`; ação manual do comercial |

## Diagrama de automações (visão única)

```mermaid
flowchart TD
 A["Lead criado"] -->|"1"| B["Avisar comercial"]
 C["Pré-triagem concluída"] -->|"2"| D["Agendar Avaliação"]
 E["Avaliação concluída"] -->|"3"| F["Gerar Plano Proposto (IA)"]
 G["Cenário escolhido"] -->|"4"| H["Gerar Proposta (pricingEngine)"]
 I["Proposta aceita"] -->|"5 — JÁ EXISTE: CONVERSAO_PROPOSTA"| J["Gerar Contrato + Paciente + Plano"]
 K["Contrato assinado"] -->|"6"| L["Criar Implantação"]
 M["Implantação concluída"] -->|"7"| N["Confirmar Paciente Oficial"]
 N -->|"8"| O["Promover Plano para vigente"]
 O -->|"9 — JÁ EXISTE"| P["Criar Escalas"]
 P -->|"10 — JÁ EXISTE"| Q["Abrir 1ª Competência"]
 Q -->|"11 — JÁ EXISTE"| R["Fechar Competência → Financeiro"]
```

## Observação central desta EPIC

**A automação mais crítica da jornada comercial (Proposta aceita → gerar
Contrato/Paciente/Plano) já está construída E já está conectada** (workflow
`CONVERSAO_PROPOSTA`, 7 etapas, com rollback LIFO em caso de falha — padrão
do `workflowExecutor.js` —, acionado por `PropostaConverterModal.jsx`). O
trabalho real das próximas EPICs não é "inventar" essa automação nem
"conectá-la" (já está conectada) — é construir as etapas anteriores
(Lead→Simulação) que hoje não existem como collections próprias (existem
como campos embutidos em `estudos_comerciais`, ver `ESTUDO_COMERCIAL.md`).

## Regras de implementação futura (para não repetir débito técnico já existente)

- Toda nova automação deve ser um **workflow declarativo** em
 `workflowDefinitions.js` (etapas nomeadas, `handler`, `opcional`,
 `rollback`), nunca lógica solta em componente de UI — mesmo padrão já
 usado pelos 17 workflows existentes.
- Toda automação deve publicar o evento de domínio correspondente
 (catálogo em `docs/crm/ARCHITECTURE.md` §Seção 3) via `bus.js` — nunca
 criar um segundo mecanismo de notificação paralelo.
- Falhas em etapa não-opcional devem acionar rollback, nunca deixar estado
 parcial (mesmo padrão de `_executarRollbacks()` já existente).

## Referências

- `docs/crm/anexos/USER_JOURNEYS.md`
- `docs/crm/anexos/LEADS_ARCHITECTURE.md` / `docs/crm/anexos/LEAD_TIMELINE.md`
- `docs/crm/WORKFLOW.md` §Seção 2 — pipeline comercial do Lead
- `docs/crm/ARCHITECTURE.md` §Seção 3 — catálogo de eventos de domínio
- `apps/web/src/lib/workflowEngine/workflowDefinitions.js` (`WF-002 CONVERSAO_PROPOSTA`, linhas 100-177)
- `apps/web/src/services/leadService.js` (eventos `LeadCriado`/`LeadQualificado`/`LeadPerdido` — nota: `LeadPerdido` como evento nomeado não existe hoje; o que existe é `StatusLeadAlterado` sempre publicado em toda transição, incluindo para `perdido`)
