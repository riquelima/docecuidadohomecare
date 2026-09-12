# ADR-011 — Documento como Árvore Semântica

> 2026-07-14 · Status: **Aceito** (princípio travado na DDS-0.5 — SC-ARQ-03; especificação completa nesta DDS-0.6). Teste: CT-07 · Especificações: `04_DOCUMENT_API.md`, `08_RENDER_ENGINE.md`, `10_PLACEHOLDER_ENGINE.md`.

## Contexto

No legado, HTML é a fonte da verdade em toda a cadeia: `templates.conteudo` é HTML TipTap; `placeholderResolver` opera sobre string HTML; `conteudo_gerado` grava `<style>` + cabeçalho + conteúdo + rodapé concatenados; componentes documentais são HTML. Evidências do custo: a serialização TipTap destruiu classes `doc-*` (incidente mig 119, recorrente); resolução de placeholder por string é cega a tipos e vulnerável a corrupção de marcação; documentos gravados carregam CSS de épocas distintas para sempre; nenhuma validação estrutural é possível sobre string.

## Decisão

A fonte da verdade de todo template e todo documento da SDP é a **árvore semântica**: estrutura tipada de nós da Component Library (`DocHeader`, `Section`, `Table`, `Field`, `SignatureBlock`…) com propriedades exclusivamente semânticas. Consequências normativas:

1. HTML é apenas **um** renderer de projeção — nunca formato de armazenamento, nunca formato de edição, nunca insumo do Placeholder Engine.
2. Persistência (Registry, documentos) grava exclusivamente a árvore (CT-07).
3. O Placeholder Engine resolve sobre nós tipados (`10_PLACEHOLDER_ENGINE.md`).
4. Editores (TipTap) são consumidores via projeção de edição (ADR-004).
5. Toda projeção é descartável e regenerável; re-render determinístico (base da suíte-sentinela).
6. Mudar a semântica da árvore é mudança MAJOR do DDS (SC-VER-02).

## Consequências

- Validação estrutural, contratos executáveis e análise de impacto tornam-se possíveis (impossíveis sobre string).
- Multi-formato real: HTML, PDF paginado, DOCX OOXML e API projetam da mesma fonte (viabiliza ADR-005).
- Imunidade estrutural à classe de incidentes mig 119 e à injeção de marcação por dado.
- Custo: os 56 templates legados precisam de re-registro (conversão assistida × re-autoria — decisão do PO em aberto, DDS-0 §10.2); mapeamento árvore↔editor a construir (ADR-004).

## Alternativas rejeitadas

1. **HTML canônico + sanitização/validação** — valida sintaxe, não semântica; classes continuam destrutíveis; placeholder continua cego.
2. **Markdown como fonte** — sem tipagem de componentes (tabelas tipadas, assinaturas, callouts clínicos) nem contratos de impressão.
3. **Formato binário/proprietário de editor** — acopla a plataforma ao editor (inverso do ADR-004) e fecha a porta da API.
4. **Árvore + HTML em paralelo (dual-write)** — duas fontes da verdade divergem por construção; a DDS-0 já documentou onde isso termina.
