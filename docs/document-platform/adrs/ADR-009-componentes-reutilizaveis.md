# ADR-009 — Componentes Reutilizáveis

> 2026-07-14 · Status: **Aceito** (homologado na DDS-0.5 — §3 do Stability Contract). Cláusulas: SC-CMP-01..06 · Teste: CT-05 · Especificação: `05_COMPONENT_LIBRARY.md`.

## Contexto

A biblioteca legada de componentes (`componentes_documentais`, migs 103-105) nunca foi alimentada (0 registros) e seu modelo é HTML TipTap — trechos de marcação copiáveis, não componentes: sem contrato de propriedades, sem tokens, sem versão, sem teste. Cada template legado reimplementa cabeçalhos, tabelas e blocos de assinatura à sua maneira, com estilos próprios.

## Decisão

Todo componente da Component Library é **projetado para uso em N templates** (componente de uso único é conteúdo do template, não componente) e obedece a seis propriedades obrigatórias: reutilizável (SC-CMP-01), independente de documentos — recebe dados via contrato de propriedades explícito (SC-CMP-02), independente da empresa — marca só por slots (SC-CMP-03), documentado — sem documentação não entra na Library (SC-CMP-04), testável isolado com fixture neutra (SC-CMP-05) e versionado — alteração estrutural incrementa versão e regenera a suíte-sentinela (SC-CMP-06). Propriedades aceitam apenas valores semânticos.

## Consequências

- O catálogo (`05_COMPONENT_LIBRARY.md`) nasce completo: 15 componentes cobrindo os 5 sentinelas, cada um com os 8 itens de ficha.
- Templates viram composição de componentes + conteúdo — sem estrutura visual própria (coerente com ADR-003).
- Evolução visual é centralizada e propagada; impacto rastreável pelo manifesto de componentes do Registry.
- Custo: necessidade nova exige criar/estender componente (processo com versão) em vez de improvisar no template — fricção intencional.

## Alternativas rejeitadas

1. **Componentes como snippets HTML reutilizáveis** — modelo legado (`componentes_documentais`); duplicação com aparência divergente e corrupção via editor.
2. **Componentes com estilo próprio configurável por template** — reintroduz o terceiro lugar de estilo (viola SC-DS-03).
3. **Componentes cientes de contexto (auto-busca de dados)** — acoplaria a Library a collections e documentos, violando SC-CMP-02 e a separação de camadas.
