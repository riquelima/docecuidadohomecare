# ARCHITECTURE — Document Platform (SDP)

> 2026-07-14 · **DDS-0.6 — Specification First** · Status: especificação (nenhuma implementação nova além do já registrado no histórico do módulo). Fontes da verdade originais: `00_INDEX.md`, `02_DDS_STABILITY_CONTRACT.md` (SC-*), `DDS0_MATRIZ_DE_IMPACTO.md` (ambos hoje em `anexos/`). Este documento **especifica** a arquitetura já congelada — não cria decisões novas.

---

## 1. Visão geral

A **Salutis Document Platform (SDP)** é a plataforma documental oficial do Salutis Care OS. Ela substitui integralmente o pipeline legado (documentEngine + `layouts_documento` + Theme v2/V3.x + templates HTML TipTap) por uma arquitetura em camadas com responsabilidades exclusivas:

```
Salutis Care OS
└── Salutis Document Platform (SDP)
 ├── DDS (aparência) — Design Tokens · Master Layout · Component Library · Brand Layer
 ├── Document Engine (inteligência) — Document API · Placeholder · Validation · Formatting · Render
 ├── Módulos de plataforma — Template Registry · Export Engine · Print Engine
 └── Document Studio (interface) — mero consumidor da Document API
```

A fonte da verdade de todo template e todo documento é a **árvore semântica** (ADR-011, SC-ARQ-03). HTML, PDF, DOCX e impressão são apenas projeções produzidas por renderers plugáveis.

Especificações detalhadas de cada camada (contrato de estabilidade, Document API, Component Library, Design Tokens, Brand Layer, Render Engine, Template Registry, Placeholder Engine, Export Engine, Print Engine, Smart Layout Engine/Profiles, SDP Publishing) vivem hoje em `anexos/` (ver §9) — permanecem documentos de referência válidos e vigentes, apenas reclassificados como anexos deste documento mestre, não fundidos aqui por tratarem, cada um, de um módulo/assunto próprio e distinto (não duplicado).

## 2. Princípios (vinculantes — herdados do Stability Contract)

1. **Agnosticidade à empresa** (SC-FUND-01..03): nenhum dado institucional em código, token estrutural, componente ou template. Identidade entra só pela Brand Layer.
2. **Specification First** (ADR-006): nenhuma linha de código antes do congelamento pós-DDS-0.7.
3. **Árvore semântica como fonte da verdade** (ADR-011, SC-ARQ-03): renderers só projetam.
4. **Fachada única** (SC-ARQ-02): todo consumo do Engine passa pela Document API.
5. **Engine agnóstico ao renderer** (SC-ARQ-04): trocar/adicionar renderer não altera o Engine.
6. **Zero CSS em templates, zero estilo inline** (SC-DS-01..02): todo estilo vive no Master Layout ou na Component Library; todo valor visual é token (SC-DS-04).
7. **Print First** (ADR-008, SC-PRT-01..07): o documento paginado A4 é o caso de projeto primário.
8. **Contratos executáveis** (CT-01..CT-13, DDS-0.7A): cada regra estrutural terá proteção declarada (automática, híbrida ou de processo) na DDS-1+.
9. **Fail-closed** (SC-ARQ-05, SC-DS-05): ausência de CompanyTheme ou divergência de integridade é erro, nunca fallback silencioso.
10. **Versionamento próprio do DDS** (SC-VER-01..05): MAJOR.MINOR com trava executável.

## 3. Responsabilidades por camada

### 3.1 DDS (aparência)

| Módulo | Responsabilidade | Especificação |
|---|---|---|
| **Design Tokens** | Vocabulário visual único e nomeado (cores, tipografia, espaçamento, página…) | `anexos/06_DESIGN_TOKENS.md` |
| **Master Layout** | Estrutura visual única da página: geometria A4, posições de cabeçalho/rodapé, slots de marca. Não existe seleção de layout por template | `anexos/06_DESIGN_TOKENS.md` §Page/Header/Footer + `anexos/12_PRINT_ENGINE.md` |
| **Component Library** | Aparência e contrato de cada componente semântico, definidos uma única vez | `anexos/05_COMPONENT_LIBRARY.md` |
| **Brand Layer** | Resolver `organization_settings` → CompanyTheme → tokens de identidade + slots de marca | `anexos/07_BRAND_LAYER.md` |

