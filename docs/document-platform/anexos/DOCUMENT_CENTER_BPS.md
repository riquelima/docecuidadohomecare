# BPS — Document Center · Business Process Specification

> 2026-07-18 · Status: **Aprovado** (Baseline SDP-4 congelada). Visão **funcional** do Document Center. As **decisões arquiteturais** que sustentam este documento estão em `13_ADR/ADR-014-document-center.md` (D-01 a D-11) — este BPS não as justifica nem as repete; apenas as realiza funcionalmente. Especificação de telas/UX em `DOCUMENT_CENTER_SPEC.md`; governança de conclusão em `DOCUMENT_CENTER_DEFINITION_OF_DONE.md`.
>
> **Natureza:** documento de definição funcional. Nenhum código, migration, componente ou tela. A SDP permanece congelada na Baseline v1.2.

---

## 1. Objetivo

Prover o **ponto central de gerenciamento dos documentos gerados** do Salutis Care OS: a camada por onde os documentos registrados em `documentos_gerados` são localizados, visualizados, exportados, impressos, arquivados e auditados no trabalho diário — sem expor ao usuário de negócio nenhum conceito técnico da plataforma documental (UX-08). O Document Center é o "explorador de documentos" da operação, consumindo a plataforma pela fachada única e o Registry apenas em leitura (ADR-014 D-01/D-02).

## 2. Escopo

**No escopo (SDP-4):**

- Catálogo, busca, filtro e paginação dos documentos de `documentos_gerados`.
- Geração de documento por formulário estruturado (delegada à Document API), idempotente.
- Preview, exportação (PDF/Word) e impressão, resolvidos pela abstração Origem.
- Ciclo de vida do **artefato**: Arquivar, Restaurar, Bloquear/Desbloquear; Regerar (reexecução idempotente).
- Organização de produto: Favoritos, Recentes, Tags, navegação por Categoria.
- Histórico do documento gerado (projeção de leitura) e visão "Publicações" (leitura da versão de modelo ativa).

**Fora do escopo (SDP-4):**

- Criação/edição/versionamento/publicação de **template** (Document Studio / Registry / Publisher — ver ADR-015/`DOCUMENT_STUDIO_BPS.md`, Baseline SDP-5).
- Transição de estado de **negócio** (assinatura, negociação, validação clínica, supersessão).
- Coleções `contratos_documento` ("documento vivo") e `doc_historico` (ADR-014 D-11).
- Assinatura digital e Compartilhamento por envio automático (integrações futuras).
- Anexos pessoais (`/documentos`) e a ferramenta admin legada de modelos (`/gestao-documentos`), que continuam existindo.

## 3. Responsabilidades

**Pertence ao Document Center:** catálogo de documentos gerados; consumo de geração (via fachada, idempotente); preview/exportação/impressão dependentes da Origem; ciclo de vida do artefato (Arquivar/Restaurar/Bloquear/Regerar); organização de produto (Favoritos/Recentes/Tags/Categoria); histórico da instância; Publicações (somente leitura); tradução de linguagem técnica para linguagem de negócio.

**Não pertence ao Document Center:** publicar/versionar template (Registry/Studio/Publisher); definir aparência (DDS/Component Library/Smart Layout); resolver placeholder/marca/renderizar (engines); materializar a tríade (Document API); persistir árvore semântica (Registry/documento materializado); transicionar estado de negócio (módulos donos); anexos pessoais e ferramenta legada de modelos.

## 4. Modelo Conceitual

Origens: **(P)** Plataforma SDP (existe, congelada) · **(N)** Negócio (`documentos_gerados` e vínculos, fora da SDP) · **(C)** Camada de produto do Center (novo — depende de migration de produto, fora da SDP).

