# Arquitetura Real do CRM de Leads (implementado)

> **EPIC-CRM-001 — Gestão de Leads e Pipeline Comercial**. Este documento é
> a referência de **schema e comportamento real** (não modelagem) do CRM de
> Leads — primeira etapa formalmente implementada da Jornada Comercial
> Oficial definida em `USER_JOURNEYS.md`. Complementa (não substitui) a
> arquitetura geral do CRM (`docs/crm/ARCHITECTURE.md` §Seção 1, modelagem
> conceitual original da EPIC-DES-001) — ver §7 abaixo para as diferenças de
> schema entre o que foi modelado e o que foi de fato implementado.
>
> Versão: 1.0.0 · Criado em: 2026-07-05 · Status: ATIVO — implementado

## 1. Por que Leads é a porta única de entrada

Antes desta EPIC, o único ponto de entrada real da Jornada Comercial era o
**Estudo Comercial** (`estudos_comerciais`, EPIC-CORE-001) — que já
concentra um campo embutido `lead_referencia` (json), mas nenhuma
collection própria de Lead existia. Isso significava que não havia
rastreamento de captação (de onde veio o contato), nem Pipeline, nem
Follow-up, antes de alguém já decidir abrir um Estudo Comercial.

**Decisão desta EPIC**: `leads` passa a ser a **primeira etapa oficial e
obrigatória** da Jornada Comercial. "Nenhum paciente pode nascer fora da
Jornada Oficial" (regra explícita da EPIC) — e a Jornada Oficial agora
começa em Lead, nunca direto em Estudo Comercial, Proposta, Contrato ou
Paciente.

```mermaid
flowchart LR
 Lead["Leads (novo — EPIC-CRM-001)"] -->|"conversão explícita, nunca automática"| Estudo["Estudo Comercial (EPIC-CORE-001)"]
 Estudo --> Pricing["pricingEngine (nunca duplicado)"]
 Pricing --> Proposta["Propostas (Snapshot Comercial)"]
 Proposta --> Workflow["CONVERSAO_PROPOSTA"]
 Workflow --> Paciente["Paciente Oficial"]
```

## 2. Collection `leads`

Campo por campo, exatamente como implementado em
`apps/pocketbase/pb_migrations/1782500013_036_created_leads.js`:

| Campo | Tipo | Observação |
|---|---|---|
| `codigo` | text, único | gerado automaticamente (`LEAD-AAAAMMDD-XXXX`), nunca digitado |
| `nome` | text, obrigatório | único campo obrigatório na criação (`LD001` se ausente) |
| `telefone` | text | |
| `whatsapp` | text | canal separado do telefone — preparação para EPIC-CRM-004 (WhatsApp) |
| `email` | text | |
| `cidade` / `estado` | text | |
| `origem` | text (**não** select) | valor validado contra `leads_catalogos` (tipo=`origem`) — nunca hardcoded, ver §4 |
| `responsavel_id` | text (**não** relation) | armazena e-mail/id do usuário responsável — mesma convenção já usada em `estudos_comerciais.responsavel_atual`/`criado_por` (nunca relation, para não acoplar a `users` da forma que outras collections do sistema não acoplam) |
| `status` | text (**não** select) | Pipeline Comercial — validado contra `leads_catalogos` (tipo=`status`), ver `docs/crm/WORKFLOW.md` §Seção 2 |
| `temperatura` | text (**não** select) | Frio/Morno/Quente/Fechado/Perdido — ver §5, nunca usada como regra automática |
| `observacoes` | text | |
| `tags` | json (array de strings) | livre, definidas pelo comercial |
| `data_primeiro_contato` / `data_ultimo_contato` / `proximo_followup` | date | |
| `estudo_comercial_id` | relation (`estudos_comerciais`), opcional, maxSelect 1 | preenchido **apenas** no momento da conversão explícita (§6) — sua presença é o único sinal oficial de "este Lead já foi convertido" |
| `timeline` | json (array) | ver `LEAD_TIMELINE.md` |
| `created` / `updated` | autodate | |

Índices: único em `codigo`; não-únicos em `status`, `origem`,
`responsavel_id`, `temperatura` (suportam os filtros do Pipeline/Dashboard
sem full scan).

