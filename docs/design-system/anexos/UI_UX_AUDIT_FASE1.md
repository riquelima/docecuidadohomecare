# Auditoria Global de UI/UX — Fase 1 (Somente Leitura)

**Data:** 2026-07-30 · **Autorização:** Product Owner, após o encerramento
oficial do programa de Migração do Design System (7/7 domínios, 100%).
**Natureza desta rodada:** exclusivamente investigativa. Nenhum arquivo de
código, CSS ou componente foi criado, editado ou removido. Este documento
é o único artefato produzido.

---

## 0. Metodologia e limitações

**Método:** auditoria 100% baseada em código-fonte (`Read`/`Grep` sobre
`apps/web/src`), executada em 5 frentes paralelas por área, seguida de
consolidação manual. Nenhuma tela foi de fato renderizada ou fotografada.

**Por quê código, não screenshot:** este sandbox não tem um backend
PocketBase ativo (`PB_ENCRYPTION_KEY` ausente, mesma limitação já
registrada em `DS_MIGRATION_MASTER_TRACKER.md` para a QA manual de
Escalas) — não é possível autenticar e navegar pelo app real. Todos os
achados abaixo são inferidos de JSX, `className`, `style` inline e
comparação cruzada entre arquivos irmãos. Onde a conclusão dependeria de
renderização real (contraste efetivo, comportamento responsivo real,
timing de animação, dark mode), isso é declarado explicitamente no
achado — nenhum destes é apresentado como confirmado.

**Cobertura:** as 17 áreas solicitadas foram cobertas por 5 frentes:
(1) Dashboards, Home, Comercial, Financeiro; (2) Pacientes, Profissionais,
Escalas, Documentos, Administração; (3) Header, Sidebar, Smart Header,
Navegação; (4) Modais e Formulários (padrão cross-domain, todas as
áreas); (5) Tabelas, Calendários e auditoria de tokens de design
(cor/espaçamento/tipografia) em toda a base de código.

**Relação com achados já catalogados:** gaps já documentados em
`DS_GAP_BACKLOG.md` (GroupLabel/SectionLabel, `Button asChild`, Badge cor
arbitrária, `Field`/`ModalField` sem tooltip, "Layout Composto") **não
foram reabertos nem reclassificados aqui** — são referenciados quando
relevantes, mas o foco desta auditoria é o que a migração DS (que tratou
apenas conversão Label→Field) **não cobriu**: tabelas, espaçamento,
tipografia, cor fora do sistema de tokens, navegação, modais e
formulários como consistência transversal.

---

## 1. Achados por área

### 1.1 Dashboards

**Pontos fortes:** única página, 100% `@/design-system`, camada de
widgets oficial (`ChartWidget`/`TableWidget`/`KPICard`), tokens de cor
consistentes, memoização disciplinada.

| Achado | Severidade |
|---|---|
| Gráfico "Fluxo de Caixa" foge do padrão `ChartWidget` (Recharts cru) — exceção já documentada no código, não é descuido. | Baixo |
| Grid de filtros com 8 colunas na mesma linha — densidade acima do padrão (4-5) usado em Comercial/Financeiro. | Médio |

### 1.2 Home

| Achado | Severidade |
|---|---|
| Único arquivo do escopo 100% fora do DS certificado — usa `Button` legado, zero import de `@/design-system`, cards "cru" em vez de `Card`. | Alto |
| Inconsistência de marca: nunca menciona "Salutis Care OS" no corpo (só no `<title>`) — o Dashboard já removeu esse tipo de hardcoding em favor de `companyIdentity`, a Home não recebeu o mesmo hardening. | Médio |
| Imagem de herói hotlinked de terceiro (Unsplash), sem asset local/fallback. | Baixo |

### 1.3 Comercial (Leads/Propostas/Contratos)

**Pontos fortes:** as 3 páginas-lista são notavelmente consistentes entre
si (mesmo Kanban+Lista, `ActionBar`, `useDataTableController`).

| Achado | Severidade |
|---|---|
| Exclusão de Lead via `window.confirm()` nativo, enquanto `LeadViewModal`/`PropostasPage`/`ContratosPage` usam corretamente `BaseConfirmDialog` para a mesma ação. | **Crítico** |
| Tamanho de botão-ícone inconsistente em cards Kanban: Leads/Propostas usam `size="icon"`+override manual; Contratos usa a variante correta `size="iconCompact"`, criada exatamente para esse caso. | Médio |
| `PropostaViewModal`/`ContratoViewModal` acumulam 5-6 botões de mesmo peso visual no footer, sem agrupamento/menu — Financeiro já resolveu isso (menu "⋮" em `CompetenciasPage`) mas o padrão não propagou. | Médio |
| `PropostaViewModal` usa `<table>` cru para lista de itens, em vez do componente `Table` usado no resto do app. | Baixo-Médio |

### 1.4 Financeiro

**Pontos fortes:** `CompetenciasPage` é a tela mais sofisticada do lote
(stepper, hierarquia de ações); `DespesasPage` segue o padrão oficial à
risca; nenhum `alert()` nativo encontrado.

