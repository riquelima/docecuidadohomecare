# Auditoria E2E Pós-Migração — Salutis Care OS

**Versão avaliada:** Commit base `d39e7b4` (PWA / App Web + Site Institucional + Supabase Cloud)  
**Data da auditoria:** 28/11/2026  
**Escopo:** Fluxos públicos (`/` e `/login`), 32 rotas autenticadas Desktop (`1440×900`), 5 redirecionamentos legados, rota 404, 9 rotas prioritárias Mobile (`390×844` com emulação iPhone/touch), fluxos interativos, Edge Functions, Storage, PostgreSQL (`94` tabelas OpenAPI, triggers `0004` e políticas RLS `0003`) e deploy em produção (`https://www.salutiscareos.com.br/`).

> **Escopo de atuação:** Auditoria puramente analítica e não destrutiva. Nenhum código de produto ou dado de produção foi alterado durante os testes. Todos os achados abaixo foram comprovados via execução ao vivo no Playwright + Chromium, inspeção visual de capturas de tela, leitura direta do código-fonte e consultas ao catálogo OpenAPI do Supabase (`nuyjnsxqddwknhjbhtcp.supabase.co`).

---

## 1. Resumo Executivo e Veredito da Migração

**Veredito geral:** **MIGRADO COM RESSALVAS CRÍTICAS (Aprovado em Interface/Navegação; Reprovado para Go-Live Completo até correção dos itens P0/P1)**

A estrutura principal do sistema foi migrada do PocketBase para o ecossistema Supabase (Auth, PostgREST via `supabasePbAdapter`, Storage, Realtime em 15 tabelas e Edge Functions) e Vercel (Homepage estática em `/` e SPA React em `/app.html`).

* **O que funciona bem:** Toda a navegação web e mobile renderiza sem crashes de JavaScript (`0` `pageerror` em 32 rotas desktop e 9 rotas mobile), sem quebra horizontal (`0px` de scroll horizontal na maioria absoluta das telas), com Homepage institucional estática funcional, proteção de rotas privadas (`/dashboard` redireciona anônimos para `/login`), Document Studio com 57 modelos publicados, Academia com 9 trilhas / 32 cursos / 102 aulas e Motor de Escalas populado.
* **Onde estão os problemas reais da migração:** Restaram **incompatibilidades de schema entre colunas renomeadas ou ausentes no PostgreSQL**, **divergências graves entre as regras de perfil da UI (`permissions.js`) e o RLS do banco (`0003_rls_policies.sql`)**, **2 bugs em triggers PostgreSQL (`0004_triggers_and_functions.sql`)**, **campos perdidos na criação de usuários via Edge Function (`admin-users`)** e **1 defeito responsivo crítico no card de Perfis em `/configuracoes` no mobile**.
* **Estado atual da base de produção:** Das **94 tabelas** existentes no Supabase, **28 estão populadas** (catálogos operacionais, modelos documentais, configurações e 1 Lead em Estudo Comercial com 4 visitas técnicas) e **66 estão vazias** (`propostas`, `contratos`, `pacientes`, `cuidadoras`, `atendimentos`, `competencias`, `recebimentos_clientes`, `pagamentos_cuidadoras`). Isso faz com que os erros em fluxos de conversão comercial, encerramento de contratos e acertos financeiros ainda não tenham aparecido no uso diário, mas **irão falhar em produção assim que houver massa de dados operando**, conforme provado nos testes e na auditoria estática de código e SQL.

### Painel Scorecard da Auditoria

| Pilar Avaliado | Cobertura Testada | Status | Principais Achados |
| :--- | :--- | :--- | :--- |
| **Site Público & Vercel Prod** | `/` (Desktop + Mobile), `/login`, `/app.html`, headers HTTP/2 | **Aprovado** | `HTTP 200` em `/` (54.633 bytes) e `/login` (`app.html`, 1.532 bytes); 13/13 imagens OK; `0px` overflow. |
| **Rotas Web Desktop (SPA)** | 32 rotas + 5 redirects + 404 (`1440×900`) | **Aprovado com alertas** | 0 crashes JS; porém **3 reqs HTTP 400 por tela** (`100` totais) por consulta inválida em `propostas.numero`. |
| **Adaptação Mobile (`390×844`)** | 9 rotas prioritárias + Drawer + BottomNav | **Ressalva P1** | 8/9 telas ótimas; `/configuracoes` espreme card de Perfis (`204px`) e corta botão `+ Novo Usuário`. |
| **Paridade de Schema (SQL ↔ App)** | 94 tabelas OpenAPI × serviços × `workflowExecutor` × triggers | **Crítico (P0)** | 6 pontos com colunas inexistentes (`propostas.numero`, `contratos.data_fim`, `recebimentos.valor_faturado`, etc.). |
| **Segurança RBAC ↔ RLS** | 8 perfis (`permissions.js`) × `0003_rls_policies.sql` × Storage | **Crítico (P0/P1)** | `comercial` bloqueado em `contratos`; `financeiro` bloqueado em `config_faturamento`; `historico_recebimentos` aberto a qualquer perfil logado. |
| **Edge Functions & Auth** | `captcha-validate` e `admin-users` (`OPTIONS` + código) | **Ressalva P1** | Ambas ativas (`HTTP 200`); `admin-users` descarta `cpf`, `cargo` e `celular` na criação de usuários. |
| **Saúde do Sistema (`/saude-sistema`)** | Execução ao vivo + verificação de rede | **Quebrado (P0)** | Exibe `"Sistema íntegro"` falsamente enquanto `safeFetch()` engole **7 erros HTTP 400** no PostgreSQL. |

---

## 2. Arquitetura Migrada e Fluxogramas

### 2.1 Arquitetura Técnica Pós-Migração