| Entidade | Origem | Definição funcional |
|---|---|---|
| **Documento (gerado)** | N | Instância materializada para um paciente/contrato/lead real (`documentos_gerados`). Unidade de trabalho do Center. |
| **Origem** | N | Provedor de artefatos que gerou o documento (SDP, legado, futura). Governa as capacidades disponíveis (ADR-014 D-07). |
| **Template (referência)** | P | Definição reutilizável; o Center só referencia (id+versão) e lê. Ciclo `rascunho→publicado→arquivado` é do Registry. |
| **Versão do Template** | P | Incremental no Registry (ADR-013, append-only). O Center só lê. |
| **Versão do Documento** | C | Cadeia append-only da instância, separada de `sdp_template_versoes`; cada versão fotografa a versão de template usada. Elo criado pelo negócio (ADR-014 D-04/D-05), lido pelo Center. |
| **Publicação** | P | Ato do Registry/Publisher/Studio; o Center apenas reflete a versão ativa (leitura). |
| **Arquivamento** | C | Estado "Arquivado" do artefato (fora das listas ativas, preservado, reversível). |
| **Artefato de emissão** | N | Binário exportado (PDF); o Center referencia, não produz o formato. |
| **Histórico (da instância)** | N/C | Trilha de eventos do documento (gerado, nova versão de negócio, arquivado, restaurado, situação alterada), como projeção de leitura. Distinto do `historico[]` de template e do nó `RevisionHistory` renderizado. |
| **Categoria** | P (compartilhada) | Taxonomia `categorias_documento` referenciada, não possuída. |
| **Tags** | C | Rótulos livres do usuário (novo, migration dependente). |
| **Favoritos** | C | Marcação usuário×documento (novo, migration dependente). |
| **Recentes** | C | Documentos vistos/gerados recentemente (derivável no MVP). |
| **Autoria ("gerado por")** | C | Autor da geração — inexistente hoje; declarado indisponível até migration. |
| **Permissões** | P/N | Permissão de template (Registry) consumida na geração; permissão de acesso (RBAC de rota). |
| **Relacionamentos** | N | Vínculos documento↔entidade (paciente/responsável/contrato/lead), já presentes; usados para escopo e filtro. |

**Invariantes funcionais:** documento ≠ template (o Center nunca escreve em `sdp_templates`/`sdp_template_versoes`); toda ação de plataforma passa pela fachada única; nenhum dado inexistente é simulado; taxonomia é referenciada, nunca duplicada; a cadeia de versão de documento nunca toca `sdp_template_versoes`.

## 5. Modelo dos três planos

O estado de um documento é decomposto em três planos independentes, com donos distintos (ADR-014 D-03). Cada documento carrega um estado em cada plano, simultaneamente e sem colapso.

| Plano | Do que trata | Dono | O Center… |
|---|---|---|---|
| **A. Template** | ciclo da definição reutilizável | Template Registry / Studio | **lê** (visão Publicações) |
| **B. Artefato** | ciclo do arquivo/instância no catálogo | **Document Center** | **transiciona** |
| **C. Negócio** | ciclo do significado (assinatura, negociação, validade clínica) | módulos de negócio | **exibe** |

## 6. Máquina de estados

### 6.1 Plano B — Artefato (transicionado pelo Center)

Estados: **Gerado** (inicial, tríade materializada) · **Substituído** (superado por nova versão — transição disparada pelo negócio, o Center reflete) · **Arquivado** (terminal, reversível). Atributo ortogonal: **Bloqueado** (lock que suspende arquivar/regerar). **Não há estado de exclusão nem lixeira** (ADR-014 D-08).

```
 gerar (Document API — idempotente por identidade lógica)
 │
 ▼
 ┌──────────────► [ GERADO ] ◄──────── restaurar ─────────┐
 │ │ │
supersessao arquivar arquivar/restaurar
(disparada pelo │ │
 NEGOCIO) ▼ │
 │ [ ARQUIVADO ] ────────── restaurar ─────────┘
 ▼ (terminal, reversivel)
[ SUBSTITUIDO ]
(versao anterior permanece na cadeia de versoes-doc)

[ BLOQUEADO ] — atributo ortogonal (lock): suspende arquivar/regerar. Sem EXCLUSAO/LIXEIRA.
```

