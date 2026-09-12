# ADR-014 — Document Center

> 2026-07-18 · Status: **Aceita** (Baseline SDP-4 congelada). Série oficial da SDP (`13_ADR/`). Numeração seguinte a **ADR-013 — Semântica do Histórico de Versões**. Consolida e eleva as decisões locais **ADR-DC-01 a 06** de `DOCUMENT_CENTER_SPEC.md`. **Cláusulas afetadas:** nenhuma cláusula `SC-*` é alterada — SC-ARQ-02 (fachada única), SC-ARQ-08 (`documentos_gerados` fora da SDP), SC-ARQ-03/CT-07 (árvore como registro canônico) e SC-DS-02 (sem estilo) são **respeitadas**, não modificadas. **Nenhuma linha de código foi escrita por esta ADR.**
>
> Escopo desta ADR: **apenas decisões arquiteturais.** A visão funcional (modelo dos três planos detalhado, máquina de estados, RBAC, navegação, busca, integrações, backlog e critérios de aceite) está em `DOCUMENT_CENTER_BPS.md` — este documento não a repete.

---

## Contexto

A SDP (Salutis Document Platform) possui o **Template Registry** (catálogo, versionamento e publicação de *templates*) e o mecanismo de geração da **Document API** (`gerarDocumento`, materialização da tríade G-AR08) que grava instâncias em `documentos_gerados` — registro de negócio **fora** da SDP (SC-ARQ-08). Faltava um módulo que organizasse essas **instâncias** para o uso operacional diário: localizar, visualizar, exportar, imprimir, arquivar e auditar documentos já gerados, para Comercial, Financeiro, Coordenação, Enfermagem e RH.

Já existiam dois artefatos de produto para esse módulo — `DOCUMENT_CENTER_SPEC.md` (especificação de UX) e `DOCUMENT_CENTER_DEFINITION_OF_DONE.md` (governança, DoD-01 a 07) — mas faltava a decisão arquitetural formal na série oficial de ADRs. A leitura direta do repositório (`AUDITORIA_INTEGRACAO_SDP.md`) estabeleceu dois fatos vinculantes: (a) `documentos_gerados` é populada por **mais de um motor de geração** — SDP (Contrato/Proposta) e `DocumentEngine` legado (PAD/Recibo/Declaração); (b) diversos dados de organização (autor, tags, favoritos, cadeia de versão de documento) **não existem** hoje em `documentos_gerados`.

## Problema

O pedido de abertura do módulo, ao exemplificar estados (Rascunho/Em revisão/Publicado/Arquivado/Obsoleto/Bloqueado) e uma navegação com "Publicados/Rascunhos/Lixeira", induzia a **fundir dois catálogos distintos** (documentos × templates) e **três planos de estado distintos** (template × artefato × negócio) num único módulo — o erro de arquitetura que a plataforma exige evitar. Some-se a isso o risco de o módulo assumir **origem de geração uniforme** (quebrando diante dos documentos legados já existentes), reimplementar **regra de negócio** (ciclo de vida por tipo), duplicar **versionamento** e **taxonomia** já existentes, e introduzir **exclusão** de documento contra a rastreabilidade já decidida na spec de UX aprovada (§7).

A decisão arquitetural precisa fixar as fronteiras que impedem cada um desses colapsos, de forma escalável para centenas de templates, milhares de documentos e dezenas de módulos.

## Decisão

Adota-se o **Document Center como camada de experiência (consumidor) sobre `documentos_gerados`**, formalizada nas decisões vinculantes abaixo.

**D-01 — Consumidor via fachada única.** O Document Center é um consumidor da plataforma; não possui persistência de plataforma nem toca engines/collections da SDP. Toda interação com a plataforma passa pela Document API (SC-ARQ-02).

**D-02 — Separação de catálogos.** O Document Center gerencia **documentos gerados** (instâncias); **não** gerencia templates. Templates permanecem no Template Registry (dados) e no Document Studio (autoria). O Center **consome o Registry apenas em leitura** e **nunca** oferece um segundo caminho de publicação (consolida ADR-DC-01/02/06; DoD-02).

**D-03 — Modelo de três planos de estado.** O estado de um documento é decomposto em três planos com donos distintos: **Template** (dono: Registry — o Center lê), **Artefato** (dono: Document Center — o Center transiciona) e **Negócio** (dono: módulos de negócio — o Center exibe). Um documento carrega um estado em cada plano simultaneamente, sem colapso. O Center transiciona **apenas** o plano do artefato.

