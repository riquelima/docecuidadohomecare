# ADR-019 — Document Projection como Única Fonte de Leitura

> 2026-07-19 · Status: **Proposta — aguardando aprovação**. Numeração seguinte a ADR-018. Formaliza e ratifica, à luz da implementação já concluída (Fases 4, 5A e 5B do SDP — Document Center), o escopo declarado em ADR-018 D-19 ("Document Projection é a única camada responsável por consolidar o Documento Lógico para todos os consumidores"). Não revoga nenhuma decisão anterior. Nenhuma linha de código, migration ou collection é criada por esta ADR — ela documenta uma arquitetura já implementada e auditada, não introduz uma nova.

## Contexto

ADR-018 (D-19) já havia declarado, em nível conceitual, que a Document Projection deveria ser a única camada de consolidação de leitura do Documento Lógico. Entre a Fase 4 e a Fase 5B, essa declaração foi de fato implementada e auditada: a Fase 4 construiu a Document Projection (`obterDocumentoProjetado`) e seu Provider (`PocketBaseDocumentProjectionProvider`), de forma aditiva, sem tocar nenhum consumidor existente; a Fase 5A migrou o primeiro ponto de leitura real da Central de Documentos (`documentCenterService.obterDocumentoLogico`) para consumir a Projection em vez da DAL diretamente; a Fase 5B completou a migração, expandindo o contrato de leitura da Projection (listagem paginada, cadeia de versões, favoritos, histórico, e uma variante leve — "resumo" — para otimizar o caso mais frequente) e eliminou toda leitura direta remanescente de `documentosService.js`/PocketBase na Central de Documentos. Uma auditoria completa (Fase 5B.1) confirmou esse estado: nenhum componente React, hook ou página da Central importa a DAL documental ou PocketBase diretamente para leitura.

Com a implementação e a auditoria concluídas, esta ADR existe para transformar o que hoje é um fato de implementação (verificado, mas disperso em comentários de código e relatórios de entrega de fases sucessivas) em uma decisão arquitetural formalmente registrada e citável — a base sobre a qual qualquer evolução futura do domínio documental (Pesquisa, Smart Cards, Timeline, IA Documental) deve se apoiar.

## Decisão

**D-20 — Toda leitura do domínio documental deve passar, obrigatoriamente, pela Document Projection; nenhuma exceção é permitida por conveniência.** Formaliza e ratifica ADR-018 D-19 à luz da implementação concluída. Especificamente:

- A UI (componentes React, hooks) da Central de Documentos nunca acessa PocketBase diretamente (`pb.collection(...)`), nunca acessa a DAL documental diretamente (`docsGerados`, `docsLogicos`, `docFavoritos`, `docHistorico` de `documentosService.js`), e nunca acessa as collections (`documentos_gerados`, `documentos_logicos`, `documento_favoritos`, `doc_historico`) por qualquer outro caminho que não seja a Document Projection (`@/lib/document-center/projections/DocumentProjection.js`).
- A DAL (`documentosService.js`) permanece de uso exclusivo da camada de persistência — é consumida apenas pelo Provider da Document Projection (para leitura) e pelo Write Path (para escrita). Nenhum componente ou hook a importa diretamente.
- O Write Path continua inteiramente separado e fora do escopo da Projection: `atualizarTagsDocumento`, `marcarFavorito` e `desmarcarFavorito` (em `documentCenterService.js`) continuam escrevendo diretamente via `docsLogicos`/`docFavoritos`. A Document Projection nunca é, e nunca deve se tornar, um caminho de escrita — ela é, por definição, somente leitura (reafirma ADR-018 D-19).
- Qualquer nova consulta documental que a Central de Documentos venha a precisar deve ser adicionada como uma nova operação da Document Projection (interface + Provider) — nunca implementada como uma leitura direta na UI, no hook, ou como um atalho pontual "só desta vez".

## Consequências