O DDS **nunca faz**: lógica de geração, acesso a dados de negócio, workflow, conhecimento de empresa (valores — apenas slots). Exceção declarada (nota DDS-0.7A, achado AR-26): a **Brand Layer** é o único módulo do DDS que lê banco, e exclusivamente `organization_settings` — dado **institucional**, não de negócio (SC-BRD-02); nenhum outro módulo do DDS acessa dados.

### 3.2 Document Engine (inteligência)

| Módulo | Responsabilidade | Especificação |
|---|---|---|
| **Document API** | Fachada pública única; DocumentBuilder; ciclo de vida de geração; ganchos transversais (SC-ARQ-07) | `anexos/04_DOCUMENT_API.md` |
| **Placeholder Engine** | Resolver → Formatar → Validar → Renderizar placeholders sobre a árvore semântica | `anexos/10_PLACEHOLDER_ENGINE.md` |
| **Validation** | Validação de parâmetros, de árvore e de contexto; catálogo de erros | `anexos/04_DOCUMENT_API.md` §7 |
| **Formatting** | Formatação de valores (datas, moeda, documentos fiscais) por locale, sem estilo visual | `anexos/10_PLACEHOLDER_ENGINE.md` §3 |
| **Render Engine** | Projeção da árvore semântica para os renderers plugáveis | `anexos/08_RENDER_ENGINE.md` |

O Engine **nunca faz**: estilo, aparência, conhecimento de empresa, UI, persistência de HTML como fonte da verdade.

### 3.3 Módulos de plataforma (sob o Engine)

| Módulo | Responsabilidade | Especificação |
|---|---|---|
| **Template Registry** | Registro, versionamento (snapshot-antes-de-update, CT-09), categorização e permissões de templates | `anexos/09_TEMPLATE_REGISTRY.md` |
| **Export Engine** | Exportação de arquivo/entrega: PDF, HTML, DOCX, Email, WhatsApp, API | `anexos/11_EXPORT_ENGINE.md` |
| **Print Engine** | Saída paginada: paginação real, cabeçalho/rodapé em toda página, quebras, widows/orphans | `anexos/12_PRINT_ENGINE.md` |

### 3.4 Document Studio (interface)

Edição, preview e gestão de templates/documentos/componentes. **Mero consumidor** da Document API (SC-ARQ-01): zero acesso direto a collections, zero render próprio, zero estilo próprio, zero caminho próprio de saída (SC-PRT-07). O editor TipTap opera como **consumidor da árvore semântica** (ADR-004): a árvore é convertida para o modelo do editor e de volta; o editor jamais persiste HTML. Visão funcional detalhada em `anexos/DOCUMENT_STUDIO_BPS.md` e encerramento de consolidação de navegação/RBAC em `anexos/DOCUMENT_STUDIO_ENCERRAMENTO_DEFINITIVO.md`.

## 4. Limites entre módulos

1. **DDS ↔ Engine**: o Engine solicita renderização referenciando componentes e tokens **por nome**; não conhece valores visuais. O DDS não conhece dados de negócio nem contexto de geração.
2. **Engine ↔ Studio**: exclusivamente via fachada da Document API. Import (estático ou dinâmico) de módulo interno do Engine é violação (CT-04).
3. **Engine ↔ collections**: apenas a Document API e o Template Registry tocam as collections documentais da SDP (`templates`, `template_versoes`, `componentes_documentais`). `documentos_gerados`/`doc_historico`/`contratos_documento` são registro de negócio **alimentado** pela API, fora da SDP (SC-ARQ-08): escrita exclusivamente pela API; leitura por módulos de negócio permitida (alinhamento DDS-0.7A, achado AR-02).
4. **Brand Layer ↔ tudo**: única ponte entre `organization_settings` e documentos (SC-BRD-02). Nenhum outro módulo lê dados institucionais.
5. **Print ↔ Export**: Print produz saída paginada; Export produz arquivo/entrega. Nenhum outro módulo implementa caminho de saída (SC-PRT-07).
6. **Fronteira externa** (SC-ARQ-08): DMS de anexos, collections de registro de negócio e pipeline de relatórios permanecem fora da SDP. Ver §8 abaixo (proposta de DMS não decidida, movida para `BACKLOG.md`).