```mermaid
flowchart LR
    subgraph Cliente["Navegador Desktop / Mobile PWA"]
        HP["Homepage Estática (home.html -> index.html)"]
        SPA["React SPA (app.html + 44 Engines + 60 Services)"]
        AD["supabasePbAdapter.js + supabaseFilterParser.js"]
        SPA --> AD
    end

    subgraph Edge["Vercel Edge CDN (salutiscareos.com.br)"]
        VR["vercel.json Rewrites"]
        HP -. "GET /" .- VR
        SPA -. "GET /login, /dashboard, ..." .- VR
    end

    subgraph Supa["Supabase Cloud (nuyjnsxqddwknhjbhtcp)"]
        AUTH["Supabase Auth (JWT + auth.uid)"]
        EF1["Edge Fn: captcha-validate (Turnstile)"]
        EF2["Edge Fn: admin-users (CRUD Auth+users)"]
        REST["PostgREST API (94 Tabelas + 0003 RLS)"]
        PG["PostgreSQL Triggers + pg_cron (0004)"]
        RT["Realtime (15 Tabelas)"]
        ST["Storage (salutis-public / salutis-private)"]
    end

    AD -->|"REST / Auth / RT / Storage"| Supa
    SPA -->|"supabase.functions.invoke"| EF1
    SPA -->|"supabase.functions.invoke"| EF2
    REST --> PG
    EF2 --> AUTH
    EF2 --> PG
```

### 2.2 Cadeia Canônica de Negócio (Lead ao Faturamento)

Baseada na especificação oficial do projeto (`Salutis_Visão Geral.pdf`) e nos fluxos auditados no código (`workflowExecutor.js`, `LeadViewModal.jsx`, `VisitasTecnicas`, `EscalaPage.jsx`):

```mermaid
flowchart TD
    L["1. Lead (CRM Kanban/Lista)"] -->|"CONVERSAO_LEAD_EC"| EC["2. Estudo Comercial (EC)"]
    EC -->|"Assistente Guiado"| VT["3. Visita Técnica e Avaliação"]
    VT -->|"Resumo Executivo"| P["4. Proposta Comercial (Multi-cenários)"]
    P -->|"Status: Aprovada -> Convertida"| C["5. Contrato + Paciente"]
    C -->|"ATIVACAO_CONTRATO"| FIN_CFG["Config. Faturamento + Centro de Custo"]
    C -->|"Plano Terapêutico"| PAD["6. PAD (Plano Assistencial versionado)"]
    PAD --> EP["7. Escala Padrão Recorrente"]
    EP -->|"Geração de Escala"| AT["8. Atendimentos / Plantões (Diurno/Noturno)"]
    AT -->|"Fechamento Mensal"| COMP["9. Competência + Snapshots Imutáveis"]
    COMP --> REC["10A. Recebimentos de Clientes"]
    COMP --> PAG["10B. Pagamentos de Profissionais"]

    %% Pontos com defeitos de migração identificados
    P -. "FALHA P0: trigger fn_bloqueio_proposta_duplicada (p.numero) + Check Propostas" .-> BUG_P["Bloqueio / Falso Positivo"]
    C -. "FALHA P0: RLS bloqueia comercial/coordenacao; triggers escrevem data_fim/executado_por" .-> BUG_C["Erro 403 / 400"]
    REC -. "FALHA P0: trigger fn_alerta_recebimento_vencido e cancelamento leem valor_faturado" .-> BUG_R["Erro 400 / Alerta nulo"]
```

### 2.3 Distribuição dos Defeitos Encontrados

```mermaid
flowchart LR
    A["13 Achados Totais na Auditoria"] --> P0["P0 Críticos: 4"]
    A --> P1["P1 Altos: 3"]
    A --> P2["P2 Médios: 4"]
    A --> P3["P3 Baixos / Informativos: 2"]

    P0 --> P0A["systemHealthService: propostas.numero (100x HTTP 400)"]
    P0 --> P0B["SQL Trigger fn_bloqueio_proposta_duplicada (p.numero)"]
    P0 --> P0C["RBAC vs RLS: contratos & config_faturamento"]
    P0 --> P0D["Schema Drift: workflowExecutor, financialEngine, fontes.js, trigger vencido"]

    P1 --> P1A["RLS permissiva (historico_recebimentos/Storage) + agentes_tecnicos bloqueado"]
    P1 --> P1B["Edge Function admin-users omite cpf, cargo e celular"]
    P1 --> P1C["Mobile /configuracoes: card Perfis (204px) e + Novo Usuário cortado"]
```

---

## 3. Evidências Visuais e Cobertura por Domínio

### 3.1 Portal Público e Autenticação (`/`, `/login`, Guard)

* **Homepage Desktop e Mobile:** O site institucional em `/` renderiza imediatamente via HTML estático (`54.633` bytes em produção na Vercel), exibe as **13 imagens** reais do sistema sem erros de carregamento, carrega todas as seções (incluindo o explorador interativo de **9 módulos** após rolagem para `opacity: 1`) e navega corretamente pelo botão `Entrar` (desktop) ou menu hambúrguer mobile (`Entrar no sistema`) até `/login`.
* **Autenticação e Proteção:** Acessar `/dashboard` sem sessão redireciona instantaneamente para `/login`. A tela de login desktop (split-screen) e mobile (`390×844`) exibem formulário de e-mail/senha sem overflow horizontal (`0px`) e com integração Turnstile configurada em produção.

| Homepage Desktop Hero | Explorador de Módulos (Scroll + Aba) | Homepage Menu Mobile (`390×844`) | Login Desktop | Login Mobile (`390×844`) |
| :---: | :---: | :---: | :---: | :---: |
| ![Homepage Hero Desktop](./evidencias/home_hero_desktop.png) | ![Homepage Módulos](./evidencias/home_modulos_desktop.png) | ![Homepage Mobile Menu](./evidencias/03_homepage_mobile.png) | ![Login Desktop](./evidencias/02_login_desktop.png) | ![Login Mobile](./evidencias/04_login_mobile.png) |

---

### 3.2 Gerencial, Comercial e Assistência (Desktop + Fluxos Guiados)

