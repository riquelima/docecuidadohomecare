# Jornada Oficial do Cliente (Salutis Care OS)

> **EPIC-DES-001 — Modelagem Completa da Jornada Comercial e Operacional**
> Este documento é a **definição oficial única** da jornada do cliente, do
> primeiro contato até a operação diária. Toda implementação futura (CRM,
> Comercial, Contratos, Implantação, IA, WhatsApp, Operação) deve seguir
> exclusivamente esta modelagem — nenhuma decisão estrutural relevante
> deve precisar ser tomada durante as próximas EPICs.
>
> **Esta EPIC não implementa nada.** Não cria telas, não cria collections,
> não altera código. É arquitetura funcional pura.
>
> Versão: 1.0.0 · Criado em: 2026-07-05 · Status: ATIVO — fonte primária da jornada
>
> **Atualização (EPIC-CRM-001, 2026-07-05)**: a Etapa 2 (Lead) passa de
> ⚪ planejada para 🟢 implementada — `leads`/`lead_followups`/
> `leads_catalogos`, `leadEngine`/`leadService`, Pipeline Comercial de 11
> estados configuráveis, Timeline compartilhada (`timelineShared`),
> conversão explícita para Estudo Comercial. Ver
> `docs/crm/anexos/LEADS_ARCHITECTURE.md`. A Etapa 3 (Pré-triagem)
> permanece ⚪ planejada — não foi incluída no escopo desta EPIC (ver
> `LEADS_ARCHITECTURE.md` §7).

---

## Convenção de leitura deste documento

Cada etapa é marcada com um destes três status, apurado por auditoria de
código real (não suposição):

- 🟢 **Já implementado** — existe em produção hoje, com o caminho de
 arquivo/collection citado.
- 🟡 **Parcialmente implementado / desconectado** — existe algo com esse
 nome ou função, mas não integrado à cadeia oficial abaixo.
- ⚪ **Planejado (greenfield)** — não existe nenhum código hoje; será
 construído em EPICs futuras seguindo exatamente este desenho.

## Achado crítico de Fase 0 (antes de modelar)

A auditoria de código encontrou que **hoje existem dois caminhos
divergentes para um paciente entrar no sistema**, e a nova jornada precisa
resolver essa divergência, não ignorá-la:

1. **`PacienteFormModal.jsx`** — cadastro direto de paciente, com
 sincronização automática (mas *fail-open*, nunca bloqueia) de
 Contrato + Config de Faturamento via `comercialEngine.sincronizarContrato`.
 Não passa por Proposta nem por Plano Assistencial.
2. **`AssistenteImplantacaoPage.jsx`** — wizard de 6 passos que também cria
 o paciente diretamente (via `workflowEngine.IMPLANTACAO_PACIENTE`),
 sem nenhuma referência a `propostas`, `contratos` ou
 `planos_assistenciais`.

> **CORREÇÃO (EPIC-CORE-001, 2026-07-05)**: a auditoria original desta EPIC
> (EPIC-DES-001) registrou que `CONVERSAO_PROPOSTA` "não é acionado por
> nenhuma tela hoje". Uma releitura completa de `useConverterProposta.js`
> feita em EPIC-CORE-001 encontrou que essa afirmação estava **incorreta**:
> `PropostaConverterModal.jsx`/`useConverterProposta.js` já chamava
> `wfe.executar(WORKFLOW_IDS.CONVERSAO_PROPOSTA,...)` mesmo antes desta
> correção. Ou seja, a duplicação real sempre foi entre **dois** caminhos de
> criação de paciente (`PacienteFormModal` direto e `AssistenteImplantacaoPage`
> via `IMPLANTACAO_PACIENTE`) — não três. Ver `ESTUDO_COMERCIAL.md` §2 para o
> detalhamento e a correção aplicada (redirecionamento de
> `PacienteFormModal`/"Novo Paciente" para `EstudoComercialFormModal`).

Nenhum dos dois caminhos hoje nasce de uma Proposta. Por outro lado, o
workflow **`CONVERSAO_PROPOSTA` já existe** (`workflowDefinitions.js`) e já
implementa boa parte da cadeia oficial (Proposta→Paciente→Contrato→Plano),
e **já é acionado** por `PropostaConverterModal.jsx` (ver correção acima).

