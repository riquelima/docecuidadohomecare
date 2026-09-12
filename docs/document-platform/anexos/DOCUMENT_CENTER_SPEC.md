# Document Center — Especificação Funcional e Arquitetura de UX

> 2026-07-17 · Esta é uma Sprint de análise e design, não de implementação. Nenhuma linha de código de produto foi escrita, nenhuma migration criada, nenhuma tela alterada. A SDP permanece **congelada como Baseline v1.2**, em processo de homologação (Gates 1-5, ver `19_SDP_PUBLISHING.md`) — nada abaixo propõe, exige ou pressupõe qualquer alteração de Semantic Tree, Smart Layout Engine, Component Library, DocumentBuilder, Render Engine, Placeholder Engine, Export/Print Engine ou Template Registry. Toda a especificação parte do estado real do repositório em 2026-07-17, confirmado por leitura direta de código — não suposição.

> **Formalização (Baseline SDP-4 congelada, 2026-07-18):** decisões arquiteturais em **[ADR-014 — Document Center](../adrs/ADR-014-document-center.md)**; visão funcional (responsabilidades, três planos, máquina de estados, RBAC, navegação, busca, integrações, backlog, critérios de aceite) em **[DOCUMENT_CENTER_BPS.md](DOCUMENT_CENTER_BPS.md)**. Esta especificação de UX permanece a referência de telas/jornadas; o DoD (`DOCUMENT_CENTER_DEFINITION_OF_DONE.md`) permanece o filtro final de conclusão de cada Sprint.

---

## 0. Document Center não é Document Studio — distinção obrigatória

Existe hoje uma proposta de design já registrada para um módulo de nome parecido (`DDS2_DOCUMENT_STUDIO_SPEC.md`, mesma pasta), formalizada em **[ADR-015 — Document Studio](../adrs/ADR-015-document-studio.md)** e **[DOCUMENT_STUDIO_BPS.md](DOCUMENT_STUDIO_BPS.md)** (Baseline SDP-5 congelada). Antes de especificar qualquer tela nova, é preciso deixar explícito que **Document Center** e **Document Studio** são dois módulos distintos, com públicos e dados diferentes — do contrário este documento duplicaria conceitos já especificados.

| | **Document Studio** (já especificado) | **Document Center** (este documento) |
|---|---|---|
| Público | Quem cria/mantém *templates* — Administração, Coordenação, RH (papéis com acesso a `/document-studio` hoje) | Quem gera/consulta *documentos de um paciente/contrato específico* no dia a dia — Comercial, Financeiro, Coordenação, Enfermagem |
| Unidade de trabalho | Template (`sdp_templates`/`sdp_template_versoes`) — a definição reutilizável | Documento gerado (`documentos_gerados`) — a instância, para um paciente/contrato real |
| Ações centrais | Editar árvore semântica, comparar versões, publicar | Gerar, visualizar, exportar, consultar histórico do que já foi gerado |
| Publicação de nova versão de template | **Sim — é o núcleo deste módulo** | Não é feito aqui; ver ADR-DC-02 |

Duas outras telas já existentes também precisam ficar fora de escopo, para não colidir nome nem responsabilidade:

- `DocumentosPage.jsx` (rota `/documentos`) — repositório de **anexos pessoais** (RG, CPF, digitalizações por cuidadora/profissional). Não gera documentos. Mantém-se onde está.
- `GestaoDocumentosPage.jsx` (rota `/gestao-documentos`, "Modelos") — ferramenta legada que hoje concentra CRUD de templates + geração via `GerarDocumentoModal` + tabela de documentos gerados + anexos, tudo em um só lugar, sem distinção de público. É o motor que atende os 5 consumidores legados aceitos (`B13_ENCERRAMENTO.md`) e **continua existindo** — o Document Center não a substitui, é uma camada de experiência nova por cima dos mesmos dados/serviços, para quem hoje não tem nenhuma tela adequada (Comercial e Enfermagem, por exemplo, não têm rota para `/gestao-documentos` — ver §6).

**Regra prática desta especificação**: toda vez que uma jornada do Document Center tocar em "publicar novo template", a resposta é um atalho para o Document Studio, nunca uma funcionalidade paralela.

---

## 1. Princípios de UX (contrato de design)

Este capítulo é vinculante para toda implementação futura do Document Center — inclusive se feita em sprints diferentes ou por pessoas diferentes. Qualquer decisão de tela nos capítulos seguintes que conflite com um destes princípios deve ser corrigida ou ter a exceção justificada por escrito (ver nota de reconciliação ao final).

**UX-01 — O documento é o centro.**
O usuário nunca deve precisar pensar em Smart Layout, Template Registry, Publisher ou SDP. Ele pensa apenas "quero gerar um contrato".

**UX-02 — Preview antes da exportação.**
Fluxo sempre: `Documento → Preview → Exportar`. Nunca `Gerar PDF → Download → Abrir Acrobat → Descobrir erro`. Toda exportação (PDF/Word) parte de dentro do preview, nunca de uma ação "às cegas" sobre um documento ainda não visualizado.