* **Gerencial (`/dashboard`, `/relatorios`, `/historico`, `/alertas`):** Todos carregam normalmente. O Dashboard Executivo organiza visão por área (Comercial, Contratos, Financeiro, Assistencial) e exibe KPIs zerados condizentes com a base atual (`0 contratos ativos`).
* **Jornada Comercial (`/leads` → `VisitaTecnicaWizard` → `/propostas` → `/contratos`):**
  * `/leads` exibe o único registro vivo (`Henrique Souza Lima · LD-27112026-001`) na coluna `Estudo Comercial` do Kanban e também na visão em Lista.
  * Ao abrir o modal do Lead, o sistema lê o `estudo_comercial` associado (`EC-27112026-001`, onde `avaliacao_tecnica_concluida = true`), exibe o botão contextual **"Ver Resultado da Avaliação"** e abre o **`VisitaTecnicaWizard`** (`Assistente de Avaliação Comercial`) no modo Resumo Executivo sem erros.
  * Observação de integridade: existem 4 registros em `visitas_tecnicas` vinculados a `lead_id = "211zpavt1vajqky"`, todos com `estudo_comercial_id = null`.
  * `/propostas` e `/contratos` renderizam Kanban (7 colunas e 6 colunas) + filtros + formulários sem erro de renderização, embora **vazios** no banco atual (razão pela qual os defeitos P0 nos workflows e triggers ainda não apareceram em operação diária).

| Dashboard Executivo | Leads (Kanban + 1 Lead Ativo) | Wizard Novo Lead (Etapa 1/4) | Assistente de Avaliação Comercial |
| :---: | :---: | :---: | :---: |
| ![Dashboard Desktop](./evidencias/desk_01_dashboard.png) | ![Leads Kanban](./evidencias/desk_05_leads.png) | ![Wizard Novo Lead](./evidencias/flow_leads_modal.png) | ![Visita Técnica Wizard](./evidencias/flow_visita_tecnica_wizard.png) |

| Propostas (Kanban 7 colunas) | Contratos (Kanban 6 colunas) | Pacientes | Escala (Lista & Filtros) |
| :---: | :---: | :---: | :---: |
| ![Propostas](./evidencias/desk_06_propostas.png) | ![Contratos](./evidencias/desk_07_contratos.png) | ![Pacientes](./evidencias/desk_08_pacientes.png) | ![Escala Lista](./evidencias/desk_12_escala.png) |

* **Assistência (`/pacientes`, `/cuidadoras`, `/plano-assistencial`, `/eventos-assistenciais`, `/escala`):** Todas as visões da Escala (`Mês`, `Lista`, `Cobertura`, `Por Profissional`, `Calendário`) funcionam. Na visão `Cobertura`, há aviso React de `validateDOMNesting` por `<Skeleton />` (`<div>`) dentro de `<p>`.

![Escala Cobertura](./evidencias/flow_escala_cobertura.png)

---

### 3.3 Financeiro, Documentos, Academia e Administração

* **Financeiro (`/recebimentos`, `/pagamentos`, `/adiantamentos`, `/despesas`, `/fluxo-caixa`, `/competencias`, `/conferencia-competencia`, `/financeiro-config`):** Todas as 8 telas carregam com empty states orientativos e filtros funcionais. Como não há competências/contratos ativos, as regras pesadas em `financialEngine` (onde existe o bug `valor_faturado`/`valor_recebido`) não são disparadas apenas ao abrir as telas.
* **Documentos (`/documentos-central`, `/document-studio`, `/biblioteca-componentes`):**
  * `/document-studio` carrega os **57 modelos** publicados (`sdp_templates` tem 58 linhas ao todo, sendo 1 arquivado; `sdp_template_versoes` tem 60 registros) e gera dinamicamente o `FormularioContextoAutomatico`. Ao clicar `Gerar Documento` sem os campos obrigatórios (testado com `"Aditivo Contratual"` e `"Ata de Reunião"`), o pipeline retorna validação estruturada (`ERR_PLACEHOLDER_NAO_RESOLVIDO`) no Alert inline e no Toast.
  * `/documentos-central?gerar=1` abre o Wizard `Gerar Documento` em 3 etapas (`1 Origem`, `2 Detalhes`, `3 Confirmação`).
* **Academia (`/academia`, `/academia/certificados`, `/academia/admin`):** Carrega integralmente a partir do currículo em código (`9 trilhas`, `32 cursos`, `102 aulas`, `659 minutos`) sem depender de massa operacional. Navegação via botões `"Começar agora"` (`/academia/aula/...`) e `"Ver o curso inteiro"` (`/academia/curso/...`) abre as telas de aula e curso com exibição correta de conteúdo textual e fallback `"Vídeo em produção"`.
* **Administração (`/configuracoes`, `/saude-sistema`, `/pendencias`):**
  * `/configuracoes` renderiza todas as **8 abas** no Desktop (`Usuários`, `Sistema`, `Perfis`, `Módulos`, `Auditoria`, `Backup / Restauração`, `Motor de Escalas`, `Personalizar`). O Motor de Escalas exibe os **12 tipos de atendimento** carregados do Supabase. A aba Backup informa **58 coleções** incluídas (ver achado P2 sobre `regras_negocio`).
  * `/saude-sistema` apresenta **falha crítica silenciosa**: mostra o cartão verde `"Sistema íntegro"` mesmo após o navegador registrar **7 falhas HTTP 400** no próprio carregamento da tela.

| Competências | Document Studio (Validação) | Wizard Novo Documento | Academia Início |
| :---: | :---: | :---: | :---: |
| ![Competências](./evidencias/desk_18_competencias.png) | ![Document Studio](./evidencias/flow_document_studio.png) | ![Wizard Doc](./evidencias/flow_doc_wizard.png) | ![Academia](./evidencias/desk_27_academia.png) |

| Academia Aula (1 de 4) | Configurações: Motor de Escalas | Configurações: Backup (`58 coleções`) | Saúde do Sistema (Falso Positivo!) |
| :---: | :---: | :---: | :---: |
| ![Academia Aula](./evidencias/flow_academia_aula.png) | ![Motor de Escalas](./evidencias/flow_config_motor_escalas.png) | ![Backup Tab](./evidencias/flow_config_backup_tab.png) | ![Saúde do Sistema](./evidencias/flow_saude_sistema.png) |

---

### 3.4 Experiência Mobile (`390×844`, iPhone Touch)