**Decisão desta EPIC**: a jornada oficial abaixo é a única fonte da
verdade. `CONVERSAO_PROPOSTA` é o workflow que deve ser estendido/reusado
pelas próximas EPICs. `AssistenteImplantacaoPage.jsx` deve, em EPIC futura,
ser **realinhado para consumir Contrato + Plano Assistencial já existentes**
(Etapa 10 — Implantação) em vez de criar o paciente do zero — ele não deve
ser descontinuado abruptamente (tem UX validada), mas sua função muda de
"criador de paciente" para "executor do checklist de implantação". Isso é
uma decisão registrada (ver ADR proposta em `ADR_INDEX.md`), não uma
implementação desta EPIC.

---

## Fluxograma completo da jornada

```mermaid
flowchart TD
 subgraph CAPTACAO["1. Primeiro Contato ⚪"]
 A1[WhatsApp]:::planned
 A2[Instagram]:::planned
 A3[Telefone]:::planned
 A4[Google]:::planned
 A5[Site]:::planned
 A6[Indicação]:::planned
 A7[Parceiros]:::planned
 A8[Hospitais]:::planned
 A9[Médicos]:::planned
 end

 CAPTACAO --> LEAD["2. Lead 🟢 (leads, EPIC-CRM-001)"]
 LEAD --> PRETRIAGEM["3. Pré-triagem ⚪"]
 PRETRIAGEM --> AVALIACAO["4. Avaliação Inicial ⚪"]
 AVALIACAO --> PLANOPROPOSTO["5. Plano Assistencial Proposto ⚪ (reusa planos_assistenciais 🟢)"]
 PLANOPROPOSTO --> SIMULACOES["6. Simulações ⚪"]
 SIMULACOES --> PRECIFICACAO["7. Precificação 🟢 (pricingEngine)"]
 PRECIFICACAO --> PROPOSTA["8. Proposta Comercial 🟢 (propostas)"]
 PROPOSTA --> CONTRATO["9. Contrato 🟢 (contratos, comercialEngine)"]
 CONTRATO --> IMPLANTACAO["10. Implantação 🟡 (checklist novo + AssistenteImplantacaoPage realinhado)"]
 IMPLANTACAO --> PACIENTE["11. Paciente Oficial 🟢 (pacientes)"]
 PACIENTE --> OPERACAO["Operação 🟢 (Escalas/Atendimentos)"]
 OPERACAO --> COMPETENCIAS["Competências 🟢"]
 COMPETENCIAS --> FINANCEIRO["Financeiro 🟢"]
 FINANCEIRO --> DASHBOARD["Dashboard 🟢"]

 classDef planned stroke-dasharray: 5 5,fill:#f5f5f5;
 class A1,A2,A3,A4,A5,A6,A7,A8,A9,PRETRIAGEM,AVALIACAO,SIMULACOES planned;
```

---

## 1. Primeiro Contato ⚪ planejado

**Canais**: WhatsApp, Instagram, Telefone, Google (Ads/Meu Negócio), Site,
Indicação, Parceiros, Hospitais, Médicos.

**Papel do WhatsApp**: canal oficial de entrada preferencial — ver
`docs/crm/ARCHITECTURE.md` §Seção 1, §5 para o desenho completo (recepção
automática, identificação de Lead, transferência para comercial).

**Saída desta etapa**: criação de um registro de `Lead` com `origem`
preenchida a partir do canal.

## 2. Lead 🟢 implementado (EPIC-CRM-001)

Entidade real (`leads`), com `lead_followups` (múltiplos Follow-ups) e
`leads_catalogos` (Origem/Temperatura/Status configuráveis). Campos
funcionais exigidos pela jornada: origem, status (Pipeline de 11 estados),
responsável, timeline de interações, anotações — todos implementados. Ver
schema completo em `docs/crm/anexos/LEADS_ARCHITECTURE.md` e o
Pipeline em `docs/crm/WORKFLOW.md` §Seção 2 (nota: o schema real
é mais enxuto que a modelagem conceitual original de
`docs/crm/ARCHITECTURE.md` §Seção 1, §2.1 — ver reconciliação em
`LEADS_ARCHITECTURE.md` §7; "documentos" segue planejado como parte de uma
futura Avaliação Inicial, não faz parte do Lead em si).

