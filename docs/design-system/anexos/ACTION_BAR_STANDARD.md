# Action Bar — Padrão Oficial do Design System

**Status:** Homologado (Fase 1.1, 2026-07-17)
**Escopo:** UX/UI apenas — nenhuma regra de negócio, rota, permissão ou comportamento foi alterada por este padrão.

## Objetivo

Padronizar todas as barras de ação (Action Bars) do Salutis Care OS, para que qualquer página do sistema apresente a mesma hierarquia visual, o mesmo espaçamento e os mesmos componentes — independentemente do módulo (CRM, Pacientes, Escalas, Financeiro, Documentos, Configurações etc.).

## Hierarquia

Toda Action Bar é composta por até três níveis, sempre nesta ordem visual (da esquerda para a direita): **terciário → secundário → primário**. O primário fica sempre por último (mais à direita, maior peso visual).

- **1 botão primário por página, no máximo.** É a ação principal da tela — normalmente uma criação (Novo Lead, Novo Paciente, Adicionar Atendimento, Novo Template). Fundo verde institucional, texto branco, ícone à esquerda. Páginas somente-leitura ou sem ação de criação (ex.: Dashboard, Conferência Financeira) legitimamente não têm primário — a ActionBar funciona normalmente sem esse slot.
- **Botões secundários de apoio**, quantos forem necessários. Fundo branco, borda, texto escuro, ícone à esquerda (Exportar, Importar via Excel, Gerar Escala, Atualizar, Limpar Filtros, Imprimir).
- **Botões de ícone** para ferramentas auxiliares — quadrados, só ícone, sempre com `title` (tooltip). Nunca competem visualmente com o botão principal (Atualizar compacto, Tela inteira, Expandir).
- **Segmented Controls não fazem parte da hierarquia de ações.** Representam modos de visualização (Lista/Kanban, Lista/Calendário/Cobertura/Por Profissional, Prescrições/Agenda) — ficam sempre visualmente separados da Action Bar, nunca estilizados como botão de ação.

## Regras

- Mesma altura para todos os botões (herdada do tamanho padrão do `Button` — `h-9`), incluindo os Segmented Controls.
- Mesmo padding vertical e horizontal, mesmo raio de borda, mesmo alinhamento entre ícone e texto — tudo herdado do componente `Button` (shadcn/ui) já usado em todo o sistema; a Action Bar não inventa novas medidas.
- Um único botão primário por página.
- A Action Bar fica integrada ao contexto da página — título, descrição e ações compõem um único bloco coeso (`PageHeader`, `pt-5 pb-3`).
- A separação entre o cabeçalho (`PageHeader`) e o conteúdo da página acontece por espaçamento, hierarquia tipográfica e organização visual — **não por `border-bottom`**. Uma linha divisória chegou a ser avaliada nesta fase e foi explicitamente descartada como padrão global (decisão homologada em 2026-07-17); não deve ser reintroduzida sem nova aprovação.
- Ações destrutivas/raras (ex.: "Zerar Sistema", `variant="destructive"`) ficam fora da hierarquia primário/secundário/terciário — não existe um 4º nível "perigo" neste Design System. Elas continuam usando o `Button` diretamente, ao lado da `ActionBar`, para não serem confundidas com uma ação secundária comum.

## Componentes oficiais

Definidos em `apps/web/src/components/ui/action-bar.jsx` — wrappers finos sobre o `Button` (shadcn/ui) já existente, sem cores/alturas/raios novos:

- **`ActionBar`** — container que recebe `tertiary` / `secondary` / `primary` (nó único ou array) e garante a ordem institucional automaticamente, independente da ordem em que os slots são passados no JSX.
- **`PrimaryActionButton`** — `variant="default"` (verde institucional, `hsl(175 78% 26%)`).
- **`SecondaryActionButton`** — `variant="outline"`, mesma altura do primário.
- **`IconActionButton`** — `variant="outline" size="icon"`, quadrado.

Nenhum componente novo foi criado além destes quatro, já homologados na Fase 1.

## Páginas de referência (piloto)

Leads, Pacientes, Escalas e Modelos (Gestão de Documentos) — cobrem, respectivamente, o CRUD padrão com botão primário e segmented control, o CRUD com ação secundária de importação, o caso de maior complexidade (múltiplas ações + segmented control fora da Action Bar) e o módulo documental com ações condicionais por aba.

## Páginas com Action Bar própria adaptadas na expansão (Fase 1.1)

Adiantamentos, Agenda de Reabilitação, Biblioteca Corporativa Documental, Competências, Conferência Financeira da Competência, Profissionais (Cuidadoras), Dashboard, Despesas, Document Studio, Documentos das Cuidadoras, Reabilitação/Prescrições, Pendências Operacionais, PAD (Plano Assistencial), Propostas, Usuários do Sistema e Contratos.

## Exceções documentadas (fora do escopo desta fase)

Botões que vivem no **corpo** da página (não no slot `headerActions`/`PageHeader`) não são Action Bar e não foram alterados nesta fase — mover esses botões para o cabeçalho seria uma mudança estrutural de layout, fora do escopo de "refinamento visual" desta entrega:

- **Saúde do Sistema** (`SystemHealthPage`) — botão "Verificar" vive numa linha de ação própria no corpo da página, ao lado do timestamp da última verificação.
- **Backup** (`BackupPage`) — botão "Baixar Backup Completo" vive dentro de um Card específico do corpo da página.
- **Alertas** (`AlertasPage`) — "Limpar Filtros" vive dentro do grid de filtros do corpo, no mesmo padrão (não migrado) já usado em Pacientes/Adiantamentos/Despesas.
- **Configurações** e **Configuração Financeira** — botões de "Adicionar"/"Novo Usuário" ficam dentro de sub-painéis/abas internas da página de configurações, não no `headerActions` de nível de página.
- **Contratos, Pagamentos, Recebimentos, Fluxo de Caixa, Relatórios, Histórico, Cadastro, Paciente Workspace** — não registram `headerActions`; ações existentes (quando há) são de filtro, de linha de tabela ou de formulário, não de página.

## Validação

Uma página está em conformidade com este padrão quando: possui no máximo um botão primário; todos os botões secundários e de ícone compartilham altura, padding e raio de borda; os Segmented Controls têm a mesma altura da Action Bar e ficam visualmente separados dela; e a Action Bar é construída exclusivamente com `ActionBar`/`PrimaryActionButton`/`SecondaryActionButton`/`IconActionButton`.