| Achado | Severidade |
|---|---|
| Cores hex hardcoded (`text-[#5F8D7A]` etc.) em cartões de KPI, repetidas **idênticas em 5+ arquivos** (inclusive fora de Financeiro — Escalas, `AtendimentoFormModal`, `RelatorioPreview`) — convivem na mesma linha com tokens corretos. | **Crítico** |
| `PagamentosPage.jsx` ignora 3 padrões oficiais ao mesmo tempo: tabela crua (não `Table`), sem `useDataTableController`/`TablePagination`, `<input>` cru em vez de `CurrencyInput` — maior outlier estrutural do levantamento. | **Crítico** |
| `ConfigFinanceiraPage.jsx` exclui Centro de Custo/Competência/Contrato **sem nenhuma confirmação** — nem `BaseConfirmDialog`, nem `window.confirm`. | **Crítico** (risco funcional real de perda de dado) |
| `CompetenciasPage` reimplementa `AlertDialog` cru para confirmações simples, em vez de `BaseConfirmDialog` — usado corretamente por `DespesasPage` no mesmo domínio. | Alto |
| Fragmentação do "cartão de KPI": 4 implementações não-compartilhadas da mesma ideia (Dashboard, `IndicadoresModulo`, `Card`+ícone em Fluxo de Caixa/Conferência, `<div>` cru em Pagamentos). | Alto |
| Espaçamento de página divergente: 3 valores diferentes (`PageLayout` oficial vs. `space-y-6 p-6` vs. `space-y-5 p-6`) para o mesmo "shell de página". | Alto |
| `PagamentoFormModal.jsx` é o único modal financeiro que ainda usa `Label`/`Textarea` legados — seu irmão direto `DespesaFormModal` já usa `Field`/`Textarea` do DS; sem justificativa documentada. | Alto |
| Navegação por abas simulada com botões crus (`ConfigFinanceiraPage`) em vez do componente `Tabs` semântico já usado em `LeadViewModal`. | Baixo-Médio |
| Vocabulário de severidade duplicado entre `CompetenciasPage`/`ConferenciaCompetenciaPage` (auto-reconhecido no código, "Fase 2" nunca aconteceu). | Baixo |
| Emoji colorido (`🟢🟡🔵`) como ícone de status em `CompetenciasPage` — único caso do levantamento, quebra o padrão "ícone lucide + tone". | Baixo |
| Empty-states de tabela inconsistentes — 6 de 7 telas mostram só texto, 1 (`DespesasPage`) usa ícone. | Baixo |

### 1.5 Pacientes / Profissionais / Escalas / Documentos / Administração

**Achados cross-cutting (aparecem em 3+ domínios — reportados uma vez):**

| Achado | Severidade |
|---|---|
| "Família Table" não é só ausente — é **internamente inconsistente**: 3 linhagens de markup de tabela coexistem (`@/components/ui/table.jsx`, tabela HTML crua duplicada em 9+ arquivos, incluindo dentro de domínios "100% certificados" — `ConfiguracoesPage.jsx` tem 3 tabelas cruas, `PendenciasPage.jsx` e `BibliotecaComponentesPage.jsx` mais uma cada). | **Crítico** |
| Controle de abas/segmentado reimplementado do zero **6 vezes** (`CuidadoraFormModal`, `EscalaPage` x2, `MotorEscalasAdmin`, `ConfiguracoesPage`), em vez do componente `Tabs` já usado corretamente em `PacienteFormModal`. | Alto |
| `<input type="checkbox">` nativo usado em vez do `Checkbox` do DS, no mesmo arquivo/domínio que usa `Checkbox` corretamente em outro ponto (`CuidadoraFormModal`, `MotorEscalasAdmin`). | Alto |
| Cor hex hardcoded `text-[#5F8D7A]` para valores financeiros positivos (`EscalaPage`, `AtendimentoFormModal`) — mesma raiz do achado de Financeiro. | Alto |
| "Cartão de estatística" reimplementado manualmente (`rounded-xl border bg-card p-3 shadow-sm`) em vez de `Card`, em pelo menos 6 pontos (`EscalaPage`, `ProfissionalView`, `CoberturaView`), enquanto `PacientesPage`/`CuidadorasPage` usam `Card` corretamente. | Alto |
| Emoji como ícone de UI, inconsistente com o restante do app que usa Lucide para o mesmo conceito (☀️/🌙 ao lado de `<Sun>`/`<Moon>` reais em arquivos vizinhos). | Médio |
| `<select>` nativo (não o `Select` do DS) em 5 pontos de um único formulário (`PacienteFormModal`, seletor de dia de cobrança quinzenal). | Médio |

**Achados específicos por domínio (severidade mais alta de cada):**