## 5. Fluxo arquitetural

```
Dados Estruturados (negócio) organization_settings
 │ │
 ▼ ▼
 Document API ◄── Template Registry Brand Layer → CompanyTheme
 │ (DocumentBuilder / template) │
 ▼ │
 Árvore Semântica │
 │ │
 ▼ │
 Placeholder Engine (Resolver→Formatar→Validar→Renderizar)
 │ │
 ▼ ▼
 Render Engine ──── consome DDS (tokens + Master Layout + componentes + CompanyTheme)
 │
 ├─► HTML ─► TipTap (edição no Studio)
 ├─► Print Engine ─► saída paginada
 └─► Export Engine ─► PDF · DOCX · Email · WhatsApp · API
```

Ganchos transversais preservados em toda geração (SC-ARQ-07): gancho pré `podeGerarDocumento` (slot injetável da Document API), `businessRulesEngine` (workflow), `domainEvents.documentoGerado` (pós).

> **C26 (PD-03):** o SLOT do gancho pré continua existindo na Document API e permanece protegido pela SC-ARQ-07. O que mudou é quem o preenchia: a função `operationalStateEngine.podeGerarDocumento` foi REMOVIDA do produto. Na prática nada muda em runtime — nenhum consumidor jamais injetou o gancho, e o slot sempre caiu no padrão permissivo. O gate legado era aplicado à parte, antes da chamada à Document API, e é ele que deixou de existir.

## 6. Dependências permitidas

| De | Para | Natureza |
|---|---|---|
| Document Studio | Document API (fachada) | única porta de entrada |
| Módulos de negócio / workflowEngine | Document API (fachada) | idem (refit dos bypasses DDS-0 §4.1-4.2) |
| Document API | Placeholder · Validation · Formatting · Render · Registry | orquestração interna |
| Render Engine | DDS (tokens, Master Layout, Component Library) **por nome** | projeção |
| Render Engine | renderers plugáveis (HTML, DOCX, Print) — PDF não é renderer: é empacotamento da composição do Print pelo Export (DDS-0.7A, achado AR-03) | portas de saída |
| Export / Print Engine | Render Engine | consomem projeções |
| Brand Layer | `organization_settings` | única leitura de dados institucionais |
| DDS (tokens de identidade, slots) | Brand Layer / CompanyTheme | preenchimento em tempo de render |
| Document API | domainEvents · operationalStateEngine · businessRulesEngine | ganchos transversais (SC-ARQ-07) |

## 7. Dependências proibidas

| Proibição | Cláusula / teste |
|---|---|
| Qualquer módulo → internals do Engine (import estático **ou dinâmico**) | SC-ARQ-02 · CT-04 |
| UI / workflow / services → collections documentais direto | SC-ARQ-02 · CT-04 |
| Engine / DDS / componentes / templates → dados de empresa (nomes, CNPJ, logo, cores "da marca") | SC-FUND-01..03 · CT-03 |
| Engine → tecnologia de renderização específica | SC-ARQ-04 |
| Template → CSS, classe própria ou `<style>` | SC-DS-01 · CT-01 |
| Componente / template / saída do Engine → estilo inline ou valor visual literal | SC-DS-02, SC-DS-04 · CT-02 |
| Componente → template, documento ou empresa | SC-CMP-02..03 · CT-05 |
| Persistência de template/documento como HTML | SC-ARQ-03 · CT-07 |
| Studio → render, estilo ou caminho de saída próprios | SC-ARQ-01 · SC-PRT-07 |
| Documento sem CompanyTheme resolvido (fallback silencioso) | SC-ARQ-05..06 |
| Studio/fixtures → marca hardcoded | SC-BRD-03 · CT-03 |

