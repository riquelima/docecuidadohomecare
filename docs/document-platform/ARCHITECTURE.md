# ARCHITECTURE — Document Platform (SDP)

> Arquitetura vigente do módulo, congelada em 2026-07-14 (DDS v1.0). As cláusulas `SC-*` citadas ao longo do texto vivem em `anexos/02_DDS_STABILITY_CONTRACT.md`; o índice das especificações por camada, em `anexos/00_INDEX.md`.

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

Especificações detalhadas de cada camada (contrato de estabilidade, Document API, Component Library, Design Tokens, Brand Layer, Render Engine, Template Registry, Placeholder Engine, Export Engine, Print Engine, Smart Layout Engine/Profiles, SDP Publishing) vivem em `anexos/` e são referência válida e vigente: cada uma trata de um módulo próprio e distinto, e por isso não é resumida aqui. O índice delas está em `anexos/00_INDEX.md`.

## 2. Princípios (vinculantes — herdados do Stability Contract)

1. **Agnosticidade à empresa** (SC-FUND-01..03): nenhum dado institucional em código, token estrutural, componente ou template. Identidade entra só pela Brand Layer.
2. **Specification First** (ADR-006): nenhuma linha de código antes do congelamento pós-DDS-0.7.
3. **Árvore semântica como fonte da verdade** (ADR-011, SC-ARQ-03): renderers só projetam.
4. **Fachada única** (SC-ARQ-02): todo consumo do Engine passa pela Document API.
5. **Engine agnóstico ao renderer** (SC-ARQ-04): trocar/adicionar renderer não altera o Engine.
6. **Zero CSS em templates, zero estilo inline** (SC-DS-01..02): todo estilo vive no Master Layout ou na Component Library; todo valor visual é token (SC-DS-04).
7. **Print First** (ADR-008, SC-PRT-01..07): o documento paginado A4 é o caso de projeto primário.
8. **Contratos declarados** (CT-01..CT-13): cada regra estrutural é um contrato numerado e rastreável, não uma convenção informal; toda proibição da §7 aponta para a cláusula que a sustenta.
9. **Fail-closed** (SC-ARQ-05, SC-DS-05): ausência de CompanyTheme ou divergência de integridade é erro, nunca fallback silencioso.
10. **Versionamento próprio do DDS** (SC-VER-01..05): esquema MAJOR.MINOR, independente da versão do produto.

## 3. Responsabilidades por camada

### 3.1 DDS (aparência)

| Módulo | Responsabilidade | Especificação |
|---|---|---|
| **Design Tokens** | Vocabulário visual único e nomeado (cores, tipografia, espaçamento, página…) | `anexos/06_DESIGN_TOKENS.md` |
| **Master Layout** | Estrutura visual única da página: geometria A4, posições de cabeçalho/rodapé, slots de marca. Não existe seleção de layout por template | `anexos/06_DESIGN_TOKENS.md` §Page/Header/Footer + `anexos/12_PRINT_ENGINE.md` |
| **Component Library** | Aparência e contrato de cada componente semântico, definidos uma única vez | `anexos/05_COMPONENT_LIBRARY.md` |
| **Brand Layer** | Resolver `organization_settings` → CompanyTheme → tokens de identidade + slots de marca | `anexos/07_BRAND_LAYER.md` |

O DDS **nunca faz**: lógica de geração, acesso a dados de negócio, workflow, conhecimento de empresa (valores — apenas slots). Exceção declarada: a **Brand Layer** é o único módulo do DDS que lê banco, e exclusivamente `organization_settings` — dado **institucional**, não de negócio (SC-BRD-02); nenhum outro módulo do DDS acessa dados.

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
3. **Engine ↔ collections**: apenas a Document API e o Template Registry tocam as collections documentais da SDP (`templates`, `template_versoes`, `componentes_documentais`). `documentos_gerados`/`doc_historico`/`contratos_documento` são registro de negócio **alimentado** pela API, fora da SDP (SC-ARQ-08): escrita exclusivamente pela API; leitura por módulos de negócio permitida.
4. **Brand Layer ↔ tudo**: única ponte entre `organization_settings` e documentos (SC-BRD-02). Nenhum outro módulo lê dados institucionais.
5. **Print ↔ Export**: Print produz saída paginada; Export produz arquivo/entrega. Nenhum outro módulo implementa caminho de saída (SC-PRT-07).
6. **Fronteira externa** (SC-ARQ-08): DMS de anexos, collections de registro de negócio e pipeline de relatórios permanecem fora da SDP. Um DMS próprio para anexos nunca foi decidido: continua fora do escopo da plataforma.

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

> O SLOT do gancho pré existe na Document API e é protegido pela SC-ARQ-07, mas está vazio: a função `operationalStateEngine.podeGerarDocumento` não faz parte do produto. Nenhum consumidor injeta o gancho, e o slot cai sempre no padrão permissivo. O gate legado que exercia esse papel era aplicado à parte, antes da chamada à Document API, e não existe mais.

## 6. Dependências permitidas

| De | Para | Natureza |
|---|---|---|
| Document Studio | Document API (fachada) | única porta de entrada |
| Módulos de negócio / workflowEngine | Document API (fachada) | idem |
| Document API | Placeholder · Validation · Formatting · Render · Registry | orquestração interna |
| Render Engine | DDS (tokens, Master Layout, Component Library) **por nome** | projeção |
| Render Engine | renderers plugáveis (HTML, DOCX, Print) — PDF não é renderer: é empacotamento da composição do Print pelo Export | portas de saída |
| Export / Print Engine | Render Engine | consomem projeções |
| Brand Layer | `organization_settings` | única leitura de dados institucionais |
| DDS (tokens de identidade, slots) | Brand Layer / CompanyTheme | preenchimento em tempo de render |
| Document API | domainEvents · operationalStateEngine · businessRulesEngine | ganchos transversais (SC-ARQ-07) |

