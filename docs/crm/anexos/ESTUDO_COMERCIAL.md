# Núcleo Comercial Único do Salutis Care OS

> EPIC-CORE-001 — Consolidação da Jornada Comercial. Este documento é a fonte
> de verdade sobre o "Estudo Comercial": o que é, quem cria, quem altera,
> quem consome, e como ele elimina a duplicação de fluxo/precificação/plano
> assistencial/conversão que existia antes desta EPIC. Leitura obrigatória
> antes de qualquer alteração futura no domínio comercial (junto com
> `docs/crm/ARCHITECTURE.md`, Seções 1 e 2).
>
> Versão: 3.0.0 · Criado em: 2026-07-05 · Revisado em: 2026-07-06
>
> **Revisão 3.0.0 (EPIC-CRM-002, 2026-07-06)**: sincronizado com o modelo
> de domínio definitivo (`docs/crm/ARCHITECTURE.md` §Seção 2, v1.1.0). Alterações:
> - O EC passa a ser o **centro da jornada**: concentra dados do paciente,
> avaliação clínica, necessidade informada (antes planejados como
> collections separadas — decisão revista: vivem como campos/abas do EC).
> - `lead_id` — nova relation direta ao Lead de origem.
> - `cliente_id` — nova relation ao Cliente (opcional; preenchida
> retroativamente pelo workflow de conversão).
> - `simulacoes` (json) → **promovida a collection própria**
> (`estudos_comerciais_simulacoes`). O campo json permanece por
> compatibilidade de leitura até a migration remover.
> - `avaliacao_inicial` (json) → **absorvida como campos diretos** do EC
> (~15 campos de avaliação clínica). Não será collection separada.
> - `timeline` (json) → **espelhada em `timeline_events`** (collection
> universal). O campo json permanece como cache de leitura rápida.
> - Proposta **nasce automaticamente** ao aprovar cenário (simulação) —
> antes era criada manualmente.
>
> **Fonte de verdade do modelo de domínio**:

## 1. O que é o Estudo Comercial

O Estudo Comercial **não é** uma Proposta, **não é** um Paciente, **não é**
um Plano Assistencial — é o estudo completo realizado para um cliente em
potencial, desde o primeiro contato até a decisão de publicar (ou não) uma
Proposta formal. É o núcleo comercial único: todo o restante do sistema
consome este objeto, nenhum outro módulo recalcula ou duplica sua função.

Campos que concentra (collection `estudos_comerciais`, migration
`1782500011_034_created_estudos_comerciais.js`):

| Campo | Tipo | Papel |
|---|---|---|
| `numero_estudo` + `versao` | text + number | Identidade + versionamento (índice único `numero_estudo+versao`) |
| `vigente` | bool | Invariante: só uma versão vigente por `numero_estudo` |
| `status` | select | `em_andamento → avaliacao_pendente → simulacao → precificado → publicado → convertido` (ou `arquivado`) |
| `origem` | select | Vocabulário de Lead (whatsapp/instagram/telefone/google/site/indicacao/parceiro/hospital/medico/manual) |
| `lead_referencia` | json | Referência ao contato de origem — embutido nesta versão (não há collection `leads` ainda, ver §7) |
| `responsavel_referencia` | json | Responsável/contato do cliente (nome/telefone/parentesco) — distinto do Lead |
| `paciente_nome_referencia` / `cidade` | text | Identificação mínima antes de existir Paciente |
| `avaliacao_inicial` | json | Avaliação clínica/situacional inicial — embutida (ver §7, EPIC-CRM-002) |
| `plano_assistencial_estudo` | json | Plano Assistencial **hipótese** — nunca o Plano Oficial (ver §4) |
| `simulacoes` + `cenario_escolhido_index` | json + number | Cenários simulados e qual foi escolhido |
| `pricing_atual` | json | Último resultado de `pricingEngine.calcularPrecificacao` (ver §3) |
| `memoria_calculo` | json | **Única origem oficial** da memória de cálculo do fluxo comercial (ver §3) |
| `observacoes` / `documentos` | text / json | Anotações e documentos vinculados |
| `responsavel_atual` / `criado_por` | text | Quem conduz o estudo hoje / quem abriu |
| `timeline` | json | Histórico de eventos do estudo (auditável) |

## 2. Fluxo oficial

```
Lead → Estudo Comercial → Avaliação → Plano Assistencial (estudo) →
Simulações → Pricing Engine → Proposta → Workflow CONVERSAO_PROPOSTA →
Paciente → Contrato → Plano Assistencial Oficial → Implantação → Operação
```