**UX-03 — Um documento possui identidade.**
Todo documento exibido (lista ou preview) mostra: nome, versão, template utilizado, data, situação (status). Nenhuma tela mostra um documento "anônimo".

**UX-04 — Histórico é parte do documento, não um extra.**
O histórico é sempre visível a partir do próprio documento (preview), nunca uma tela isolada que exige navegação separada para ser descoberta.

**UX-05 — Ações contextuais, sem navegar por várias telas, priorizadas.**
A partir de um documento aberto, todas as ações ficam no mesmo lugar (o preview), nunca espalhadas em sub-telas que exigem "voltar" para encontrar a próxima ação — mas nem todas têm o mesmo peso visual, para o uso diário continuar simples:

- **Primárias** (sempre visíveis, em destaque): Visualizar (é o próprio preview), Exportar PDF, Exportar Word.
- **Secundárias** (acessíveis a partir do mesmo local, um nível de destaque abaixo — ex.: menu "Mais ações" ou botões secundários): Imprimir, Duplicar, Compartilhar, Ver Histórico.

A distinção é de hierarquia visual, não de disponibilidade — nenhuma ação secundária exige navegar para outra tela; ela só ocupa menos espaço/destaque que as três primárias.

**UX-06 — Preview é a tela principal; a lista é só navegação.**
A lista de documentos (`Meus Documentos`) existe para localizar um documento, não para consumi-lo. O centro da experiência é o Preview.

**UX-07 — Consistência entre tipos de documento.**
Contrato, Proposta, PAD, Declaração, Recibo seguem exatamente o mesmo padrão de interação (mesma estrutura de preview, mesmas ações contextuais, mesmo padrão de identidade) — mesmo que hoje só Contrato e Proposta tenham backend pronto (ver §2).

**UX-08 — Zero conhecimento técnico exposto ao usuário de negócio.**
Nenhuma tela do Document Center menciona SDP, Publisher, Registry, Smart Layout ou Component Library. Esses termos pertencem exclusivamente à administração técnica (Document Studio, documentação de arquitetura).

### Nota de reconciliação — UX-08 vs. "Indicador de versão da SDP" (§5)

O pedido original de inventário de componentes desta especificação incluía um "Indicador da versão da SDP" como componente do Document Center. Isso conflita diretamente com UX-08. Resolução: esse indicador **não pertence ao Document Center** — versão de plataforma (`DDS_VERSION`) é informação de administração técnica, não de negócio. O que sobrevive de identidade de documento é o "Indicador de versão do **Template**" (UX-03: "template utilizado"), sempre em linguagem de negócio (ex.: "Contrato Particular de Serviços — v2"), nunca com jargão de arquitetura (nunca "SDP v1.2" ou "Template Registry"). Ver ajuste em §5.

---

## 2. Jornadas do usuário

Cada jornada foi confrontada com o estado real do backend (SDP + `documentos_gerados` + serviços de export) antes de ser desenhada — nenhuma jornada abaixo pressupõe uma API que não existe.

