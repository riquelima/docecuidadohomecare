# ADR-003 — Templates Sem CSS

> 2026-07-14 · Status: **Aceito** (princípio vinculante do `00_INDEX.md`, travado na DDS-0.5). Cláusulas: SC-DS-01..04 · Testes: CT-01, CT-02.

## Contexto

O legado acumulou um `css_custom` de 17.290 caracteres por concatenação de 7 migrations (085 + 111/114/115/116/117/118), com regras que se sobrescrevem por ordem de append (risco 3 da DDS-0) e divergência comprovada entre histórico e estado vivo (mig 118). Templates e componentes carregavam HTML com classes e estilos, e `conteudo_gerado` embutia `<style>` + cabeçalho + rodapé em cada registro. Resultado: aparência não governável, impossível de evoluir com segurança.

## Decisão

**Nenhum template possui CSS próprio.** Templates carregam apenas estrutura semântica e conteúdo: zero `<style>`, zero folha própria, zero classe definida por template, zero estilo inline em qualquer artefato. Todo estilo reside exclusivamente no Master Layout ou na Component Library (únicos dois lugares), e todo valor visual é Design Token nomeado.

## Consequências

- Mudança visual = mudança em token/componente, propagada a todos os documentos e protegida pela suíte-sentinela (CT-11).
- Templates tornam-se portáveis entre versões do DDS (compatibilidade validada pelo Registry).
- Autores de template perdem liberdade de estilização pontual — restrição intencional: necessidade recorrente vira variante de componente (MINOR do DDS).
- Proteção executável: CT-01 (template sem CSS) e CT-02 (sem estilo inline/valor literal).

## Alternativas rejeitadas

1. **CSS por template com revisão** — revisão manual não impediu o acúmulo legado; regra não executável é regra morta.
2. **Camada de "overrides" controlados** — reintroduz o terceiro lugar de estilo que SC-DS-03 proíbe; caminho direto de volta ao `css_custom`.
3. **Estilo inline sanitizado pelo editor** — o incidente TipTap (mig 119) provou que edição livre corrompe o design system.