| Domínio | Achado principal | Severidade |
|---|---|---|
| Pacientes | `PacienteFormModal` é 1 arquivo/966 linhas/6 abas, com `TabFinanceiro` ramificando em 6 layouts de ciclo de cobrança inline. | Médio |
| Profissionais | `CuidadoraFormModal` usa um padrão de abas dentro de `headerExtra` do `BaseModal`, não replicado por nenhum outro modal auditado (`PacienteFormModal` usa `Tabs` no corpo). | Alto |
| Profissionais | `ProfissionalView.jsx` não pagina (diferente de `CuidadorasTable`/`PacientesTable`, que paginam via `TablePagination`). | Médio |
| Escalas | `EscalaPage.jsx` reimplementa paginação inteira à mão (~55 linhas de lógica bespoke) em vez do `TablePagination` compartilhado. | **Crítico** |
| Escalas | `DiaPacientesModal`'s CTA principal sobrescreve `variant="primary"` com uma classe `bg-accent` hardcoded — único botão do app nesse token para essa função. | Alto |
| Escalas | Paleta de 8 cores por paciente no calendário (`CORES`), atribuída por índice, sem token/significado semântico — colide a partir do 9º paciente. | Médio-Alto |
| Documentos | `BibliotecaComponentesPage.jsx` usa uma **terceira** linhagem de tabela, nem sequer o wrapper legado. | **Crítico** |
| Documentos | `DocumentStudioPage.jsx` expõe jargão técnico interno na UI ("Gerar (SDP.generate)", "DDS {versão}", "Template Registry indisponível"). | Alto |
| Documentos | `DocumentCenterPage.jsx` usa hack de margem negativa (`-mt-10 pt-6`) documentado em 4 blocos de comentário "CORREÇÃO" perseguindo o mesmo bug de posicionamento sticky. | Alto |
| Administração | `SystemHealthPage.jsx` usa `style` inline para cor de severidade, contornando a prop `tone` do próprio `Badge` do DS que está sendo importado — o próprio comentário do arquivo reconhece isso como legado. | Alto |
| Administração | `ConfiguracoesPage.jsx` é 1 arquivo/1412 linhas/8 abas, uma delas embutindo outro componente de 786 linhas com mais 4 sub-abas — até 2 níveis de navegação aninhada numa única rota. | Alto |

### 1.6 Header / Sidebar / Smart Header / Navegação

**Pontos fortes:** contraste automático via cálculo real de luminância
WCAG (Header/Sidebar); grid estrutural que evita colisão Breadcrumb×Perfil
por construção; hierarquia de 3 camadas clara (Sidebar→Header→PageHeader);
RBAC integrado à navegação; acessibilidade pontual bem tratada
(`aria-live` no widget rotativo, pausa em aba oculta).

| Achado | Severidade |
|---|---|
| **Sidebar sem nenhuma adaptação responsiva** — largura fixa sempre renderizada, sem breakpoint, sem colapso, sem `Sheet`/`Drawer` (ambos já existem no projeto e não são reaproveitados aqui). Afeta 100% das páginas em tablet/mobile. | **Crítico** |
| Nenhuma validação de contraste quando um admin preenche cor de texto/fundo manualmente no Header/Sidebar/Smart Header — só valida formato hex, não legibilidade; dezenas de campos de cor livres sem preset seguro. | Alto |
| `UserPopover` (menu de usuário, visível em toda página) é 100% construído sobre infraestrutura Radix pré-DS (`DropdownMenu`/`Popover` legados) — sem equivalente no DS hoje; mesma família que já causou um bug de z-index documentado. | Alto |
| `SmartHeaderTicker` (modo "Bloomberg", rolagem contínua) não verifica `prefers-reduced-motion` em nenhum lugar e não tem controle de pausa acessível ao usuário final — barreira de acessibilidade ativa por padrão, em toda página. | Alto |
| O preview do Theme Editor mostra um Header fictício (ícone Bell inexistente, texto "Início" que não existe) — admins configuram marca olhando para uma tela que não corresponde à real. | Alto |
| Dois sistemas paralelos e desconectados de personalização do Smart Header (modal do usuário vs. Theme Editor) — mesmos campos, sem indicação de qual prevalece. | Médio |
| Sidebar usa dois mecanismos de hover diferentes entre tema "branco" (CSS puro) e tema "colorido/escuro" (JS inline via `onMouseEnter`) — reconhecido no próprio código como "mecanismo totalmente diferente". | Médio |
| Nenhuma indicação textual de página atual — breadcrumb reduzido a ícone Home + texto fixo "Hoje"; usuário depende só da cor ativa na Sidebar. | Médio |
| Ausência de busca/command palette (Ctrl+K) com ~29 itens de menu em 6 grupos. | Médio |
| `aria-current="page"` só aplicado ao ícone Home na Dashboard — itens de menu ativos na Sidebar não o usam, dependendo só de cor. | Médio |
| Tamanho de ícone varia sem escala compartilhada entre 6 regiões vizinhas do próprio Header (14 a 19px, ajustados isoladamente ao longo do tempo). | Baixo-Médio |
| `Label`/`Input` legados usados nas 6 seções do modal de configuração do Smart Header, ao lado de componentes DS — parte é gap real do DS (`Label` não existe no barril), parte é migração incompleta (`Input` já existe e não foi usado). | Médio |
| "Números mágicos" de espaçamento (`calc(15rem - 0.4mm)`, altura de grupo `= itens×40+4px`) frágeis a mudanças de conteúdo/config. | Baixo-Médio |
| Rodapé do produto ("Salutis Care OS") com fonte hardcoded 11px, sem controle, enquanto o nome da empresa é totalmente configurável no mesmo componente. | Baixo |
| Código depreciado ainda presente e em uso (`getMenuOrder`/`saveMenuOrder`, comentário `@deprecated... remover na Fase 3`). | Baixo |

### 1.7 Modais e Formulários (padrão cross-domain)

