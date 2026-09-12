# ADR-DS-011 — `Field` é o padrão único de rótulo de formulário; `ModalField` é wrapper legado de escopo fechado

**Status:** Aceita · 2026-07-30
**Contexto:** Frente 2 (eliminação de legado) da consolidação do Design System — migração ERP por domínio funcional (Comercial → Financeiro → Pacientes → Profissionais → Escalas → Documentos → Configurações), domínio Comercial concluído. Antes de iniciar o domínio Financeiro, o usuário pediu para encerrar a decisão "arquivo a arquivo" entre `Field` (DS) e `ModalField` (`components/BaseModal.jsx`) e formalizá-la como regra oficial — hipótese de trabalho a verificar: `ModalField` seria o padrão já consolidado para todo formulário hospedado em `BaseModal`/`Dialog`/`Drawer`/`Wizard`/`Stepper`.
**Aplica-se a:** consumo de rótulo de campo em telas do ERP (não altera `Field` nem `ModalField` — decisão de CONVENÇÃO DE USO, não de implementação).

## Contexto

Durante a migração do domínio Comercial, dois arquivos (`AditivoFormModal.jsx`, `LeadViewModal.jsx`) tiveram sua conversão de `Label` legado corrigida de `Field` para `ModalField` **antes da entrega**, para preservar a tipografia exata que cada arquivo já usava: `Field` tem rótulo fixo em 12px/cor `muted` — `LABEL = 'block text-ds-small font-medium text-ds-field-label'` (`Field.classes.js`), decisão deliberada e não configurável por instância (Cap. 4) —, enquanto esses dois arquivos usavam `text-xs`/cor padrão (herdada), que `ModalField` reproduz exatamente (`"text-xs font-medium text-foreground"`, `components/BaseModal.jsx`). Essa correção, feita arquivo a arquivo, expôs a pergunta de fundo: `ModalField` deveria virar **a** convenção para todo formulário em modal, encerrando a decisão contextual?

## Decisão

**Não — a hipótese foi verificada e refutada por levantamento real de uso, não presumida.**

Antes de escrever esta ADR, foi feito um levantamento de consumo real (não uma amostra):

- **46 arquivos** importam `components/BaseModal`. Destes, **17 usam `Field` (DS) diretamente** e **apenas 7 usam `ModalField`**. Os 7 são exatamente o cluster Lead/Proposta/Contrato/Aditivo: `LeadFormModal.jsx`, `LeadViewModal.jsx`, `ContratoFormModal.jsx`, `ContratoViewModal.jsx`, `PropostaFormModal.jsx`, `PropostaViewModal.jsx`, `AditivoFormModal.jsx` — o MESMO cluster que motivou a criação do `ModalField` (doc-comment do próprio componente: "CORREÇÃO DE ACESSIBILIDADE, 2026-07-27, achado em homologação E2E" — um bug pontual nesses modais específicos, não uma decisão de arquitetura para o app inteiro).
- **Todo Wizard real do app usa `Field`, nunca `ModalField`** — `VisitaTecnicaWizard.jsx`, `WizardConfiguracaoOperacional.jsx`, `document-center/GerarDocumentoWizard.jsx` (todos sobre `WizardLayout`, não `BaseModal` — `ModalField` nem está ao alcance deles).
- **Todo Dialog real fora de `BaseModal` usa `Field`** — `MeuPerfilModal.jsx` (sobre `Dialog` do DS diretamente).
- Outros formulários em `BaseModal` fora do cluster CRM — `AnexoFormModal.jsx`, `ComponenteBibliotecaFormModal.jsx`, `GerarContratoModal.jsx`, `GerarDocumentoModal.jsx`, `document-studio/AtomicBlockPropertiesDialog.jsx`, `document-studio/NovoTemplateModal.jsx` — usam `Field`.

`Field` já resolve, por um mecanismo diferente (Context — `FieldContext`/`useFieldContext`, lido defensivamente pelos controles), o MESMO problema de acessibilidade que motivou o `ModalField` (associação rótulo↔controle via `id`/`htmlFor`/`aria-*`, por `cloneElement`). Não são dois papéis distintos — são duas soluções paralelas ao mesmo problema, construídas em momentos diferentes por motivos pontuais diferentes.

### Convenção oficial

