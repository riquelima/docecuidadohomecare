# ADR-015 — Document Studio

> 2026-07-18 · Status: **Aceita** (Baseline SDP-5 congelada). Série oficial da SDP (`13_ADR/`). Numeração seguinte a **ADR-014 — Document Center**. Consolida e eleva as decisões da arquitetura funcional `SDP-5_DOCUMENT_STUDIO.md` (baseline original, Revisão R1 — AS-01 a AS-04 — e a Consolidação Final, §19 "Princípios Arquiteturais do Document Studio"). **Cláusulas afetadas:** nenhuma cláusula `SC-*` é alterada — SC-ARQ-02 (fachada única), SC-ARQ-03/CT-07 (árvore como registro canônico), SC-DS-01/CT-01 (template sem CSS), SC-CMP v1.0 (catálogo de componentes fechado) e CT-09 (snapshot-antes-de-update) são **respeitadas**, não modificadas. **Nenhuma linha de código foi escrita por esta ADR.**
>
> Escopo desta ADR: **apenas decisões arquiteturais.** A visão funcional (modelo conceitual, máquina de estados do Template, fluxo de autoria, RBAC, navegação, busca, organização, integrações, backlog e critérios de aceite) está em `DOCUMENT_STUDIO_BPS.md` — este documento não a repete.

---

## Contexto

A SDP (Salutis Document Platform) possui o **Template Registry** (`09`) — registro, versionamento e categorização de templates — e o **Publisher** (`19`), mecanismo batch/CLI que publica templates-fonte (`template.js`, em código) para o Registry pela mesma fachada da Document API. Faltava um módulo **interativo** para a autoria, edição, validação, revisão e publicação de templates — hoje coberto apenas por um MVP não navegável (`DocumentStudioPage.jsx`, fora de qualquer menu) e por uma especificação de produto/UX ainda não elevada a arquitetura (`DDS2_DOCUMENT_STUDIO_SPEC.md`).

O SDP-4 (Document Center, ADR-014) já havia fixado a fronteira **Templates × Documentos gerados**, direcionando o atalho "gerenciar modelos" do Center para este módulo. Faltava a decisão arquitetural formal do módulo em si.

Uma auditoria adversarial pré-congelamento (`SDP-5_AUDITORIA_ARQUITETURAL.md`) identificou quatro bloqueantes — todos resolvidos antes deste registro: (F-S01) duas fontes de conteúdo (Publisher via `template.js` × Studio via rascunho no Registry) convergindo na mesma publicação, com risco de sobrescrita silenciosa; (F-S02) o gate editorial apresentado como universal quando o Publisher publica sem ele; (F-S09) o Preview do Studio herdando do MVP atual a capacidade de gerar documento real, vazando a fronteira do Document Center; (F-S06) o modelo de concorrência entre autores/revisores apenas sinalizado, não definido. A Revisão R1 (`SDP-5_DOCUMENT_STUDIO.md` §18) resolveu os quatro; a Consolidação Final (§19) formalizou as decisões resultantes como princípios explícitos, sem alterar nenhuma delas.

## Problema

Um módulo de autoria de templates que não declare, por escrito, (a) qual é a fonte autoritativa de conteúdo quando dois mecanismos de publicação existem (UI interativa e CLI/batch), (b) o alcance real do seu workflow de revisão, (c) a fronteira exata com a geração de documentos reais, e (d) o contrato de concorrência entre autores — corre o risco de permitir sobrescrita silenciosa de conteúdo, dar uma falsa garantia de revisão, vazar responsabilidade de geração para dentro do Document Center, e deixar edição concorrente sem comportamento definido. A decisão arquitetural precisa fixar essas quatro fronteiras sem introduzir mecanismo novo, sem tocar o Registry/Publisher/Document API, e sem se sobrepor ao Document Center.

## Decisão

Adota-se o **Document Studio como o ambiente interativo (UI) de autoria de Templates**, contraparte do Publisher (CLI/batch), formalizado nas decisões vinculantes abaixo.

**D-01 — Consumidor via fachada única.** O Document Studio não possui persistência própria de plataforma nem toca engines/collections da SDP. Toda interação com o Template Registry passa pela Document API (SC-ARQ-02), pelas operações de ciclo de vida de template já existentes (`04` §3.1: `registrarTemplate`/`atualizarTemplate`/`publicarTemplate`/`arquivarTemplate`/`listarTemplates`/`obterTemplate`/`historicoTemplate`).

**D-02 — Separação de catálogos (fronteira com o Document Center).** O Document Studio gerencia **Templates**; o Document Center (ADR-014) gerencia **documentos gerados**. As duas responsabilidades nunca se sobrepõem: o Studio nunca escreve em `documentos_gerados`; o Center nunca cria/edita/publica Template — apenas o lê, publicado, e oferece um atalho de navegação para o Studio.