| Achado | Severidade |
|---|---|
| **Indicação de campo obrigatório**: 3 convenções coexistindo (asterisco inline no texto, prop `required`, `<Label>` legado + `<span>` manual) — 11 arquivos usam a primeira, 16 a segunda, 8 a terceira; **2 arquivos misturam duas técnicas dentro do mesmo formulário** (`MotorEscalasAdmin.jsx`, `AgendaEventosPage.jsx`). Confirma e quantifica o risco já registrado em `DS_MIGRATION_MASTER_TRACKER.md` §6. | **Crítico** |
| **Exibição de erro de validação**: o `Field` do DS tem prop `error` nativa (texto vermelho inline, `role="alert"`) — usada em **apenas 1 dos ~410 usos de `Field` em todo o app**. 14 modais dependem só de `toast.error` (mensagem transitória, não fixada no campo); um 3º padrão (`Alert` no topo do modal) aparece isolado em 4 arquivos de Document Studio. | **Crítico** |
| **Confirmação de ação destrutiva**: `BaseConfirmDialog` tem 20 consumidores corretos, mas 2 arquivos ainda reimplementam `AlertDialog` cru do zero (`DocumentCenterToolbar.jsx`, `CompetenciasPage.jsx`) e **2 arquivos usam `window.confirm()` nativo** (`DocumentCenterAnexosPage.jsx`, `LeadsPage.jsx`) para a mesma classe de ação (excluir registro). | **Crítico** |
| Tamanho de modal sem regra clara: `PagamentoFormModal` usa `size="md"` para um formulário de complexidade igual a 5 outros que usam `size="sm"`; `MeuPerfilModal.jsx` ignora `BaseModal` inteiramente e reimplementa `Dialog` cru. | Alto |
| Ritmo vertical do formulário (`space-y-3/4/5`) sem regra; grids `grid-cols-2` **não-responsivos** convivem com `grid-cols-1 sm:grid-cols-2` responsivos para agrupamentos de campo comparáveis — risco real de quebra em mobile. `ModalSection` (o componente oficial de cabeçalho de seção, cujo próprio docstring diz "nunca declarar grid ad-hoc") é adotado em menos de 35% dos casos elegíveis. | Alto |
| Estado de carregamento (`Button loading`/`loadingLabel`) usado em só 14 arquivos — **~50 outros** reimplementam `Loader2`+troca de texto manualmente. | Alto |
| Skeleton de carregamento usado em 54 arquivos, mas 5 páginas mostram só um spinner central sem skeleton — experiência de carregamento visivelmente mais "vazia" para o mesmo tipo de tela. | Alto |
| Presença de subtítulo (`description`) no modal é quase um "cara ou coroa" (23 de 44 arquivos) sem regra evidente de quando usar. | Médio |
| Ordem/variante de botões de rodapé (Cancelar→Salvar) é o padrão mais consistente encontrado em todo o levantamento — força positiva a preservar, não um achado de risco. | Baixo (positivo) |

### 1.8 Tabelas

Ver achado cross-cutting em 1.5. Quantificação adicional: **4 padrões de
paginação distintos** (compartilhado numerado / nenhuma paginação — lista
tudo / "Anterior-Próxima" sem números / "← Anterior · Próxima →" com
setas), **3 padrões de ação de linha** (ícones soltos / menu suspenso,
único em `CompetenciasPage` / input+botão de negócio embutido), **3
padrões de skeleton de carregamento**. Achado adicional: `ConfiguracoesPage.jsx`
(aba Usuários) e `UsuariosPage.jsx` mantêm **duas implementações quase
idênticas da mesma tabela**, já divergindo entre si (fallback de tag de
papel diferente) — risco de manutenção concreto, não hipotético.

| Achado | Severidade |
|---|---|
| 2 linhagens de tabela + 4 padrões de paginação + 3 de ação de linha + 3 de skeleton coexistindo, sem uma única tela de referência a copiar. | **Crítico** |
| `PagamentosPage.jsx`/`FluxoCaixaPage.jsx`/abas de `ConfiguracoesPage.jsx`/`UsuariosPage.jsx`/`HistoricoPage.jsx` **não paginam** — listam o resultado inteiro de uma vez. | Alto |
| Duplicação quase-idêntica `ConfiguracoesPage`(aba Usuários) vs. `UsuariosPage.jsx`, já divergindo silenciosamente. | Alto |

### 1.9 Calendários / Agendas

| Achado | Severidade |
|---|---|
| "Agenda de Eventos"/"Eventos Assistenciais" **não têm grade de calendário** — são listas/tabelas, apesar do nome; só `EscalaPage.jsx` (`CalendarioMensal`) tem uma grade real (Mês/Semana, sem view "Dia"). | Baixo-Médio |
| Cor por paciente no calendário é decorativa/arbitrária (array fixo de 8 cores por índice), sem token nem significado semântico — repete a partir do 9º paciente. Convive, no mesmo componente, com `Badge tone=...` corretamente tokenizado para cobertura. | Médio-Alto |
| `TIPO_EVENTO_COLOR` (Agenda/Eventos Assistenciais) é um mapa de 6 cores hex cruas com fallback hex — já reconhecido formalmente como gap do DS (item 3 do backlog), sem prazo de resolução. | Alto |
| Nenhum drag-to-reschedule em nenhuma view de calendário/agenda. | Médio (oportunidade, não bug) |
| Empty-state presente na view semanal do calendário, ausente (célula só fica vazia) na view mensal do mesmo componente. | Baixo |

### 1.10 Uso de cores e tokens (auditoria ampla)