| Situação | Wrapper |
|---|---|
| Formulário geral, página, filtro — e **qualquer formulário em `BaseModal`/`Dialog`/`Drawer`/`Wizard`/`Stepper` daqui em diante** | **`Field`** (`@/design-system`) — padrão único |
| Um dos 7 arquivos já existentes do cluster Lead/Proposta/Contrato/Aditivo, cuja tipografia local já foi fixada por `ModalField` | `ModalField` (`@/components/BaseModal`) — mantido por continuidade visual, lista fechada, **não expandir** |

Não existe mais decisão "arquivo a arquivo": o padrão é `Field`. Antes de escolher, a única verificação necessária é se o arquivo-alvo já está na lista fechada acima — nunca uma nova avaliação de tipografia/contexto.

## Consequências

- **Zero alteração de API pública.** `Field` e `ModalField` continuam exatamente como são hoje — nenhum dos dois foi tocado nesta ADR.
- Migração por domínio (Financeiro e seguintes) usa `Field` por padrão, sem reavaliação por arquivo.
- `ModalField`/`ModalSection` passam de "wrapper compartilhado ambíguo" para **legado de escopo fechado, catalogado** — candidato a uma consolidação futura para dentro de `Field` (backlog Design System v2: eliminar a implementação paralela de associação rótulo↔controle, ver `CenarioDetalheSection.jsx` — mesmo backlog já registrado no relatório do domínio Comercial para a tipografia de densidade tabular). Não é uma segunda convenção permanente.
- Registrada em `ADR_INDEX.md` (`docs/architecture/`).

## Alternativas consideradas

1. **Adotar a hipótese original — `ModalField` para todo Modal/Dialog/Wizard/Drawer/Stepper.** Rejeitada. Contradiz o uso real medido (17 contra 7) e exigiria migrar ~17 arquivos de outros domínios (Documentos, Perfil, Biblioteca, Anexos, Config. Operacional) de `Field` para `ModalField` — na direção CONTRÁRIA à que a Wave 7 já tinha escolhido deliberadamente. Aumentaria inconsistência e dívida técnica em vez de reduzi-las, contrariando o critério de sucesso da Frente 2 ("consistência aumentada, dívida técnica reduzida").
2. **Migrar os 7 arquivos do cluster `ModalField` de volta para `Field` agora, eliminando o wrapper.** Rejeitada nesta fase — mudaria a tipografia desses 7 arquivos (12px/`muted` do `Field` vs. `text-xs`/`text-foreground` que eles têm hoje), uma alteração visual perceptível fora do critério de "migração segura" desta Frente. Registrada como item de backlog DS v2 (ver §Consequências), não implementada agora.
3. **Não decidir nada e continuar escolhendo por arquivo.** Rejeitada por instrução explícita do usuário — o critério de aceite exige convenção oficial, não decisão contextual.

## Outros wrappers semelhantes verificados (item 5 do pedido)

- **`components/ui/field.jsx`** e **`components/ui/form.jsx`** (Field/FormField legados, estilo shadcn/react-hook-form) — levantamento (`grep` de import em todo `apps/web/src`) encontrou **zero consumidores reais**. Não entram nesta convenção porque não têm uso ativo — candidatos a remoção direta na Frente 4 (código morto), sujeitos à mesma exigência de confirmação explícita antes de apagar que já se aplica a `ReajusteFormModal.jsx`/`FinancialCharts.jsx` (achados do relatório do domínio Comercial).
- **`PacienteFormModal.jsx`** define um alias local, `const F = ({label, children, col2}) => (<Field label={label} className={col2 ? 'sm:col-span-2': undefined}>{children}</Field>)` — não é uma implementação paralela: já delega 100% para `Field`. Não requer ação nem entra na tabela de convenção (é um apelido de import, não um wrapper concorrente).
- Nenhum outro wrapper de rótulo com lógica própria de `id`/`htmlFor` foi encontrado além dos dois já tratados acima.

## Aplicação subsequente

A migração do domínio Financeiro (próxima) aplica esta convenção diretamente: `Field` por padrão em todo arquivo, verificação única de pertencimento à lista fechada de 7 arquivos antes de considerar `ModalField`. Nenhuma nova ADR é esperada para os domínios seguintes a menos que surja um wrapper de rótulo ainda não catalogado aqui.
