# DOCE_CUIDADO_CORPORATE_THEME
## Theme Corporativo Oficial · v1.2 · 2026-07-11

> `ATA_V1_2.pdf` passa a ser o **benchmark visual mínimo de qualidade** da
> plataforma. Este documento formaliza os componentes já implementados em
> `docs/design/document-design-system.css` como um Theme nomeado e único —
> **nenhum protótipo novo, nenhum HTML isolado, nenhum CSS específico de
> documento foi criado**. O motor é o mesmo arquivo já existente; o que
> muda aqui é o status: de "CSS de um template" para "Theme oficial da
> plataforma".

---

## 1. Comparação — Theme atual → ATA_V1_2.pdf → Theme final

| Aspecto | Theme v1.0 (antes desta fase) | ATA_V1_2.pdf (referência aprovada) | Theme final (v1.2, formalizado) |
|---|---|---|---|
| Cabeçalho | Texto disperso, sem hierarquia, logo pequeno | Logo 21mm + fileta navy/dourada + chips de metadado 2×2 | **Idêntico ao PDF** — já é a implementação, apenas nomeado como Theme |
| Abertura do documento | Título solto seguido de tabela | Capa com título serifado, régua dourada, 4 cards de metadado | **Idêntico ao PDF** |
| Seções | `<h2>` simples | Faixa navy→navy-dark com selo numerado dourado | **Idêntico ao PDF** |
| Tabelas | Uma aparência única para tudo | Variantes semânticas (operacional, decisões, plano de ação) | **Idêntico ao PDF** |
| Badges de status | Inexistente | Pílulas coloridas por semântica (dourado=aberta, teal=andamento) | **Idêntico ao PDF** |
| Callouts | Inexistente | Observação (dourado), Informação (azul), com rótulo | **Idêntico ao PDF** |
| Rodapé | Linha cinza simples | Faixa navy-soft + fileta dourada + logo + dados reais da empresa | **Idêntico ao PDF** |
| Marca d'água | Inexistente | Logo a 3,5% de opacidade | **Idêntico ao PDF** |
| Paleta | Nenhuma paleta fixa | Navy `#1B3C6F` / Teal `#48B0AB` / Dourado `#A98547` | **Congelada como paleta oficial do Theme** |
| Tipografia | Fonte única, sem hierarquia | Serif editorial (títulos) + sans (corpo), escala de 7 níveis | **Congelada como escala oficial do Theme** |

Conclusão: `ATA_V1_2.pdf` **é** o Theme — não há distância entre o PDF de
referência e o `document-design-system.css` atual. Esta etapa formaliza essa
igualdade, não a produz.

---

## 2. Componentes promovidos para reutilização