| Transição | Evento | Papéis | Pré-condição |
|---|---|---|---|
| ∅ → Gerado | `gerarDocumento` (idempotente) | permissão de *gerar* o template + acesso à rota | template `publicado`; contexto válido; não existir instância idêntica (senão reexibe) |
| Gerado → Substituído | supersessão disparada pelo módulo de negócio | módulo de negócio dono (Center reflete) | existe cadeia de versão de documento |
| Gerado ↔ Arquivado | arquivar / restaurar | `admin`, `coordenacao` (a confirmar) | não bloqueado |
| qualquer ↔ Bloqueado | bloquear / desbloquear | `admin`, `coordenacao` | — |

### 6.2 Plano C — Negócio (exibido pelo Center; um ciclo por tipo)

Não existe máquina única: cada tipo tem seu ciclo, já definido em `DOCUMENT_WORKFLOW_REPOSITORY.md`. O Center **lê e exibe** `documentos_gerados.status` como "Situação", sem oferecer transições de negócio.

| Tipo | Ciclo de negócio (`status`) | Dono |
|---|---|---|
| Contrato | `gerado → em_assinatura → vigente → (aditivado \| reajustado \| suspenso) → encerrado/distratado` | Contratual |
| Proposta | `rascunho → em_elaboracao → enviada → em_negociacao → aceita \| recusada` | Comercial |
| PAD | `em_elaboracao → em_validacao_tecnica → vigente → em_revisao → substituido/encerrado` | Assistencial |
| Recibo | `previsto → confirmado/baixado → recibo_gerado → arquivado` | Financeiro |
| Ata | `agendada → em_andamento → encerrada → pdf_gerado → arquivada` | módulo de origem |
| RH (Decl./Termo/Advertência/Avaliação) | varia por subtipo (`gerado → assinado → arquivado`, etc.) | RH |

### 6.3 Plano A — Template (lido pelo Center)

`rascunho → publicado → arquivado` (Registry `09` §3.4; ADR-013 para o histórico de versões). O Center lê o estado/versão publicada para a visão "Publicações" e para a identidade do documento; **nunca transiciona**.

## 7. RBAC

Reusa o mecanismo existente (`ROUTE_ROLES`/`roles.js`/`permissions.js`) sobre os papéis reais: `admin`, `financeiro`, `coordenacao`, `enfermagem`, `comercial`, `rh`, `cuidador`, `visualizacao` (não existe papel "Operacional"). Dois níveis sem sobreposição: permissão de **template** (Registry, consumida na geração) e permissão de **acesso** do Center (rota/ação).

| Papel | Visualiza | Gera/Regera idempotente | Publica | Arquiva/Restaura | Exporta (dep. Origem) | Bloqueia | Publicações (leitura) | Atalho Studio |
|---|---|---|---|---|---|---|---|---|
| `admin` | ✅ todos | ✅ | ❌ (via Studio) | ✅ | ✅ | ✅ | ✅ | ✅ |
| `coordenacao` | ✅ todos | ✅ | ❌ | ⚠️ a confirmar | ✅ | ✅ | ✅ | ✅ |
| `comercial` | ✅ (dos seus leads/clientes) | ✅ (Proposta, Contrato) | ❌ | ❌ | ✅ | ❌ | ✅ leitura | ❌ |
| `financeiro` | ✅ (Contratos, Recibos) | ⚠️ Recibo (quando houver backend) | ❌ | ❌ | ✅ | ❌ | ✅ leitura | ❌ |
| `enfermagem` | ✅ (PAD quando houver) | ❌ (até backend de PAD) | ❌ | ❌ | ✅ | ❌ | ✅ leitura | ❌ |
| `rh` | ✅ (Declarações quando houver) | ⚠️ quando houver | ❌ | ❌ | ✅ | ❌ | ✅ leitura | ❌ |
| `cuidador` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `visualizacao` | ✅ leitura (todos) | ❌ | ❌ | ❌ | ⚠️ a definir | ❌ | ✅ leitura | ❌ |