**D-03 — Dois planos de estado do Template, disjuntos da máquina do Documento.** O estado de um Template é decomposto em dois planos com donos distintos: **Plano R — Registro** (`rascunho → publicado → arquivado`; dono: Template Registry; contrato congelado, inalterado) e **Plano E — Editorial** (`em_elaboracao → em_revisao → aprovado`; dono: Document Studio; metadado de produto, fora da SDP). Nenhum dos dois planos é a máquina de estados do Documento (Artefato/Negócio — SDP-4/ADR-014), que permanece total e estruturalmente disjunta.

**D-04 — Modo de Gestão do Template.** Cada Template possui exatamente um Modo de Gestão: **Legado** (fonte autoritativa: arquivo-fonte `template.js`, publicado exclusivamente pelo Publisher) ou **Studio** (fonte autoritativa: versão-rascunho/`versaoAtual` mantida no Registry, editada e publicada exclusivamente pelo Studio). Os dois valores são mutuamente exclusivos. Não existe operação de retorno Studio → Legado. A migração Legado → Studio é definitiva, disparada pela primeira edição de um Template originada no Studio.

**D-05 — Fonte autoritativa única de conteúdo.** Existe exatamente uma fonte autoritativa de conteúdo para cada Template a qualquer momento, determinada pelo seu Modo de Gestão (D-04). Publisher e Studio nunca mantêm cópias concorrentes do mesmo Template — a exclusividade de modo impede, por regra, a existência simultânea de duas fontes válidas. O Publisher não é aposentado: permanece o mecanismo de bootstrap/seed para Templates em Modo Legado; sua atuação sobre um Template específico termina no instante em que esse Template entra em Modo Studio.

**D-06 — Mecanismo único de publicação.** Existe exatamente um mecanismo de publicação: `publicarTemplate` (Document API, fachada única). Document Studio (UI) e Publisher (CLI/batch) são dois **iniciadores** desse mesmo processo — nunca dois mecanismos, nunca um caminho paralelo de gravação no Registry. O Studio nunca reimplementa versionamento.

**D-07 — Workflow Editorial é política de produto.** O ciclo Autor → Revisor → Aprovador (Plano E) é política do Document Studio, nunca contrato de plataforma. O Registry e a Document API não o exigem e não o verificam. O Publisher permanece agnóstico ao Workflow Editorial, por desenho — publica qualquer versão que o Registry entregar, independentemente de gate editorial. Um Template em Modo Legado pode chegar a `publicado` sem nunca ter passado por `aprovado`; isso é esperado, não é falha.

**D-08 — Preview do Studio nunca gera Documento.** O Preview do Document Studio é exclusivamente um ambiente de visualização, com dados de amostra (fictícios/de exemplo). Ele nunca cria um Documento, nunca gera um Artefato, nunca grava em `documentos_gerados` e nunca substitui o Document Center. Toda geração real de documento de negócio é exclusiva do Document Center (ADR-014).

**D-09 — Contrato de concorrência.** No máximo um editor ativo por versão-rascunho (exclusividade conceitual de edição); conflito de edição é resolvido por trava, não por merge automático da árvore semântica; múltiplos revisores podem comentar simultaneamente, mas apenas uma decisão de revisão (aprovar/reprovar) é aceita por rascunho — a primeira registrada vale; rollback simultâneo não é permitido, decorrente da regra de rascunho único ativo; publicação simultânea de dois rascunhos do Studio para o mesmo Template é estruturalmente impossível, e entre Studio e Publisher é impedida pela exclusividade do Modo de Gestão (D-04). Nenhum algoritmo ou mecanismo de implementação (lock, TTL) é definido por esta decisão — apenas o contrato.

**D-10 — Versionamento nativo do Registry.** Editar um Template publicado cria sempre uma nova versão-rascunho (Document API §3.1) — a versão publicada em uso nunca é tocada. Restaurar uma versão anterior cria uma nova versão-rascunho a partir do snapshot (nunca reescreve o histórico — ADR-013 Modelo A). O Studio expõe a experiência de versionamento; não reimplementa a mecânica, que permanece nativa do Registry.

**D-11 — RBAC pelo mecanismo existente.** O controle de acesso reusa o mecanismo já existente de permissão por rota (`ROUTE_ROLES`) e por papel (`roles.js`/`permissions.js`), sobre os papéis reais do sistema. Nenhuma nova arquitetura de permissões é criada. O mapeamento de papéis editoriais (Autor/Revisor/Aprovador/Administrador) sobre papéis de sistema é decisão de produto, registrada como pendência.

## Consequências

