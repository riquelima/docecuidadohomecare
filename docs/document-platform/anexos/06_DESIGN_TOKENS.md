# 06 — DESIGN TOKENS · Especificação das Famílias de Tokens do DDS

> 2026-07-14 · **DDS-0.6 — Specification First** · Este documento **especifica famílias, papéis e regras** — **não define valores finais**. A extração de valores ocorre na DDS-1, a partir do **registro vivo** do banco (`css_custom` 17.290 chars), nunca das migrations (risco 3 da DDS-0). Cláusulas: SC-DS-04 (todo valor visual é token), SC-FUND-01 (tokens estruturais neutros), SC-VER-02 (novo token = MINOR; remoção = MAJOR).

---

## 1. Regras gerais

1. **Todo valor visual é token nomeado** (SC-DS-04): nenhum `#hex`, `px` solto ou nome de fonte fora da definição dos próprios tokens.
2. **Duas classes de token**:
 - **Estruturais** — neutros, independentes de empresa; definidos pelo DDS.
 - **De identidade** — declarados pelo DDS como *slots tipados*, preenchidos exclusivamente pela Brand Layer/CompanyTheme em tempo de render (SC-FUND-02). Todo token de identidade possui contrato de tipo, mas **nunca** valor no DDS.
3. **Nomenclatura**: hierárquica e semântica — `familia.papel.variante` (ex.: `color.text.primary`, `table.header.background`). Nomes descrevem **papel**, nunca aparência (`color.brand.primary`, não `color.blue`).
4. **Referência entre tokens é permitida e preferida**: tokens compostos (Tables, Badges, Callouts, Header, Footer) referenciam tokens base (Colors, Typography, Spacing, Borders) — nunca valores diretos.
5. **Versionamento**: adicionar token/variante = MINOR; remover ou alterar semântica = MAJOR (SC-VER-02). Consumo protegido por CT-02 (nenhum valor literal fora dos tokens).
6. **Integridade**: persistência de tokens em banco (se houver) segue verificação pós-escrita (SC-DS-05, CT-08).

## 2. Famílias obrigatórias

### 2.1 Colors
- **Papéis estruturais**: texto (primário, secundário, atenuado, invertido), superfícies (página, bloco, destaque), bordas, estados semânticos (`success`, `warning`, `critical`, `info`, `neutral`).
- **Papéis de identidade (slots)**: `color.brand.primary`, `color.brand.secondary`, `color.brand.accent` — preenchidos pelo CompanyTheme.
- **Regras**: estados semânticos são estruturais (não mudam por empresa); contraste mínimo legível em impressão P&B é critério de homologação da DDS-1.

### 2.2 Typography
- **Papéis**: famílias tipográficas (título, corpo, dados/tabular), escala de tamanhos (display, título 1..4, corpo, legenda, nota de rodapé), pesos, alturas de linha, espaçamento de letras.
- **Identidade (slots)**: famílias tipográficas da marca (`typography.brand.heading`, `typography.brand.body`) via CompanyTheme, com fallback estrutural neutro definido pelo DDS (fallback tipográfico é estrutural e obrigatório — não confundir com fallback de marca, proibido por SC-ARQ-05).
- **Regras**: escala única para todos os documentos; templates jamais definem tamanho.

### 2.3 Spacing
- **Papéis**: escala modular única de espaçamentos (incrementos nomeados), espaçamentos semânticos derivados (entre seções, entre parágrafos, interno de blocos, entre rótulo e valor).
- **Regras**: nenhum espaçamento ad-hoc; componentes só referenciam a escala.

### 2.4 Radius
- **Papéis**: raios de canto nomeados (nenhum, sutil, padrão, pleno) para blocos, callouts e badges.
- **Regras**: família mínima; documentos impressos privilegiam sobriedade.

### 2.5 Borders
- **Papéis**: espessuras nomeadas, estilos (contínua, tracejada), papéis compostos (borda de bloco, linha de tabela, linha de assinatura, filete de cabeçalho/rodapé).
- **Regras**: cor da borda referencia Colors; espessura nunca literal em componente.

### 2.6 Elevation
- **Papéis**: níveis de elevação/empilhamento para superfícies do documento em tela (preview/Studio).
- **Regras**: elevação é **efeito de tela**; a projeção impressa a ignora (Print Engine desativa a família).

### 2.7 Shadows
- **Papéis**: sombras nomeadas por nível, vinculadas 1:1 aos níveis de Elevation.
- **Regras**: idem Elevation — inexistentes na saída paginada/impressa.

### 2.8 Page
- **Papéis**: formato (A4 como padrão), orientação, margens da mancha gráfica (superior, inferior, externa, interna), áreas reservadas de cabeçalho/rodapé, sangria de segurança de impressão.
- **Regras**: fonte única da geometria consumida pelo Print Engine (`12_PRINT_ENGINE.md`); Master Layout é o único consumidor direto.

### 2.9 Header
- **Papéis**: altura da área, disposição dos slots (logo, nome, slogan), dimensões máximas do logo, espaçamentos internos, filete inferior, variantes (`padrao`, `compacta`).
- **Regras**: conteúdo vem da Brand Layer; esta família define apenas geometria/aparência estrutural.

### 2.10 Footer
- **Papéis**: altura da área, disposição (dados legais, contatos, paginação), tipografia reduzida, filete superior, ancoragem à base (SC-PRT-03).
- **Regras**: idem Header — geometria estrutural; conteúdo por slots.

### 2.11 Tables
- **Papéis**: cabeçalho (superfície, tipografia, borda), células (espaçamento interno, alinhamentos por `tipoDado`), zebra, linha totalizadora, variantes (`padrao`, `compacta`, `zebrada`), repetição de cabeçalho (comportamento com o Print Engine, SC-PRT-06).
- **Regras**: compostos por referência a Colors/Typography/Spacing/Borders.

### 2.12 Badges
- **Papéis**: mapa tom semântico → (superfície, texto, borda) para `neutro`, `sucesso`, `atencao`, `critico`, `info`; tipografia e raio próprios.
- **Regras**: tons fechados; novo tom = MINOR.

### 2.13 Callouts
- **Papéis**: mapa tipo → (superfície, filete/realce, ícone semântico, tipografia de título) para `info`, `atencao`, `critico`, `nota`; espaçamento interno.
- **Regras**: tipos fechados (alinhados ao componente `Callout`); legibilidade em P&B obrigatória.

## 3. Insumo de extração (DDS-1 — referência, não escopo desta fase)

A extração dos valores parte do estado vivo de `layouts_documento` (Theme v2 `--doc-*` + appends V3.x), com: leitura direta do banco; catálogo de variáveis `--doc-*` existentes → mapeamento para as famílias acima; descarte do que for empresa (→ Brand Layer) e do que for comportamento de página (→ Print Engine); verificação de integridade pós-escrita em qualquer persistência (CT-08).

---

**Validação DDS-0.6**: 13 famílias obrigatórias especificadas; zero valores finais; separação estrutural × identidade coerente com SC-FUND-01..02; consumidores cruzados com `05_COMPONENT_LIBRARY.md` e `12_PRINT_ENGINE.md`.