- **UI isolada da persistência.** Nenhum componente ou hook da Central de Documentos conhece o mecanismo de armazenamento (PocketBase) nem o shape exato das collections — apenas o shape estável exposto pela Document Projection (ou, para os poucos casos de listagem por grão de instância, o shape já historicamente estável de `documentos_gerados`, repassado sem alteração pela Projection — ver nota de fronteira no relatório de entrega da Fase 5B).
- **Um único ponto de acoplamento ao schema.** Uma evolução no modelo de dados de `documentos_logicos`/`documentos_gerados`/`documento_favoritos`/`doc_historico` exige alterar a Document Projection (interface + Provider) uma vez — nunca cada consumidor individualmente. Já demonstrado na prática: a otimização da Fase 5B (`obterDocumentoProjetadoResumo`) mudou a origem do dado de `obterDocumentoLogico` sem exigir nenhuma alteração em `useDocumentTags.js` ou em `DocumentCenterTagsEditor.jsx`.
- **Write Path permanece uma responsabilidade à parte, nunca absorvida pela Projection.** A separação leitura/escrita já estabelecida em ADR-018 D-19 é reafirmada, não revisitada — a Document Projection não ganha, e não deve ganhar, capacidade de escrita em nenhuma fase futura.
- **Evolução futura tem um único ponto de entrada.** Pesquisa, Filtros, Smart Cards, Timeline e qualquer necessidade de leitura documental ainda não implementada (ver Matriz de Compatibilidade, `FASE_3_DOCUMENT_CENTER_INTELIGENTE.md` §12) devem ser construídos como novas operações da Document Projection — nunca como leitura direta da UI à DAL ou ao PocketBase, mesmo que pareça mais rápido para uma necessidade pontual.

## Alternativas descartadas

1. **Permitir leituras diretas pontuais da DAL/PocketBase pela UI "só para casos simples" (ex.: uma tela nova que precise de um dado que a Projection ainda não expõe).** Descartada: reabriria exatamente o problema que motivou ADR-018 D-19 — múltiplos pontos de acoplamento ao schema, cada um um risco de quebra futura. A resposta correta para "a Projection ainda não expõe X" é expandir a Projection (como a Fase 5B fez quatro vezes), nunca contornar.
2. **Deixar a regra apenas implícita em comentários de código dispersos entre `documentCenterService.js` e os relatórios de entrega das Fases 4/5A/5B.** Descartada: dificulta auditoria e homologação — uma regra arquitetural vinculante deve ser citável por um único documento formal, não reconstituída lendo o histórico de commits/relatórios.

## Compatibilidade

**Com ADR-014/ADR-016/ADR-017/ADR-018.** Nenhuma decisão revogada. D-20 formaliza e ratifica D-19 (ADR-018) à luz da implementação concluída — não a substitui nem a contradiz.

**Com a implementação das Fases 4/5A/5B.** Nenhum impacto de código — esta ADR documenta um estado já implementado e já auditado (ver relatórios de entrega das Fases 4, 5A, 5B e 5B.1), não introduz mudança.

**Com o Write Path (B-10).** Nenhum impacto — reafirma, sem alterar, que `atualizarTagsDocumento`/`marcarFavorito`/`desmarcarFavorito` permanecem fora da Document Projection.

## Evolução futura

Toda nova necessidade de leitura documental (Pesquisa, Filtros, Smart Cards, Timeline, IA Documental — ver `FASE_3_DOCUMENT_CENTER_INTELIGENTE.md` §12/§13) deve ser adicionada como uma nova operação pública da Document Projection (interface em `DocumentProjection.js` + implementação no Provider), seguindo o mesmo padrão já usado nas quatro operações da Fase 5B (`listarDocumentosProjetados`, `listarVersoesProjetadas`, `listarFavoritosProjetados`, `listarHistoricoProjetado`) e na variante leve da Fase 5B (`obterDocumentoProjetadoResumo`). Nenhuma UI, hook ou service deve importar a DAL documental (`documentosService.js`) ou PocketBase diretamente para fins de leitura, sob nenhuma justificativa de conveniência ou prazo.
