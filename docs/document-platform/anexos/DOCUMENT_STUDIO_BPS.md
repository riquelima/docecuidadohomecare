# BPS — Document Studio · Business Process Specification

> 2026-07-18 · Status: **Aprovado** (Baseline SDP-5 congelada). Visão **funcional** do Document Studio. As **decisões arquiteturais** que sustentam este documento estão em `13_ADR/ADR-015-document-studio.md` (D-01 a D-11) — este BPS não as justifica nem as repete; apenas as realiza funcionalmente. Design de produto/UX de base em `DDS2_DOCUMENT_STUDIO_SPEC.md` (Sprint 1); este BPS eleva a arquitetura funcional do ciclo (fechada em `SDP-5_DOCUMENT_STUDIO.md`, Revisão R1 e Consolidação Final).
>
> **Natureza:** documento de definição funcional. Nenhum código, migration, componente ou tela. A SDP permanece congelada na Baseline v1.2; o Document Center permanece congelado na Baseline SDP-4.

---

## 1. Objetivo

Prover o **ambiente de trabalho para Templates SDP**: o módulo responsável pela autoria, edição, validação, revisão e publicação das definições reutilizáveis de documento. É a contraparte interativa (UI) do Publisher (contraparte batch/CLI) — ambos acionam o Template Registry pela mesma fachada da Document API, cada um sobre Templates em um Modo de Gestão distinto e mutuamente exclusivo (ADR-015 D-04/D-05/D-06).

## 2. Escopo

**No escopo (SDP-5):**

- Autoria e edição da árvore semântica do Template, por projeção (editor consumidor).
- Ciclo completo de autoria: Rascunho → Validação → Revisão → Aprovação → Publicação.
- Versionamento editorial (Plano E) sobre versões-rascunho do Registry (Plano R).
- Organização de Templates: Categoria (compartilhada), Família, Tag, Coleção, Favorito, Recente.
- Histórico e rollback pela ótica de autoria (restaurar = nova versão-rascunho).
- Preview de amostra (dados fictícios) para validação visual do Template.
- RBAC editorial (Autor/Revisor/Aprovador/Administrador) sobre os papéis reais do sistema.

**Fora do escopo (SDP-5):**

- Geração, catálogo, exportação ou impressão de **documentos gerados** para paciente/contrato/lead real (Document Center — ADR-014).
- Alteração do Template Registry, Document API, Publisher, DDS/Component Library/Brand Layer (contratos congelados).
- Edição visual do editor de árvore semântica (UI não especificada neste ciclo).
- Biblioteca de Cláusulas como entidade modelada (registrado como pendência — backlog AS-09).
- Trilha editorial como registro auditável equivalente ao append-only de versão (pendência — backlog AS-06).
- Múltiplos ambientes/promoção de Template entre ambientes (pendência — backlog AS-05).

## 3. Responsabilidades

**Pertence ao Document Studio:** autoria/edição/validação/revisão/publicação de Templates; organização (Categoria/Família/Tag/Coleção/Favorito/Recente); versionamento editorial (Plano E); histórico e rollback pela ótica de autoria; Preview de amostra; RBAC editorial.

**Não pertence ao Document Studio:** gerar/catalogar/exportar documento de negócio real (Document Center); reimplementar versionamento (Template Registry); publicar por caminho paralelo ao `publicarTemplate` (mecanismo único — ADR-015 D-06); criar componente/CSS novo (DDS, catálogo fechado v1.0); definir aparência (Component Library/Brand Layer/Smart Layout).

## 4. Modelo Conceitual

Origens: **(P)** Plataforma SDP (congelada) · **(C)** Camada de produto do Studio (metadados fora da SDP).