| Jornada | Estado do backend hoje | O que a UI precisa fazer |
|---|---|---|
| **Gerar Contrato** | ✅ Pronto — `gerarDocumentoViaSdp('contrato-particular-servicos',...)`, Smart Layout v1.2 (pós-Gate de homologação) | Formulário estruturado (paciente/contrato já vinculados, sem JSON colado) → preview → confirmar |
| **Gerar Proposta** | ✅ Pronto — `gerarDocumentoViaSdp('piloto-proposta-comercial',...)`, Smart Layout v1.2 | Idem, vinculado a Lead/Cliente |
| **Gerar PAD** | ❌ Não existe hoje — `PlanoAssistencialPage`/`PlanoFormModal` são CRUD clínico puro, sem nenhuma geração de documento (nem via SDP, nem via legado). Migração de template pendente (ver `AUDITORIA_INTEGRACAO_SDP.md`) | Jornada especificada como **preparada, não implementável ainda** — depende de decisão de produto sobre o template do PAD, fora do escopo da SDP atual. Backlog, não Sprint imediata (ver §10) |
| **Visualizar documento** | ✅ Pronto — mesmo padrão de `ContratoViewModal`/`PropostaViewModal` (HTML renderizado via `SDP.preview`) | Painel de preview dedicado (ver wireframe §4.3) |
| **Exportar PDF** | ✅ Pronto — `documentExportService.exportarDocumentoPDF`, Export Engine da SDP (`pdf.js`, `implementado: true`) | Botão de exportação dentro do preview |
| **Exportar Word** | ⚠️ Funciona, com limitação conhecida — `documentExportService.exportarDocumentoDOCX` gera `.doc` compatível (técnica HTML+namespaces do Word), não OOXML real (, item 25). O exportador `docx.js` da própria SDP está **não implementado** (`implementado: false`, gate G-AR15) — hoje quem exporta Word é o serviço legado, não a SDP | Botão visível e funcional, com um aviso curto ("compatível com Word; edição avançada pode variar") — nunca escondido, mesma recomendação já registrada em `DDS2_DOCUMENT_STUDIO_SPEC.md` Etapa 8 |
| **Compartilhar** | ❌ Não existe nenhum mecanismo de envio hoje — o exportador `email.js` da SDP apenas monta o artefato (corpo + anexos), não envia; não há geração de link nem token em nenhuma camada | **Decisão de produto pendente antes de virar item de backlog real** — ver ADR-DC-03. Nesta especificação, "Compartilhar" é desenhado apenas como "baixar e anexar manualmente" (reaproveita export existente), não como envio automático |
| **Consultar histórico** | ⚠️ Parcial — a aba "Documentos Gerados" de `GestaoDocumentosPage.jsx` já lista Título/Template/Paciente/Status/Data; falta o campo "gerado por" (nenhuma migration de `documentos_gerados` grava o usuário) e falta uma tela dedicada fora da ferramenta admin legada | Lista dedicada por paciente/contrato, reaproveitando os campos que já existem; "gerado por" fica marcado como indisponível até um novo campo existir (não inventar o dado) |
| **Publicar nova versão do template (administrador)** | ✅ Pronto, mas em outro módulo — `SDP.updateTemplate`/`SDP.publishTemplate` (facade) + Publisher oficial (`documentos-sdp/publisher/`, ver `19_SDP_PUBLISHING.md`) já resolvem isso | **Não é uma tela do Document Center** — um atalho/card visível apenas para quem tem papel de administração de templates, levando para o Document Studio (ou, hoje, para `/gestao-documentos` enquanto o Studio não é implementado) |

---

## 3. Arquitetura da interface (páginas)

```
Salutis Care OS
└── Documentos ★ NOVO GRUPO/ROTA — Document Center
 ├── Painel (home do módulo — atalhos + resumo)
 ├── Meus Documentos (lista — escopo por papel, ver §7)
 ├── Gerar Documento (wizard estruturado — Contrato/Proposta hoje; PAD quando existir backend)
 ├── Preview (aberto a partir de Meus Documentos ou logo após gerar)
 ├── Histórico (versões DO DOCUMENTO gerado — não do template)
 └── Publicações (somente leitura — qual versão de template está ativa por categoria;
 ação de publicar fica no Document Studio)
```

Páginas explicitamente **fora** desta especificação, por já pertencerem a outro módulo: Editor de template, Biblioteca de Cláusulas, Configurações de template/categoria (todas em `DDS2_DOCUMENT_STUDIO_SPEC.md`).

---

## 4. Wireframes de baixa fidelidade

Caixas e rótulos apenas — sem código, sem estilo, mesma convenção já usada nos diagramas de `DDS2_DOCUMENT_STUDIO_SPEC.md`.

### 4.1 Painel (Dashboard do Document Center)

```
┌──────────────────────────────────────────────────────────────────┐
│ Documentos [+ Gerar ▾] │
├──────────────────────────────────────────────────────────────────┤
│ ┌───────────────┐ ┌───────────────┐ ┌───────────────┐ │
│ │ Gerados (mês) │ │ Pendentes │ │ Word/PDF hoje │ │
│ │ 42 │ │ revisão: 3 │ │ 31 / 42 │ │
│ └───────────────┘ └───────────────┘ └───────────────┘ │
│ │
│ Últimos documentos gerados │
│ ┌────────────────────────────────────────────────────────────┐ │
│ │ Contrato — Antonio Souza Lima gerado há 2h [Ver] │ │
│ │ Proposta — Família Andrade gerado há 5h [Ver] │ │
│ │ Contrato — Maria Fernandes gerado ontem [Ver] │ │
│ └────────────────────────────────────────────────────────────┘ │
│ │
│ [Card: Administração de Templates] → visível só p/ admin/coord. │
└──────────────────────────────────────────────────────────────────┘
```

### 4.2 Meus Documentos (lista)

```
┌──────────────────────────────────────────────────────────────────┐
│ Meus Documentos [Buscar...........] [Filtros]│
├──────────────────────────────────────────────────────────────────┤
│ Tipo ▾ Paciente/Cliente ▾ Status ▾ Período ▾ │
├──────────────────────────────────────────────────────────────────┤
│ Título Tipo Status Gerado em Ações │
│ Contrato #0142 Contrato Gerado 17/07/2026 ⋮ │
│ Proposta 2026/PC-089 Proposta Aprovado 16/07/2026 ⋮ │
│... │
├──────────────────────────────────────────────────────────────────┤
│ Estado vazio: "Nenhum documento encontrado. [Gerar o primeiro]" │
└──────────────────────────────────────────────────────────────────┘
```

### 4.3 Preview (UX-06 — tela principal da experiência)