* **Pontos fortes:** O layout mobile conta com barra superior compacta, `MobileBottomNav` fixa com 5 acessos diretos (`Início`, `Leads`, `Pacientes`, `Escala`, `Menu`) e `MobileNavDrawer` lateral completo (`Comercial`, `Documentos`, `Assistência`, `Financeiro`, `Gerencial`, `Administração`, `Perfil`, `Config.`, `Sair`). Em 8 das 9 rotas auditadas (`/dashboard`, `/leads`, `/propostas`, `/contratos`, `/pacientes`, `/escala`, `/recebimentos`, `/document-studio`), os KPIs empilham em 1 ou 2 colunas sem quebra de layout.
* **Defeitos encontrados no mobile:**
  1. **`/configuracoes` (P1 — Usabilidade comprometida):** O container flex sem quebra responsiva espreme o bloco **"PERFIS DE ACESSO"** em **`204px` de largura** ao lado do botão `+ Novo Usuário` (que vai até `x=374px` em tela de `390px`), provocando quebra e invasão do texto fora da borda direita do card e escondendo/encavalando o botão `+ Novo Usuário`.
  2. **`/escala` e `/recebimentos` (P3 — Polimento visual):** Em `/escala`, a última pílula `"Por Profissional"` corta rente à borda direita sem indicador de rolagem lateral; em `/recebimentos`, o texto centralizado do empty state da tabela acompanha a largura total da tabela com scroll interno, ficando parcialmente visível no scroll zero.

| Mobile Dashboard + BottomNav | Mobile Nav Drawer Aberto | Escala Mobile (`390×844`) | Configurações Desktop (Ref.) | Configurações Mobile (Bug P1!) |
| :---: | :---: | :---: | :---: | :---: |
| ![Mobile Dashboard](./evidencias/mob_01_dashboard.png) | ![Mobile Drawer](./evidencias/mob_drawer_aberto.png) | ![Mobile Escala](./evidencias/mob_06_escala.png) | ![Configurações Desktop](./evidencias/desk_30_configuracoes.png) | ![Mobile Configurações](./evidencias/mob_configuracoes.png) |

---

## 4. Matriz Completa das Rotas Testadas (E2E)

### 4.1 Rotas Públicas, Redirecionamentos e 404

| Tipo | Origem Testada | Destino / Título | Viewport | Overflow | Erros HTTP / JS | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Pública | `/` (`127.0.0.1:3001`) | `Salutis Care OS — Sistema de gestão para empresas de Home Care` | `1440×900` | `0px` | `0` HTTP / `0` JS | **PASS** |
| Pública | `/` (`127.0.0.1:3001`) | Menu Drawer + Botão `Entrar no sistema` + 13 imagens OK | `390×844` | `0px` | `0` HTTP / `0` JS | **PASS** |
| Pública | `/login` | Formulário E-mail / Senha + Branding Doce Cuidado | `1440×900` & `390×844` | `0px` | `0` HTTP / `0` JS | **PASS** |
| Guard | `/dashboard` (sem sessão) | Redireciona para `/login` | `1440×900` | `0px` | `0` HTTP / `0` JS | **PASS** |
| Redirect | `/cadastro` | `/pacientes` (`App.jsx:214`) | `1440×900` | — | OK | **PASS** |
| Redirect | `/gestao-documentos` | `/documentos-central` (`App.jsx:227`) *(nota: não aponta para `/document-studio`)* | `1440×900` | — | OK | **PASS** |
| Redirect | `/documentos-central/publicacoes` | `/document-studio` | `1440×900` | — | OK | **PASS** |
| Redirect | `/usuarios` | `/configuracoes?aba=usuarios` (`App.jsx:263`) | `1440×900` | — | OK | **PASS** |
| Redirect | `/backup` | `/configuracoes?aba=backup` (`App.jsx:264`) | `1440×900` | — | OK | **PASS** |
| Fallback | `/rota-inexistente-e2e` | `NotFoundPage` (`"Este endereço não existe no sistema"`) (`App.jsx:289`) | `1440×900` | `0px` | `0` JS | **PASS** |

### 4.2 Todas as 32 Rotas Autenticadas Desktop (`1440×900`)

*(Nota: Todas as 32 rotas registraram `0` `page_errors`, `0` imagens quebradas e `0px` de overflow horizontal, porém todas dispararam `3x HTTP 400` em segundo plano devido ao bug global no `useHeaderStatusCounts` → `systemHealthService`, chegando a `7x HTTP 400` em `/saude-sistema`. Adicionalmente, todas emitiram `6` avisos padrão no console referentes às inscrições Realtime duplicadas e inicialização do FinancialEngine.)*