| Entidade | Origem | Definição funcional |
|---|---|---|
| **Template** | P | Definição reutilizável registrada no Registry (`09` §2). O Studio não a possui — trabalha-a via fachada. |
| **Versão de Template** | P | Incremental, append-only (ADR-013 Modelo A). `versaoAtual` é a corrente; anteriores permanecem no histórico. |
| **Rascunho (versão de trabalho)** | P estado + C metadados | Versão em estado `rascunho`, sobre a qual incide o Workflow Editorial (camada de produto). |
| **Modo de Gestão** | C | `Legado` ou `Studio` — determina a fonte autoritativa de conteúdo do Template (ADR-015 D-04). Mutuamente exclusivo; migração Legado→Studio definitiva. |
| **Árvore Semântica** | P | Conteúdo canônico do Template (ADR-011/CT-07); editado por projeção (ADR-004). |
| **Workflow Editorial** | C | Ciclo `em_elaboracao → em_revisao → aprovado` de uma versão-rascunho; política do Studio, nunca contrato de plataforma (ADR-015 D-07). |
| **Revisão / Comentário** | C | Anotação de revisor sobre uma versão-rascunho; insumo do estado editorial. |
| **Categoria** | P (compartilhada) | Taxonomia `categorias_documento`, referenciada, nunca duplicada — igual ao Registry e ao Center. |
| **Família** | C | Subnível hierárquico dentro de uma categoria; metadado de produto, dependente de decisão. |
| **Tag / Coleção / Favorito / Recente** | C | Organização de produto; dependem de metadado ainda inexistente. |
| **Resultado de Validação** | P | Saída da validação estrutural da Document API (§7), fail-closed. |
| **Entrada de Histórico** | P | Trilha append-only de versões (`historicoTemplate`) — base de comparação e rollback. |

**Invariantes funcionais:** Template ≠ Documento (o Studio nunca escreve em `documentos_gerados`); todo acesso à plataforma via fachada única; a árvore semântica é a única fonte (nunca HTML); categoria é referenciada, nunca duplicada; Modo de Gestão é mutuamente exclusivo e a migração Legado→Studio é definitiva; Família/Tag/Coleção/Favorito/Workflow Editorial são metadados de produto, fora da SDP.

## 5. Modelo dos planos do Template

O estado de um Template é decomposto em dois planos com donos distintos (ADR-015 D-03), inteiramente disjuntos das máquinas de estado do Documento (Artefato/Negócio — SDP-4/ADR-014).

| Plano | Do que trata | Dono | O Studio… |
|---|---|---|---|
| **R — Registro** | ciclo de vida do Template no sistema de registro (`rascunho/publicado/arquivado`) | Template Registry (contrato congelado) | **aciona** via fachada; nunca reimplementa |
| **E — Editorial** | ciclo de trabalho de uma versão-rascunho (`em_elaboracao/em_revisao/aprovado`) | Document Studio (camada de produto) | **é o dono** |

## 6. Máquina de estados

### 6.1 Plano R — Registro (dono: Template Registry)

```
[ RASCUNHO ] ──publicar──▶ [ PUBLICADO ] ──arquivar──▶ [ ARQUIVADO ]
 └──────────── arquivar ────┘
Nova versão publicada supera a anterior: a anterior permanece no HISTÓRICO (append-only), nunca reescrita/removida.
```

### 6.2 Plano E — Editorial (dono: Document Studio; camada de produto)

```
[ EM_ELABORACAO ] ──submeter──▶ [ EM_REVISAO ] ──aprovar──▶ [ APROVADO ] ──publicar──▶ (dispara Plano R: rascunho→publicado)
 ▲ │
 └────────── reprovar ─────────┘
```

Regras: o Plano E nunca altera o Plano R — só a ação **publicar**, a partir de APROVADO, dispara `rascunho → publicado`. O gate `aprovado → publicar` governa exclusivamente publicações originadas no Studio (Templates em Modo Studio); o Publisher publica sem esse gate, por desenho, permanecendo agnóstico ao Workflow Editorial (ADR-015 D-07).

### 6.3 Separação Template × Documento

As máquinas do Template (R+E) e do Documento (Artefato+Negócio, SDP-4) não compartilham estado, vocabulário de transição nem dono. Um Template `publicado` é pré-condição para *gerar* um Documento, mas gerar é evento do Document Center — não transição do Template.

## 7. RBAC

Reusa o mecanismo existente (`ROUTE_ROLES`/`roles.js`/`permissions.js`) sobre os papéis reais do sistema (`admin`, `financeiro`, `coordenacao`, `enfermagem`, `comercial`, `rh`, `cuidador`, `visualizacao`). Papéis editoriais (Autor/Revisor/Aprovador/Administrador) mapeiam sobre esses papéis de sistema por decisão de produto (registrada como pendência).