**Por que `origem`/`status`/`temperatura` são TEXT e não SELECT**: a EPIC
exige explicitamente "Origem, Temperatura, Status não poderão ficar
hardcoded" (Melhoria Obrigatória #3). Um campo `select` do PocketBase exige
uma lista fixa de valores definida na migration — mudar essa lista exigiria
nova migration. Como TEXT, o vocabulário vivo inteiro está em
`leads_catalogos` (collection editável pelo usuário, sem deploy). A
validação estrutural (`leadEngine.validarTransicaoStatus`) verifica apenas
a forma da transição (não pode transicionar para o próprio status atual,
não pode faltar o novo status) — validar contra o catálogo vivo exige IO e
é responsabilidade do Service/UI (`leadService`/`useLeadCatalogos`), nunca
do Engine puro.

## 3. Collection `lead_followups`

| Campo | Tipo | Observação |
|---|---|---|
| `lead_id` | relation (`leads`), obrigatório, cascadeDelete | um Lead tem N follow-ups — nunca sobrescreve o anterior |
| `data` | date | |
| `responsavel` | text | |
| `tipo` | text | ligação / mensagem / email / visita / outro (vocabulário fixo pequeno, definido em `LeadFollowupModal.jsx` — não é um catálogo de negócio configurável como origem/status/temperatura, é um vocabulário técnico interno de canal) |
| `resultado` | text | o que foi conversado/decidido |
| `proxima_acao` | text | |
| `status` | select (`aberto` / `concluido` / `cancelado`) | estado interno do próprio follow-up — **é** select porque é um vocabulário interno fixo de 3 valores, não um catálogo de negócio (diferente de `leads.status`) |
| `created` / `updated` | autodate | |

Cada `criarFollowup` também atualiza `leads.data_ultimo_contato` e
`leads.proximo_followup` (denormalização deliberada, mesma técnica já usada
em outras collections do sistema para evitar recalcular agregados a cada
leitura) e adiciona uma entrada na `timeline` do Lead — nunca perde
histórico, múltiplos follow-ups sempre coexistem.

## 4. Collection `leads_catalogos` (Origem / Temperatura / Status — configuráveis)

**Decisão de modelagem**: uma única collection consolidada (não 3
collections separadas) para os 3 catálogos configuráveis do CRM de Leads.
Mesmo princípio já usado por `tipos_atendimento`/`tipos_escala` (Motor de
Escalas, migration 024) — vocabulário vivo em banco, catálogo estático
(`FALLBACK`, ver §4.1) apenas como rede de segurança síncrona.

| Campo | Tipo | Observação |
|---|---|---|
| `tipo` | select (`origem` / `temperatura` / `status`) | **único campo hardcoded desta collection** — é a taxonomia dos catálogos em si, não o conteúdo configurável |
| `codigo` | text | valor real usado nos campos `leads.origem`/`status`/`temperatura` |
| `nome` | text | rótulo de exibição |
| `cor` | text | para badges/Kanban |
| `ordem` | number | define ordem de exibição — para `status`, define também a ordem do Pipeline (coluna do Kanban) e qual é o "status inicial" de um Lead novo (menor `ordem`) |
| `ativo` | bool | permite desativar um valor sem apagar histórico |
| `created` / `updated` | autodate | |

Índice único composto em `(tipo, codigo)`.

Seed inicial (migration `1782500015_038_created_leads_catalogos.js`):
11 origens (google, instagram, facebook, whatsapp, telefone, site,
indicacao, hospital, medico, parceiro, outro), 5 temperaturas (frio, morno,
quente, fechado, perdido), 11 status na ordem oficial do Pipeline (ver
`docs/crm/WORKFLOW.md` §Seção 2).

### 4.1 `useLeadCatalogos.js` — leitura com fallback estático

Hook React que busca os 3 catálogos via `leadService.listarCatalogo(tipo)`.
Se a busca falhar ou a collection estiver vazia, usa um objeto `FALLBACK`
estático (espelhando exatamente o seed) — nunca lança erro, nunca deixa a
tela sem opções. Mesmo papel que `escalaEngine/catalogoEstatico.js` cumpre
para o Motor de Escalas.

## 5. Temperatura — uso e limite explícito

Frio / Morno / Quente / Fechado / Perdido. **Regra explícita da EPIC,
preservada à risca**: "Utilizada apenas para acompanhamento. Nunca como
regra automática." Nenhum código do sistema lê `leads.temperatura` para
decidir uma transição de status, disparar uma automação, ou calcular
qualquer indicador do Dashboard — é campo de apoio visual/qualitativo para
o comercial, ponto final.

## 6. Conversão — Lead → Estudo Comercial (única conversão permitida)