**D-04 — Supersessão é ato de negócio.** A criação de uma nova versão de um documento (aditivo, revisão, reemissão) e a consequente marcação da anterior como superada é **decisão e disparo do módulo de negócio dono**. O Document Center **reflete** essa transição; **não a decide**. "Regerar" no Center é reexecução técnica idempotente, nunca decisão de supersessão.

**D-05 — Versionamento de documento separado do de template.** A "Versão do Documento" é uma cadeia **append-only** na camada de produto (auto-referência em `documentos_gerados` **ou** coleção companheira), **estruturalmente separada de `sdp_template_versoes`**. Não existe caminho pelo qual versionar um documento toque o versionamento de template. Cada versão de documento fotografa, via tríade materializada (G-AR08), a versão de template que consumiu.

**D-06 — Geração idempotente.** A geração de documento é idempotente por **identidade lógica** (vínculo + tipo + versão-de-modelo-alvo + contexto). Geração manual (Center) e automática (Workflow) para a mesma identidade lógica **resolvem para a mesma instância ou reexibem a existente — nunca uma duplicata silenciosa**. Uma nova versão só nasce por decisão de negócio (D-04).

**D-07 — Agnosticismo à tecnologia de geração (abstração Origem).**
*Decisão formal:*
> **O Document Center é agnóstico à tecnologia de geração dos documentos. A origem (SDP, legado ou futura) é tratada como um provedor de artefatos. O Document Center nunca implementa regras específicas por tecnologia de geração. Toda diferenciação ocorre através da abstração Origem.**

Consequências normativas: (a) cada documento carrega um atributo **Origem** que identifica o provedor de artefatos que o produziu; (b) capacidades como visualizar, exportar, imprimir e regerar são resolvidas **através da abstração Origem**, que declara o que aquele provedor suporta — nunca por condicionais espalhadas por tecnologia; (c) adicionar um novo provedor de geração no futuro é adicionar uma nova Origem, sem alterar o Document Center; (d) documentos de origem legada degradam graciosamente conforme o que a Origem declara suportar, nunca com falha silenciosa. Esta decisão generaliza e formaliza o tratamento de origem mista já exigido pela realidade do repositório.

**D-08 — Sem exclusão de documento pela UI.** O ciclo de vida do artefato **não** possui estado de exclusão nem lixeira. A reversibilidade é dada pelo par Arquivar/Restaurar; o ciclo do artefato termina em *Arquivado* (reversível). Retenção/expurgo é governança documental futura, fora do escopo do SDP-4. (Coerente com `DOCUMENT_CENTER_SPEC.md §7`.)

**D-09 — Taxonomia compartilhada.** Categoria referencia a taxonomia compartilhada `categorias_documento`; o Center a **referencia sem possuí-la**, exatamente como o Registry (`09` §2). O Center não cria taxonomia própria.

**D-10 — RBAC pelo mecanismo existente.** O controle de acesso reusa o mecanismo já existente de permissão por rota (`ROUTE_ROLES`) e por papel (`roles.js`/`permissions.js`), sobre os papéis reais do sistema. Nenhuma nova arquitetura de permissões é criada.

**D-11 — Escopo do catálogo.** O "catálogo único" do Document Center é **estritamente `documentos_gerados`**. As coleções `contratos_documento` ("documento vivo", legado) e `doc_historico` ficam **fora do escopo do SDP-4**. Nenhuma promessa de "todo documento do sistema" é assumida — o escopo declarado coincide com o escopo entregue.

## Consequências

- **Escalabilidade estrutural.** Adicionar um novo tipo de documento (novo ciclo de negócio) ou um novo motor de geração **não exige reescrever o Document Center**: o ciclo de negócio é exibido genericamente (D-03) e a diferença de tecnologia é absorvida pela abstração Origem (D-07). O modelo suporta centenas de templates (leitura sob demanda do Registry) e milhares de documentos (listagem sempre paginada).
- **Ausência de duplicidade.** Nenhuma responsabilidade de Registry/Publisher/Studio/módulos de negócio é replicada: publicação vive só no Studio/Publisher; versionamento de template só no Registry; ciclo de negócio só nos módulos donos; taxonomia é compartilhada.
- **Compatibilidade garantida por construção.** A separação estrutural da cadeia de versão de documento (D-05) torna impossível, por construção, tocar o versionamento de template — a compatibilidade com a ADR-013 não depende de disciplina, e sim de estrutura.
- **Integridade e auditabilidade.** Idempotência (D-06) elimina duplicatas; a ausência de exclusão pela UI (D-08) preserva rastreabilidade.
- **Custo/limite conhecido.** Autor ("gerado por"), tags, favoritos, cadeia de versão de documento, arquivamento e lock dependem de migrations de **camada de produto** (fora da SDP) antes de existirem; até lá são declarados indisponíveis, nunca simulados.
- **Governança.** Esta ADR não altera nenhuma ADR existente, nenhum contrato `SC-*` e nenhum engine; é pré-requisito conceitual do SDP-5 (Document Studio) por fixar a fronteira Center × Studio — fronteira formalizada do lado do Studio em **[ADR-015 — Document Studio](ADR-015-document-studio.md)** (Baseline SDP-5 congelada, 2026-07-18).