Nenhum fluxo paralelo é permitido. Dois pontos de entrada de UI foram
auditados e realinhados nesta EPIC:

- **`PacientesSection.jsx`** ("Novo Paciente"): antes criava um `pacientes`
 direto via `PacienteFormModal` (só "nome" obrigatório). Agora abre
 `EstudoComercialFormModal.jsx` — o Paciente deixa de nascer aqui.
 `PacienteFormModal.jsx` continua existindo, mas só é alcançável para
 **editar** pacientes já cadastrados (ver `PacientesTable.jsx`).
- **`PropostaConverterModal.jsx` / `useConverterProposta.js`**: já delegava
 a `wfe.executar(WORKFLOW_IDS.CONVERSAO_PROPOSTA,...)` **antes** desta
 EPIC — não havia uma segunda duplicação aqui, apenas uma imprecisão em
 `USER_JOURNEYS.md` (EPIC-DES-001), já corrigida naquele documento.

`AssistenteImplantacaoPage.jsx` (workflow `IMPLANTACAO_PACIENTE`, cria
Paciente/Escala à parte) **não foi alterado nesta EPIC** — decisão explícita
do usuário ("Preparar arquitetura, adiar execução"). Seu realinhamento cabe
à `EPIC-IMPL-001`.

## 3. Precificação — um único ponto de cálculo

`estudoComercialEngine` (`apps/web/src/lib/estudoComercialEngine/`) **nunca**
reimplementa a fórmula de precificação — toda chamada delega diretamente a
`pricingEngine.calcularPrecificacao`. O Estudo Comercial é quem **persiste**
o resultado (`pricing_atual` + `memoria_calculo`); os demais módulos apenas
leem esse resultado já persistido.

### Cálculo único, publicação via Snapshot

`PropostaFormModal.jsx` mantém, sem alteração, sua prévia ao vivo (a cada
tecla, via `pricingService.calcularPrecificacaoProposta` — client-side,
nunca persistida) para não perder o feedback instantâneo que já existia. A
mudança está no **Save**: o resultado já calculado (`precificacao.dados`) é
persistido no Estudo Comercial (via `estudoComercialService.criarNovaVersao`
ou `.persistirPrecificacaoCalculada` — nunca recalculado uma segunda vez) e
a Proposta grava `estudo_comercial_id` + `estudo_versao` para rastreabilidade,
além do seu **Snapshot Comercial** (ver §10 para o conceito completo,
responsabilidades e ciclo de vida).

## 4. Plano Assistencial: Estudo × Oficial

Dois conceitos deliberadamente separados:

- **Plano Assistencial (estudo)** — `estudos_comerciais.plano_assistencial_estudo`
 (json). Hipótese, pode mudar a cada simulação, não versionado pelo
 mecanismo formal de `planos_assistenciais`.
- **Plano Assistencial Oficial** — a collection já existente
 `planos_assistenciais` (versionada, `contrato_id` obrigatório). Só nasce
 **depois** de Contrato + Workflow + Implantação. Nunca o inverso.

Esta EPIC **não altera** o schema de `planos_assistenciais` (tornar
`contrato_id` opcional é `EPIC-PA-002`, marcada como decisão de produto a
validar antes de implementar).

## 5. Versionamento

Mirror do padrão já comprovado em `planos_assistenciais` /
`usePlanoAssistencial.js`: `numero_estudo` + `versao` (índice único), bool
`vigente` com invariante de unicidade garantida por
`estudoComercialService.criarNovaVersao` /`garantirUmaVigente` (mesma
lógica de `garantirUmaVigente` do Plano Assistencial). Toda alteração
relevante cria nova versão — nunca sobrescreve o histórico.

## 6. Quem cria / quem altera / quem consome

| Entidade | Cria | Altera | Consome |
|---|---|---|---|
| Estudo Comercial | `EstudoComercialFormModal` (via `estudoComercialService.criarEstudo`) | `PropostaFormModal` (nova versão ao salvar precificação) | Proposta (referência), futuros Dashboard/WhatsApp/IA |
| Pricing (`pricing_atual`/`memoria_calculo`) | `estudoComercialEngine` (delega a `pricingEngine`) | idem | Proposta (leitura, nunca recalcula), documentos gerados |
| Proposta | `PropostaFormModal` | idem | Workflow `CONVERSAO_PROPOSTA` |
| Paciente | Exclusivamente Workflow `CONVERSAO_PROPOSTA` (via `PropostaConverterModal`) | `PacienteFormModal` (edição) | Escala, Financeiro, Documentos |
| Contrato | Workflow `CONVERSAO_PROPOSTA` | `ConfigFinanceiraPage`/`comercialEngine.sincronizarContrato` | Plano Assistencial Oficial, Competências |
| Plano Assistencial Oficial | Workflow (pós-Contrato) | `PlanoAssistencialPage`/`usePlanoAssistencial` | Escala |