| Achado | Severidade |
|---|---|
| **44 ocorrências de `style={{}}` com hex cru** em 13 arquivos — a maioria fora da ferramenta de tema (que é esperada usar hex): `FinancialCharts.jsx`(7), `SystemHealthPage.jsx`(5), `HelpPanel.jsx`(5), `PendenciasPage.jsx`(3), `HistoricoPage.jsx`(3), `FinanceiroTab.jsx`(3). | Alto |
| Classes Tailwind arbitrárias com hex (`text-[#...]`) — 12 em `RelatorioPreview.jsx`, 5 em `EscalaPage.jsx`, 4 cada em `FluxoCaixaPage.jsx`/`ConferenciaCompetenciaPage.jsx`. | Alto |
| Mapas de cor hex centralizados como "fonte da verdade" de badge/legenda (`statusColors.js` `CONTRATO_STATUS_HEX`, `eventosAssistenciaisService.js` `TIPO_EVENTO_COLOR`) — padrão que se repete em 2+ domínios independentes. | Alto |
| `border-radius`: 4 valores competindo para o mesmo papel de "container de tabela" (`rounded-md`/`rounded-lg`/`rounded-xl`, com/sem `shadow-sm`/`bg-card`). | Médio-Alto |
| `shadow-*`: 6+ variantes em uso ativo para cards de propósito equivalente, sem regra de "card padrão". | Médio |

---

## 2. Backlog priorizado consolidado

Convenção de esforço (T-shirt): **PP** &lt; 1 dia · **P** 1-2 dias ·
**M** 3-5 dias · **G** 1-2 semanas · **GG** &gt; 2 semanas / requer novo
primitivo de Design System antes de começar.

### Crítico

| # | Item | Área | Esforço | Impacto esperado | Dependências |
|---|---|---|---|---|---|
| C1 | Substituir os 4 pontos de confirmação de exclusão fora do padrão (`LeadsPage`, `DocumentCenterAnexosPage` com `window.confirm`; `CompetenciasPage`, `DocumentCenterToolbar` com `AlertDialog` cru) por `BaseConfirmDialog` | Comercial, Documentos, Financeiro | **P** | Alto — remove a inconsistência mais visível de "ação destrutiva" do sistema; componente-alvo já existe e é maduro (20 consumidores) | Nenhuma — pode começar imediatamente |
| C2 | Adicionar confirmação (`BaseConfirmDialog`) antes de excluir Centro de Custo/Competência/Contrato em `ConfigFinanceiraPage.jsx` | Financeiro | **PP** | Crítico — hoje é risco real de perda de dado irreversível sem aviso | Nenhuma |
| C3 | Padronizar indicação de campo obrigatório em todo o app (escolher UMA convenção — recomenda-se a prop `required` do `Field`, já a mais adotada, 16 arquivos) e corrigir os 2 arquivos com mistura interna | Cross-cutting | **M** | Alto — elimina ambiguidade visual sobre "o que é obrigatório" em ~35 arquivos | Nenhuma técnica; requer decisão do PO sobre qual convenção vira padrão oficial (mesmo risco já registrado no Master Tracker) |
| C4 | Adotar a prop `error` do `Field`/`ModalField` como padrão de validação inline nos formulários mais usados (Comercial, Financeiro, Pacientes, Profissionais) — reduzir dependência exclusiva de `toast.error` | Cross-cutting | **G** | Alto — melhora diretamente a taxa de erro de preenchimento e a clareza de "o que corrigir"; hoje o padrão existe mas é quase não utilizado (1 de ~410 usos) | Nenhuma técnica nova — o mecanismo já existe no DS, é adoção pura |
| C5 | Corrigir `PagamentosPage.jsx`: migrar para `Table`+`useDataTableController`+`TablePagination`+`CurrencyInput`, alinhando com `RecebimentosPage.jsx` (seu par direto, já correto) | Financeiro | **M** | Alto — maior outlier estrutural do sistema hoje | Nenhuma — todos os componentes-alvo já existem e são usados pelo par `RecebimentosPage.jsx` |
| C6 | Eliminar cores hex hardcoded reincidentes (`text-[#5F8D7A]` e variantes) — substituir pelos tokens semânticos já usados nos mesmos arquivos (`text-positive`, etc.) | Financeiro, Escalas, Documentos (RelatorioPreview) | **P** | Alto — mesma cor, 8+ arquivos, correção mecânica de baixo risco | Nenhuma |
| C7 | Desenhar e implementar a "Família Table" do Design System (primitivo de tabela com sort/paginação/skeleton/ação-de-linha padronizados) | Cross-cutting (todos os domínios) | **GG** | Crítico — resolve de uma vez 2 linhagens de markup, 4 padrões de paginação, 3 de ação de linha, 3 de skeleton; é o item de maior alavancagem de todo o backlog | Requer fase própria de design do DS (já registrada como "Fase 6" pendente no roadmap da Component Library); todos os outros itens de tabela (C5, achados 1.8) ficam mais baratos DEPOIS deste item |
| C8 | Tornar a Sidebar responsiva (colapso/gaveta em telas estreitas), reaproveitando `Sheet`/`Drawer` já existentes no projeto | Header/Sidebar/Navegação | **G** | Crítico — afeta 100% das páginas em qualquer viewport não-desktop | Nenhuma técnica bloqueante — os primitivos já existem; requer decisão de UX sobre o breakpoint/comportamento de colapso |
| C9 | Consolidar as 3 linhagens de tabela crua fora do wrapper legado (`BibliotecaComponentesPage.jsx`, e as tabelas de `ConfiguracoesPage.jsx`/`PendenciasPage.jsx`) para ao menos o wrapper `@/components/ui/table.jsx` comum, como passo intermediário até C7 | Documentos, Administração | **M** | Alto — reduz de 3 para 2 linhagens enquanto a Família Table (C7) não é desenhada | Idealmente depois de C7 estar desenhada, para não retrabalhar duas vezes |
| C10 | Reimplementar a paginação bespoke de `EscalaPage.jsx` (~55 linhas manuais) usando `TablePagination` compartilhado | Escalas | **P** | Alto — remove a maior duplicação isolada de lógica de paginação do sistema | Nenhuma |