```
┌──────────────────────────────────────────────────────────────────┐
│ ← Voltar Contrato #0142 — Antonio Souza Lima │
│ Modelo: Contrato Particular de Serviços — v2 · Situação: Gerado │ ← identidade (UX-03)
├──────────────────────────────────────────────────────────────────┤
│ [Desktop] [Impressão] │
├──────────────────────────────────────────────────────────────────┤
│ │
│ (documento renderizado — HTML/paginado) │
│ │
├──────────────────────────────────────────────────────────────────┤
│ [Exportar PDF] [Exportar Word ⚠] ⋯ Mais ações ▾ │ ← primárias em destaque
│ ┌────────────┐│ (UX-05)
│ │ Imprimir ││ ← secundárias
│ │ Duplicar ││ (mesmo local,
│ │ Compartilhar│ um nível abaixo)
│ │ Ver Histórico│
│ └────────────┘│
└──────────────────────────────────────────────────────────────────┘
```

Nenhum rótulo desta tela usa "SDP"/"Registry"/"Smart Layout"/"Template Registry" (UX-08) — "Modelo" é o termo de negócio equivalente a "template", já usado hoje em `/gestao-documentos` ("Modelos"). Visualizar não aparece como botão porque é o próprio estado da tela (o documento já está sendo visualizado) — é a terceira ação primária de UX-05, sempre satisfeita implicitamente pelo preview.

### 4.4 Histórico (do documento gerado — não do template)

```
┌──────────────────────────────────────────────────────────────────┐
│ Histórico — Contrato #0142 │
├──────────────────────────────────────────────────────────────────┤
│ ● Gerado 17/07/2026 status: gerado │
│ ● Regenerado — (se o template usado foi republicado) │
│ ● Status: aprovado 18/07/2026 │
│ │
│ Nota: "gerado por" indisponível — campo não existe ainda em │
│ documentos_gerados (ver §8, gap conhecido) │
└──────────────────────────────────────────────────────────────────┘
```

### 4.5 Publicações (somente leitura)

```
┌──────────────────────────────────────────────────────────────────┐
│ Publicações — versão ativa por tipo de documento │
├──────────────────────────────────────────────────────────────────┤
│ Contrato Particular de Serviços v2 publicado 17/07/2026 │
│ Proposta Comercial v2 publicado 17/07/2026 │
│ PAD — sem template SDP ainda │
│ │
│ [Gerenciar templates] → leva ao Document Studio (ou legado) │
└──────────────────────────────────────────────────────────────────┘
```

### 4.6 Gerar Documento (wizard)

```
┌──────────────────────────────────────────────────────────────────┐
│ Gerar Documento Passo 2 de 3 │
├──────────────────────────────────────────────────────────────────┤
│ 1. Tipo de documento → 2. Dados → 3. Revisar e gerar │
│ │
│ Paciente: Antonio Souza Lima (vinculado automaticamente) │
│ Contrato: #0142 │
│ [demais campos do formulário estruturado — substitui JSON cru] │
│ │
│ [Voltar] [Avançar →] │
└──────────────────────────────────────────────────────────────────┘
```

---

## 5. Inventário de Componentes

Mesma convenção de `DDS2_DOCUMENT_STUDIO_SPEC.md` Etapa 4 — **Reaproveitável** (já existe em `@/components/ui/*` ou padrão maduro) vs. **Novo**.

