# ADR-018 — Congelamento Conceitual da Fase 3 (Document Center Inteligente)

> 2026-07-19 · Status: **Proposta — aguardando aprovação**. Numeração seguinte a ADR-017. Complementa ADR-016 e ADR-017, sem substituí-las e sem revogar nenhuma de suas decisões (mesmo princípio append-only já usado entre ADR-016→ADR-017, análogo à ADR-013 para versionamento de template). Nenhuma linha de código, migration ou collection foi criada por esta ADR.

## Contexto

Com a ADR-016 (desenho inicial) e a ADR-017 (revisão arquitetural — Identidade Permanente × Estado Operacional, Timeline por grafo de negócio, interface de busca, Smart Cards independentes) aprovadas para validação, um último ciclo de refinamento conceitual foi solicitado antes de considerar a Fase 3 pronta para implementação: (1) formalizar o Estado Operacional como uma visão composta por múltiplas fontes, não apenas duas; (2) formalizar a Timeline sobre uma abstração de Event Providers, não sobre entidades de negócio diretamente; (3) completar a interface `DocumentSearchProvider` com métodos reservados para evolução futura; (4) introduzir uma camada única de consolidação, Document Projection, entre o Documento Lógico e todos os seus consumidores.

## Problema

Sem esse fechamento, três acoplamentos ficariam implícitos em vez de nomeados: (a) o Estado Operacional (ADR-017 D-10), embora corretamente definido como não-persistido, nomeava apenas duas fontes fixas (Plano B/Plano C) — um desenho que, embora funcional, sugeria uma lista fechada de parâmetros em vez de uma composição extensível, arriscando exigir uma nova decisão arquitetural a cada módulo futuro que precisasse contribuir ao estado exibido; (b) a Timeline (ADR-017 D-12), embora corretamente apoiada em vínculos de negócio reais, descrevia um algoritmo que tocava diretamente o schema de `contratos`/`propostas`/`contrato_aditivos`, acoplando a apresentação ao schema exato de módulos que a Fase 3 não possui; (c) cada consumidor da Central (Timeline, Pesquisa, Filtros, Smart Cards, Painel) lia as collections de documento com seu próprio recorte, sem um modelo de leitura único, tornando qualquer evolução do modelo de dados (§3.1) um trabalho de N pontos em vez de um.

## Decisão

Complementam-se ADR-016/ADR-017 com quatro decisões, todas aditivas e read-side:

**D-16 — Estado Operacional é uma Visão Composta extensível, não uma projeção de fontes fixas (generaliza D-10 da ADR-017).** D-10 definia o Estado Operacional como projeção de Plano B + Plano C. Esta ADR generaliza: o Estado Operacional é o resultado de combinar N fontes nomeadas e independentes — `FonteDocumento` (Plano B/Artefato), `FontePublicacao` (Plano A/Template, quando afetar o documento), `FonteWorkflow` (Workflow Documental, quando existir), `FonteRegrasDeNegocio` (Plano C/status de negócio) — sem que a lista seja fechada por esta ADR. Nenhuma das fontes reservadas (`FontePublicacao`, `FonteWorkflow`) tem implementação nesta fase. **Reafirma-se, sem exceção: nenhum campo de estado é persistido em `documentos_logicos`, nem nesta fase nem em nenhuma futura** — cada nova fonte se soma à combinação, nunca ao modelo do Documento Lógico.

**D-17 — Timeline consome uma abstração de Event Provider, nunca entidades de negócio diretamente (formaliza D-12 da ADR-017).** D-12 estabelecia que a Timeline lê o grafo de relacionamento de negócio já existente. Esta ADR formaliza *como*: por meio de uma interface `Event Provider` (`listarEventos(criterios) → EventoPadronizado[]`), implementada por providers isolados por domínio (`CommercialEventProvider`, `ContractualEventProvider`, `FinancialEventProvider` [reservado], `WorkflowEventProvider` [reservado], `DocumentEventProvider`). A Timeline conhece apenas a interface — nunca o schema interno de `contratos`/`propostas`/`contrato_aditivos` — e se limita a ordenar e apresentar os eventos padronizados devolvidos.

**D-18 — `DocumentSearchProvider` é uma interface de quatro operações; apenas `search()` é implementada nesta fase (estende D-13 da ADR-017).** A interface completa prevê `search()` (implementada), `autocomplete()`, `facets()` e `suggestions()` (reservadas, sem corpo, sem consumidor). Reservar a assinatura agora, mesmo sem implementação, evita que consumidores futuros fiquem acoplados a uma interface menor que precisaria ser expandida com todos os seus usos já em produção.