### Alto

| # | Item | Área | Esforço | Impacto esperado | Dependências |
|---|---|---|---|---|---|
| A1 | Substituir as 6 reimplementações manuais de aba/segmentado pelo componente `Tabs` já usado corretamente em `PacienteFormModal` | Cross-cutting | **M** | Melhora consistência de interação e acessibilidade de teclado em 6 telas de uso frequente | Nenhuma |
| A2 | Substituir `<input type="checkbox">` nativo por `Checkbox` do DS nos 5 pontos identificados (`CuidadoraFormModal`, `MotorEscalasAdmin`) | Profissionais, Escalas/Administração | **PP** | Alto visualmente, baixo risco de regressão | Nenhuma |
| A3 | Substituir os ~6 "cartões de estatística" hand-rolled por `Card`, seguindo o padrão já correto de `PacientesPage`/`CuidadorasPage` | Escalas | **P** | Consistência visual do primitivo mais repetido do app | Nenhuma |
| A4 | Adotar `Button loading`/`loadingLabel` nos ~50 arquivos que hoje reimplementam spinner manual | Cross-cutting | **G** | Alto no agregado (qualquer ajuste futuro de spinner passa a valer para todos de uma vez); baixo risco por ser mecânico | Nenhuma — recomenda-se automatizar parte da migração com busca/substituição assistida |
| A5 | Uniformizar skeleton de carregamento nas 5 páginas que hoje usam só spinner central | Documentos, Login | **P** | Percepção de qualidade em telas de entrada de dados | Nenhuma |
| A6 | Corrigir `PagamentoFormModal.jsx` para usar `Field`/`Textarea` do DS, alinhando com seu par `DespesaFormModal.jsx` | Financeiro | **PP** | Fecha a última divergência de modal simples do domínio | Nenhuma |
| A7 | Adotar `IndicadoresModulo` (já existente) nos 3 pontos de Financeiro que hoje reimplementam cartão de KPI (`FluxoCaixaPage`, `ConferenciaCompetenciaPage`, `PagamentosPage`) | Financeiro | **M** | Unifica 4 implementações em 1 | Depende de C5 (Pagamentos) estar corrigido primeiro, para não retrabalhar a mesma área duas vezes |
| A8 | Agrupar/menu-overflow para os footers de 5-6 botões em `PropostaViewModal`/`ContratoViewModal`, seguindo o padrão de `CompetenciasPage` (menu "⋮") | Comercial | **P** | Reduz carga cognitiva na tela mais usada do funil comercial | Nenhuma |
| A9 | Unificar espaçamento de shell de página (`ConferenciaCompetenciaPage`, `ConfigFinanceiraPage`) para o mesmo ritmo do `PageLayout` oficial | Financeiro | **P** | Consistência de "respiro" visual entre páginas irmãs | Nenhuma |
| A10 | Corrigir tamanho/padrão de modal outlier (`PagamentoFormModal` size, `MeuPerfilModal` migrar para `BaseModal`) | Financeiro, Perfil | **P** | Consistência de largura de modal por tipo de conteúdo | Nenhuma |
| A11 | Adotar `ModalSection`/grid responsivo (`grid-cols-1 sm:grid-cols-2`) nos formulários que hoje usam `grid-cols-2` fixo | Cross-cutting | **M** | Risco real de quebra em mobile hoje — prioridade funcional, não só estética | Nenhuma |
| A12 | Corrigir `DiaPacientesModal.jsx`: usar `variant="primary"` sem override de cor `bg-accent` | Escalas | **PP** | Pequeno, mas remove o único botão do app fora do token de ação primária | Nenhuma |
| A13 | Simplificar/reescrever cópia de `DocumentStudioPage.jsx` removendo jargão técnico interno ("SDP.generate", "DDS", "Template Registry") | Documentos | **P** | Reduz confusão para usuários não-técnicos desta tela | Requer validação de copy com o PO/UX writer |
| A14 | Resolver definitivamente o hack de posicionamento sticky de `DocumentCenterPage.jsx` (4 tentativas documentadas) com uma solução de CSS/layout limpa | Documentos | **M** | Elimina uma fonte recorrente de retrabalho já documentada no próprio código | Nenhuma |
| A15 | Corrigir `SystemHealthPage.jsx` para usar a prop `tone` do `Badge` em vez de `style` inline para cor de severidade | Administração | **P** | Reconecta a tela ao sistema de tokens, o próprio código já sinaliza a dívida | Pode exigir que `Badge`/`tone` suporte as severidades específicas desta tela — validar antes |
| A16 | Redesenhar `UserPopover.jsx` sobre um primitivo de dropdown do DS (ou formalizar `DropdownMenu`/`Popover` como parte oficial do DS, já que não há substituto hoje) | Header/Navegação | **G** | Alto — é o menu de usuário, visível em toda página | Depende de decisão de produto/DS: criar `Dropdown`/`Popover` no DS, ou formalizar os componentes Radix atuais como "oficiais" |
| A17 | Adicionar checagem de `prefers-reduced-motion` e um controle de pausa acessível ao `SmartHeaderTicker` | Header/Smart Header | **P** | Alto — barreira de acessibilidade ativa por padrão, em toda página, hoje | Nenhuma |
| A18 | Corrigir o preview do Theme Editor para refletir o Header real (remover ícone/texto fictícios, ou reaproveitar o componente real em vez de duplicar lógica) | Administração (Theme Editor) | **M** | Decisões de marca deixam de ser tomadas com informação visual incorreta | Nenhuma |
| A19 | Adicionar validação básica de contraste (aviso, não bloqueio) quando um admin customiza cor de texto/fundo do Header/Sidebar/Smart Header | Header/Sidebar/Smart Header | **M** | Preventivo — evita tenants configurarem chrome ilegível | Nenhuma técnica; beneficia-se de A18 estar resolvido primeiro (preview correto ajuda a visualizar o problema) |
| A20 | Eliminar cores hex hardcoded fora da ferramenta de tema (`FinancialCharts`, `SystemHealthPage`, `HelpPanel`, `PendenciasPage`, `HistoricoPage`, `FinanceiroTab`, `RelatorioPreview`) | Cross-cutting | **M** | Reduz de 44 para um número pequeno as ocorrências de cor fora do sistema de tokens | Sobrepõe parcialmente com C6 — executar junto |
| A21 | Resolver a duplicação quase-idêntica `ConfiguracoesPage`(Usuários) vs. `UsuariosPage.jsx` — escolher uma fonte única | Administração | **P** | Remove um risco de manutenção já materializado (as duas já divergem) | Depende de decisão de produto já registrada como pendência (`DS_MIGRATION_MASTER_TRACKER.md` §5): manter, aposentar ou consolidar `UsuariosPage.jsx`/`BackupPage.jsx` |