| Componente | Status | Observação |
|---|---|---|
| Card de Documento | Reaproveitável | `@/components/ui/card` — mesmo padrão de linha usado em `GestaoDocumentosPage.jsx` (tabela) pode virar variante "card" para a lista |
| Timeline de Versões (do documento gerado) | Novo | Não existe hoje; distinto do "History Timeline" já pedido para o Document Studio (aquele é de *template*, este é de *documento gerado* — dados diferentes, componente pode ser o mesmo padrão visual reaproveitado entre os dois módulos) |
| Painel de Metadados | Reaproveitável (padrão) | Mesmo padrão de `ModalSection`/`ModalField` (`BaseModal.jsx`), já maduro |
| Preview | Reaproveitável (base) | O `iframe`/`dangerouslySetInnerHTML` já usado em `GerarDocumentoModal`/`ContratoViewModal` é a base; alternância Desktop/Impressão é ajuste pequeno, não componente novo |
| Barra de Exportação | Reaproveitável | Botões "Gerar Word"/"Gerar PDF" já existem em `ContratoViewModal`/`PropostaViewModal` — Document Center reaproveita o mesmo padrão, não recria |
| Duplicar (ação) | Reaproveitável | UX-05 pede essa ação contextual — implementável reaproveitando a mesma `gerarDocumentoViaSdp` com o `contextoRaw`/`extras` do documento original pré-preenchido no wizard; nenhum serviço novo |
| Imprimir (ação) | Reaproveitável | `SDP.print`/`imprimir` (facade) já existe e já é testado (Print Engine, CT-10) — só falta o botão na UI |
| Painel de Aprovação | Novo (conceito) | `documentos_gerados.status` já tem os valores (`aprovado`, `em_revisao`, etc.) — falta UI de transição de status; **não** confundir com `ApprovalBlock` da Component Library (esse é dentro do documento renderizado, não da tela) |
| Histórico (lista) | Reaproveitável | Mesmo padrão de tabela já usado na aba "Documentos Gerados" de `GestaoDocumentosPage.jsx` |
| ~~Indicador de versão da SDP~~ | **Removido — conflita com UX-08** | Ver "Nota de reconciliação" em §1. `DDS_VERSION` é informação de administração técnica; não aparece em nenhuma tela do Document Center |
| Indicador de versão do Template | Reaproveitável (padrão), reformulado | Mesmo padrão de `Badge` já usado para `estado`/versão em `DocumentStudioPage.jsx` — mas o rótulo é sempre em linguagem de negócio ("Contrato Particular de Serviços — v2"), nunca menciona SDP/Registry (UX-08) |
| Busca | Reaproveitável | `@/components/ui/input` + filtro, padrão já maduro |
| Filtros (Tipo/Status/Período) | Reaproveitável | `@/components/ui/select`, padrão já maduro |
| Breadcrumb | Reaproveitável | `RouteBreadcrumb.jsx`/`@/components/ui/breadcrumb` |
| Tabs (Desktop/Impressão no preview) | Reaproveitável | `@/components/ui/tabs` |
| Modal (wizard de geração) | Reaproveitável | `BaseModal.jsx` — mesmo padrão de `GerarDocumentoModal`/`GerarContratoModal` |
| EmptyState | Reaproveitável | `@/components/ui/empty` já existe como primitiva |
| Loading/Skeleton | Reaproveitável | `@/components/ui/spinner`, `@/components/ui/skeleton` |
| Aviso de limitação (Word) | Novo (pequeno) | Um `Alert`/tooltip reaproveitando `@/components/ui/alert`, sem componente novo — só o texto/condição é novo. Texto sempre em linguagem de negócio ("compatível com Word; edição avançada pode variar"), nunca cita "SDP" ou "G-AR15" (UX-08) |

---

## 6. UX — padrões de interação

- **Navegação**: item de topo "Documentos" na Sidebar, mesmo nível de Comercial/Assistência/Financeiro — mesmo mecanismo de filtragem por papel (`podeAcessar()`) já usado por todos os grupos existentes, sem mudança de arquitetura de permissões.
- **Breadcrumbs**: `Documentos > Meus Documentos > [Título do documento]` — reaproveita `RouteBreadcrumb.jsx`.
- **Filtros**: Tipo (Contrato/Proposta/PAD quando existir), Status (`documentos_gerados.status`, os 8 valores já existentes), Paciente/Cliente vinculado, Período.
- **Pesquisa**: por título, paciente, código do documento — mesmo padrão de busca já usado em `DocumentStudioPage.jsx`/`GestaoDocumentosPage.jsx`.
- **Ordenação**: por data de geração (padrão, mais recente primeiro), por status.
- **Ações contextuais, priorizadas** (UX-05 — todas a partir do preview, sem trocar de tela):
 - *Primárias* (sempre visíveis, em destaque): Visualizar (implícito — é o próprio preview), Exportar PDF, Exportar Word.
 - *Secundárias* (mesmo local, um nível de destaque abaixo — ex.: menu "Mais ações"): Imprimir, Duplicar, Compartilhar (escopo limitado — ADR-DC-03), Ver Histórico.
 - Na lista (`Meus Documentos`), o menu de linha (⋮) reflete a mesma hierarquia — nunca um conjunto de ações diferente do preview (consistência, UX-07). "Excluir" nunca aparece para papéis que não sejam admin (ver §7).
- **Estado vazio**: "Nenhum documento encontrado" com atalho direto para "Gerar o primeiro" — reaproveita `EmptyState`.
- **Estado de carregamento**: skeleton de linhas na lista, spinner no preview — padrões já existentes, sem componente novo.
- **Estado de erro**: mensagem explícita quando a geração falhar (ex.: placeholder obrigatório sem valor — o Placeholder Engine já retorna erro nomeado `ERR_PLACEHOLDER_NAO_RESOLVIDO`); a UI deve mostrar qual campo falta, em linguagem de negócio (nunca o código do erro cru, nunca "Placeholder Engine" — UX-08) — o dado para isso já existe no backend, só falta a tela traduzir.

---

## 7. Permissões por papel

**Correção necessária em relação ao pedido original**: os papéis reais do sistema (`apps/web/src/lib/roles.js`, `ROLES`) são `admin`, `financeiro`, `coordenacao`, `enfermagem`, `comercial`, `rh`, `cuidador`, `visualizacao` — não existe um papel chamado "Operacional" (esse é um **módulo** de permissão, `MODULES.OPERACIONAL`, não um papel de usuário). O papel mais próximo do "Operacional" citado no pedido é `coordenacao` (gestão operacional completa, `permissions.js`).