## 8. Diagramas oficiais

`14_DIAGRAMS/DDS06_ARQUITETURA_GERAL.mermaid` · `14_DIAGRAMS/DDS06_FLUXO_RENDERIZACAO.mermaid` · `14_DIAGRAMS/DDS06_FLUXO_DOCUMENTAL.mermaid`.

---

**Validação DDS-0.6**: hierarquia idêntica ao índice original (§9 abaixo); toda regra citada rastreia a cláusula SC-* ou CT-*; nenhuma decisão nova; nenhuma implementação.

---

## 9. Índice e histórico de fases (consolidado de `00_INDEX.md`)

> Conteúdo abaixo fundido a partir de `00_INDEX.md` (título original: "SDP — Salutis Document Platform · Repositório Documental Oficial"), preservado em `anexos/00_INDEX.md` para rastreabilidade.

Codinome oficial: **SDP** (arquitetura: "Document Platform"). **Fase atual (na congelação original, 2026-07-14): DDS-1 (implementação). Nenhuma alteração estrutural na v1.0; necessidades novas → registro para DDS v1.1+.

### Estrutura do repositório documental (preenchida fase a fase — mapa de onde cada peça vive hoje)

### Fases e gates (sequência histórica)

| Fase | Entrega | Gate |
|---|---|---|
| **DDS-0** | Matriz de impacto do legado (artefato · consumidores por grep · Remover/Manter/Migrar · justificativa) + diagrama | aprovação do PO |
| **DDS-0.5** | Contrato de estabilidade (`anexos/02_DDS_STABILITY_CONTRACT.md`, incl. REGRA FUNDAMENTAL: SDP agnóstico à empresa — Brand Layer/CompanyTheme; contratos executáveis) | aprovação do PO |
| **DDS-0.6** | Especificação completa (docs 03–12 + 11 ADRs incl. **ADR-011 Documento como Árvore Semântica** — HTML é só renderer) | aprovação do PO |
| **DDS-0.7** | Architecture Review adversarial (26 achados; aprovação parcial do PO) | aprovação do PO |
| **DDS-0.7A** | Document Consistency Review (correção exclusivamente documental dos achados; zero decisão arquitetural nova) | **CONGELAMENTO — efetivado em 2026-07-14 (DDS v1.0)** |
| **DDS-1** | Implementação por blocos homologados (Ata v1.0 = primeiro consumidor; homologação visual via Chrome) — **AUTORIZADA pelo PO em 2026-07-14** | por bloco |

### Princípios já decididos (vinculantes)

Specification First · nenhum template com CSS próprio · todo valor visual é token · SDP nunca conhece empresa · árvore semântica é a fonte da verdade (renderers só projetam) · Regra de Ouro: remoção só com evidência de consumo zero ou substituição completa · versionamento próprio (DDS v1.0 → v1.x) com trava executável · suíte-sentinela (Ata/Contrato/Proposta/PAD/Recibo) regenerada a cada mudança de componente.

Estado real de implementação/homologação por bloco (B0–B13) e evolução de versão (v1.0 → v1.2) — ver `anexos/SDP_ENCERRAMENTO_OFICIAL.md`, `anexos/SDP_CUTOVER_FINAL_ENCERRAMENTO.md`, `anexos/SDP_CLEANUP_001_CONSOLIDACAO.md`, `anexos/BASE_ZERO_COLAPSO_HISTORICO.md` e o roadmap pós-cutover em `adrs/ADR-021-roadmap-pos-cutover.md` (resumo em `BACKLOG.md`).

---

## 10. Padrão documental — identificação, estrutura e versionamento (consolidado de `consolidado/PADRAO_DOCUMENTAL.md` e `consolidado/TEMPLATE_MESTRE.md`)