Eventos reais publicados: `LeadCriado`, `LeadAtualizado`, `LeadQualificado`,
`LeadConvertido`, `ResponsavelAlterado`, `FollowupCriado`,
`StatusLeadAlterado` (ver `apps/web/src/lib/domainEvents/eventTypes.js`).
A conversão Lead→Estudo Comercial é sempre uma ação explícita do usuário,
nunca automática — ver `LEADS_ARCHITECTURE.md` §6.

## 3. Pré-triagem ⚪ planejado

Sub-etapa do Lead (não uma collection própria — ver justificativa em
`docs/crm/ARCHITECTURE.md` §Seção 1, §2.3). Perguntas iniciais: cidade, paciente
(nome/idade de referência, ainda não é `pacientes.id`), urgência, tipo de
atendimento desejado (já deve usar o vocabulário oficial `tipo_atendimento`
— ADR-D002/D018, nunca inventar um vocabulário próprio), objetivo do
contato (orçamento, dúvida, urgência clínica).

Transição de saída: Lead passa de `novo` para `qualificado` (ou
`desqualificado`, se a pré-triagem descartar o contato).

## 4. Avaliação Inicial ⚪ planejado

Entidade nova (`avaliacoes_iniciais`, ver `docs/crm/ARCHITECTURE.md`
§Seção 1, §2.3). Questionário clínico estruturado: condição clínica, mobilidade, cognição,
equipamentos, medicamentos, rotina, riscos, necessidades, preferências
familiares.

**Importante (decisão de modelagem)**: a Avaliação Inicial é uma entidade
**distinta** do Plano Assistencial — ela é o insumo (o "porquê"), o Plano é
o resultado estruturado (o "o quê"). Isso reafirma a decisão arquitetural já
registrada: o Plano Assistencial nunca substitui nem é substituído pela
Avaliação Inicial.

## 5. Plano Assistencial Proposto ⚪ planejado (reusa mecanismo 🟢 já existente)