Hoje, acesso a QUALQUER tela documental (`/documentos` [anexos], `/gestao-documentos`, `/biblioteca-componentes`, `/document-studio`) está restrito a `['admin', 'coordenacao', 'rh']` (mais `financeiro` só na tela de anexos) — **nem `comercial` nem `enfermagem` têm hoje acesso a nenhuma tela de documentos**, apesar de serem justamente os papéis que mais geram Contrato/Proposta (Comercial) e que se beneficiariam de consultar PAD gerado (Enfermagem) quando esse backend existir. Isso precisa ser uma decisão explícita, não uma herança silenciosa das rotas atuais.

| Papel | Painel | Meus Documentos | Gerar | Preview | Exportar PDF/Word | Histórico | Publicações (leitura) | Atalho p/ Document Studio |
|---|---|---|---|---|---|---|---|---|
| `admin` | ✅ | ✅ (todos) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `coordenacao` | ✅ | ✅ (todos) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `comercial` | ✅ (novo acesso) | ✅ (só Propostas/Contratos que gerou ou dos seus leads/clientes) | ✅ (Proposta, Contrato) | ✅ | ✅ | ✅ (dos seus) | ✅ (leitura) | ❌ |
| `financeiro` | ✅ (novo acesso) | ✅ (Contratos, Recibos quando existir) | ⚠️ (Recibo, quando o backend existir — hoje nenhum) | ✅ | ✅ | ✅ | ✅ (leitura) | ❌ |
| `enfermagem` | ✅ (novo acesso) | ✅ (PAD quando existir) | ❌ (até existir backend de PAD) | ✅ | ✅ | ✅ | ✅ (leitura) | ❌ |
| `rh` | ✅ (já tem acesso hoje) | ✅ (Declarações, quando existir) | ⚠️ (quando existir) | ✅ | ✅ | ✅ | ✅ (leitura) | ❌ |
| `cuidador` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `visualizacao` | ✅ (leitura) | ✅ (leitura, todos) | ❌ | ✅ | ❌ (só visualizar, não exportar — a definir) | ✅ (leitura) | ✅ (leitura) | ❌ |

"Excluir documento gerado" não aparece em nenhuma coluna — decisão consciente: nenhum papel exclui documento gerado pela UI do Document Center (auditoria/rastreabilidade); arquivamento, se necessário, é ação distinta de exclusão (mesmo princípio já usado no Template Registry, `arquivarTemplate`).

---

## 8. Integração — apenas serviços já existentes

Confirmação item a item de que nada abaixo exige API nova, alteração de arquitetura ou mudança na SDP:

- **Gerar documento**: `gerarDocumentoViaSdp(codigoSdp, contextoRaw, extras)` — já existe, já é o caminho usado por `ContratoViewModal`/`PropostaViewModal`/`workflowExecutor`. Document Center reaproveita a mesma função, com um formulário estruturado no lugar do JSON colado (o formulário é UI nova; a chamada ao backend é a mesma).
- **Visualizar**: `SDP.preview`/`renderizar` via a mesma fachada.
- **Exportar PDF**: `documentExportService.exportarDocumentoPDF` (já existe).
- **Exportar Word**: `documentExportService.exportarDocumentoDOCX` (já existe, com a limitação conhecida do item 25 — comunicada na UI, não escondida).
- **Imprimir**: `SDP.print`/`imprimir` (facade, já existe, Print Engine com paginação testada — CT-10).
- **Duplicar**: reaproveita `gerarDocumentoViaSdp` com o `contextoRaw`/`extras` do documento original — nenhuma função nova.
- **Listar/consultar documentos gerados**: leitura direta da coleção `documentos_gerados` (já existe, já populada pelos fluxos atuais).
- **Publicações (somente leitura)**: `listarTemplates()`/`obterTemplate()` (facade `@/lib/sdp`, já existe) — Document Center só lê, nunca chama `atualizarTemplate`/`publicarTemplate`.

**Gaps identificados que NÃO são resolvidos por esta especificação** (ficam registrados como decisão de produto pendente, não como código a implementar agora):

1. **Campo "gerado por"** — `documentos_gerados` não tem relação com `users` em nenhuma migration. Precisaria de uma migration nova (fora da SDP, na camada de produto) antes de a coluna "gerado por" existir de verdade.
2. **Compartilhar (envio)** — nenhum serviço de envio existe; ver ADR-DC-03.
3. **PAD** — nenhum backend de geração existe; ver linha correspondente em §2.
4. **Acesso de `comercial`/`enfermagem`** às rotas documentais — hoje bloqueado por `ROUTE_ROLES`; abrir isso é uma mudança de configuração de permissões (arquivo de produto, não SDP), não uma nova funcionalidade — mas precisa de decisão explícita antes da implementação (quem aprova isso?).