> Conteúdo fundido a partir de `consolidado/PADRAO_DOCUMENTAL.md` e `consolidado/TEMPLATE_MESTRE.md` (ambos v1.0, 2026-07-11) — ainda referenciados como válidos por documentos vigentes (ex.: `anexos/DOCUMENT_PLATFORM_ARCHITECTURE.md` §3 cita o identificador `TIPO-AAAA-NNNNN` de `PADRAO_DOCUMENTAL.md`; `anexos/DOCUMENT_DESIGN_SYSTEM.md` §13 cita a estrutura de `TEMPLATE_MESTRE.md`). Os arquivos originais permanecem em `consolidado/` com nota de proveniência.

Estas regras antecedem a SDP (árvore semântica, ADR-011) mas continuam sendo o **padrão conceitual de identificação/versionamento/estrutura de documento** citado pela arquitetura vigente — não foram formalmente revogadas.

### 10.1 Identificação de documentos

- Todo documento possui identificador único, nunca reutilizado, no formato `TIPO-AAAA-NNNNN` (ex.: `CTR-2026-00015`, `PRP-2026-00108`, `REC-2026-00452`).
- Numeração automática, uma sequência própria por tipo documental, contínua e auditável.
- É a chave estável para qualquer integração externa (ISA, WhatsApp, e-mail, assinatura) — nunca o ID técnico do banco (decisão reafirmada em `anexos/DOCUMENT_PLATFORM_ARCHITECTURE.md` §3).

### 10.2 Versionamento de documento

- Versão inicial `1.0`; alterações relevantes incrementam a versão principal, pequenos ajustes incrementam a secundária (`1.0 → 1.1 → 1.2 → 2.0`).
- Todas as versões permanecem registradas — nunca sobrescritas.

### 10.3 Status do documento

Um documento está sempre em exatamente um destes status: Rascunho · Em elaboração · Em revisão · Aguardando aprovação · Aprovado · Emitido · Enviado · Assinado · Vigente · Encerrado · Cancelado · Arquivado. (Cada família de documento no `WORKFLOW.md` refina este vocabulário genérico para seu próprio workflow de estados.)

### 10.4 Estrutura canônica do documento (Template Mestre)

Ordem obrigatória de seções, base de qualquer template:

1. Cabeçalho (logotipo, nome da empresa, nome/código/número do documento, data de emissão, versão, status)
2. Identificação do Documento (identificador único, tipo, categoria, data de emissão, responsável, unidade, empresa)
3. Dados Gerais (campos variam por tipo documental — cliente/paciente/responsável/profissional/contrato/atendimento/valores/datas/observações)
4. Conteúdo Principal (corpo — títulos, subtítulos, tabelas, listas, quadros, campos dinâmicos, blocos de texto; estrutura própria por template, respeitando o padrão visual)
5. Informações Complementares (observações, cláusulas adicionais, condições específicas, anexos, referências — exibida apenas quando houver conteúdo)
6. Assinaturas (nome, cargo, data, tipo de assinatura, campo de assinatura; suporta múltiplas assinaturas)
7. Rodapé (número da página, identificador do documento, data de geração, versão, confidencialidade, direitos autorais quando aplicável)

Regras transversais: todo campo dinâmico vem do banco (nenhum dado fixo hardcoded quando existir informação cadastrada); compatibilidade de tela/impressão/PDF idêntica; todo template versiona (versão, data, histórico, responsável); toda geração audita (usuário emissor, datas, histórico de versões/emissão).

Esta estrutura de 7 blocos é conceitualmente equivalente, em espírito, ao papel hoje formalizado pelo Master Layout + Component Library da SDP (§3.1) — a SDP implementa em árvore semântica/tokens o que este padrão descrevia em prosa.

---

## 11. Evolução arquitetural pré-SDP (histórico consolidado de `consolidado/DOCUMENT_ENGINE_2_0_PROPOSTA.md` e `consolidado/PLANO_MIGRACAO_DOCUMENT_PLATFORM.md`)