### Médio

| # | Item | Área | Esforço | Dependências |
|---|---|---|---|---|
| M1 | Substituir `<select>` nativo por `Select` do DS em `PacienteFormModal` (5 pontos) | Pacientes | **PP** | Nenhuma |
| M2 | Padronizar cores de turno hardcoded (Pacientes) via `Tag`/`mapaDeCategorias` | Pacientes | **P** | Nenhuma |
| M3 | Unificar os 2-3 "recipes" de cabeçalho de seção fake (`text-xs uppercase tracking-wide/-wider`) num único padrão, idealmente `ModalSection`/`Card.Header` | Cross-cutting | **P** | Sobrepõe com A11 |
| M4 | Trocar tabs sem `role`/navegação por teclado (`ConfigFinanceiraPage`) pelo componente `Tabs` semântico | Financeiro | **PP** | Nenhuma |
| M5 | Substituir emoji-como-ícone por Lucide equivalente nos ~8 pontos identificados | Cross-cutting | **PP** | Nenhuma |
| M6 | Paginar `ProfissionalView.jsx` com `TablePagination` | Profissionais | **PP** | Nenhuma |
| M7 | Trocar `<input>` de hex cru por um color-picker real no campo "Cor" de `MotorEscalasAdmin.jsx` | Escalas/Administração | **P** | Nenhuma |
| M8 | Tokenizar a paleta de cor-por-paciente do calendário (`CalendarioMensal`) | Escalas | **P** | Idealmente após decisão de produto sobre Badge cor arbitrária (gap já cadastrado, item 3) |
| M9 | Reduzir densidade de KPIs/chrome no topo de `EscalaPage.jsx` (10 tiles + 4 toggles + 6 botões + grid de filtro) | Escalas | **M** | Requer decisão de UX sobre o que é essencial vs. secundário |
| M10 | Unificar os 2 sistemas paralelos de personalização do Smart Header (modal do usuário vs. Theme Editor) | Header/Smart Header | **M** | Requer decisão de produto: qual camada prevalece |
| M11 | Padronizar escala de tamanho de ícone no Header/Sidebar (hoje 14-19px sem sistema) | Header/Sidebar | **P** | Nenhuma |
| M12 | Unificar mecanismo de hover da Sidebar (CSS vs. JS inline) entre temas claro/escuro | Sidebar | **P** | Nenhuma |
| M13 | Adicionar indicação textual de página atual no breadcrumb (hoje fixo em "Hoje") | Header/Navegação | **M** | Requer decisão de UX (mostrar nome de módulo? de rota?) |
| M14 | Avaliar busca/command palette (Ctrl+K) para os ~29 itens de menu | Navegação | **G** | Nenhuma técnica — é uma feature nova, não uma correção |
| M15 | Adicionar `aria-current="page"` aos itens de menu ativos da Sidebar | Sidebar | **PP** | Nenhuma |
| M16 | Unificar `border-radius` do "container de tabela" (hoje `md`/`lg`/`xl` competindo) | Cross-cutting | **P** | Idealmente decidido junto com C7 (Família Table) |
| M17 | Unificar variantes de `shadow-*` para cards de propósito equivalente | Cross-cutting | **P** | Idealmente decidido junto com C7 |
| M18 | Decidir/documentar regra de quando um modal leva `description` (hoje ~50/50 sem critério) | Cross-cutting | **PP** | Nenhuma |

### Baixo