Nenhuma tela tem lógica própria de precificação, conversão ou criação de
Paciente fora desta tabela — qualquer nova tela que precise de um desses
resultados deve **consumir** via os Services listados, nunca reimplementar.

## 7. O que esta EPIC deliberadamente NÃO fez

- Não criou a collection `leads` (Lead é hoje um JSON embutido em
 `lead_referencia`) — coube à `EPIC-CRM-001`.
- Não criou `avaliacoes_iniciais` como collection própria (embutida em
 `avaliacao_inicial`) — `EPIC-CRM-002`.
- Não implementou WhatsApp nem IA — apenas preparou os pontos de extensão
 (`origem`, `lead_referencia`, `timeline`) para que `EPIC-CRM-004`
 (WhatsApp/Evolution API) e `EPIC-CRM-005` (IA/ISA) os alimentem no futuro
 sem qualquer alteração estrutural adicional no Estudo Comercial.
- Não refatorou `AssistenteImplantacaoPage.jsx` (decisão explícita do
 usuário, ver §2) — apenas documentado que será migrado futuramente para
 consumir exclusivamente o Workflow Oficial.
- Não alterou `pricingEngine` nem `planos_assistenciais` (proibido
 explicitamente pela EPIC).
- Não implementou `contratos.estudo_comercial_id`/`estudo_versao` — apenas
 preparou a arquitetura e a documentação (ver §11). Implementação real é
 trabalho futuro, fora desta EPIC.
- Não alterou `PropostaViewModal.jsx`/geração de documentos para ler
 exclusivamente pela relação `estudo_comercial_id` em vez do Snapshot — não
 é mais tratado como pendência de compatibilidade (ver §10): ler o Snapshot
 é o comportamento **oficial e permanente** para impressão/auditoria; uma
 eventual simplificação de código (ex.: resolver o Snapshot a partir da
 relação em vez de campos soltos) é apenas uma otimização futura opcional,
 não uma dívida.

## 8. Preparação para integrações futuras (sem implementar)

O Estudo Comercial já possui os campos necessários para que, quando
priorizadas, as integrações futuras não exijam nova reestruturação:

- **WhatsApp/Evolution API**: `origem='whatsapp'` + `lead_referencia` (payload
 bruto da conversa) + `timeline` (histórico de mensagens/eventos).
- **Portal do Cliente / Portal Hospitalar**: `responsavel_referencia` +
 `documentos` já modelam o que esses portais precisariam ler/escrever.
- **OpenAI/Claude (ISA)**: `avaliacao_inicial` + `simulacoes` + `observacoes`
 são a superfície de dados que uma IA consumiria para sugerir/resumir/
 comparar — nunca para recalcular (`pricing_atual` continua sendo
 exclusivo do `estudoComercialEngine`).
- **n8n**: os 7 novos eventos de domínio (`EstudoComercialCriado`,
 `EstudoAtualizado`, `SimulacaoCriada`, `PlanoEstudoAlterado`,
 `PricingCalculado`, `PropostaPublicada`, `WorkflowConversaoIniciado`) já
 são publicados no `eventBus` — um consumidor n8n futuro só precisa
 assinar (`eventBus.subscribe`), sem qualquer mudança aqui.

## 10. Snapshot Comercial

**Conceito**: o Snapshot Comercial é a cópia congelada dos resultados de uma
versão específica do Estudo Comercial, gravada na Proposta no momento da
sua emissão (`propostas.valor_mensal`, `memoria_calculo`,
`quantidade_plantoes`, `valor_por_periodo`, `valor_por_ciclo`,
`observacoes_precificacao`, etc. — os mesmos campos introduzidos pela
migration 031, agora formalizados sob este nome). Ele **não é** uma segunda
fonte de cálculo — é uma fotografia de leitura de um cálculo que já
aconteceu uma única vez, no Estudo Comercial.

**Por que existe** (não é acidente nem legado):

- **Impressão** — PDF/documento da Proposta precisa de um valor estável no
 momento da emissão, mesmo que o Estudo Comercial ganhe versões novas depois.