## 7. Dependências proibidas

| Proibição | Cláusula / contrato |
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

Os diagramas de origem vivem em [`../architecture/document-platform/14_DIAGRAMS/`](../architecture/document-platform/14_DIAGRAMS/): `DDS06_ARQUITETURA_GERAL.mermaid` (a hierarquia da §1), `DDS06_FLUXO_RENDERIZACAO.mermaid` (o fluxo da §5) e `DDS06_FLUXO_DOCUMENTAL.mermaid` (o ciclo de vida do documento).

---

## 9. Índice e versões do DDS

Codinome oficial: **SDP** (arquitetura: "Document Platform"). O DDS foi congelado na v1.0 em 2026-07-14: alteração estrutural exige nova versão do DDS, não emenda na v1.0.

### Versões do DDS e o que cada uma entregou

| Versão | Entrega |
|---|---|
| **DDS-0** | Matriz de impacto do legado: artefato · consumidores · Remover/Manter/Migrar · justificativa, mais o diagrama de correspondência legado → módulos da SDP |
| **DDS-0.5** | Contrato de estabilidade (`anexos/02_DDS_STABILITY_CONTRACT.md`), com a REGRA FUNDAMENTAL: a SDP é agnóstica à empresa, identidade só via Brand Layer/CompanyTheme |
| **DDS-0.6** | Especificação completa por camada (os anexos numerados 03–12) e as onze primeiras ADRs, incluindo **ADR-011 Documento como Árvore Semântica** — HTML é só renderer |
| **DDS-0.7** | Architecture Review adversarial da especificação, com 26 achados |
| **DDS-0.7A** | Document Consistency Review: correção exclusivamente documental dos achados, sem decisão arquitetural nova. Congelamento do DDS v1.0 em 2026-07-14 |
| **DDS-1** | Implementação por blocos homologados, a partir do congelamento; a Ata v1.0 foi o primeiro consumidor |

### Princípios vinculantes

Specification First · nenhum template com CSS próprio · todo valor visual é token · SDP nunca conhece empresa · árvore semântica é a fonte da verdade (renderers só projetam) · Regra de Ouro: remoção só com evidência de consumo zero ou substituição completa · versionamento próprio (DDS v1.0 → v1.x).

O estado de implantação por bloco (B0–B13) e a evolução de versão (v1.0 → v1.2) estão em `anexos/SDP_ENCERRAMENTO_OFICIAL.md`, `anexos/SDP_CUTOVER_FINAL_ENCERRAMENTO.md` e `anexos/BASE_ZERO_COLAPSO_HISTORICO.md`; o roadmap pós-cutover, em `adrs/ADR-021-roadmap-pos-cutover.md`.

---

## 10. Padrão documental — identificação, estrutura e versionamento

Estas regras antecedem a SDP (árvore semântica, ADR-011) mas continuam sendo o **padrão conceitual de identificação/versionamento/estrutura de documento** da plataforma — não foram revogadas, e são as regras que `anexos/DOCUMENT_PLATFORM_ARCHITECTURE.md` §3 e `anexos/DOCUMENT_DESIGN_SYSTEM.md` §13 citam.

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

## 11. Evolução arquitetural pré-SDP

O pipeline que a SDP substitui era `documentEngine.generate()` + `placeholderResolver.js` + `layouts_documento`, com export por `html2canvas`+`jsPDF` — ou seja, PDF como imagem rasterizada, sem texto selecionável. O diagnóstico desse pipeline, em 2026-07-11, levantou nove frentes de evolução (Design Tokens, Theme Engine, Component Registry, Layout Engine, Document Manifest, Preview Sandbox, Component Playground, verificação de impressão e estratégia de compatibilidade PocketBase/PostgreSQL/ISA) e uma decisão de fundo: manter `html2canvas`+`jsPDF` ou migrar para um motor de paged-media real. A decisão foi pelo motor de paged-media real (WeasyPrint, na prova de conceito), com adoção incremental — aditivo e reversível antes do go-live, mudança estrutural de persistência só depois dele.

A arquitetura-alvo dessa transição está em `anexos/DOCUMENT_PLATFORM_ARCHITECTURE.md` (2026-07-11); a especificação congelada que a formalizou é a SDP/DDS descrita nas §1–§9 deste documento, que é a única referência vigente de arquitetura do módulo.

`anexos/DOCUMENT_PLATFORM_ARCHITECTURE.md` e `anexos/DOCUMENT_PLATFORM_GUIDE.md` descrevem, em parte, o pipeline **legado** (`documentEngine`, `templates`/`template_versoes`), que a SDP substituiu apenas parcialmente: hoje só Contrato e Proposta geram documento pela SDP, e as outras nove categorias ainda passam pelo `DocumentEngine` legado. A migração das demais categorias é o EPIC-022 do roadmap (`adrs/ADR-021-roadmap-pos-cutover.md`), e o estado do corte está em `anexos/SDP_CUTOVER_FINAL_ENCERRAMENTO.md`.

## 12. Brand Assets

O módulo mantém especimes gráficos de referência — selo numerado de seção, divisor institucional, ícone de confidencialidade — derivados da gramática de ícones do Brand Guide (`anexos/DOCE_CUIDADO_BRAND_GUIDE.md` §5). São documentação visual, não assets consumidos em runtime: a aparência real desses elementos é sempre produzida por CSS + Design Tokens em tempo de render (`Section.aparencia.selo` / `Divider.aparencia`), e nenhum SVG é embutido como imagem no documento (`ADR-011`, CT-03).
