# ADR-005 — Document Engine Agnóstico ao Renderer

> 2026-07-14 · Status: **Aceito** (homologado na DDS-0.5). Cláusula: SC-ARQ-04 · Especificações: `08_RENDER_ENGINE.md`, `11_EXPORT_ENGINE.md`.

## Contexto

O motor legado é acoplado a HTML de ponta a ponta: `_aplicarLayout()` concatena strings HTML; `placeholderResolver` opera sobre string HTML; o export depende do formato `--doc-*`/`var()` (`achatarVariaveisCSS`); PDF é screenshot (html2canvas). Cada novo formato (DOCX real, WhatsApp, API) exigiria mexer no núcleo — e o risco 4 da DDS-0 (dois pipelines divergentes) mostra o custo desse acoplamento.

## Decisão

O Document Engine **não conhece nem depende** de tecnologia de renderização (HTML, PDF, OOXML, print nativo). Renderers são plugáveis nas bordas (Render/Export/Print) sob contrato uniforme (`DocumentoRenderizavel` → saída), e a troca ou adição de um renderer não pode exigir mudança no Engine. Renderer que não suporta um comportamento semântico o ignora com registro — nunca silenciosamente.

## Consequências

- Novos destinos (DOCX OOXML, WhatsApp, API) entram como exporters/renderers sem tocar o núcleo (MINOR).
- O núcleo torna-se testável sem navegador (árvore → árvore resolvida é puro).
- Exige disciplina de contrato: tudo que um renderer precisa deve estar na representação resolvida — nada de "perguntar de volta" ao Engine.
- Consistência entre formatos passa a ser verificável (mesma árvore de entrada para todos).

## Alternativas rejeitadas

1. **HTML como formato intermediário universal** (DOCX/PDF derivados de HTML) — perpetua o legado: fidelidade limitada pelo pior conversor; o ".doc" Word-HTML é a prova do teto baixo.
2. **Um motor por formato** — duplicação de lógica de geração; os dois pipelines divergentes do legado em escala maior.
3. **Acoplamento ao renderer "principal" com adaptadores** — adaptadores viram cidadãos de segunda classe e a divergência retorna.