## Alternativas descartadas

1. **Máquina de estados única de documento** (fundir os três planos). Descartada: colapsaria "Publicado" (template) com "Arquivado" (artefato) e "vigente/em_negociação" (negócio), quebrando a separação de catálogos e obrigando o Center a reimplementar a máquina de cada tipo — o oposto de escalável.
2. **Document Center como extensão do Document Studio** (módulo único). Descartada: públicos, unidade de dado (template × documento gerado) e ações centrais são diferentes; geraria um módulo com dois modelos de dado incompatíveis.
3. **Center possuir taxonomia e/ou versionamento próprios.** Descartada: duplicaria `categorias_documento` (compartilhada) e o versionamento do Registry (ADR-013).
4. **Center transicionar estado de negócio** (assinar/aceitar/validar/supersedir). Descartada: duplicaria regra de negócio dos módulos donos e violaria a fronteira; o Center exibe, os módulos transicionam.
5. **Exclusão/Lixeira de documento pela UI.** Descartada por rastreabilidade (coerente com `arquivarTemplate` do Registry e `DOCUMENT_CENTER_SPEC.md §7`).
6. **Regras específicas por tecnologia de geração** (condicionais "se SDP… senão legado…" espalhadas). Descartada em favor da abstração Origem (D-07): acoplaria o Center a cada motor e exigiria reescrita a cada novo provedor.
7. **Assumir origem de geração uniforme (só SDP).** Descartada: contradiz `AUDITORIA_INTEGRACAO_SDP.md` (origem mista) e quebraria o catálogo diante dos documentos legados existentes.

## Compatibilidade

**Com o DDS (`02_DDS_STABILITY_CONTRACT.md`, `03_DDS_ARCHITECTURE.md`).** Respeita SC-ARQ-02 (toda interação via fachada única — D-01), SC-ARQ-08 (`documentos_gerados` é registro de negócio fora da SDP; leitura por módulos de negócio permitida — alinhamento DDS-0.7A/AR-02) e SC-DS-02 (o Center não define aparência). Os metadados novos (D-05, autor, tags, favoritos, arquivamento, lock) são da camada de produto, **fora da SDP**, sem tocar nenhuma collection/engine da plataforma. Nenhuma cláusula `SC-*` é alterada.

**Com a Document API (`04_DOCUMENT_API.md`).** O Center consome exclusivamente as operações públicas (`gerarDocumento`/`renderizar`/`exportar`/`imprimir`, `listarTemplates`/`obterTemplate`) e a tríade materializada da G-AR08 como fonte de identidade/reprodução. Respeita a distinção preview ≠ geração (AR-25) e o comportamento fail-closed (placeholder/campo obrigatório/permissão negam a operação). A abstração Origem (D-07) trata a Document API como o provedor de artefatos "SDP", sem privilegiar sua implementação interna.

**Com a ADR-011 (Documento como Árvore Semântica).** O Center nunca lê nem escreve HTML como fonte da verdade: consome a árvore apenas via projeção da fachada (`preview`/`renderizar`/export). Documentos de origem legada em HTML são tratados, pela abstração Origem (D-07), como **conteúdo pré-existente exibível** de um provedor legado — nunca como fonte semântica. A persistência de árvore permanece exclusiva de Registry/documento materializado (CT-07).

**Com a ADR-013 (Semântica do Histórico de Versões).** A cadeia de "Versão do Documento" (D-05) é **estruturalmente separada** de `sdp_template_versoes`; versionar documento não pode, por construção, tocar o versionamento de template (Modelo A, append-only). O Center lê o histórico de template pela fachada sem depender do número específico de versão de uma entrada — consistente com a checklist da ADR-013 (consumidores só leem o array/último elemento). Esta ADR não altera a ADR-013.