Notas: **não há coluna de exclusão** (ADR-014 D-08); **Assinatura não é ação do Center** (integração futura); ✅ em "Exporta" pressupõe origem SDP — para origem legada, segue o que a Origem declara suportar (§10). Invariantes: fail-closed (`ERR_PERMISSAO_NEGADA`); escopo por vínculo (`comercial` só vê seus vínculos); nenhuma exclusão de documento pela UI. Decisões de RBAC pendentes de aprovação do PO: abertura de acesso a `comercial`/`enfermagem` (entrada em `ROUTE_ROLES`); curadoria para `coordenacao`; exportação para `visualizacao`.

## 8. Navegação

```
Documentos (Document Center — grupo de topo na Sidebar)
├── Painel home do módulo: atalhos + resumo (KPIs de documentos gerados)
├── Todos os Documentos catálogo dos documentos gerados (ativos)
│ ├── Recentes vistos/gerados recentemente pelo usuário
│ └── Favoritos marcados pelo usuário
├── Gerar Documento wizard estruturado (Contrato/Proposta hoje; demais quando houver backend)
├── Preview tela principal da experiência (UX-06); ações resolvidas pela Origem
├── Por Categoria navegação pela taxonomia compartilhada categorias_documento
├── Publicações (leitura) qual versão de modelo está ativa por tipo → "Gerenciar modelos" leva ao Studio
├── Arquivados documentos arquivados (preservados, reversíveis)
└── Histórico do documento gerado (versões da instância, não do template)
```

Sem nó "Lixeira" (não há exclusão — ADR-014 D-08). A partir do Preview (mesmo local, UX-05): **primárias** Exportar PDF / Exportar Word / Visualizar (implícito); **secundárias** Imprimir / Duplicar / Compartilhar (limitado) / Ver Histórico; **artefato (autorizados)** Arquivar/Restaurar / Bloquear. A disponibilidade das ações de preview/export/impressão é derivada da **Origem** do documento.

## 9. Busca

**Busca textual:** por título, código do documento, paciente/cliente vinculado — consulta paginada obrigatória (DoD-06), nunca a coleção inteira.

**Filtros:** Tipo · Categoria (`categorias_documento`) · Autor ("gerado por" — indisponível até migration) · Data (período de geração) · Tags (indisponível até migration) · Versão (do modelo, leitura do Registry) · Situação de negócio (`status`) · Estado do artefato (Ativos/Arquivados) · Origem (SDP/legado) · Paciente/Cliente/Contrato vinculado. Filtros dependentes de dado inexistente aparecem desabilitados com rótulo "em breve".

## 10. Integrações

**Existentes (MVP usa só isto — nada novo):** `gerarDocumentoViaSdp`/`gerarDocumento` (gerar); `SDP.preview`/`renderizar` (visualizar); `documentExportService.exportarDocumentoPDF`/`exportarDocumentoDOCX` (exportar, Word com aviso de limitação); `SDP.print`/`imprimir` (Print Engine, CT-10); leitura de `documentos_gerados` (listar); `listarTemplates`/`obterTemplate` (Publicações, leitura).

**Abstração Origem (ADR-014 D-07) — capacidade por provedor de artefatos:**

| Ação | Origem **SDP** | Origem **legada** |
|---|---|---|
| Listar/identificar/filtrar | ✅ igual | ✅ igual |
| Visualizar (preview) | ✅ `SDP.preview` | ⚠️ exibe conteúdo pré-existente (degradação graciosa) |
| Exportar PDF/Word | ✅ Export Engine | ⚠️ caminho legado disponível ou indisponível com aviso |
| Regerar / nova versão | ✅ via fachada SDP | ❌ até o tipo ser religado (ação desabilitada com aviso) |
| Imprimir | ✅ `SDP.print` | ⚠️ conforme disponibilidade legada |

A UI deriva as ações da Origem; nunca oferece uma ação de um provedor sobre um documento de outro provedor; nunca falha silenciosamente.