- **Auditoria** — permite reconstruir "o que foi mostrado ao cliente nesta
 Proposta", independentemente do estado atual do Estudo.
- **Versionamento/rastreabilidade histórica** — cada Proposta referencia
 exatamente qual `estudo_comercial_id`/`estudo_versao` gerou seu Snapshot.
- **Pré-preenchimento da conversão para Contrato** — ver comportamento
 detalhado abaixo.

**Ciclo de vida**: nasce no `handleSubmit` de `PropostaFormModal.jsx`, no
mesmo momento em que a Proposta é salva — nunca antes, nunca depois, nunca
atualizado in-place por uma tela diferente. Uma nova versão da Proposta
(reemissão) gera um novo Snapshot a partir da versão vigente do Estudo
naquele momento; o Snapshot antigo permanece imutável na versão antiga da
Proposta (mesmo princípio de imutabilidade de ADR-D014, aplicado aqui por
analogia).

**Quem cria**: exclusivamente `PropostaFormModal.jsx` (via
`estudoComercialService`), no momento do Save.
**Quem altera**: ninguém, depois de criado — é imutável. Uma nova
precificação sempre gera um novo Snapshot (nova versão da Proposta), nunca
sobrescreve o Snapshot existente.
**Quem apenas consulta**: `PropostaViewModal.jsx` (impressão/exibição),
geração de documentos (PDF), e `PropostaConverterModal.jsx` (pré-preenchimento
do Contrato — ver abaixo). Nenhum desses três recalcula nada.

**Diferença entre Fonte Oficial e Snapshot**:

| | Estudo Comercial (Fonte Oficial) | Snapshot Comercial (na Proposta) |
|---|---|---|
| O que é | Onde o cálculo acontece e é persistido | Cópia congelada de um cálculo já feito |
| Quem calcula | `estudoComercialEngine` → `pricingEngine` | Ninguém — apenas leitura |
| Pode mudar | Sim, a cada nova versão/simulação | Não — imutável após a emissão da Proposta |
| Quem consulta para decidir algo | Qualquer novo cálculo/nova Proposta | Apenas para exibir ou pré-preencher (nunca decidir um valor novo) |

**Uso em `PropostaConverterModal.jsx` (auditado nesta EPIC)**: hoje o
Snapshot (`proposta.valor_mensal`) é lido para pré-preencher a configuração
inicial do Contrato — decide o `base_calculo` padrão (`valor_fixo` se
`valor_mensal` existir, senão `por_plantao`) e sugere `valor_fixo` com esse
valor (`PropostaConverterModal.jsx`, linhas ~56-64). **Este comportamento
permanece** — é a finalidade explícita do Snapshot. Importante: o usuário
**continua podendo alterar esses valores livremente** no formulário antes de
confirmar a conversão; o Snapshot é só o ponto de partida sugerido, nunca um
valor gravado automaticamente sem revisão. Nenhuma regra de negócio trata o
Snapshot como obrigatório ou como fonte que dispensa confirmação humana.

**Confirmação explícita**: nenhuma regra de negócio (Contrato, Paciente,
Financeiro, Dashboard, Competências) usa o Snapshot Comercial como fonte
oficial de cálculo. Ele participa apenas de exibição e de uma sugestão
editável em uma tela (conversão) — nunca decide um valor final sozinho.

## 11. Contratos — preparação de arquitetura futura (não implementado)

Para que o Contrato eventualmente referencie explicitamente de qual Estudo
Comercial (e qual versão) ele se originou, o desenho futuro é:

- `contratos.estudo_comercial_id` (relation, opcional) — preenchido pelo
 Workflow `CONVERSAO_PROPOSTA` no momento da criação do Contrato, herdando
 o valor já presente em `propostas.estudo_comercial_id`.
- `contratos.estudo_versao` (number, opcional) — idem, herdado de
 `propostas.estudo_versao`.

**Esta implementação não ocorre nesta EPIC** — é preparação de arquitetura e
documentação apenas, para que uma EPIC futura (candidata natural: a mesma
leva de `EPIC-COM-004 — Propostas 2.0`, ou uma EPIC dedicada) não precise
redesenhar nada, apenas adicionar os dois campos (migration aditiva, mesmo
padrão já usado nas migrations 034/035) e um passo a mais no workflow
`CONVERSAO_PROPOSTA` (`criar_contrato_e_faturamento`) para copiar os dois
valores da Proposta para o Contrato recém-criado.

## 12. Arquivos desta EPIC