> Resumo fundido a partir de duas propostas de 2026-07-11 (pré-SDP). Os arquivos originais completos permanecem em `consolidado/` com nota de proveniência — preservados por conterem o diagnóstico de código real que motivou a decisão B (abaixo), hoje implementada.

Em 2026-07-11, antes da SDP existir como especificação congelada, `DOCUMENT_ENGINE_2_0_PROPOSTA.md` diagnosticou o pipeline legado então em produção (`documentEngine.generate()`, `placeholderResolver.js`, `layouts_documento`, export via `html2canvas`+`jsPDF` sem texto selecionável) e propôs 9 partes evolutivas (Design Tokens, Theme Engine, Component Registry, Layout Engine, Document Manifest, Preview Sandbox, Component Playground, testes automáticos de impressão, estratégia de compatibilidade PocketBase/PostgreSQL/ISA). A decisão mais crítica levantada — manter `html2canvas+jsPDF` (opção A) vs. migrar para um motor de paged-media real (opção B) — foi resolvida a favor de um motor de paged-media real (WeasyPrint, na prova de conceito) como direção de longo prazo, com adoção incremental via a SDP.

`PLANO_MIGRACAO_DOCUMENT_PLATFORM.md` detalhou a estratégia de chegada incremental (aditivo/reversível antes do go-live; mudança estrutural de persistência só depois do go-live).

Essas duas propostas foram formalmente substituídas por `anexos/DOCUMENT_PLATFORM_ARCHITECTURE.md` (2026-07-11, mesma data — nota do próprio documento: "consolida e substitui, como referência única, as discussões de `DOCUMENT_ENGINE_2_0_PROPOSTA.md` e `PLANO_MIGRACAO_DOCUMENT_PLATFORM.md`"), que por sua vez teve sua arquitetura-alvo formalizada e congelada pela especificação SDP (DDS-0.6, 2026-07-14, §1–§8 acima). Ou seja: **proposta (07-11) → arquitetura-alvo consolidada (07-11, `DOCUMENT_PLATFORM_ARCHITECTURE.md`) → especificação congelada e implementada (07-14 em diante, SDP/DDS, este documento**). Cada etapa está preservada (em `consolidado/` e `anexos/`) para quem precisar entender o histórico de decisão, mas a única referência vigente para arquitetura é este documento (§1–§9).

Nota honesta: `anexos/DOCUMENT_PLATFORM_ARCHITECTURE.md` e `anexos/DOCUMENT_PLATFORM_GUIDE.md` descrevem, em parte, o pipeline **legado** (`documentEngine`, `templates`/`template_versoes`) que os relatórios de cutover (`anexos/SDP_CUTOVER_FINAL_ENCERRAMENTO.md`, `adrs/ADR-021-roadmap-pos-cutover.md`) registram como parcialmente substituído pela SDP (apenas Contrato e Proposta geram documento via SDP hoje; as demais 9 categorias ainda dependem do `DocumentEngine` legado, migração prevista no EPIC-022 — ver `BACKLOG.md`). Ver `PENDÊNCIAS` no `README.md`.

## 12. Brand Assets originais (referência de `consolidado/README.md`)

`consolidado/README.md` (título original: "16_BRAND_ASSETS — Especimes gráficos originais, DDS v1.1") cataloga peças gráficas de referência (SVGs de especime, não assets consumidos pela SDP em runtime: selo numerado de seção, divisor institucional, ícone de confidencialidade), criadas a partir da gramática de ícones do Brand Guide (`anexos/DOCE_CUIDADO_BRAND_GUIDE.md` §5). A aparência real desses elementos é sempre produzida por CSS + Design Tokens em tempo de render (`Section.aparencia.selo`/`Divider.aparencia` no código) — os SVGs são apenas documentação visual, nunca embutidos como imagem (`ADR-011`, CT-03). O arquivo original permanece em `consolidado/README.md`, preservado por já estar em seu local correto (não é um documento "consolidável" no sentido de fusão de decisão, apenas um índice de assets).