| Papel de sistema | Ver | Criar | Editar (Autor) | Revisar | Aprovar/Publicar | Arquivar | Restaurar |
|---|---|---|---|---|---|---|---|
| `admin` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `coordenacao` | ✅ | ✅ | ✅ | ✅ | ⚠️ a confirmar | ✅ | ✅ |
| `rh` | ✅ (seus tipos) | ⚠️ a confirmar | ⚠️ a confirmar | ⚠️ | ❌ | ❌ | ❌ |
| `comercial`/`financeiro`/`enfermagem` | ⚠️ autoria dos seus tipos — decisão pendente | | | | ❌ | ❌ | ❌ |
| `cuidador`/`visualizacao` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

Invariantes: fail-closed (`ERR_PERMISSAO_NEGADA`); permissão de template (Registry) e permissão de acesso (rota/ação) são níveis distintos; nenhuma exclusão dura de template pela UI (arquivar ≠ apagar).

## 8. Navegação

```
Document Studio (grupo de topo)
├── Dashboard indicadores do módulo (rascunhos, publicados, aguardando revisão)
├── Templates navegação interna Categoria → Família → Template → Versão
│ ├── Detalhe do Template
│ ├── Editor autoria por projeção (sem UI visual definida neste ciclo)
│ └── Preview amostra de renderização com dados fictícios — nunca gera Documento real (ADR-015 D-08)
├── Biblioteca acesso a Cláusulas/Layouts (desambiguado de "Biblioteca" do Center — ver §10)
├── Publicações leitura — o que está publicado, por quem, quando
├── Histórico versionamento (linha do tempo + comparação) por template
└── Configurações categorias/famílias/tags/coleções, política de publicação, papéis editoriais
```

As telas legadas (`/gestao-documentos`, `/biblioteca-componentes`) continuam existindo para os consumidores legados aceitos (B13); o Studio não as apaga.

## 9. Busca

Transversal a todos os níveis, paginada. Campos: nome, código, categoria, família, tag, coleção, estado, versão, placeholder referenciado, autor da última alteração. Filtros de dado ainda inexistente (família/tag/coleção/autor) aparecem desabilitados com rótulo "em breve".

## 10. Organização

| Dimensão | Origem | Papel |
|---|---|---|
| **Categoria** | P (compartilhada) | taxonomia controlada; nível 1 da navegação |
| **Família** | C | subnível dentro da categoria; nível 2 da navegação; decisão de produto pendente |
| **Tag** | C | rótulo livre transversal |
| **Coleção** | C | conjunto curado transversal às categorias; colisão conceitual com Família — decisão pendente |
| **Favorito / Recente** | C | organização por usuário |

**Nota de desambiguação (rótulos compartilhados com o Document Center):** "Publicações" e "Histórico" existem em ambos os módulos, para coisas diferentes — no Studio: log de publicação de template / histórico de versões do template; no Center: versão de modelo ativa / histórico do documento gerado. Rótulos desambiguados por contexto de módulo (backlog AS-08 mantém a formalização adicional pendente).

## 11. Integrações

- **Template Registry** *(via Document API)* — `registrarTemplate`/`atualizarTemplate`/`publicarTemplate`/`arquivarTemplate`/`listarTemplates`/`obterTemplate`/`historicoTemplate` (`04` §3.1). O Studio é o escritor interativo primário para Templates em Modo Studio; nunca grava direto.
- **Publisher** — mesma fachada (Document API), fonte de conteúdo distinta e mutuamente exclusiva por Modo de Gestão (ADR-015 D-04/D-05): Publisher = CLI/batch a partir de `template.js`, exclusivo de Templates em Modo Legado; Studio = UI a partir da versão-rascunho do Registry, exclusivo de Templates em Modo Studio. Publisher permanece agnóstico ao Workflow Editorial (D-07).
- **DDS / Component Library / Brand Layer** — o Studio consome o catálogo fechado de componentes (v1.0), tokens e slots de marca em leitura; não cria componente novo nem CSS.
- **Document API** — fachada única de tudo acima; validação estrutural fail-closed (§7).
- **Document Center (SDP-4)** — consome Templates publicados em leitura; publicar no Studio reflete no Center como "nova versão disponível"; o atalho "gerenciar modelos" do Center leva ao Studio (ADR-014). Sem estado compartilhado.
- **Preview × geração real (ADR-015 D-08)** — o Preview do Studio nunca cria Documento, nunca gera Artefato, nunca grava `documentos_gerados`, nunca substitui o Center.