**Futuras (mapeadas, não implementadas):** Workflow (dispara geração, avança negócio; Center exibe) · CRM/Comercial · Financeiro (religar Recibo) · RH (religar) · PAD/Assistencial (depende de template do PAD) · Prontuário (visão por paciente, leitura) · Portal (entrega ao cliente) · Assinatura Digital (provedor a definir) · Compartilhar/envio (canal a definir — e-mail transacional? WhatsApp via Evolution API/n8n?). Cada uma entra por decisão de produto explícita.

## 11. Backlog aprovado

Complexidade: **P** pequeno · **M** médio · **G** grande. Toda Sprint condicionada à Baseline SDP v1.2 homologada e ao DoD-01..07.

**Fase 1 — Fundação do catálogo (alta):**
- **B-01** Sidebar "Documentos" + Painel (KPIs, últimos documentos). *P*
- **B-02** "Todos os Documentos" (lista) com busca, filtros e paginação, escopada por papel. *P–M*
- **B-03** Preview dedicado + Barra de Exportação (PDF/Word) + Imprimir, resolvidos pela Origem. *P*
- **B-04** Wizard "Gerar Documento" (formulário estruturado) — Contrato/Proposta, idempotente. *M*

**Fase 2 — Organização e histórico (média):**
- **B-05** Histórico do documento gerado (timeline da instância + cadeia de versões-doc). *P–M*
- **B-06** Publicações (somente leitura). *P*
- **B-07** Ciclo do artefato: Arquivar / Restaurar (sem lixeira). *P–M*
- **B-08** Bloqueio (lock) de documento. *P–M*

**Fase 3 — Habilitadores de produto (decisão + migration, fora da SDP):**
- **B-09** Campo "gerado por" em `documentos_gerados`. *P*
- **B-10** Metadados: Tags · Favoritos · Arquivamento · Cadeia de versão de documento (separada de `sdp_template_versoes`). *M*
- **B-11** Abertura de acesso a `comercial`/`enfermagem` (entrada em `ROUTE_ROLES`). *P*

**Fase 4 — Bloqueados por decisão externa:**
- **B-12** Gerar PAD (quando houver backend/template). *G*
- **B-13** Compartilhar (envio automático — canal a definir). *G*
- **B-14** Assinatura digital (provedor a definir). *G*

Ordem recomendada: `B-01 → B-02 → B-03 → B-04` → `B-06 → B-05` → `B-09/B-10` → `B-07/B-08` → `B-11` → `B-12/B-13/B-14`.

## 12. Critérios de aceite

O módulo aplica integralmente o `DOCUMENT_CENTER_DEFINITION_OF_DONE.md` (DoD-01 a 07). Uma tela/funcionalidade só é considerada pronta quando:

- **UX (DoD-01):** segue os 8 Princípios de UX; nenhum jargão técnico da SDP exposto (UX-08); identidade completa do documento (nome, versão do modelo, data, situação); hierarquia primária/secundária de ações (UX-05).
- **Plataforma (DoD-02):** não altera Semantic Tree/engines/Registry/Publisher; não cria segundo caminho de publicação.
- **Funcional (DoD-03):** preview presente; exportação (PDF sempre; Word com aviso); estados de erro/vazio/carregamento; comportamento correto por papel; **ações derivadas da Origem** do documento.
- **Integração (DoD-04):** usa só serviços/fachadas existentes; nenhum contrato/serviço novo; gaps de dado (gerado por, tags, favoritos, cadeia de versão) permanecem fora de escopo até decisão de produto.
- **QA (DoD-05):** testes de navegação, permissão (inclusive o que é negado), renderização (sem placeholder não resolvido nem dado técnico vazando) e regressão (SDP e consumidores legados intactos).
- **Performance (DoD-06):** preview sem regressão; sem chamada duplicada por ação; listagem paginada — nunca a coleção inteira.
- **Acessibilidade (DoD-07):** navegação por teclado; ordem de foco previsível; contraste nos avisos; ícones com label acessível.

Critérios específicos desta baseline: nenhuma jornada pressupõe backend inexistente; nenhuma tela duplica responsabilidade do Document Studio; nenhuma ação de exclusão de documento; geração idempotente; capacidades resolvidas pela abstração Origem.
