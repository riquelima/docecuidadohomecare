# ADR-010 — Versionamento do DDS

> 2026-07-14 · Status: **Aceito** (homologado na DDS-0.5 — §6 do Stability Contract). Cláusulas: SC-VER-01..05 · Teste: CT-06.

## Contexto

O tema legado mudou 7 vezes por concatenação de migrations sem qualquer noção de versão: impossível saber qual "versão" do design produziu um documento, impossível avaliar impacto de mudança, e o histórico divergiu do estado vivo (mig 118). Documentos gerados carregam CSS embutido de épocas diferentes (`conteudo_gerado`). Um design system sem versão não é um sistema — é um acúmulo.

## Decisão

O DDS possui **versionamento próprio**, iniciando em **DDS v1.0** no congelamento pós-DDS-0.7. Esquema `MAJOR.MINOR`: mudança estrutural/quebra de contrato (alterar/remover cláusula SC-*, mudar fronteira de camada, alterar contrato de componente publicado, remover token, mudar semântica da árvore) = MAJOR; mudança aditiva compatível (novo componente, token, variante, renderer) = MINOR. Toda alteração estrutural incrementa versão **antes do merge**, com trava executável (CT-06), aprovação do PO, entrada no `SDP_CHANGELOG.md` e regeneração integral da suíte-sentinela. Templates registram a versão do DDS contra a qual foram homologados (`09_TEMPLATE_REGISTRY.md`).

## Consequências

- Todo documento/render é rastreável à versão exata do DDS que o produziu.
- Incompatibilidade MAJOR bloqueia geração até revalidação do template — proteção contra quebra silenciosa.
- Editar cláusula SC-* após o congelamento é, por definição, MAJOR (SC-VER-05) — o próprio contrato está sob versão.
- Custo de cerimônia (changelog, sentinelas, aprovação) assumido como preço da previsibilidade.

## Alternativas rejeitadas

1. **Sem versão / versão do app** — modelo legado; o DDS evolui em cadência própria e precisa de trava própria.
2. **SemVer completo (MAJOR.MINOR.PATCH)** — PATCH sem significado num sistema onde qualquer mudança visual regenera sentinelas; granularidade inútil.
3. **Versão por componente apenas** — necessária (SC-CMP-06) mas insuficiente: não captura mudanças de tokens, Master Layout e contratos transversais.