`leadService.converterParaEstudoComercial(leadId, operadorId)` é a **única**
função de conversão que existe no CRM de Leads:

1. `leadEngine.validarConversaoParaEstudo(lead)` — bloqueia (`LD004`) se
 `lead.estudo_comercial_id` já estiver preenchido (idempotência —
 impede duplo Estudo Comercial a partir do mesmo Lead).
2. `leadEngine.montarEntradaEstudoComercial(lead, operadorId)` — tradução
 pura de campos (`nome`→`pacienteNomeReferencia`,
 `{leadId,codigo,telefone,whatsapp,email}`→`leadReferencia`, etc.),
 zero cálculo.
3. `estudoComercialService.criarEstudo(entrada)` — delegação **integral**
 ao Service já existente da EPIC-CORE-001. `leadService` nunca importa
 `pricingEngine`, nunca calcula precificação, nunca cria Plano
 Assistencial, nunca cria Paciente, nunca cria Contrato, nunca cria
 Proposta.
4. Grava `lead.estudo_comercial_id`, adiciona entrada de timeline, publica
 `LeadConvertido`.

**Decisão de design explícita**: a conversão **nunca é automática**. Mesmo
quando `leadService.mudarStatus(id, 'qualificado',...)` é chamado, isso
**não** dispara `converterParaEstudoComercial` sozinho — publica apenas
`StatusLeadAlterado` e, adicionalmente, `LeadQualificado` (evento
informativo). A criação do Estudo Comercial exige clique explícito do
usuário no botão "Converter em Estudo Comercial" (`LeadViewModal.jsx`).
Motivo: criar uma segunda "porta" implícita de entrada no núcleo comercial
(disparada por mudança de status) contradiria a regra de "porta única de
entrada" e replicaria, na direção Lead→Estudo, o mesmo problema que
`CONVERSAO_PROPOSTA` já resolve explicitamente na direção
Proposta→Contrato (sempre ação humana, nunca side-effect silencioso).

## 7. Reconciliação com a arquitetura geral do CRM

A modelagem conceitual original (EPIC-DES-001, 2026-07-05, hoje em
`docs/crm/ARCHITECTURE.md` §Seção 1) descreveu um schema de
`leads` mais rico (`nome_contato`, `urgencia`, `tipo_atendimento_desejado`,
`objetivo_contato`, `responsavel_id` como *relation*) pensado para incluir
também os campos de Pré-triagem (etapa 3 da jornada) dentro do próprio
Lead.

A implementação real desta EPIC (EPIC-CRM-001) **não** inclui esses campos
de Pré-triagem — o escopo desta EPIC é deliberadamente menor: "Gestão de
Leads, Pipeline Comercial, Timeline, Follow-up, Responsáveis, Origem,
Status, Conversão para Estudo Comercial", com a Pré-triagem/Avaliação
explicitamente fora de escopo ("Não implementar ainda: WhatsApp, IA,
Avaliação Clínica, Simulações"). O schema real e mínimo desta EPIC está
documentado em §2 acima e é a fonte de verdade — a arquitetura geral do CRM
permanece como referência conceitual de para onde o domínio pode evoluir
(EPIC-CRM-002 — Avaliação Inicial), mas seus campos
de Pré-triagem **não** devem ser adicionados a `leads` sem antes reconciliar
com este documento — se forem necessários, o caminho preferencial é a
entidade de Avaliação já modelada em `docs/crm/ARCHITECTURE.md` §Seção 1
(bloco de entidades do domínio CRM), não inchar `leads`.

Diferença adicional: a modelagem conceitual trata `responsavel_id` como
`relation (users)`; a implementação real usa `text`, para ficar consistente
com a convenção já em produção em `estudos_comerciais.responsavel_atual`/
`criado_por` (texto livre com e-mail/id, nunca relation formal a `users`
neste domínio).

## 8. Referências

- `docs/crm/WORKFLOW.md` §Seção 2 — estados oficiais do Pipeline e transições.
- `docs/crm/anexos/LEAD_TIMELINE.md` — formato e reuso da Timeline.
- `docs/crm/ARCHITECTURE.md` §Seção 1 — modelagem conceitual original (EPIC-DES-001).
- `docs/crm/anexos/ESTUDO_COMERCIAL.md` — núcleo comercial único, destino da conversão.
- `docs/governanca/ADR_INDEX.md` — ADR-D022 (Leads como porta única de entrada).
- `apps/web/src/lib/leadEngine/index.js`, `apps/web/src/services/leadService.js` — implementação real.