| # | Domínio | Rota | Tempo (ms) | Conteúdo (chars) | Overflow | HTTP 400 | Avisos Console | Resultado |
| :-: | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :--- |
| 1 | Gerencial | `/dashboard` | 4610 | 412 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 2 | Gerencial | `/relatorios` | 2656 | 94 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 3 | Gerencial | `/historico` | 2282 | 294 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 4 | Gerencial | `/alertas` | 2449 | 394 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 5 | Comercial | `/leads` | 2829 | 372 | 0px | 3 | 6 | Renderiza + 1 Lead funcional |
| 6 | Comercial | `/propostas` | 2762 | 381 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 7 | Comercial | `/contratos` | 2951 | 333 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 8 | Assistência | `/pacientes` | 2869 | 288 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 9 | Assistência | `/cuidadoras` | 2738 | 398 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 10 | Assistência | `/plano-assistencial` | 2764 | 309 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 11 | Assistência | `/eventos-assistenciais` | 2330 | 266 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 12 | Assistência | `/escala` | 2577 | 623 | 0px | 3 | 7 | Renderiza (`validateDOMNesting` em Cobertura / `ActionBar` key) |
| 13 | Financeiro | `/recebimentos` | 2992 | 684 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 14 | Financeiro | `/pagamentos` | 2399 | 646 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 15 | Financeiro | `/adiantamentos` | 2672 | 295 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 16 | Financeiro | `/despesas` | 2618 | 212 | 0px | 3 | 7 | Renderiza (com HTTP 400 em header) |
| 17 | Financeiro | `/fluxo-caixa` | 2413 | 383 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 18 | Financeiro | `/competencias` | 2935 | 161 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 19 | Financeiro | `/conferencia-competencia` | 2273 | 100 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 20 | Financeiro | `/financeiro-config` | 2437 | 120 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 21 | Documentos | `/documentos-central` | 2160 | 167 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |
| 22 | Documentos | `/documentos-central?gerar=1` | 2368 | 167 | 0px | 3 | 6 | Abre Wizard de Geração 3 etapas |
| 23 | Documentos | `/document-studio` | 2504 | 3430 | 0px | 3 | 6 | 57 modelos SDP + Form + Validação |
| 24 | Documentos | `/documentos-central?tab=todos` | 2295 | 167 | 0px | 3 | 6 | Renderiza aba Gerados |
| 25 | Documentos | `/documentos-central?tab=anexos` | 2482 | 167 | 0px | 3 | 6 | Renderiza aba Anexos |
| 26 | Documentos | `/biblioteca-componentes` | 2353 | 139 | 0px | 3 | 7 | Renderiza + warning React `key` em `ActionBar` |
| 27 | Academia | `/academia` | 2600 | 3382 | 0px | 3 | 6 | 9 trilhas / 32 cursos / 102 aulas |
| 28 | Academia | `/academia/certificados` | 2310 | 4439 | 0px | 3 | 6 | Checklist por trilha + certificados |
| 29 | Academia | `/academia/admin` | 2346 | 25829 | 0px | 3 | 6 | Gestão editorial do currículo |
| 30 | Administração | `/configuracoes` | 2469 | 1106 | 0px | 3 | 8 | 8 abas OK no desktop (**quebra no mobile**) |
| 31 | Administração | `/saude-sistema` | 2533 | 302 | 0px | **7** | 6 | **FALHA P0: Falso "Sistema íntegro"** |
| 32 | Administração | `/pendencias` | 2411 | 450 | 0px | 3 | 6 | Renderiza (com HTTP 400 em header) |

---

## 5. Registro Detalhado de Bugs e Gaps da Migração (P0 → P3)

### P0 — Bloqueantes / Quebra de Fluxo ou Dados em Produção