- `apps/pocketbase/pb_migrations/1782500011_034_created_estudos_comerciais.js`
- `apps/pocketbase/pb_migrations/1782500012_035_propostas_estudo_comercial.js`
- `apps/web/src/lib/estudoComercialEngine/{index.js,errorCodes.js}`
- `apps/web/src/services/estudoComercialService.js`
- `apps/web/src/lib/domainEvents/{eventTypes.js,eventFactory.js,registry.js,index.js}` (7 eventos novos)
- `apps/web/src/components/EstudoComercialFormModal.jsx` (novo)
- `apps/web/src/components/PacientesSection.jsx` (redireciona "Novo Paciente")
- `apps/web/src/components/PropostaFormModal.jsx` (persiste Estudo Comercial no Save)
- `apps/web/src/lib/workflowEngine/workflowExecutor.js` (publica `WorkflowConversaoIniciado`)

## 13. Expansão EPIC-CRM-002 — Novos campos e relações

> Esta seção documenta os campos que serão adicionados à collection
> `estudos_comerciais` pela EPIC-CRM-002. Fonte de verdade completa:
> `docs/crm/ARCHITECTURE.md` §Seção 2, §7.

### 13.1 Novas relations

| Campo | Tipo | Obrigatório | Papel |
|-------|------|-------------|-------|
| `lead_id` | relation (`leads`) | Não | Lead de origem (rastreabilidade) |
| `cliente_id` | relation (`clientes`) | Não | Preenchido retroativamente pelo workflow no aceite |

### 13.2 Dados do paciente (novos campos diretos)

| Campo | Tipo | Papel |
|-------|------|-------|
| `paciente_nome` | text | (renomeia `paciente_nome_referencia`) |
| `paciente_idade` | number | |
| `paciente_sexo` | select (M/F) | |
| `paciente_data_nascimento` | date | |
| `paciente_telefone` | text | |
| `paciente_endereco` | text | |
| `paciente_cidade` | text | (renomeia `cidade`) |
| `paciente_estado` | text | |
| `paciente_cep` | text | |
| `paciente_bairro` | text | |
| `paciente_complemento` | text | |
| `paciente_ponto_referencia` | text | |

### 13.3 Avaliação clínica (absorve `avaliacao_inicial` json)

| Campo | Tipo | Papel |
|-------|------|-------|
| `hipotese_diagnostica` | text | |
| `mobilidade` | select (independente/assistida/restrita/acamado) | |
| `cognicao` | select (preservada/leve/moderada/grave) | |
| `condicoes` | json (array) | alzheimer, parkinson, avc, pos_op, oxigenio, sonda, traqueo |
| `equipamentos` | json (array) | Vocabulário de `planos_assistenciais.requisitos_assistenciais` |
| `riscos` | json (array) | quedas, fuga, agitacao |
| `medicamentos` | json (array) | |
| `cuidados_especiais` | text | |
| `rotina_paciente` | text | |
| `ambiente_domiciliar` | text | |
| `observacoes_clinicas` | text | |

### 13.4 Necessidade informada (novos campos)

| Campo | Tipo | Papel |
|-------|------|-------|
| `tipo_atendimento` | select | Catálogo unificado (12 valores oficiais — mig 049) |
| `data_prevista_inicio` | date | |
| `urgencia` | select (baixa/media/alta/imediata) | |
| `preferencias_familiares` | text | |

### 13.5 Simulações → collection própria

O campo `simulacoes` (json array) é substituído pela collection
`estudos_comerciais_simulacoes` (1:N). Ver `docs/crm/ARCHITECTURE.md`
§Seção 1, §2.4 e §Seção 2, §7 para o schema completo.

A Proposta **nasce automaticamente** quando
`estudos_comerciais_simulacoes.status = 'aprovado'` para um cenário —
`estudoComercialService.aprovarCenarioEGerarProposta(ecId, simulacaoId)`.

### 13.6 Timeline → collection universal

O campo `timeline` (json) continua como cache de leitura rápida, mas a
fonte oficial de histórico passa a ser `timeline_events` (collection
universal com `entity_type = 'estudo_comercial'`).

---

## Referências

- `docs/crm/ARCHITECTURE.md` §Seção 2 — **fonte de verdade** do modelo de domínio
- `docs/crm/ARCHITECTURE.md` §Seção 1 — arquitetura funcional do CRM
- `docs/crm/WORKFLOW.md` §Seção 2 — máquina de estados do Lead
- `docs/crm/anexos/USER_JOURNEYS.md` — jornada do cliente ponta a ponta