**Achado central desta EPIC**: a collection `planos_assistenciais` **já é
totalmente versionada** hoje (`versao`, índice único `contrato_id+versao`,
`garantirUmaVigente`, workflow `NOVA_VERSAO_PLANO`, ação
`duplicarVersao` em `usePlanoAssistencial.js`). A capacidade pedida por
esta etapa ("gerado automaticamente, editável, versionado, sem alterar o
histórico") **já existe como mecanismo** — o que falta é permitir que a
**primeira versão** de um Plano nasça **antes** do Contrato existir (hoje
`contrato_id` é campo `relation required` — pré-requisito ainda em aberto).

**Regra de negócio explícita desta jornada**: o Plano Assistencial inicial
representa **apenas uma hipótese**. Ele pode mudar durante Avaliação,
Negociação, Implantação e Operação. **Nunca assumir que o primeiro plano
será o definitivo.** Todo Plano deve ser versionado, auditável e
comparável — isso já é 100% verdade no mecanismo atual; a jornada só
precisa alimentá-lo mais cedo (a partir da Proposta, não só do Contrato).

Gerado automaticamente a partir da Avaliação Inicial (sugestão de IA — ver
seção IA abaixo e `docs/crm/ARCHITECTURE.md` §Seção 1, §6); sempre editável
antes de seguir para Simulações.

## 6. Simulações ⚪ planejado

Múltiplos cenários sobre o mesmo Plano Assistencial Proposto: 24h, 12h,
segunda a sexta, finais de semana, equipe diferente, plantões diferentes.
Comparativo de custo e comparativo operacional lado a lado.

**Achado**: o `pricingEngine` atual (`calcularPrecificacao`) calcula **um
único cenário por chamada** — não existe hoje nenhuma função de comparação
de múltiplos cenários. Simulação é, portanto, uma camada nova
**acima** do Pricing Engine (chama `calcularPrecificacao` N vezes, uma por
cenário, e apresenta o comparativo) — **nunca uma reimplementação** da
fórmula de precificação. Ver `docs/crm/ARCHITECTURE.md` §Seção 1, §4.

Cada cenário de Simulação usa `tipo_atendimento` (vocabulário operacional)
como entrada; a tradução para `tipo_precificacao` (vocabulário comercial)
passa exclusivamente pela futura Configuração Comercial (ADR-D018) — nunca
tradução ad-hoc dentro da Simulação.

## 7. Precificação 🟢 já implementado

`pricingEngine`/`pricingService` já calcula: memória de cálculo (sempre
gerada, `memoryBuilder.js`), valor mensal, valor por período, valor por
ciclo, observações. Desde EPIC-CORE-001, a origem oficial e persistida
desse cálculo é o **Estudo Comercial** (`estudos_comerciais.pricing_atual`/
`memoria_calculo`, via `estudoComercialEngine`); `propostas.memoria_calculo`
é o **Snapshot Comercial** — cópia congelada para impressão/auditoria, não
uma segunda fonte de cálculo (ver `ESTUDO_COMERCIAL.md` §10). A jornada
alimenta o Pricing Engine a partir do cenário de Simulação escolhido, em
vez de um formulário manual de proposta.

## 8. Proposta Comercial 🟢 já implementado (parcialmente — falta versionamento real)

`propostas` já tem: `status` (rascunho/enviada/em_negociacao/aprovada/
rejeitada/expirada/convertida), `versao` (campo numérico, sem lógica de
versionamento real hoje), `data_conversao`, `contrato_id`,
`plano_assistencial_id`.

**Não existe hoje**: duplicação de proposta, comparação entre versões,
histórico de revisões, `motivo_perda`, `motivo_revisao`. Estes são gaps
reais a fechar em EPIC futura de Propostas 2.0 —
usando como referência de padrão o mecanismo de versionamento **já
comprovado** em `planos_assistenciais` (mesma lógica: nunca sobrescrever,
sempre nova versão + campo `substituido`/`vigente`).

## 9. Contrato 🟢 já implementado

`comercialEngine.criarContratoCompleto`/`atualizarContratoCompleto`/
`sincronizarContrato` já criam Contrato + Config de Faturamento
atomicamente. O workflow `CONVERSAO_PROPOSTA` **já existe** e já orquestra
Proposta→Paciente→Contrato→Plano em 7 etapas (`validar_proposta` →
`verificar_duplicata` → `criar_paciente` → `criar_contrato_e_faturamento`
→ `criar_plano_assistencial` → `marcar_proposta_convertida` →
`publicar_eventos`) e **já é acionado** por `PropostaConverterModal.jsx`/
`useConverterProposta.js` — correção de EPIC-CORE-001 (ver nota acima; a
afirmação anterior de que "não é acionado por nenhuma tela" estava incorreta).

**Gaps identificados** (não corrigidos nesta EPIC): sem collection formal
de aditivos (`reajustes_contratos`
é histórico de valor por **paciente**, não por **contrato**, e não cobre
aditivos de escopo/equipe); sem campo de referência bidirecional
`contratos.proposta_id` (hoje só existe `propostas.contrato_id`).

## 10. Implantação 🟡 parcialmente implementado (desconectado — ver achado crítico acima)

**Não existe hoje** como entidade formal (`implantacoes`). Existe
`AssistenteImplantacaoPage.jsx` como wizard funcional, mas desconectado da
cadeia Proposta→Contrato→Plano. A jornada oficial define Implantação como
uma etapa formal com: checklist, responsáveis, documentos, equipe inicial,
escalas, treinamentos, materiais, equipamentos, **data oficial de início**.

Ver desenho completo em `docs/crm/ARCHITECTURE.md` §Seção 1, §7 e estados
em `docs/crm/WORKFLOW.md` §Seção 3, §5.

## 11. Paciente Oficial 🟢 já implementado

Cadastro definitivo em `pacientes`. A partir daqui, tudo já é 100%
implementado e não é alterado por esta EPIC: Operação (Escalas/
Atendimentos), Competências, Financeiro, Dashboard — ver a documentação
própria de cada um desses domínios (`docs/escalas/`, `docs/operacao/`,
`docs/financeiro/`, `docs/dashboard/`).

---

## Diagrama de entidades (visão de jornada)

```mermaid
erDiagram
 LEAD ||--o| PRE_TRIAGEM: "responde"
 LEAD ||--o{ AVALIACAO_INICIAL: "origina"
 AVALIACAO_INICIAL ||--|| PLANO_ASSISTENCIAL: "gera (versão 'proposto')"
 PLANO_ASSISTENCIAL ||--o{ SIMULACAO: "alimenta N cenários"
 SIMULACAO ||--|| PRECIFICACAO: "1 cenário escolhido"
 PRECIFICACAO ||--|| PROPOSTA: "vira"
 PROPOSTA ||--o| CONTRATO: "converte (workflow CONVERSAO_PROPOSTA)"
 CONTRATO ||--|| PLANO_ASSISTENCIAL: "vincula versão 'definitiva'"
 CONTRATO ||--|| IMPLANTACAO: "abre"
 IMPLANTACAO ||--|| PACIENTE: "conclui → cria"
 PACIENTE ||--o{ ESCALA: "opera"
 PACIENTE ||--o{ ATENDIMENTO: "gera"
 ATENDIMENTO ||--o{ COMPETENCIA: "pertence a"
 COMPETENCIA ||--o{ RECEBIMENTO: "gera"
 COMPETENCIA ||--o{ PAGAMENTO: "gera"
```

---

## Mapa de responsabilidades (consolidado)

| Etapa | Responsável principal | Sistema/automação |
|---|---|---|
| Primeiro Contato | Canal (ISA quando via WhatsApp) | Recepção automática (planejado) |
| Lead / Pré-triagem | Comercial | ISA guia perguntas (planejado) |
| Avaliação Inicial | Enfermagem/Comercial | IA sugere resumo (planejado) |
| Plano Assistencial Proposto | Enfermagem/Coordenação | IA sugere `plano_itens` (planejado); mecanismo de versionamento 🟢 já existe |
| Simulações | Comercial | Chama `pricingEngine` N vezes (planejado) |
| Precificação | Sistema | `pricingEngine`/`pricingService` 🟢 já existe |
| Proposta Comercial | Comercial | `propostas` 🟢 já existe |
| Contrato | Comercial/Coordenação | `comercialEngine` + workflow `CONVERSAO_PROPOSTA` 🟢 já existe |
| Implantação | Coordenação | Checklist novo (planejado) |
| Paciente Oficial | Coordenação/Enfermagem | `pacientes` 🟢 já existe |
| Operação→Dashboard | Coordenação/Financeiro/Direção | 100% já implementado 🟢 |

## Mapa de integrações

| Integração | Papel na jornada | Status |
|---|---|---|
| WhatsApp / Evolution API | Canal de entrada oficial (Primeiro Contato→Lead→acompanhamento) | ⚪ planejado — ver `docs/crm/ARCHITECTURE.md` §Seção 1, §5 |
| OpenAI/Claude (ISA) | Interpretação de linguagem natural, sugestões (Plano/equipe/escala/proposta/resumos) | ⚪ planejado — ver `docs/crm/ARCHITECTURE.md` §Seção 1, §6 |
| n8n | Orquestração de automações externas ao `workflowEngine` | ⚪ planejado |
| Pricing Engine | Precificação (etapa 7) e cada cenário de Simulação (etapa 6) | 🟢 já existe, reaproveitado sem alteração |
| Workflow Engine (`CONVERSAO_PROPOSTA`) | Automação Proposta aceita→Contrato+Paciente+Plano | 🟢 já existe e já é acionado por `PropostaConverterModal.jsx` (correção EPIC-CORE-001) |
| Domain Event Bus (`bus.js`) | Propagação de todos os eventos novos da jornada | 🟢 infraestrutura já existe, eventos novos a cadastrar |
| Redis (futuro) | Cache de indicadores de funil comercial no Dashboard | ⚪ planejado, arquitetura já preparada (`dashboardCache/provider.js`, TASK-DASH-002) |

## Referências

- `docs/crm/anexos/LEADS_ARCHITECTURE.md` — schema real do Lead implementado (EPIC-CRM-001).
- `docs/crm/WORKFLOW.md` §Seção 2 — estados oficiais do Pipeline de Leads.
- `docs/crm/anexos/LEAD_TIMELINE.md` — Timeline compartilhada.
- `docs/crm/ARCHITECTURE.md` §Seção 1 — desenho conceitual de Pré-triagem/Avaliação/WhatsApp/IA (ainda planejados).
- `docs/crm/ARCHITECTURE.md` §Seção 3 — eventos de cada transição.
- `docs/crm/WORKFLOW.md` §Seção 3 — estados/transições/responsáveis/permissões.
- `docs/crm/anexos/AUTOMATION_BLUEPRINT.md` — automações gatilho→ação.
- `docs/pacientes/`, `docs/escalas/`, `docs/financeiro/` — domínios já implementados que esta jornada consome.