- **Eliminação estrutural do risco de sobrescrita silenciosa.** Com fonte autoritativa única e mutuamente exclusiva por Template (D-04/D-05), não existe cenário em que o Publisher republique a partir de um `template.js` desatualizado sobre um Template já editado no Studio — o risco central identificado pela auditoria (F-S01) deixa de ser possível por regra, sem exigir mudança em Registry/Publisher/Document API.
- **Clareza sobre a garantia de revisão.** Ao declarar o Workflow Editorial como política do Studio (D-07), o documento deixa de implicar uma garantia de revisão universal que o comportamento real do Publisher (CLI, sem workflow) já contradizia.
- **Fronteira Studio × Center fechada por escrito.** A vedação explícita de geração real no Preview (D-08) elimina a ambiguidade herdada do MVP atual, sem alterar nenhuma responsabilidade do Document Center.
- **Concorrência como contrato, não pendência.** D-09 fixa o suficiente para uma baseline funcional (editor único, decisão de revisão única, sem rollback/publicação simultâneos) sem prescrever algoritmo ou implementação.
- **Escalabilidade estrutural.** Adicionar um novo Template ou migrar um Template do Modo Legado para o Modo Studio não exige alterar Registry/Publisher/Document API — a diferenciação é absorvida inteiramente pelo Modo de Gestão (D-04).
- **Ausência de duplicidade.** Nenhuma responsabilidade de Registry/Publisher/Document Center é replicada: versionamento só no Registry; publicação só via `publicarTemplate`; geração de documento só no Center.
- **Governança.** Esta ADR não altera nenhuma ADR existente, nenhum contrato `SC-*` e nenhum engine; formaliza a fronteira Studio × Center já fixada conceitualmente pela ADR-014.

## Alternativas descartadas

1. **Studio acionar o Publisher em vez da fachada da Document API.** Descartada (analisada em `SDP-5_AUDITORIA_ARQUITETURAL.md` §2/§8): criaria uma dependência de UI sobre um mecanismo CLI/batch, sem resolver a divergência de fonte — o problema real era a fonte de conteúdo, não o iniciador da publicação.
2. **Merge automático de edições concorrentes na árvore semântica.** Descartada: exigiria um mecanismo de fusão estrutural não especificado nem necessário para a baseline; o modelo de trava (D-09) é suficiente e mais simples.
3. **Múltiplos rascunhos ativos simultâneos por Template.** Descartada: reintroduziria o risco de sobrescrita e de rollback/publicação concorrentes que D-09 elimina por regra.
4. **Preview do Studio gerar documento real (herdando o comportamento do MVP atual).** Descartada por vazar a fronteira do Document Center (ADR-014); geração real permanece exclusiva do Center.
5. **Studio e Publisher com fontes de conteúdo permanentemente concorrentes ("mesmo mecanismo, dois fronts", sem exclusividade).** Descartada por ser a causa-raiz do achado F-S01 (sobrescrita silenciosa); substituída pelo Modo de Gestão (D-04) com exclusividade mútua.
6. **Gate editorial como contrato de plataforma (exigido pelo Registry/Document API).** Descartada: tornaria o Publisher incompatível com o Registry, ou exigiria alterá-lo — ambos fora de escopo. O gate permanece política do Studio (D-07).

## Compatibilidade

**Com o DDS (`02_DDS_STABILITY_CONTRACT.md`, `03_DDS_ARCHITECTURE.md`).** Respeita SC-ARQ-02 (toda interação via fachada única — D-01), SC-DS-01/CT-01 (Studio não cria CSS/estilo — edita apenas árvore semântica por projeção, ADR-004) e SC-CMP v1.0 (catálogo de componentes fechado — o Studio consome, não estende). Metadados novos (Modo de Gestão, Workflow Editorial, Família, Tag, Coleção, Favorito) são camada de produto, fora da SDP, sem tocar schema/engine da plataforma.

**Com a Document API (`04_DOCUMENT_API.md`).** O Studio usa exclusivamente as operações de ciclo de vida de template do §3.1 e a validação estrutural fail-closed do §7. Editar um Template publicado cria nova versão-rascunho, conforme §3.1 — literalmente o fluxo de autoria do Studio (D-10).

**Com a ADR-011 (Documento como Árvore Semântica).** A árvore semântica é a única fonte de conteúdo do Template; a autoria no Studio ocorre por projeção (editor consumidor — ADR-004), nunca como HTML/CSS.

**Com a ADR-013 (Semântica do Histórico de Versões).** Versionamento append-only respeitado por construção (D-10): publicação com snapshot (CT-09); rollback cria nova versão, nunca reescreve histórico (Modelo A). O Studio não reimplementa a mecânica de versão do Registry.

**Com a ADR-014 (Document Center).** A fronteira Templates × Documentos gerados, já fixada pela ADR-014 (D-02), é mantida integralmente e formalizada do lado do Studio (D-02 desta ADR). O atalho "gerenciar modelos" do Center (ADR-014 D-02) leva ao Studio; nenhum estado é compartilhado. A abstração Origem do Center (ADR-014 D-07) não é afetada — o Studio produz definições, o Center consome instâncias.

**Com o Publisher (`19_SDP_PUBLISHING.md`).** O Publisher não é alterado: permanece o mecanismo batch/CLI, agora explicitamente delimitado a Templates em Modo Legado (D-04/D-05) e confirmado agnóstico ao Workflow Editorial (D-07).