| # | Item | Área | Esforço |
|---|---|---|---|
| B1 | Remover código depreciado ainda em uso (`getMenuOrder`/`saveMenuOrder`/`resetMenuOrder`) | Navegação | **P** |
| B2 | Substituir imagem de herói hotlinked da Home por asset local | Home | **PP** |
| B3 | Adicionar "Salutis Care OS" ao corpo da Home (hoje só no `<title>`) | Home | **PP** |
| B4 | Revisar "números mágicos" de espaçamento da Sidebar (`calc(15rem - 0.4mm)`, fórmula de altura de grupo) | Sidebar | **P** |
| B5 | Tornar configurável (ou ao menos revisar) o tamanho hardcoded de 11px do rodapé "Salutis Care OS" | Sidebar | **PP** |
| B6 | De-enfatizar visualmente o `codigo` técnico exposto em linhas de catálogo (`MotorEscalasAdmin`) | Escalas/Administração | **PP** |
| B7 | Adicionar affordance visual para colunas escondidas por breakpoint em `DocumentCenterList.jsx` | Documentos | **P** |
| B8 | Adicionar empty-state (ícone) às 6 tabelas de Comercial/Financeiro que hoje só mostram texto | Comercial/Financeiro | **P** |
| B9 | Adicionar empty-state à view mensal do calendário de Escalas (hoje só à semanal) | Escalas | **PP** |
| B10 | Uniformizar rótulo de botão de submit (genérico "Salvar" vs. específico por entidade) | Cross-cutting | **PP** |

---

## 3. Proposta de ordem de execução

A ordem abaixo prioriza (a) risco funcional real antes de estética, (b)
correções mecânicas de baixo risco antes de itens que dependem de um
primitivo novo do DS, e (c) itens de maior alcance (cross-cutting, chrome
global) antes de itens isolados de uma única tela — para não retrabalhar
o mesmo ponto duas vezes.

**Onda 1 — Risco funcional e correções mecânicas isoladas (sem
dependências, podem começar imediatamente):** C1, C2, C6, C10, A2, A3,
A6, A12, A17, M1, M4, M5, M6, M15, B1-B10. Nenhum destes depende de um
primitivo novo do DS; a maioria é `find-and-replace` assistido de baixo
risco. Estimativa agregada: a maior parte é PP/P — dá para tratar como um
único ciclo de hardening curto.

**Onda 2 — Padronização de convenções cross-cutting (decisão do PO
necessária antes de codar):** C3 (convenção de campo obrigatório), C4
(adoção de `Field.error`), A4 (loading state), A11 (grid responsivo),
A20 (hex fora do tema), M16-M18 (border-radius/shadow/description). Estes
exigem uma decisão explícita de "qual é o padrão oficial daqui pra
frente" antes de tocar código — recomenda-se resolver isso num único
documento de convenção (nos moldes do já existente `ADR_DS_011`), depois
aplicar em lote.

**Onda 3 — Correções estruturais isoladas de maior porte:** C5
(`PagamentosPage`), A7 (depende de C5), A8, A9, A10, A13, A14, A15, A18,
A19, A21 (depende de decisão de produto já pendente sobre
`UsuariosPage`/`BackupPage`), M2, M3, M7-M14. Cada um é local a um
domínio, não bloqueia nem é bloqueado pelos demais desta onda.

**Onda 4 — Fundação de Design System (maior esforço, maior
alavancagem):** C7 (Família Table) e C8 (Sidebar responsiva) são os dois
itens que, uma vez resolvidos, tornam mais baratos vários outros itens já
executados nas ondas anteriores (C9, M16, M17 ficam naturalmente
herdados de C7; A16 pode nascer junto com a decisão de formalizar
overlays legados como parte do DS). Recomenda-se tratar cada um como uma
fase própria, com o mesmo rigor de autorização por etapa usado no
programa de migração DS recém-encerrado (Inventário → Pré-Hardening →
Implementação → Homologação).

**Observação sobre C9:** listado na Onda 1 tecnicamente, mas
recomenda-se **adiar para depois de C7** ser desenhada — corrigir para o
wrapper legado (`@/components/ui/table.jsx`) e depois corrigir de novo
para a Família Table nova seria retrabalho evitável.

---

## 4. Impacto esperado (síntese executiva)

- **Confiança/percepção de qualidade:** os achados Críticos de
 confirmação de exclusão (C1, C2) e o outlier estrutural de
 `PagamentosPage` (C5) são os que mais "quebram a ilusão" de um produto
 com DS unificado — são pontos onde a queda de qualidade visual/
 comportamental é percebida sem o usuário conseguir articular por quê.
- **Risco operacional real:** C2 (exclusão sem confirmação em
 `ConfigFinanceiraPage`) é o único achado com risco concreto de perda de
 dado — candidato a tratamento imediato, independente da ordem de ondas
 acima.
- **Acessibilidade:** C8 (Sidebar não-responsiva) e A17 (ticker sem
 `prefers-reduced-motion`) são os dois achados com maior impacto de
 acessibilidade — ambos ativos em 100% das páginas, hoje.
- **Carga cognitiva / eficiência de uso diário:** C3/C4 (obrigatoriedade e
 erro de campo) e A8/A7 (fragmentação de ações e KPIs) são os que mais
 afetam a velocidade de uso repetido do sistema.
- **Alavancagem de longo prazo:** C7 (Família Table) é o item isolado de
 maior alavancagem de todo o backlog — resolve, de uma vez, a causa raiz
 de pelo menos 6 achados Críticos/Altos distintos (C9, C10, e a maior
 parte dos achados de §1.8).

---

## 5. O que esta rodada NÃO fez

Por instrução explícita do Product Owner: nenhum arquivo de código, CSS
ou componente foi criado, editado ou alterado. Nenhuma melhoria foi
implementada. Este documento é o único artefato produzido nesta rodada.

---

Parando aqui, aguardando homologação do Product Owner para iniciar a
execução da Fase 1 (UI Polish).
