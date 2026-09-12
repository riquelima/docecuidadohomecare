# 12 — PRINT ENGINE · Especificação do Motor de Impressão Paginada

> 2026-07-14 · **DDS-0.6 — Specification First** · Somente especificação. Cláusulas: SC-PRT-01..07 (contratos invioláveis de saída paginada), ADR-008 (Print First). Herda o pipeline nativo paginado da decisão mig 111 (`DocumentoViewer.handleImprimir` — matriz §1.4/§7).

---

## 1. Papel

O Print Engine é o módulo de plataforma **exclusivamente responsável** pela saída paginada da SDP (SC-PRT-07). Recebe do Render Engine a projeção do documento e produz a composição paginada usada por: impressão direta, PDF paginado (via Export Engine) e preview de página no Studio.

**Print First** (ADR-008): o documento A4 impresso é o caso de projeto primário da SDP — todos os componentes e o Master Layout são especificados primeiro para a página, depois para a tela.

## 2. Geometria de página

- **Formato**: A4 como padrão da plataforma; orientação retrato como padrão, paisagem como propriedade semântica de documento (não de template ad-hoc).
- **Margens**: definidas exclusivamente pela família de tokens **Page** (`06_DESIGN_TOKENS.md` §2.8) — mancha gráfica, áreas reservadas de cabeçalho/rodapé, sangria de segurança. Nenhum template ou componente altera geometria.
- **Áreas fixas por página**: cabeçalho (topo) + rodapé (base) + mancha de conteúdo. O conteúdo nunca invade as áreas reservadas.

## 3. Cabeçalhos e rodapés

- **SC-PRT-01**: cabeçalho (`DocHeader`) presente em **todas** as páginas — repetição é responsabilidade do Print Engine, não do template.
- **SC-PRT-02**: rodapé (`DocFooter`) presente em **todas** as páginas.
- **SC-PRT-03**: rodapé **ancorado** à base da página — nunca flutuando após o conteúdo, inclusive em páginas parcialmente preenchidas (validação: sentinela Recibo, página única).
- Numeração de páginas ("página N de M") é computada e injetada pelo Print Engine no slot declarado pelo `DocFooter` (`mostrarPaginacao`).
- Variantes (`padrao`/`compacta`) e a **exceção única** do SC-PRT-01 (emenda DDS-0.7A, achado AR-01): a `Cover` pode declarar supressão do cabeçalho **exclusivamente na primeira página**, pela definição do componente na Component Library — nunca pelo template; o Print Engine honra e **valida** a exceção (CT-10). Qualquer outra supressão é violação de SC-PRT-01..02.

## 4. Quebras de página

- **SC-PRT-04**: comportamento de quebra é **declarado semanticamente** nos nós (`quebra: auto | evitar-interna | nova-pagina`; `PageBreak` explícito) e **honrado** pelo Print Engine.
- Componentes com comportamento intrínseco (definido na Library, não no template): `SignatureBlock` nunca quebra internamente; `Callout` e `FieldGroup` evitam quebra interna; `Cover` ocupa página exclusiva.
- Quebras consecutivas colapsam; nenhuma página em branco não intencional.
- Conteúdo maior que a mancha de uma página (ex.: tabela longa) flui com continuidade controlada (§5-6).

## 5. Widows e orphans

- **SC-PRT-05**: nenhuma linha isolada de parágrafo no fim (orphan) ou início (widow) de página — mínimo de linhas mantidas juntas definido por token estrutural.
- Títulos de `Section` nunca separados do primeiro bloco de conteúdo seguinte — o título migra junto para a página seguinte.
- `Field` mantém rótulo e valor indissociáveis na quebra.

## 6. Tabelas

- **SC-PRT-06**: tabela quebrada entre páginas **repete a linha de cabeçalho** na continuação — sem ação do template.
- Linha de tabela não quebra internamente; a quebra ocorre entre linhas.
- Linha totalizadora não abre página sozinha: migra com ao menos uma linha de dados (mesmo princípio anti-orphan).
- Validação: sentinelas PAD e Proposta (tabelas quebradas — SC-GLD-03).

## 7. Comportamento de impressão

1. **Determinismo**: mesma árvore + mesmo DDS + mesmo CompanyTheme → mesma paginação (base da comparação da suíte-sentinela, CT-11).
2. **Fidelidade preview × papel**: o preview paginado do Studio usa a mesma composição do Print Engine — o que se vê é o que se imprime (fim da divergência entre caminhos, risco 4).
3. **Efeitos de tela desativados**: famílias Elevation/Shadows não existem na saída impressa (`06_DESIGN_TOKENS.md` §2.6-2.7); legibilidade em P&B é critério de homologação.
4. **Metadados de página**: numeração e referências de rodapé computadas na composição; nenhum dado institucional fora dos slots do CompanyTheme.
5. **Erros**: conteúdo impossível de paginar dentro dos contratos (ex.: bloco indivisível maior que a mancha) → `ERR_PRINT_COMPOSICAO` explícito, nunca sobreposição ou corte silencioso.

## 8. Fronteiras

O Print Engine **não**: exporta arquivos (Export Engine — o PDF paginado consome a composição do Print via Export) · renderiza componentes (Render Engine) · define aparência (DDS) · é contornável por UI com print próprio (SC-PRT-07 — anti-padrão `DocumentoViewer`).

---

**Validação DDS-0.6**: cobre paginação, cabeçalhos, rodapés, quebras, widows, orphans, A4, margens e comportamento de impressão (todos exigidos); cada regra rastreia SC-PRT-01..07; cobertura pelos 5 sentinelas conforme SC-GLD-03; nenhuma implementação.