#### BUG-MIG-01 · Falso Negativo e Tempestade de HTTP 400 no Monitor de Saúde (`systemHealthService.js`)
* **Evidência:** [systemHealthService.js](../../apps/web/src/services/systemHealthService.js#L82-L207) (linhas `82-85`, `113`, `129`, `140`, `155`, `166`, `181`, `192`, `207`) e [useHeaderStatusCounts.js](../../apps/web/src/hooks/useHeaderStatusCounts.js).
* **Causa raiz:** As 4 verificações de propostas (`checkPropostasAprovadas`, `checkPropostasConvertidasSemPaciente`, `checkPropostasConvertidasSemContrato`, `checkPropostasConvertidasSemPlano`) pedem `fields: 'id,numero,paciente...'` ao Supabase. Porém, na migração, a tabela `public.propostas` usa **`numero_proposta`** (não existe coluna `numero`). O PostgREST devolve **`HTTP 400 (PostgreSQL 42703: column propostas.numero does not exist)`**, e a função `safeFetch()` engole o erro silenciosamente retornando `[]`.
* **Impacto:**
  1. Toda navegação de tela autenticada dispara **3 requisições HTTP 400** no cabeçalho (`runCriticalChecksOnly`), e a página `/saude-sistema` dispara **7 requisições HTTP 400**.
  2. A tela **Saúde do Sistema exibe `"Sistema íntegro — Nenhuma inconsistência encontrada"` mesmo com propostas quebradas/sem contrato no banco**, cegando a equipe operacional (ver `flow_saude_sistema.png`).
* **Correção recomendada:** Trocar `numero` por `numero_proposta` nos `fields` e leituras das 4 funções e fazer `safeFetch()` registrar ou sinalizar falha de consulta na UI em vez de retornar verde falso.

#### BUG-MIG-02 · Trigger SQL de Bloqueio de Proposta Duplicada Quebrada (`0004_triggers_and_functions.sql`)
* **Evidência:** [0004_triggers_and_functions.sql](../../supabase/migrations/0004_triggers_and_functions.sql#L293-L301) (`fn_bloqueio_proposta_duplicada`, linhas `293` e `301`).
* **Causa raiz:** O trigger `BEFORE INSERT OR UPDATE ON public.propostas` executa:
  ```sql
  SELECT p.numero, p.status INTO ativa FROM public.propostas p ...
  ... COALESCE(NULLIF(ativa.numero, ''), 'sem número')
  ```
  Como `propostas.numero` não existe no PostgreSQL (apenas `numero_proposta`), sempre que um Estudo Comercial tiver uma proposta ativa e tentar inserir/atualizar outra proposta sem `workflow_origem_id`, o PostgreSQL **aborta com erro SQL `42703` (`column p.numero does not exist`)** em vez de retornar a mensagem amigável de negócio.
* **Correção recomendada:** Alterar `p.numero` e `ativa.numero` para `p.numero_proposta` / `ativa.numero_proposta` via nova migration SQL.

#### BUG-MIG-03 · Divergência Crítica entre Matriz RBAC (`permissions.js`) e RLS do Supabase (`0003_rls_policies.sql`)
* **Evidência:** [permissions.js](../../apps/web/src/lib/permissions.js#L77-L140), [roles.js](../../apps/web/src/lib/roles.js#L71) e [0003_rls_policies.sql](../../supabase/migrations/0003_rls_policies.sql#L104-L140).
* **Causa raiz:** O frontend libera telas e ações que o RLS do PostgreSQL rejeita (com erro `403` ou retorno vazio):
  1. **`contratos` bloqueia `comercial` e `coordenacao`:** `ROUTE_ROLES['/contratos']` e `permissions.js` dão acesso comercial completo (`FULL`) ao perfil `comercial` e operacional (`FULL` / leitura comercial) a `coordenacao`. No entanto, `pol_contratos_select` só aceita `admin`, `coordenacao`, `financeiro` (+ agente `ICON`) — **o perfil `comercial` não consegue nem listar contratos na tela `/contratos`**, apesar de conseguir abrir a rota e ler `contrato_aditivos` e `contratos_documento`. Além disso, `pol_contratos_insert` e `pol_contratos_update` aceitam **apenas `admin` e `financeiro`**, impedindo que `comercial` (na conversão de proposta aprovada) ou `coordenacao` criem ou editem contratos.
  2. **`config_faturamento`, `config_pagamento` e `centros_custo` bloqueiam `financeiro` e `coordenacao`:** `permissions.js` concede `MODULES.FINANCEIRO: FULL` ao perfil `financeiro`, mas o RLS das 3 tabelas restringe **todas as operações (`SELECT/INSERT/UPDATE/DELETE`) apenas para `admin`**. A tela `/financeiro-config` falha para o próprio setor Financeiro, e o workflow `ATIVACAO_CONTRATO` falha se disparado por quem não é `admin`.
  3. **`estudos_comerciais_simulacoes`:** `INSERT/UPDATE/DELETE` só permite `admin` e `comercial`, excluindo `coordenacao` (que supervisiona o pipeline CRM em `permissions.js:94-107`).
* **Correção recomendada:** Alinhar as políticas RLS da migration `0003` (via nova migration) exatamente com a matriz oficial de `permissions.js`.

#### BUG-MIG-04 · Schema Drift Silencioso em Motores de Workflow, Financeiro, Documentos Premium e Trigger Financeiro
Na época do PocketBase, consultas com campos extras em `fields:` ou payloads com chaves inexistentes eram frequentemente aceitas/ignoradas sem quebrar. No Supabase/PostgREST e em PostgreSQL estrito, geram **`HTTP 400`** ou **falha de trigger**. Foram localizados **6 pontos concretos**:

| Arquivo e Linha | Coleção/Tabela | Campo Errado Usado | Coluna Real no Supabase | Impacto Real |
| :--- | :--- | :--- | :--- | :--- |
| [workflowExecutor.js:2475,2492,2537,3418](../../apps/web/src/lib/workflowEngine/workflowExecutor.js#L2475-L2540) | `contratos` | `data_fim` | `vigencia_fim` (ou criar coluna de encerramento) | `getOne(..., { fields: 'id,status,data_fim' })` e `update(..., { data_fim })` falham com HTTP 400 no encerramento de contratos (Alta, Óbito, Cancelamento). |
| [workflowExecutor.js:4404,4467](../../apps/web/src/lib/workflowEngine/workflowExecutor.js#L4404-L4473) | `contratos` | `executado_por`, `executado_em` | *(não existem na tabela)* | `ativarContratoWF` e `rollbackAtivarContrato` falham com HTTP 400 ao tentar gravar esses campos no `update`. |
| [workflowExecutor.js:2118-2123](../../apps/web/src/lib/workflowEngine/workflowExecutor.js#L2118-L2123) | `reajustes_contratos` | `observacao` | `observacoes` | Criação de reajuste contratual falha com HTTP 400 (`PGRST204`). |
| [financialEngine/index.js:346](../../apps/web/src/lib/financialEngine/index.js#L346) | `recebimentos_clientes` | `valor_faturado`, `valor_recebido` | `valor_receber`, `total_recebido` | `calcularAcertosCancelamento()` retorna HTTP 400 sempre que executado no cancelamento de atendimento/contrato. |
| [0004_triggers_and_functions.sql:998](../../supabase/migrations/0004_triggers_and_functions.sql#L998) | `recebimentos_clientes` (`fn_alerta_recebimento_vencido`) | `NEW.valor_faturado` | `NEW.valor_receber` | Erro capturado silenciosamente por `EXCEPTION WHEN OTHERS RETURN NULL`; alertas automáticos de vencimento nunca são gerados. |
| [fontes.js:51](../../apps/web/src/lib/documentos-premium/viewModel/fontes.js#L51) | `proposta_itens` | `filter: 'proposta = "..."'` | `proposta_id` | Busca de itens na camada documental premium falha com HTTP 400 (`catch` não-fatal deixa proposta sempre sem itens detalhados). |

---

### P1 — Defeitos Graves (Segurança / Funcionalidade / Mobile Crítico)

#### BUG-RLS-01 · Políticas RLS Excessivamente Permissivas e Bloqueio em `agentes_tecnicos`
* **Evidência:** [0003_rls_policies.sql](../../supabase/migrations/0003_rls_policies.sql#L702-L885) e [0005_storage_buckets.sql](../../supabase/migrations/0005_storage_buckets.sql#L1-L40).
* **Detalhes:**
  * `historico_recebimentos` (`L856-864`): Permite `SELECT`, `INSERT`, `UPDATE` e até **`DELETE`** para **qualquer usuário autenticado** (`current_auth_id() IS NOT NULL`), incluindo perfis `visualizacao` (que deveria ser somente leitura!) e `cuidador`.
  * O mesmo padrão permissivo sem checagem de perfil ocorre em `atendimento_faturamento_locks` (`SELECT/INSERT/DELETE`), `paciente_transicao_estado` (`SELECT/INSERT/DELETE`) e `modelos_objetivo_atendimento` (`INSERT/UPDATE`).
  * `storage.objects` (`0005_storage_buckets.sql:23-39`): `INSERT`, `UPDATE` e `DELETE` nos buckets `salutis-public` e `salutis-private` estão liberados para **todos os usuários autenticados**, sem restrição por papel ou caminho.
  * Em sentido oposto, `agentes_tecnicos` possui apenas `pol_agentes_tecnicos_self_select` (`auth_uid = auth.uid()`), impedindo até que o perfil **`admin`** consulte a lista de agentes técnicos pelo frontend.

#### BUG-EDGE-01 · Edge Function `admin-users` Descarta `cpf`, `cargo` e `celular` ao Criar Usuário
* **Evidência:** [ConfiguracoesPage.jsx](../../apps/web/src/pages/ConfiguracoesPage.jsx#L145-L202) e [admin-users/index.ts](../../supabase/functions/admin-users/index.ts#L51-L72).
* **Causa raiz:** O formulário `UserFormModal` em `/configuracoes` **exige como obrigatórios** os campos `name`, `cpf`, `celular`, `cargo`, `email`, `password` e `role`, enviando todos via `usuariosSvc.criar(payload)`. Porém, a Edge Function `admin-users` no bloco `action === "create"` desestrutura apenas `{ email, password, name, role, verified, emailVisibility }` e insere somente esses campos em `public.users`. Embora o código tenha sido verificado diretamente, os campos `cpf`, `cargo` e `celular` passam a ficar vazios na criação inicial (sendo aceitos apenas em `update` se permitidos).

#### BUG-UI-01 · Layout Quebrado na Aba Usuários de `/configuracoes` no Mobile (`390px`)
* **Evidência:** Screenshot [`mob_configuracoes.png`](./evidencias/mob_configuracoes.png) e [ConfiguracoesPage.jsx:275-296](../../apps/web/src/pages/ConfiguracoesPage.jsx#L275-L296).
* **Causa raiz e Telemetria DOM medida:** O container pai `<div className="flex justify-between items-center">` não usa `flex-col sm:flex-row`. No viewport `390×844`:
  * O card **"PERFIS DE ACESSO"** (`flex-1 mr-4`) fica espremido em **`card_width: 204px`** (`card_right: 220px`), fazendo o rótulo e o texto explicativo colidirem e vazarem da borda direita do card.
  * O botão **`+ Novo Usuário`** vai até **`novo_usuario_right: 374px`**, dentro de um container pai com `parent_scrollWidth: 358px` mascarado por `overflow-x-hidden`, dificultando/cortando a visualização do botão de criação de usuário no celular.

---

### P2 — Defeitos Médios (Ruído de Rede, Catálogo e Avisos React)

#### BUG-MIG-05 · Tabela Inexistente `regras_negocio` no Motor BRE e no Catálogo de Backup (`resolver.js` e `moduleRegistry.js`)
* **Evidência:** [resolver.js:27-75](../../apps/web/src/lib/businessRulesEngine/resolver.js#L27-L75) e [moduleRegistry.js:224](../../apps/web/src/lib/moduleRegistry.js#L224).
* **Causa raiz:** Entre as 94 tabelas reais do PostgreSQL no Supabase, `regras_negocio` não existe (existe apenas `regras_escala`). O `resolver.js` tem fallback automático em memória quando a consulta falha, mas dispara `HTTP 404` / erro logado ao inicializar do banco e ao executar `"Baixar Backup (.json)"` (que lista `58` coleções via `MODULE_REGISTRY`, incluindo `regras_negocio`).

#### BUG-UI-02 · Aninhamento HTML Inválido em Escala → Cobertura (`CoberturaView.jsx`)
* **Evidência:** [CoberturaView.jsx:221](../../apps/web/src/components/CoberturaView.jsx#L221) + erro no console do Playwright em `/escala`: `Warning: validateDOMNesting(...): <div> cannot appear as a descendant of <p>`.
* **Causa raiz:** Durante o loading, `<p className="...">{loading ? <Skeleton .../> : ...}</p>` renderiza um `<div>` (`Skeleton`) dentro de `<p>`, que por sua vez está dentro de `<button>`.

#### BUG-UI-03 · Warning React de Prop `key` Ausente em `ActionBar` (`action-bar.jsx`)
* **Evidência:** [action-bar.jsx:58,107-113](../../apps/web/src/components/ui/action-bar.jsx#L58-L113), [BibliotecaComponentesPage.jsx:107](../../apps/web/src/pages/BibliotecaComponentesPage.jsx#L107) e logs do Playwright em `/escala` e `/biblioteca-componentes`.
* **Causa raiz:** A função auxiliar `toArray(slot)` converte um único elemento JSX passado para `tertiary={...}` ou `secondary={...}` num array `[slot]` sem injetar `key`. Como `ActionBar` renderiza dois arrays seguidos (`{toArray(tertiary)}` e `{toArray(secondary)}`), o React dispara aviso de chave ausente em `/biblioteca-componentes` e `/escala`.

#### BUG-RT-01 · 5 Avisos Duplicados do Realtime Foundation por Navegação
* **Evidência:** Logs do Playwright em todas as 32 rotas (`[RealtimeFoundation] | AVISO | subscribe() ignorado — handler já registrado para este tópico`) nas coleções `atendimentos`, `pacientes`, `recebimentos_clientes`, `pagamentos_cuidadoras` e `alertas`.
* **Causa raiz:** Múltiplos providers globais (provavelmente Smart Header + páginas) registram listeners simultâneos no mesmo tópico wildcard (`*`), poluindo o console do navegador com 5 warnings recorrentes por página.

---

### P3 — Polimento Visual e Pontos de Atenção Operacionais

1. **Polimento Mobile em `/escala` e `/recebimentos` (`390×844`):** Em `/escala`, o segmented control de visualizações deixa `"Por Profissional"` cortado na margem direita (`mob_06_escala.png`). Em `/recebimentos`, a legenda do estado vazio da `BaseTable` fica centralizada na largura total da tabela (`min-w`) e aparece cortada antes do scroll horizontal (`mob_07_recebimentos.png`).
2. **Paridade Backup/Reset × Tabelas de Apoio Documental:** `moduleRegistry.js` cobre 57 tabelas existentes no Supabase (mais a inexistente `regras_negocio`). As demais 37 tabelas reais (como `academia_*`, `agent_*`, settings e auditoria) estão fora, na maior parte por decisão deliberada de design, porém recomenda-se avaliar a inclusão de `historico_recebimentos` (já que `recebimentos_clientes` faz parte do backup/reset) e `componentes_documentais` / `componentes_documentais_versoes` (patrimônio da Biblioteca Corporativa).
3. **Agentes ISA (57 módulos) & Massa de Dados Inicial:** Os agentes técnicos existem na tabela `agentes_tecnicos` (`6` registros populados), mas seus orquestradores/workers não rodam dentro deste frontend SPA. Adicionalmente, a base operacional vazia (`pacientes: 0`, `cuidadoras: 0`, `propostas: 0`, `contratos: 0`) impede a validação de ponta a ponta apenas por observação passiva sem antes sanar os erros P0 listados acima e popular um cenário piloto controlado.

---

## 6. Inventário de Paridade PocketBase → Supabase (94 Tabelas)

| Categoria | Quantidade | Estado Atual no Supabase | Observações |
| :--- | :---: | :--- | :--- |
| **Total de tabelas no schema OpenAPI** | **94** | 100% provisionadas | 0 tabelas faltando em relação às referências `pb.collection(...)` em `apps/web/src/` (exceto `regras_negocio` no BRE/Backup). |
| **Tabelas populadas em produção** | **28** | Dados ativos | `sdp_templates (58)`, `sdp_template_versoes (60)`, `templates (57)`, `placeholder_catalog (60)`, `leads_catalogos (39)`, `estados_* (30)`, `tipos_atendimento (12)`, `regras_escala (10)`, `modelos_objetivo_atendimento (9)`, `tipos_escala (8)`, `profile_preferences (8)`, `turnos (7)`, `categorias_documento (7)`, `agentes_tecnicos (6)`, `visitas_tecnicas (4)`, `system_settings (2)`, `users (1)`, `leads (1)`, `estudos_comerciais (1)`, `timeline_events (1)`, `layouts_documento (1)`, `organization_settings (1)`, `company_settings (1)`, `user_preferences (1)`. |
| **Tabelas operacionais vazias** | **66** | `0` registros | Todo o ciclo pós-estudo (`propostas`, `proposta_itens`, `contratos`, `pacientes`, `cuidadoras`, `planos_assistenciais`, `atendimentos`, `competencias`, `recebimentos_clientes`, `pagamentos_cuidadoras`, `despesas`, `alertas`, `pendencias_operacionais`). |
| **Hooks `pb_hooks` (24) vs Postgres/Edge** | **24** | Migrados | 19 convertidos em triggers / `pg_cron` (`0004_triggers_and_functions.sql` — 2 com bug de coluna), 1 em Edge Function (`captcha-validate`), 3 legados Hostinger/PB descontinuados por arquitetura; + Edge Function `admin-users`. |
| **Realtime (`supabase_realtime`)** | **15 tabelas** | Ativo | Publicação habilitada; warnings por assinatura múltipla no frontend. |
| **Storage Buckets** | **2 buckets** | Ativos | `salutis-public` (leitura pública) e `salutis-private` (leitura autenticada); escrita/deleção precisa de restrição por role. |

---

## 7. Plano de Ação Recomendado (Ordem de Correção)

### Sprint Imediata — Correções P0 (Obrigatório antes de operar contratos e faturamento)
1. **Corrigir `systemHealthService.js`:** Substituir `numero` por `numero_proposta` nas 4 queries de propostas e evitar falso positivo quando `safeFetch()` capturar erro HTTP. *(Elimina os 100 erros HTTP 400 observados durante a navegação e restaura o monitoramento real de saúde).*
2. **Nova Migration SQL (Triggers + RLS):**
   * Corrigir `fn_bloqueio_proposta_duplicada` (`propostas.numero_proposta`) e `fn_alerta_recebimento_vencido` (`NEW.valor_receber`).
   * Alinhar políticas RLS de `contratos` (liberar `SELECT/INSERT/UPDATE` para `comercial` e `coordenacao` conforme `permissions.js`), `config_faturamento` / `config_pagamento` / `centros_custo` (liberar para `financeiro` e leitura operacional necessária) e `estudos_comerciais_simulacoes` (incluir `coordenacao`).
3. **Corrigir Schema Drift no Frontend (`workflowExecutor.js`, `financialEngine/index.js`, `fontes.js`):**
   * Trocar `contratos.data_fim` por `vigencia_fim` (ou criar coluna oficial de encerramento `data_encerramento` na migration e apontar o código para ela).
   * Criar colunas `executado_por` / `executado_em` em `contratos` ou remover do `update` em `ativarContratoWF`/`rollbackAtivarContrato`.
   * Trocar `observacao` por `observacoes` em `reajustes_contratos.create`.
   * Trocar `valor_faturado,valor_recebido` por `valor_receber,total_recebido` em `financialEngine/index.js:346`.
   * Trocar `proposta =` por `proposta_id =` em `documentos-premium/viewModel/fontes.js:51`.

### Sprint P1/P2 — Segurança, Edge Function, Mobile e Qualidade
4. **Endurecer RLS & Storage:** Restringir `historico_recebimentos`, `atendimento_faturamento_locks`, `paciente_transicao_estado`, `modelos_objetivo_atendimento` e políticas `DELETE/UPDATE` de `storage.objects` aos papéis autorizados; liberar leitura de `agentes_tecnicos` para `admin`.
5. **Atualizar Edge Function `admin-users`:** Incluir extração e persistência de `cpf`, `cargo` e `celular` na criação (`action === "create"`).
6. **Corrigir Responsividade Mobile em `/configuracoes`:** Alterar `ConfiguracoesPage.jsx:275` para empilhar no mobile (`flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-start`) e remover o aperto de `204px` no card `Perfis de Acesso`.
7. **Limpeza de Infra & Console:** Remover ou criar a tabela `regras_negocio` (`resolver.js` + `moduleRegistry.js`), corrigir `<Skeleton>` dentro de `<p>` em `CoberturaView.jsx:221`, adicionar `key` automático em `action-bar.jsx` (`React.Children.toArray` em vez de `toArray`) e consolidar assinaturas Realtime duplicadas.

### Homologação Final Recomendada
8. Após aplicar os itens **1 a 6**, executar um **Teste E2E Ponta a Ponta com Massa Piloto Controlada** percorrendo o ciclo inteiro em sequência: `Lead → Visita Técnica → Estudo Comercial → Proposta (Multi-cenários) → Aceite e Conversão em Contrato → Ativação (Config. Faturamento + PAD) → Escala Padrão + Geração de Atendimentos → Fechamento de Competência → Recebimento + Pagamento`, com posterior limpeza via `Zerar Sistema` (ou rollback em base de homologação).