Todos já existem em `document-design-system.css`; a promoção aqui é de
status (de "usado pela Ata" para "componente oficial do Theme, obrigatório
para qualquer documento novo"):

| Componente | Classe | Papel no Theme |
|---|---|---|
| Header corporativo | `.doc-header`, `.doc-header__row`, `.doc-header__logo-cell`, `.doc-header__mid`, `.doc-header__meta` | Cabeçalho fixo com logo, biblioteca, nome do documento |
| Grid de metadados do header | `.doc-meta-grid`, `.doc-metachip` | Código/Número/Versão/Emissão em chips, nunca texto corrido |
| Badge de status do header | `.doc-header__status` | Status do documento, canto superior direito |
| Rodapé corporativo | `.doc-footer`, `.doc-footer__inner`, `.doc-footer__col` | Dados institucionais + paginação, repetido em toda página |
| Capa/abertura | `.doc-cover`, `.doc-cover__eyebrow`, `.doc-cover__rule` | Abertura do documento com impacto editorial |
| Cards de metadados da capa | `.doc-cover-strip`, `.doc-cover-card` (+ `--teal`, `--gold`) | Código/Número/Status/Emissão em destaque |
| Barra de seção | `.doc-section__band`, `.doc-section__band-inner` | Divisor visual de toda seção — nunca título solto |
| Numeração de seção | `.doc-section__number` | Selo circular dourado numerado |
| Tabela (base + variantes) | `.doc-table`, `--operacional`, `--decisoes`, `--plano-acao`, `--cadastro`, `--riscos`, `--assinaturas` | Biblioteca de tabelas semânticas |
| Badges de status | `.doc-badge`, `--navy`, `--teal`, `--gold` | Status inline reutilizável fora do header |
| Callouts | `.doc-callout`, `--info`, `--alerta`, `--sucesso`, `--obs` | Observações e alertas semânticos |
| Checklist | `.doc-checklist` | Pautas e listas de verificação |
| Bloco 5W2H | `.doc-5w2h` | Identificação/dados-chave em pares label-valor |
| Timeline | `.doc-timeline` | Próxima reunião e eventos futuros |
| Bloco de assinaturas | `.doc-signatures`, `.doc-signature__qr` | Assinatura + QR/assinatura digital (placeholder) |
| Marca d'água | `.doc-watermark` | Logo institucional a 3,5% de opacidade |
| Paleta | Tokens `--doc-navy`, `--doc-teal`, `--doc-gold` (+ soft/dark) | Cor oficial do Theme, nunca hex solto |
| Tipografia | Tokens `--doc-fs-h1` … `--doc-fs-footer`, `--doc-font-serif/sans` | Escala tipográfica oficial |
| Grid/espaçamento | Tokens `--doc-margin-*`, `--doc-rhythm`, `--doc-radius` | Ritmo vertical e margens oficiais |

**Regra vigente (já era verdade, agora é regra do Theme):** nenhum documento
declara cor, fonte, margem ou estrutura de tabela própria — só consome os
componentes acima. Verificado: `ATA_REUNIAO.html` não tem nenhuma tag
`<style>` nem CSS inline de aparência — só `width` de coluna em algumas
células (dimensionamento de layout, não identidade visual).

---

## 3. Documentos que já consomem o Theme

- `docs/documentos/templates/administrativo/ATA_REUNIAO.html` — consumidor puro, zero CSS próprio.
- `docs/documentos/templates/_base/document-template.html` — esqueleto que qualquer template novo copia; já usa exclusivamente as classes do Theme.

Qualquer novo template das demais 5 bibliotecas (Comercial, Contratual,
Assistencial, Financeiro, RH) que copiar o esqueleto base herda o Theme
automaticamente, sem escrever CSS.

---

## 4. Onde o Theme ainda NÃO chega — pipeline real do "Gerar Documento"

Este Theme, hoje, vive em `docs/design/` — é consumido pelos arquivos de
protótipo (`.html` fora do app) e validado via WeasyPrint. O botão "Gerar
Documento" do Document Studio real usa outro caminho (`css_custom` da
coleção `pbc_doc_layouts`, aplicado por `documentEngine.generate`,
exportado por `documentExportService.js` via `html2canvas`+`jsPDF`).

**Informativo — arquivos que precisariam ser alterados para o pipeline real
usar este Theme automaticamente (nenhum foi tocado):**

| Arquivo | Mudança necessária |
|---|---|
| `apps/pocketbase/pb_migrations/<nova>_document_design_system_theme.js` | Migration que grava o CSS do Theme em `pbc_doc_layouts.css_custom` do layout padrão (mesmo padrão já usado pela migration 079) |
| | Nenhuma mudança de lógica — já injeta `css_custom` automaticamente via `_aplicarLayout` |
| `apps/web/src/lib/documentExportService.js` | Remover/alinhar o `CSS_BASE` hardcoded (linhas ~67–72) para não sobrepor o Theme com regras conflitantes |
| `apps/web/src/components/DocumentoViewer.jsx` | Remover o CSS hardcoded de impressão (`handleImprimir`) e usar o mesmo `css_custom` do Theme |
| Conteúdo dos templates já existentes em `templates` (banco) | Precisariam adotar as classes do Theme (hoje usam as classes da migration 078: `.doc-id-bar`, `.sec-header` etc.) — **não é reescrita de conteúdo se o Theme for mapeado sobre essas mesmas classes**, como já foi feito na migration 079 |

Esta é exatamente a fronteira marcada como **Pós Go-Live** em
`DOCUMENT_PLATFORM_ARCHITECTURE.md` (capítulo "Decisões Arquiteturais
Congeladas", itens 1 e 5). Não implementei nenhuma dessas mudanças agora —
a tabela acima é informativa, conforme pedido. Se você quiser reabrir essa
decisão e conectar o Theme ao pipeline real antes do Go-Live, preciso da
sua confirmação explícita, porque isso reverte uma decisão que acabamos de
congelar.

---

*Theme congelado em 2026-07-11. `ATA_V1_2.pdf` é a referência visual mínima
de qualidade para qualquer documento novo da plataforma.*