## 12. Backlog aprovado

Backlog original da arquitetura funcional (`SDP-5_DOCUMENT_STUDIO.md` §15), não alterado por esta formalização:

| ID | Feature | Impacto | Esforço | Prioridade |
|---|---|---|---|---|
| DS-01 | Grupo "Document Studio" na Sidebar + Dashboard do módulo | Alto | P | Alta |
| DS-02 | Tela Templates com navegação Categoria → (Família) → Template → Versão | Alto | M | Alta |
| DS-03 | Detalhe do Template (metadados, versão atual, rascunho pendente, histórico resumido) | Alto | P–M | Alta |
| DS-04 | Fluxo de Publicação (confirmação + diff resumido) via `publicarTemplate` | Alto | P | Alta |
| DS-05 | Editor de árvore semântica por projeção | Alto | G | Média |
| DS-06 | Validação em tempo real exibida em linguagem de negócio | Médio | P–M | Média |
| DS-07 | Histórico/Versões (linha do tempo + comparação textual) | Médio | M | Média |
| DS-08 | Rollback (restaurar = nova versão-rascunho) | Médio | P–M | Média |
| DS-09 | Preview (Desktop/PDF/Impressão; Word desabilitado com aviso) | Médio | P–M | Média |
| DS-10 | Metadado de Família — habilita DS-02 nível 2 | Alto | M | Alta (dependência de DS-02) |
| DS-11 | Workflow editorial (Autor/Revisor/Aprovador) | Médio | M | Média (decisão de produto) |
| DS-12 | RBAC editorial + abertura de autoria a papéis | Médio | P–M | Média (decisão do PO) |
| DS-13 | Biblioteca de Cláusulas (unificar com `/biblioteca-componentes`) | Médio | M | Baixa (decisão pendente) |
| DS-14 | Tags de template | Baixo | P | Baixa |
| DS-15 | Coleções / Favoritos (resolver colisão Coleção×Família antes) | Baixo | M | Baixa (decisão pendente) |
| DS-16 | Comparação visual (diff renderizado lado a lado) | Baixo | G | Baixa |
| DS-17 | Política de concorrência de autores — contrato já definido (ADR-015 D-09); esta linha cobre a implementação (trava/aviso de UI) | Médio | P–M | Média |

Pendências de consistência registradas na Revisão R1 (não incorporadas ao escopo, tratamento antes/durante a Sprint 1): AS-05 (escopo de escalabilidade — componentes/ambientes), AS-06 (trilha editorial auditável), AS-07 (proveniência de rollback), AS-08 (desambiguação de rótulos), AS-09 (Biblioteca de Cláusulas modelada), AS-10 (estado editorial por-versão), AS-11 (classificação partida Categoria×Família).

Ordem recomendada: `DS-01 → DS-02/DS-10 → DS-03 → DS-04` → `DS-06 → DS-07 → DS-08 → DS-09` → `DS-05` → `DS-11/DS-12/DS-17` → `DS-13/DS-14/DS-15/DS-16`.

## 13. Critérios de aceite

Uma tela/funcionalidade do Document Studio só é considerada pronta quando:

- **Plataforma:** não altera Semantic Tree/Component Library/DocumentBuilder/Render Engine/Placeholder Engine/Template Registry; não altera o Publisher oficial; não cria segundo caminho de publicação (ADR-015 D-06).
- **Funcional:** cobre validação estrutural (fail-closed), estado de erro em linguagem de negócio, estado vazio com ação de saída, estado de carregamento; Preview sempre com dados de amostra, nunca dados reais persistidos (D-08).
- **Integração:** usa exclusivamente as operações de ciclo de vida de template já existentes (`04` §3.1); nenhum contrato novo, nenhuma API nova.
- **Concorrência:** respeita o contrato de D-09 — um editor ativo por rascunho, decisão de revisão única por rascunho, sem rollback/publicação simultâneos.
- **QA:** teste de navegação, permissão (RBAC editorial), validação (fail-closed sem exceção), e regressão — confirmação de que Registry/Publisher/Document API/Document Center não foram afetados.
- **Modo de Gestão:** nenhuma tela permite publicar um Template em Modo Studio a partir do Publisher, nem o inverso após a migração (D-04/D-05).
