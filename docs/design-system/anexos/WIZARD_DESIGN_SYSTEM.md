# WIZARD_DESIGN_SYSTEM.md — Padrão Oficial de Wizards do Salutis Care OS

> Sprint "Refatoração e Padronização do Sistema de Wizards — Módulo Leads"
> (2026-07-14). Fase de **arquitetura e redesenho** — nenhum código foi
> alterado por este documento. Implementação depende de aprovação explícita
> (ver §9 e a resposta em chat que acompanha este documento).
>
> Decisões formalizadas a partir daqui: `ADR-011` (WizardLayout como padrão
> oficial) e `DEC-007` (adiamento da modelagem Pessoa/papéis). Ver
> `ADR_INDEX.md`.

---

## 1. Análise crítica do Wizard atual (`LeadFormModal.jsx`)

### 1.1 O que existe hoje

`LeadFormModal.jsx` é um `BaseModal` (`size="xl"`) contendo um `<Tabs>` de 7
abas — **não é um wizard real**: não há passo obrigatório, ordem, validação
por etapa ou bloqueio de avanço. É uma navegação livre por abas dentro de um
único formulário grande, historicamente crescido TASK a TASK (a própria
migration 047 documenta isso: "TASK-CRM-004 — Consolidação do Fluxo
Comercial para Homologação").

Abas atuais: **Contato → Responsável → Endereço → Paciente → Clínico →
Necessidade → Comercial**.

Este agrupamento reflete a ordem em que os campos foram **adicionados ao
schema** (migration 036 → 044 → 047), não a ordem em que um atendente
realmente pensa durante uma ligação. É modelagem por tabela, não por
processo — exatamente o sintoma que o pedido original identificou.

### 1.2 Problema 1 confirmado — modal muda de tamanho (causa raiz)

Verifiquei o `BaseModal.jsx` (`components/BaseModal.jsx`, "Padrão Oficial de
Modal do Salutis Care OS", TASK-CRM-002) linha a linha. O contrato de layout
já é bom e deliberado:

```
Container: max-h-[90vh], flex flex-col
HEADER: shrink-0 (fixo)
BODY: flex-1 overflow-y-auto (único ponto de scroll)
FOOTER: shrink-0 (fixo)
```

O detalhe que causa o bug: `max-h-[90vh]` é um **teto**, não uma altura fixa.
Sem `height` explícito, um container flex-column cresce/encolhe para o
tamanho do conteúdo até bater no teto. Como cada aba do Lead tem uma
quantidade de campos completamente diferente —, Contato (2 seções curtas)
contra Endereço (8 campos) ou Comercial (7 campos) —, o `DialogContent`
inteiro recalcula sua altura natural a cada troca de aba. Resultado: o modal
"pula" de tamanho, exatamente como reportado.

**Isso não é um bug do `BaseModal`** — é o comportamento correto para 99%
dos modais do sistema (uma confirmação pequena não deveria ser forçada a
90vh de altura). É a ausência de um **modo de altura fixa**, que só faz
sentido para wizards multi-etapa. Por isso a correção não pode alterar o
`BaseModal` por padrão (regressão em todo modal do sistema) — precisa ser
uma variante opt-in. Ver §8 (API do `WizardLayout`).

### 1.3 Problema 2 confirmado — abas pensadas por entidade, não por processo

Confirmado por leitura completa do componente: os 7 grupos de campos mapeiam
quase 1:1 para os grupos de campos adicionados nas migrations, não para como
um atendimento comercial realmente se desenrola (quem ligou → quem é
responsável → onde mora → como está clinicamente → o que a empresa precisa
saber para vender). Novo fluxo em §3.

### 1.4 Duplicação encontrada

- **Nenhuma duplicação de componente de Modal** — `LeadFormModal` já reusa
 `BaseModal`/`ModalSection`/`ModalField` corretamente. Nenhum modal
 concorrente encontrado.
- **Duplicação real de padrão, não de código**: existe hoje um wizard
 genuíno e funcional no sistema —
 `components/VisitaTecnicaWizard.jsx` (EPIC-CRM-003) — que já implementa
 progress bar, navegação Voltar/Avançar, auto-save por passo e um
 componente `Recap` de resumo. Ele não foi construído sobre `BaseModal`
 (é uma tela cheia `fixed inset-0`) e não foi extraído como componente
 reutilizável — mas resolve, de forma independente, ~90% do que este pedido
 descreve como "componente corporativo WizardLayout". Refazer esse padrão
 do zero para o Lead seria duplicar uma solução que já existe e já está em
 produção. **O `WizardLayout` deve nascer generalizando o que o
 `VisitaTecnicaWizard` já prova funcionar**, não inventando um padrão novo.
- **Duplicação de dados, não de schema**: CPF/telefone/e-mail/endereço são
 digitados de forma independente em `leads`, `pacientes`, `cuidadoras` e
 nos campos de texto de `contratos` (`cliente_pagador` etc.) — sem nenhuma
 entidade compartilhada. Analisado a fundo em §5.

---

## 2. Problemas encontrados (consolidado)

| # | Problema | Causa raiz | Severidade |
|---|---|---|---|
| 1 | Modal muda de altura ao trocar de aba | `BaseModal` usa `max-h` (teto), não altura fixa — correto para modais comuns, ausente para wizards | Alta (UX) |
| 2 | 7 abas pensadas por tabela/migration, não por processo | Campos adicionados incrementalmente por TASK, nunca reagrupados | Alta (UX) |
| 3 | Sem branching por "quem solicitou" | Formulário trata Contato/Responsável/Paciente como 3 blocos sempre visíveis, mesmo quando são a mesma pessoa | Média-Alta (UX + redigitação) |
| 4 | Sem padrão corporativo de wizard | `VisitaTecnicaWizard` prova o padrão, mas não foi generalizado/documentado | Média (dívida arquitetural) |
| 5 | CPF/telefone/e-mail redigitados em cada módulo | Nenhuma entidade "Pessoa" compartilhada — decisão histórica, não acidente (ver §5) | Baixa-Média no curto prazo (ver veredito) |
| 6 | Sem validação em tempo real / navegação por teclado | Nunca implementado nesta tela | Baixa (polimento) |

---

## 3. Novo fluxo — 4 etapas por processo comercial

Substitui as 7 abas por 4 etapas. **Nenhum campo é removido** — cada campo
das migrations 036/044/047/057 tem um lar explícito abaixo (ver mapeamento
completo em §8.3).

### ETAPA 1 — Pessoas

Primeira pergunta, antes de qualquer campo de texto:

```
Quem solicitou o atendimento?
○ Paciente ○ Familiar ○ Médico ○ Hospital ○ Empresa ○ ILPI ○ Outro
```

A resposta decide **quais blocos de campo aparecem** e os valores-padrão das
3 flags abaixo (o usuário pode sempre corrigir manualmente):

```
☐ O contato é o responsável
☐ O responsável é o paciente
☐ O responsável financeiro é o mesmo responsável
```

Quando uma flag é marcada, os campos da pessoa "espelhada" somem da tela e
os valores são copiados internamente no `payload` de envio (nunca exibidos
duplicados, nunca redigitados). Isso é **puramente front-end** — os campos
`responsavel_*`/`paciente_*` continuam existindo tal como estão em `leads`
hoje (ver §5 sobre por que não viram uma relação).

Mapeamento das respostas aos exemplos do pedido original:

| Quem solicitou | Contato | Responsável | Paciente | Flags pré-marcadas |
|---|---|---|---|---|
| Paciente (mora sozinho) | = Paciente | = Paciente | Paciente | as 3 |
| Familiar | Maria | Maria | José | "contato é responsável" |
| Hospital | Hospital | Filho (preenchido à parte) | José | nenhuma |
| Empresa | RH | — | Funcionário | "responsável financeiro = Empresa" |

### ETAPA 2 — Local do Atendimento

Agrupa Endereço completo (hoje espalhado): CEP → busca automática (já existe,
`cepLookup.js`, reaproveitado sem alteração), logradouro, número,
complemento, bairro, cidade, UF, referência. Adiciona campos hoje ausentes
mas pedidos (tipo de residência, condomínio/apartamento, observações de
acesso) como **novos campos opcionais** — únicos campos realmente novos
propostos nesta refatoração (ver impacto de schema em §5.4).

### ETAPA 3 — Avaliação Assistencial

Unifica as abas Clínico + Necessidade de hoje: diagnóstico principal, CID
(campo novo — hoje só existe texto livre de diagnóstico), condições clínicas
(checkboxes, mantidos), mobilidade/dependência (novos, atualmente ausentes),
observações clínicas, tipo de atendimento, previsão de início, urgência,
objetivo do atendimento. Campos de "equipamentos/procedimentos/equipe
multidisciplinar" citados no pedido **já existem em profundidade** na
Visita Técnica/Avaliação Técnica (`VisitaTecnicaWizard`, fase posterior da
jornada) — não devem ser duplicados aqui; a Etapa 3 do Lead permanece a
"primeira impressão", não a avaliação técnica completa (ver ADR-D020: o
Estudo Comercial é o núcleo comercial único, o Lead é só a fotografia
inicial).

### ETAPA 4 — Comercial

Origem, campanha, temperatura, quem indicou, concorrente atual, valor
atualmente pago, expectativa financeira — inalterado, apenas renomeado de
"aba" para "etapa" e reposicionado por último (fecha o fluxo com a
qualificação comercial, que é o objetivo final do cadastro).

### Regra de navegação

Diferente do `<Tabs>` atual (pula livremente), o wizard valida apenas o
mínimo indispensável por etapa (hoje: nome do contato na Etapa 1) antes de
permitir avançar — sem bloquear side-steps de revisão (o usuário pode voltar
a qualquer etapa já visitada livremente, só não pode **avançar** pulando uma
etapa com erro).

---

## 4. Fluxograma

```mermaid
flowchart TD
 A[Abrir Novo Lead] --> B{Quem solicitou<br/>o atendimento?}
 B -->|Paciente| C1[Etapa 1: Pessoas<br/>flags pré-marcadas: todas]
 B -->|Familiar| C2[Etapa 1: Pessoas<br/>flag: contato = responsável]
 B -->|Hospital/Médico/ILPI| C3[Etapa 1: Pessoas<br/>nenhuma flag pré-marcada]
 B -->|Empresa| C4[Etapa 1: Pessoas<br/>flag: financeiro = empresa]
 C1 --> D[Etapa 2: Local do Atendimento]
 C2 --> D
 C3 --> D
 C4 --> D
 D --> E[Etapa 3: Avaliação Assistencial]
 E --> F[Etapa 4: Comercial]
 F --> G{Validação final}
 G -->|OK| H[Salvar Lead]
 G -->|Pendência| F
 H --> I[leadService.criarLead]
 I --> J[Lead aparece no Kanban/Lista]
```

---

## 5. Impactos na modelagem — Pessoa com papéis

### 5.1 O que foi pedido

Substituir CPF/telefone/e-mail/endereço duplicados em `leads`/`pacientes`/
`cuidadoras`/`contratos` por uma entidade `Pessoa` com `papéis` (Contato,
Paciente, Responsável, Financeiro, Solicitante).

### 5.2 O que a arquitetura já decide sobre isso (evidência, não opinião)

Levantei o `ADR_INDEX.md` e `DOMAIN_MODEL_CRM.md` — esta área já tem
decisões formais e explícitas, tomadas com deliberação (não por omissão):

- **ADR-D027 — Princípio da Fonte Oficial Única**: nenhuma informação pode
 ter duas Fontes Oficiais; cópias são Snapshots explícitos, nunca uma
 segunda fonte "viva".
- **ADR-D021 — Snapshot Comercial é design permanente**, revisado
 explicitamente em 2026-07-05: "o sistema não tem dados em produção; não há
 necessidade de compatibilidade legada... é design permanente e
 deliberado." Ou seja: **a duplicação de dados entre estágios da jornada
 comercial já foi debatida e mantida de propósito**, para que uma Proposta
 ou Contrato impressos não mudem retroativamente se o cliente trocar de
 telefone depois.
- **TASK-CRM-004 (migration 047)**: os campos do Lead são explicitamente
 "COLETA INICIAL (fotografia do momento da captação)... o Lead fica
 congelado e esses dados tornam-se somente-leitura (histórico)" após a
 conversão para Estudo Comercial.
- **ADR-D028 — governança**: nenhuma nova collection pode ser criada sem
 EPIC de arquitetura previamente aprovada.
- **Já existe planejamento formal para "papéis"**, só que com escopo mais
 estreito e deliberadamente adiado: `DOMAIN_MODEL_CRM.md` já prevê uma
 futura collection `relacionamentos` (`entity_a`, `entity_b`, `tipo`,
 `papel_a`, `papel_b`) para estruturar parentesco — hoje resolvido por um
 campo texto solto (`parentesco_cliente` em `pacientes`).

### 5.3 Avaliação de impacto (pedida explicitamente)

| Módulo | Impacto de uma `Pessoa` com papéis como Fonte Oficial |
|---|---|
| Propostas | Alto — `estudo_comercial_id`/snapshot de precificação (ADR-D021) parte do princípio de que o dado é uma cópia congelada, não uma referência viva a uma Pessoa |
| Contratos | Alto — `cliente_pagador`/`lead_id` já são campos texto (cópia rastreável), não relações; virar relação quebra a garantia de imutabilidade jurídica pós-assinatura |
| Financeiro | Alto — ADR-D014 (Snapshot de Competência é imutável) e DEC-004 (fonte oficial de valores históricos é sempre o snapshot) seguem a mesma filosofia; uma Pessoa "viva" sendo referenciada violaria os dois |
| Documento Vivo | Médio — placeholders hoje resolvem a partir do snapshot de cada entidade; passaria a precisar resolver uma relação adicional |
| Escalas | Baixo — não referencia dados pessoais de Lead/Proposta diretamente |
| Paciente | Alto — `pacientes` nasce do Contrato Vigente (ADR-D031/D032); introduzir uma Pessoa anterior a essa cadeia reabre uma decisão já resolvida em 3 revisões (ADR-D023/D024/D031) |
| Workflow | Alto — `workflowExecutor` e os 18 workflows em produção seriam candidatos a reescrita para resolver Pessoa em vez de ler campos diretos |
| Implantação | Médio — `AssistenteImplantacaoPage.jsx` já está marcado para realinhamento futuro por outra decisão (ADR-D019/D020), não deve acumular mais uma mudança estrutural simultânea |

### 5.4 Veredito

**Não alterar a estrutura agora.** O impacto é alto, atravessa decisões já
tomadas e revisadas (ADR-D021/D027/D031-034) e está sujeito à governança
ADR-D028 (EPIC de arquitetura própria, aprovada antes de qualquer collection
nova). Refazer isso dentro da refatoração do Wizard misturaria duas mudanças
de risco muito diferente numa única entrega.

**Solução intermediária proposta (compatível com a arquitetura atual, zero
migration nova)**: um componente de busca ("Já é conhecido?") no topo da
Etapa 1, que consulta por CPF/telefone/nome nas collections já existentes
(`pacientes`, `cuidadoras`, `leads`, e o texto `cliente_pagador` de
`contratos`) e, se encontrar, **pré-preenche os campos como sugestão** — o
usuário confirma ou edita, e o valor salvo continua sendo o Snapshot normal
do Lead, exatamente como hoje. Resolve a redigitação (o problema real citado
no pedido) sem criar relação, sem nova collection, sem tocar em nenhum ADR
existente. A collection `relacionamentos` já prevista em
`DOMAIN_MODEL_CRM.md` continua sendo o caminho correto para parentesco
estruturado no futuro — mas como EPIC própria, não dentro desta.

---

## 6. Impactos futuros (por módulo, avaliados isoladamente da mudança de modelagem)

- **Propostas/Contratos**: nenhum impacto de schema; ao herdar Leads
 melhor estruturado, `PropostaConverterModal`/conversão Lead→EC ganham
 dados de entrada mais consistentes (menos campo vazio/mal preenchido).
- **Plano Assistencial/Competências**: nenhum impacto direto — não leem
 campos de Lead.
- **Financeiro**: nenhum impacto — cadeia de Snapshot já isola isso.
- **Escalas**: nenhum impacto.
- **Documento Vivo**: nenhum impacto — resolve placeholders do Estudo
 Comercial/Proposta, não do Lead diretamente.
- **Workflow**: nenhum impacto — `CONVERSAO_LEAD_EC` continua lendo os
 mesmos campos de `leads`, só que agora coletados por um fluxo melhor.
- **Implantação**: nenhum impacto imediato; melhora indireta (dado de
 origem mais confiável).

---

## 7. Plano de migração — outros Wizards do sistema

Levantamento real (grep de `TabsTrigger`) — não presumido:

| Componente | Abas hoje | É wizard hoje? | Mesmo bug de altura? | Prioridade de migração |
|---|---|---|---|---|
| `LeadFormModal.jsx` | 7 | Não (abas livres) | Sim, confirmado | **Fase 1 — esta EPIC** |
| `PacienteFormModal.jsx` | 7 | Não (abas livres) | Provável (mesmo padrão `BaseModal`+`Tabs`), não lido a fundo ainda | Fase 2 |
| `PacienteDetalheModal.jsx` | 7 | Visualização, não cadastro | N/A (view-only) | Não se aplica — fora do escopo de wizard |
| `VisitaTecnicaWizard.jsx` | N/A (steps, não tabs) | **Sim, já é o padrão-fonte** | Não (tela cheia, sem `BaseModal`) | Generalizar para `WizardLayout` nesta EPIC |
| `ContratoFormModal.jsx` / `PropostaFormModal.jsx` / `PlanoFormModal.jsx` | 0 (sem `Tabs`) | Não são wizards hoje | Não se aplica | Sem ação — monitorar se crescerem |
| `GestaoDocumentosPage.jsx` / `CadastroPage.jsx` / `HistoricoPage.jsx` | Múltiplas | São páginas com abas de navegação, não formulários de cadastro | Não se aplica | Fora do escopo (não são wizards) |
| Usuários/Competências | — | Formulários simples de campo único, sem abas | Não se aplica | Sem ação |

**Conclusão do levantamento**: a suposição inicial de que Contratos/
Propostas/Plano Assistencial/Financeiro/Usuários já são wizards **não se
confirmou** — hoje são formulários de rolagem única dentro de `BaseModal`,
sem abas. Não têm o bug de altura variável (não trocam de "view" dentro do
modal) e não precisam de migração agora. Ficam catalogados aqui como
candidatos a usar `WizardLayout` no dia em que crescerem o suficiente para
precisar de múltiplos passos — não antes.

**Somente documentado nesta rodada, não implementado**: migração de
`PacienteFormModal.jsx`/`VisitaTecnicaWizard.jsx` para o novo padrão.

---

## 8. Implementação proposta (Fase 1 — aguardando aprovação)

### 8.1 Componente `WizardLayout`

Construído **sobre** `BaseModal` (nunca substituindo — respeita a regra de
Design System congelado: nenhum novo primitivo de Modal) para o caso de uso
"wizard em modal", e generalizando o padrão já validado em produção pelo
`VisitaTecnicaWizard` para o caso "wizard em tela cheia". Um único
componente, duas variantes de contêiner, mesma lógica de passos.

```jsx
<WizardLayout
 variant="modal" // "modal" (usa BaseModal) | "fullscreen" (usa o padrão do VisitaTecnicaWizard)
 isOpen={isOpen}
 onClose={onClose}
 title="Novo Lead"
 steps={[
 { key: 'pessoas', label: 'Pessoas', icon: User, validate: validarPessoas },
 { key: 'local', label: 'Local', icon: MapPin },
 { key: 'avaliacao', label: 'Avaliação', icon: Stethoscope },
 { key: 'comercial', label: 'Comercial', icon: Briefcase },
 ]}
 activeStep={step}
 onStepChange={setStep}
 onSubmit={handleSubmit}
 loading={loading}
 size="xl" // repassado ao BaseModal quando variant="modal"
 fixedHeight // NOVO prop opt-in do BaseModal — altura fixa, nunca varia por conteúdo
 {renderStepContent(step)}
</WizardLayout>
```

Responsabilidades encapsuladas (conforme pedido): Header, Steps (barra de
progresso + indicador de etapa), Área de Conteúdo com scroll interno único,
Footer fixo (Voltar/Cancelar/Próximo/Salvar), navegação por teclado
(Tab/Shift+Tab nativos do browser; Enter avança quando o foco não está em
um `Textarea`; setas esquerda/direita entre etapas já visitadas),
validação por etapa (função `validate` por step, bloqueia "Próximo" mas
nunca "Voltar"), e rascunho automático (debounce + `localStorage` por
`leadId`/`novo`, limpo no submit com sucesso — mesmo mecanismo de debounce
já usado em buscas, `useDebouncedValue`, sem infraestrutura nova).

### 8.2 Mudança pontual e isolada em `BaseModal.jsx`

Uma única prop nova, aditiva, com default preservando 100% do comportamento
atual: `fixedHeight = false`. Quando `true`, o container troca `max-h-[90vh]`
por `h-[90vh]` (altura fixa real) — nenhum outro modal do sistema é afetado
porque nenhum outro passa essa prop.

### 8.3 Mapeamento completo de campos (nenhum campo perdido)

| Campo (migration) | Etapa nova |
|---|---|
| `nome`, `telefone`, `whatsapp`, `email` | 1 — Pessoas (Contato) |
| `responsavel_nome/cpf/parentesco/telefone/whatsapp/email` | 1 — Pessoas (Responsável, condicional à flag) |
| `paciente_nome/data_nascimento/sexo/altura/peso` | 1 — Pessoas (Paciente, condicional à flag) |
| `endereco_*`, `cidade`, `estado`, `bairro` | 2 — Local do Atendimento |
| `diagnostico_principal`, `condicoes_clinicas`, `observacoes_clinicas` | 3 — Avaliação Assistencial |
| `tipo_atendimento`, `previsao_inicio`, `urgencia`, `objetivo_atendimento` | 3 — Avaliação Assistencial |
| `origem`, `campanha`, `temperatura`, `quem_indicou`, `concorrente_atual`, `valor_atualmente_pago`, `expectativa_financeira` | 4 — Comercial |
| `observacoes`, `tagsTexto` | 4 — Comercial (rodapé da etapa) |

Nenhuma migration de banco é necessária para esta fase — é 100%
reorganização de front-end sobre os campos que já existem.

---

## 9. Checklist de QA (a executar somente após aprovação e implementação)

- [ ] Modal nunca muda de altura ao trocar de etapa (medir `getBoundingClientRect` do `DialogContent` nas 4 etapas)
- [ ] Todas as 3 flags (contato=responsável, responsável=paciente, financeiro=responsável) preenchem/ocultam campos corretamente nos 2 sentidos (marcar e desmarcar)
- [ ] Os 4 exemplos do pedido original (mora sozinho / filha contratando / hospital / empresa) produzem o payload esperado
- [ ] Nenhum campo das migrations 036/044/047/057 ficou sem lar na nova UI
- [ ] Validação da Etapa 1 (nome obrigatório) continua bloqueando submit, mas não bloqueia navegação livre entre etapas já visitadas
- [ ] Rascunho automático sobrevive a fechar/reabrir o modal antes de salvar
- [ ] Navegação por teclado (Tab/Shift+Tab/Enter/setas) não quebra nenhum campo de texto multi-linha (Textarea)
- [ ] `leadService.criarLead`/`atualizarLead` recebem exatamente o mesmo shape de payload que hoje (zero mudança de contrato de API)
- [ ] Nenhuma regressão em `LeadsPage.jsx` (Kanban/Lista/filtros — fonte única de dados, ver sessão anterior)
- [ ] `BaseModal` sem `fixedHeight` continua idêntico em todos os outros ~30 modais do sistema (checagem visual amostral)

---

## 10. Documentação arquitetural atualizada

- Este documento (`WIZARD_DESIGN_SYSTEM.md`) — novo.
- `ADR-011-Wizard-Layout-Padrao-Oficial.md` — novo, registrado em `ADR_INDEX.md`.
- `DECISIONS.md` — `DEC-007` (adiamento formal da modelagem Pessoa/papéis).
- `ADR_INDEX.md` — nova linha na tabela da série ADR.

---

## Resumo executivo

| Pergunta | Resposta |
|---|---|
| Reimplementar do zero? | Não — generalizar o `VisitaTecnicaWizard` já existente |
| Mexer no `BaseModal` para todo mundo? | Não — nova prop opt-in `fixedHeight`, default preserva comportamento atual |
| Criar entidade `Pessoa` com papéis agora? | Não — impacto alto, contraria ADR-D021/D027/D028; solução intermediária: busca "já é conhecido?" sem nova collection |
| Quantos módulos migram nesta EPIC? | 1 (Leads) — os demais (Contratos/Propostas/Plano/Financeiro/Usuários) não são wizards hoje; `PacienteFormModal` fica documentado como próximo candidato |
| Precisa de migration de banco? | Não |

---

## Fase 2 — Decomposição, evolução e segundo consumidor real (2026-07-14)

Resumo (detalhe completo no histórico de commits/chat da sprint, não duplicado aqui):

- `WizardLayout.jsx` (arquivo único da Fase 1) foi decomposto em
 `components/wizard/*`: `WizardHeader`, `WizardProgress`, `WizardNavigation`,
 `WizardFooter`, `WizardSidebar` (peça nova — painel de resumo contextual),
 `useWizardValidation` (hook "WizardValidator" — navegação/validação/submissão),
 `useWizardAutosave` + `storageAdapters.js` (`localStorageAdapter` default,
 `sessionStorageAdapter`, `createMemoryStorageAdapter`).
- `allowSubmitAnyStep` (booleano, Fase 1) evoluiu para `submissionMode`
 (`'end-only'` | `'any-step'`), com o booleano antigo mantido como prop
 depreciada (compatibilidade).
- `validate` por etapa passou a aceitar `Promise` — necessário para o
 segundo consumidor real.
- **`VisitaTecnicaWizard.jsx` migrado** para `WizardLayout variant="fullscreen"`
 (fases "visita"/"avaliação"); a fase "resumo" (tela terminal, não-linear)
 permanece fora do `WizardLayout` por decisão arquitetural (não é um fluxo
 de passos — forçar esse encaixe teria sido uma abstração ruim).
- criado (navegação, validação, autosave,
 compatibilidade entre os 2 consumidores, responsividade).

---

## Fase 3 — Auditoria e consolidação: o que NÃO implementar (2026-07-14)

> Formalizada em `DEC-008`. Esta fase não
> teve como objetivo adicionar funcionalidade ao Lead — teve como objetivo
> decidir, com critério explícito, o que da lista de evoluções propostas
> para o Wizard Design System já é necessário e o que ainda é prematuro.

### 1. Auditoria (releitura completa de `components/wizard/*` + os 2 consumidores)

| # | Achado | Severidade | Ação |
|---|---|---|---|
| 1 | **Sem prop drilling real hoje.** `WizardLayout` distribui props aos seus próprios filhos diretos (`WizardHeader/Progress/Navigation/Footer`) — um único nível. `LeadFormModal`/`VisitaTecnicaWizard` mantêm seu próprio estado (`fd`/`formVisita`/`formAvaliacao`) e o fecham em closures passadas para `steps[].validate`/`render` — nunca precisam repassar props através de camadas intermediárias que não os usam. | — | Nenhuma (não é um problema existente) |
| 2 | `submissionMode` já é a estratégia mínima suficiente para os 2 modos reais em uso (`end-only` no VisitaTécnica ×2 fases, `any-step` no Lead). | — | Nenhuma |
| 3 | `StorageAdapter` tem hoje **1 único consumidor** (`useWizardAutosave`, usado só pelo Lead — VisitaTécnica persiste por passo no servidor, não usa autosave local). | Baixa | Manter interface simples; não estender agora (ver §3.4) |
| 4 | `WizardSidebar` tem hoje **1 único consumidor** (Lead, lista plana de 8 itens). | Baixa | Manter flat; não seccionar agora (ver §3.3) |
| 5 | `Recap` (componente interno do `VisitaTecnicaWizard.jsx`) e `WizardSidebar` parecem duplicados (ambos filtram/renderizam pares label/valor) — mas servem propósitos visuais **diferentes**: `Recap` é inline, dentro do conteúdo de um passo (usado 4× no VisitaTécnica, inclusive na tela de Resumo); `WizardSidebar` é um painel lateral permanente, fora do fluxo de passos. Reclassificado após 2ª análise: **não é duplicação nociva**, é semelhança superficial de ~4 linhas de lógica de filtro. | Baixa | Não consolidar — ver questão 4 do crivo, §2 |
| 6 | Os `steps` internos de `VisitaTecnicaWizard.jsx` (`stepsVisitaDef`/`stepsAvaliacaoDef`, ricos: `titulo`/`campos`/`render`) são traduzidos via `.map` para o contrato mínimo que `WizardLayout` consome (`key`/`label`/`validate`). Parece duplicação (dois arrays) mas é uma **fronteira de abstração deliberada**: o contrato público do `WizardLayout` fica estável e mínimo, sem forçar todo Wizard futuro a carregar campos específicos de outro domínio (ex.: `campos` do VisitaTécnica não faz sentido para o Lead). | Baixa | Não remover o `.map` — ver questão 4 do crivo, §2 |
| 7 | Prop `isOpen` no `variant="fullscreen"` é vestigial (hoje nenhum consumidor alterna `isOpen` num `WizardLayout fullscreen` já montado — o VisitaTécnica desmonta/remonta uma instância nova por fase). Não é bug, é uma leve redundância de API. | Baixa | Documentar via JSDoc (feito) — não alterar comportamento |
| 8 | `allowSubmitAnyStep` (Fase 1) não tem mais nenhum consumidor real (`grep` confirma) — só existe o shim de compatibilidade. | Baixa | Manter (retrocompatibilidade é regra do projeto) — candidato a remoção só numa major futura |
| 9 | `WizardFooter` recebia `disabled` e `loading` sempre com o mesmo valor (`desabilitado` do `WizardLayout`) — API redundante, sem necessidade real de serem independentes. | Baixa | Consolidado em uma única prop `busy` (Fase 3, ver §3) |

### 2. Análise crítica das 9 propostas (crivo de 10 perguntas aplicado a cada uma)

| Proposta | Problema real? | Existe hoje? | 2+ consumidores reais? | Reduz ou desloca complexidade? | KISS/YAGNI? | Decisão |
|---|---|---|---|---|---|---|
| **WizardProvider/Context** | Resolveria prop drilling | **Não existe** (achado #1) | Não | Deslocaria (boilerplate sem ganho) | Viola YAGNI | **Adiar.** Extensão preparada: `useWizardValidation` já é um hook autocontido — envolvê-lo num Provider no futuro é aditivo, não é reescrita. |
| **Strategy Pattern (submissão)** | Enum de 2 valores seria insuficiente? | Só 2 modos, estáveis, ~15 linhas de `if` | Sim (Lead=any-step, VisitaTécnica=end-only) | Um Strategy Pattern OO deslocaria complexidade (indireção) sem remover a atual | Enum vence para 2 variantes estáveis | **Adiar.** Gatilho futuro: um 3º modo fundamentalmente diferente (não apenas "quando mostrar o botão Salvar") justificaria extrair uma tabela de estratégias — hoje não existe. |
| **WizardSidebar por Sections** | Painel deveria agrupar por seção (Paciente/Financeiro/Assistencial)? | 0 consumidores pedem hoje (Lead usa lista plana; VisitaTécnica nem usa Sidebar) | Não | Especulativo | Viola YAGNI | **Adiar.** Ponto de extensão: `items` pode ganhar um campo opcional `group` no futuro (`{label, value, group}`) sem quebrar o uso atual (lista plana continua funcionando). |
| **StorageAdapter — extensão (PocketBase/Redis/Offline)** | Draft cross-device/servidor | Autosave é intencionalmente client-only hoje; 1 único consumidor | Não | — | Especulativo agora | **Adiar** (e explicitamente fora de escopo desta fase, por pedido). A interface `read/write/remove` já É o ponto de extensão; quando um adapter de servidor for necessário, o contrato provavelmente precisa virar assíncrono — decisão explícita a ser tomada naquele momento, não simulada agora. |
| **Step Definition rica (validation/permissions/visibility/summary/autosave)** | `validation` já existe; os outros 4 têm consumidor real? | `permissions`: 0 Wizards com passo restrito por papel hoje. `visibility`: Lead oculta *campos* dentro de um passo (flags), nunca um passo inteiro — não precisa de `visibility` no nível de step. `summary`: já coberto manualmente por `Recap`/`WizardSidebar`. | Não, para os 4 | Especulativo | Viola YAGNI | **Adiar os 4.** Extensão natural: `steps` é um array de objetos simples — adicionar chaves novas opcionais nunca quebra nada, quando o caso real aparecer. |
| **Wizard Registry** | Descoberta dinâmica de wizards (ex.: por ISA, por tela de admin) | 2 consumidores, ambos importados diretamente onde usados — 0 necessidade de dispatch dinâmico | Não (precisaria de 4-5 Wizards + um driver concreto, ex. ISA escolhendo por nome) | Especulativo | Viola YAGNI | **Adiar.** Revisitar quando existirem 4-5 Wizards reais E um consumidor concreto precisando enumerá-los/despachá-los por nome. |
| **Lifecycle (onInit/onStepEnter/onStepLeave/onAutosave/onSubmit/onComplete)** | Passos genéricos de ciclo de vida | Os 2 casos reais de hoje (geolocalização ao entrar no passo 4 da Visita; persistir ao sair via `validate`) **já são resolvidos** por `onStepChange` (parent com seu próprio `useEffect`) + `validate` | Não (nenhum caso não coberto pelos 2 primitivos atuais) | Deslocaria (renomear capacidades existentes) | Viola YAGNI | **Adiar.** Só se algum Wizard futuro precisar de um "leave" assíncrono cancelável e independente da validação bloqueante — não observado ainda. |
| **Event Bus (ISA/Auditoria/Workflow/Analytics)** | Nenhum desses 4 consumidores existe hoje | 0 consumidores | Não | — | Explicitamente fora de escopo (pedido) | **Adiar.** `onStepChange`/`onSubmit`/`onValidationError` já são callbacks simples — plugar um `eventBus.publish(...)` dentro deles no futuro é aditivo, feito pelo dono do Wizard, sem qualquer mudança no `WizardLayout`. |
| **Analytics** | Idem Event Bus | 0 consumidores | Não | — | Explicitamente fora de escopo (pedido) | **Adiar**, mesma extensão de callback do item acima. |

### 3. Arquitetura aprovada (resultado da análise crítica)

**Nenhuma das 9 abstrações entra nesta fase.** A única mudança de código é
consolidar a prop redundante `disabled`+`loading` → `busy` no
`WizardFooter`/`WizardLayout` (achado #9, zero mudança de comportamento) e
esclarecer via JSDoc a semântica de `isOpen` no `variant="fullscreen"`
(achado #7). O Wizard Design System permanece exatamente do tamanho que os
2 consumidores reais (Lead, Visita Técnica) precisam.

#### Diagrama de arquitetura atual

```mermaid
flowchart TD
 subgraph Consumidores reais
 Lead["LeadFormModal.jsx\n(variant=modal, submissionMode=any-step)"]
 Visita["VisitaTecnicaWizard.jsx\n(variant=fullscreen, submissionMode=end-only)"]
 end

 subgraph "components/wizard/*"
 WL["WizardLayout.jsx\n(orquestrador)"]
 WH[WizardHeader.jsx]
 WP[WizardProgress.jsx]
 WN[WizardNavigation.jsx]
 WF[WizardFooter.jsx]
 WS[WizardSidebar.jsx]
 UWV["useWizardValidation.js\n(WizardValidator)"]
 UWA["useWizardAutosave.js\n(WizardAutosave)"]
 SA[storageAdapters.js]
 end

 Shim["components/WizardLayout.jsx\n(shim de compatibilidade)"]

 Lead --> WL
 Visita --> WL
 Lead -- "autosave (fd)" --> UWA
 Lead -- "sidebar prop" --> WS
 Shim -. reexporta.-> WL

 WL --> WH
 WL --> WP
 WL --> WN
 WL --> WF
 WL --> UWV
 UWA --> SA
```

#### Diagrama de fluxo — crivo de decisão (reutilizável em fases futuras)

```mermaid
flowchart TD
 A[Proposta de evolução arquitetural] --> B{Problema real,\nnão hipotético?}
 B -- Não --> Z[Adiar]
 B -- Sim --> C{O problema já\nexiste hoje?}
 C -- Não --> Z
 C -- Sim --> D{2+ consumidores reais\nou benefício comprovado?}
 D -- Não --> Z
 D -- Sim --> E{Reduz complexidade\nou só desloca?}
 E -- Desloca --> Z
 E -- Reduz --> F{KISS / YAGNI /\nbaixo acoplamento /\ncompatibilidade OK?}
 F -- Não --> Z
 F -- Sim --> G[Implementar agora]
 Z --> H["Documentar: motivo, impacto,\ngatilho futuro, ponto de extensão\n(ver DEC-008)"]
```

Diagramas de **lifecycle**, **registry** e **event bus** não foram
produzidos — nenhum dos três existe (decisão desta fase foi justamente
adiá-los); um diagrama de algo que não existe seria documentação
especulativa, o que este mesmo processo de análise crítica recomenda evitar.

### 4. Homologação real executada nesta fase

Diferente das Fases 1/2 (só análise/código), esta fase **executou** validação
contra um PocketBase real, isolado (não o `pb_data` do ambiente do usuário —
ver nota de segurança abaixo):

- Copiado o binário `pocketbase` (Linux, v0.38.0) + as 192 migrations reais +
 `pb_hooks` para um diretório isolado e rodado `serve` contra um `pb_data`
 vazio — **as 192 migrations aplicaram com sucesso** (alguns avisos
 pré-existentes e não-fatais nas migrations 070/077/078/079/085, relacionados
 a seed de templates — não relacionados a Wizards, não investigados nesta
 fase por estarem fora de escopo).
- Rodado contra essa instância — concluiu com
 sucesso (15 profissionais, 10 pacientes, 20 leads, 5 contratos, 140
 atendimentos, 77 plantões distintos — todos os mínimos exigidos pelo
 próprio script).
- Autenticado como usuário comum (role `comercial`, não superusuário) e
 criado um Lead via API REST com o payload **exato** que
 `LeadFormModal.montarPayload` produz, cobrindo as 4 etapas do Wizard
 (Pessoas, Local, Avaliação Assistencial, Comercial) — **aceito pela
 collection `leads` real, todos os campos persistidos corretamente**,
 confirmando que a refatoração do Wizard não alterou o contrato de API.
- **Não foi possível** executar `npm run test:e2e` (Playwright) de fato
 neste ambiente: (a) os binários do Chromium não estão instalados neste
 sandbox e instalá-los excede o tempo disponível por chamada; (b) processos
 em background (o servidor Vite + PocketBase) não sobrevivem entre chamadas
 de shell separadas neste ambiente — cada chamada tem um teto de 45s, e um
 boot completo de Vite + PocketBase + Chromium + navegação real não cabe
 nesse orçamento de forma confiável. Isso é uma limitação do ambiente de
 execução desta sessão, não do código ou dos testes.
- **Nota de segurança**: deliberadamente **não** foi usado o `pb_data`
 montado do projeto do usuário para nenhum teste — ele parece ser uma base
 ativa (arquivos `.fuse_hidden*` recentes), e rodar um segundo processo
 PocketBase contra o mesmo diretório através de um mount de rede/FUSE
 arrisca corrupção (limitação conhecida do SQLite sobre filesystems de
 rede). Toda a homologação usou uma cópia isolada, em `/tmp`, descartada ao
 fim da sessão.

**Pendência explícita**: rodar `npm run test:e2e` localmente (ambiente do
usuário, onde PocketBase e o servidor Vite já rodam nativamente e o Chromium
do Playwright pode ser instalado uma vez) para validar `tests/wizard/
wizard-layout.spec.ts` e de fato
na UI. Instruções: `npx playwright install chromium` (uma vez) seguido de
`npm run test:e2e`.