---

## 9. ADR — decisões desta especificação

**ADR-DC-01 — Document Center e Document Studio são módulos distintos.**
Contexto: o pedido original poderia ser lido como uma extensão do Document Studio. Decisão: são dois módulos com públicos, unidade de dado (template vs. documento gerado) e ações centrais diferentes — ver §0. Consequência: nenhuma tela deste documento duplica uma tela já especificada em `DDS2_DOCUMENT_STUDIO_SPEC.md`.

**ADR-DC-02 — "Publicar nova versão de template" não é uma tela do Document Center.**
Contexto: o pedido original lista essa jornada como parte do módulo. Decisão: é responsabilidade do Document Studio (UI) e do Publisher oficial (`documentos-sdp/publisher/`, CLI) — o Document Center oferece apenas um atalho/card de navegação para quem tem permissão de administração de templates. Motivo: evitar um segundo caminho de publicação, o que violaria a garantia de "fonte única" já estabelecida pelo Template Registry (B8) e pelo Gate de homologação em andamento.

**ADR-DC-03 — "Compartilhar" fica como decisão de produto pendente, não como funcionalidade implementada.**
Contexto: não existe nenhum mecanismo de envio (e-mail/link) hoje; construir um agora violaria a restrição "não criar novos serviços" desta fase. Decisão: a jornada é desenhada apenas como "baixar e anexar manualmente" (reaproveitando export já existente); a decisão sobre envio automático (via SDP `email.js` + um serviço de envio real, hoje inexistente) fica registrada como item de backlog de baixa prioridade, condicionado a uma decisão de produto sobre COMO enviar (e-mail transacional? WhatsApp via Evolution API/n8n, já cogitado no roadmap de IA operacional do CLAUDE.md deste projeto? Isso é decisão do PO, não desta especificação).

**ADR-DC-04 — Extensão de acesso a `comercial`/`enfermagem` é mudança de configuração, não de arquitetura.**
Contexto: hoje nenhuma rota documental está aberta a esses papéis. Decisão: abrir acesso ao Document Center (não ao Document Studio nem ao `/gestao-documentos` legado) para `comercial` e `enfermagem` é apenas uma entrada nova em `ROUTE_ROLES` — mesmo mecanismo já existente, sem mudança de `permissions.js`/`roles.js`. Fica registrado como decisão a confirmar antes da implementação (não uma alteração já aprovada).

**ADR-DC-05 — Jornada "Gerar PAD" é aspiracional nesta especificação.**
Contexto: não existe hoje nenhum backend de geração de PAD (nem SDP, nem legado). Decisão: a jornada é especificada (formulário, preview, export) para ficar pronta quando o backend existir, mas não entra no backlog imediato de implementação — depende de uma decisão de produto anterior (qual o template do PAD, e se ele será migrado para a SDP), já registrada como pendência em `AUDITORIA_INTEGRACAO_SDP.md`.

**ADR-DC-06 — Separação de responsabilidades entre Document Center e Document Studio (registro formal).**
Consolida, em formato de ADR autônomo, a decisão já estabelecida em §0 e ADR-DC-01/02 — para quem consultar apenas o log de ADRs sem ler o corpo do documento.

- **Contexto**: existia o risco de concentrar geração de documentos (uso operacional diário) e administração de templates (autoria/versionamento/publicação, uso técnico/administrativo) na mesma interface, criando um módulo "Frankenstein" com dois públicos e dois modelos de dado incompatíveis.
- **Decisão**: separar em dois módulos independentes.
 - **Document Center** (este documento): geração de documentos, preview, exportação, histórico do documento gerado, compartilhamento (escopo limitado, ADR-DC-03). Opera sobre `documentos_gerados` — a instância, para um paciente/contrato real.
 - **Document Studio** (`DDS2_DOCUMENT_STUDIO_SPEC.md`): criação de templates, versionamento, publicação, biblioteca de componentes/cláusulas, administração da plataforma documental. Opera sobre `sdp_templates`/`sdp_template_versoes` — a definição reutilizável.
- **Consequências**:
 - Usuários operacionais (Comercial, Financeiro, Enfermagem, Coordenação no dia a dia) nunca visualizam conceitos técnicos da SDP (UX-08) — só interagem com documentos e modelos, em linguagem de negócio.
 - Administradores/mantenedores de template têm uma interface própria (Document Studio) para publicação e versionamento, sem competir por espaço de tela com o fluxo operacional.
 - A evolução de templates (nova versão, nova regra editorial, novo componente) não impacta a experiência de quem só gera/consulta documentos — o Document Center consome a versão publicada mais recente sem precisar saber que ela mudou.
 - Nenhuma tela replica a mesma ação em dois lugares — "publicar" só existe no Document Studio (ou no Publisher/CLI); "gerar/exportar/duplicar" só existe no Document Center.

---

## 10. Backlog priorizado