**D-19 — Document Projection é a única camada responsável por consolidar o Documento Lógico para todos os consumidores.** Nenhum componente de UI (Timeline, Pesquisa, Filtros, Smart Cards, Painel) deve ler `documentos_logicos`/`documentos_gerados` diretamente — todos consomem o modelo consolidado pela Document Projection, que por sua vez é a única peça que conhece o schema real dessas collections e que integra a Visão Composta (D-16) ao restante dos dados do documento. **Escopo explícito:** a Document Projection projeta *Documento*, não qualquer entidade de negócio — Smart Cards cujo dado é puramente de negócio (ex.: vigência de um Contrato) continuam vedados de acessar a collection diretamente da UI, mas por meio de uma projeção própria do módulo dono daquele dado, não da Document Projection.

## Consequências

- **Nenhum novo risco às decisões congeladas.** Todas as quatro decisões são read-side, aditivas, e não alteram nenhuma cláusula de ADR-014, ADR-016 ou ADR-017.
- **Extensibilidade sem retrabalho arquitetural.** D-16/D-17/D-18 garantem que Publicações, Workflow Documental, Aprovação, Assinaturas e IA Documental (ver Matriz de Compatibilidade, documento de arquitetura §12) se conectam como novas fontes/providers/operações, nunca como uma reabertura de decisão já tomada.
- **Um único ponto de acoplamento ao schema, não cinco.** D-19 reduz a superfície de mudança: uma evolução no modelo de dados do Documento (§3.1) passa a exigir alterar a Document Projection uma vez, não cada consumidor individualmente.
- **Fronteira de responsabilidade preservada.** A ressalva de escopo em D-19 (Smart Cards de dado puramente de negócio usam projeção do módulo dono, não a Document Projection) evita que esta nova camada absorva responsabilidades de outros módulos, no mesmo espírito de ADR-014 D-02/D-11.

## Alternativas descartadas

1. **Manter o Estado Operacional como projeção fixa de exatamente duas fontes.** Descartada (D-16): funcionaria hoje, mas exigiria uma decisão arquitetural nova a cada módulo futuro que precisasse contribuir ao estado exibido — o desenho composto evita essa reabertura recorrente.
2. **Timeline consultando diretamente `contratos`/`propostas`/`contrato_aditivos`.** Descartada (D-17): acopla a apresentação ao schema exato de módulos que a Fase 3 não possui, tornando qualquer mudança de campo nesses módulos um risco de quebra da Timeline.
3. **Definir `DocumentSearchProvider` apenas com `search()`, adicionando os demais métodos quando forem necessários.** Descartada (D-18): adiar a definição da interface completa arrisca que consumidores já acoplados a uma interface menor precisem ser revisitados quando `autocomplete`/`facets`/`suggestions` forem finalmente adicionados — reservar agora tem custo zero.
4. **Deixar cada consumidor (Timeline, Pesquisa, Filtros, Smart Cards, Painel) ler as collections de Documento com seu próprio recorte, sem uma camada de consolidação.** Descartada (D-19): multiplica por cinco o custo de qualquer evolução do modelo de dados do Documento.
5. **Fazer a Document Projection também absorver dados de entidades de negócio puras (ex.: Contrato) para simplificar o desenho.** Descartada (D-19, ressalva de escopo): expandiria a responsabilidade da Projection para além do Documento, contrariando o princípio de fronteira já estabelecido em ADR-014 D-02/D-11 (o Center não absorve responsabilidade de outros módulos).

## Compatibilidade

**Com ADR-016/ADR-017.** Nenhuma decisão revogada. D-16 generaliza D-10; D-17 formaliza D-12; D-18 estende D-13. D-19 é inteiramente nova, sem conflito com D-01 a D-15.

**Com ADR-014/ADR-015.** Nenhuma cláusula alterada. D-19 reforça, para o Document Center, a mesma disciplina de fronteira que ADR-014 D-02 já aplica entre Center e Studio.

**Com o Hardening B-10.** Nenhum impacto — nenhuma das quatro decisões toca RBAC, write-path ou o modelo do Documento Lógico além de formalizar, por escrito, que ele permanece sem campo de estado persistido.