1. **Alta prioridade** — Sidebar "Documentos" + Painel (Dashboard) + Meus Documentos (lista), escopados a Contrato/Proposta (os dois únicos com backend pronto e homologado).
2. **Alta prioridade** — Wizard de geração com formulário estruturado (substitui o padrão de JSON colado/campos soltos dos modais atuais) para Contrato/Proposta.
3. **Alta prioridade** — Preview dedicado com exportação PDF/Word (reaproveita serviços já existentes).
4. **Média prioridade** — Histórico do documento gerado (reaproveita dado de `documentos_gerados`, sem campo "gerado por" até essa migration existir).
5. **Média prioridade** — Publicações (somente leitura) — depende só de leitura da fachada, baixo risco.
6. **Média prioridade / decisão pendente** — Abertura de acesso para `comercial`/`enfermagem` (ADR-DC-04) — depende de aprovação antes de virar item de implementação.
7. **Baixa prioridade / decisão pendente** — Campo "gerado por" em `documentos_gerados` (nova migration de produto, fora da SDP).
8. **Baixa prioridade / decisão pendente** — Compartilhar (envio automático) — ver ADR-DC-03.
9. **Bloqueado por decisão externa** — Gerar PAD — depende da migração do template de PAD para a SDP (fora do escopo desta especificação e do ciclo atual da SDP).

### Estimativa relativa

| Bloco | Estimativa |
|---|---|
| Sidebar + Painel | Pequeno |
| Meus Documentos (lista) | Pequeno–Médio |
| Wizard de geração estruturado | Médio (um formulário por tipo de documento) |
| Preview + Exportação | Pequeno (reaproveita quase tudo) |
| Histórico do documento | Pequeno–Médio |
| Publicações (leitura) | Pequeno |
| Abertura de permissões | Pequeno (config), mas depende de decisão de produto |
| Campo "gerado por" | Pequeno (1 migration + 1 coluna), depende de decisão |
| Compartilhar (envio real) | Grande — depende de serviço externo ainda não escolhido |
| Gerar PAD | Grande — depende de trabalho de template ainda não iniciado |

---

## 11. Fluxograma de navegação

```
Salutis Care OS (Dashboard geral)
 │
 ▼
Documentos (Document Center — novo grupo de topo)
 │
 ▼
 Painel ──────────────┐
 │ │
 ▼ ▼
 Meus Documentos [Card admin] → Document Studio / gestão de templates
 │ (fora deste módulo — ADR-DC-02)
 ├──────────────┬───────────────┐
 ▼ ▼ ▼
 Gerar Ver (Preview) Publicações (leitura)
 │ │ ▲ UX-06: tela principal da experiência
 ▼ │
 Formulário ├── PRIMÁRIAS (sempre em destaque)
 estruturado │ ├── Exportar PDF
 │ │ └── Exportar Word (com aviso)
 │ │
 │ └── SECUNDÁRIAS (mesmo local, um nível abaixo)
 │ ├── Imprimir
 │ ├── Duplicar
 │ ├── Compartilhar (escopo limitado)
 │ └── Ver Histórico (do documento)
 ▼
 Preview → Confirmar → Documento gerado (entra em Meus Documentos)
```

---

## 12. Critérios de aceite e restrições reafirmadas

**Critérios de aceite** (para esta especificação ser considerada pronta para validação do PO):

- Toda jornada do pedido original está mapeada, com estado real do backend (pronto / parcial / pendente) — nenhuma jornada foi especificada como se o backend já existisse quando não existe (PAD, Compartilhar).
- Nenhuma tela duplica uma responsabilidade já especificada em `DDS2_DOCUMENT_STUDIO_SPEC.md` (checado item a item em §0 e ADR-DC-01/02).
- Toda integração listada em §8 usa exclusivamente serviços/fachadas já existentes — nenhuma API nova, nenhum serviço novo, nenhuma alteração de Smart Layout/Component Library/Document Engine/Publisher.
- Toda divergência entre o pedido original e a realidade do código (papéis, acesso por rota, disponibilidade de PAD/Compartilhar) foi explicitada, não silenciada.
- Todas as telas e wireframes (§4) respeitam os 8 Princípios de UX (§1) — em particular UX-08 (zero jargão técnico exposto), cuja violação no pedido original ("Indicador de versão da SDP") foi identificada e corrigida (nota de reconciliação, §1), e UX-05 (ações contextuais no mesmo lugar), refletida no preview (§4.3) e no fluxograma (§11).

**Restrições reafirmadas**: nenhum código foi implementado nesta especificação. Nenhuma migration foi criada. A SDP permanece na Baseline v1.2, congelada, aguardando os 5 Gates de homologação (`19_SDP_PUBLISHING.md`) — este documento não inicia nem pressupõe o início de qualquer implementação; fica pronto para virar Sprint de implementação **somente depois** de a Baseline v1.2 ser formalmente homologada, conforme já acordado.
