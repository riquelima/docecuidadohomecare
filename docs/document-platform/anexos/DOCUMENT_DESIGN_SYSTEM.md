# Document Design System — Salutis Care OS
## Padrão Editorial Oficial para os 55 Documentos da Plataforma · v1.0 · 2026-07-11

> Este documento rege exclusivamente a camada **documental** (contratos, atas, escalas,
> relatórios, recibos, planos assistenciais etc. — as 6 bibliotecas do
> `CATALOGO_DOCUMENTOS.md`). A UI do produto continua regida por
>. Os dois sistemas compartilham a paleta primária
> (Navy `#1B3C6F` / Teal `#48B0AB`) para manter identidade única da marca, mas o
> documental estende essa paleta com um dourado editorial de uso exclusivo em papel/PDF.

O motor deste sistema é um único arquivo:
**`docs/design/document-design-system.css`**. Nenhum template pode declarar cor, fonte,
margem ou estilo de tabela próprios — apenas consumir as classes daqui. É isso que
garante herança automática nos 55 documentos.

---

## 1. Por que o padrão anterior falhava

O conteúdo das Atas e demais documentos sempre esteve correto. O problema era
puramente editorial: campos alinhados à esquerda sem hierarquia, tabelas HTML cruas,
linhas pretas, checkboxes soltos, blocos comprimidos sem respiro. O resultado lia
como formulário administrativo, não como documento corporativo. Nada no conteúdo
mudou — apenas a camada visual.

## 2. Grid e ritmo vertical

| Propriedade | Valor |
|---|---|
| Formato | A4 (210 × 297mm) |
| Margem superior | 30mm (espaço para cabeçalho fixo) |
| Margem inferior | 26mm (espaço para rodapé fixo) |
| Margem lateral | 20mm |
| Largura útil | 170mm |
| Unidade de ritmo vertical | 6mm (`--doc-rhythm`) — todo espaçamento entre blocos é múltiplo desta unidade |
| Quebra de página | controlada por `.doc-page-break` e `page-break-inside: avoid` em seções, tabelas e blocos de assinatura, para nunca partir um card ou uma linha ao meio |

Cabeçalho e rodapé são implementados como **running elements** (`position: running` +
`content: element`), recurso nativo de CSS Paged Media suportado pelo motor de
renderização (WeasyPrint). Isso significa que o cabeçalho/rodapé são escritos **uma
única vez** no HTML e o navegador de PDF os repete automaticamente em todas as páginas
— sem gambiarra de JS, sem duplicar markup por página.

## 3. Tipografia

| Papel | Fonte | Peso | Tamanho |
|---|---|---|---|
| Título do documento (H1) | Nimbus Roman (serif editorial) | 700 | 20pt |
| Faixa de seção (H2) | Nimbus Roman | 700 | 10.6pt, caixa alta |
| Subtítulo de bloco (H3) | Nimbus Roman | 700 | 10.8pt |
| Corpo de texto | Nimbus Sans | 400 | 10.2pt, justificado |
| Legenda / observação | Nimbus Sans | 400 | 8pt |
| Tabela — cabeçalho | Nimbus Sans | 700 | 8.4pt, caixa alta |
| Tabela — célula | Nimbus Sans | 400 | 9pt |
| Rodapé | Nimbus Sans | 400 | 7pt |

Um serif editorial para títulos (equivalente métrico de Times, presente no
ambiente de renderização) e um sans para o corpo — a combinação usada em
relatórios anuais corporativos — substitui a fonte única de formulário por
hierarquia real.

## 4. Cores

Nunca preto puro, nunca linha preta. Toda cor referencia um token —
proibido hexadecimal solto em qualquer template.

| Token | Hex | Uso |
|---|---|---|
| `--doc-navy` | `#1B3C6F` | Títulos, faixas de seção, cabeçalhos de tabela, bordas de assinatura |
| `--doc-teal` | `#48B0AB` | Filetes de subtítulo, ícones, callout informativo |
| `--doc-gold` | `#A98547` | Dourado editorial — badges de status, marcador de timeline, callout de observação. Exclusivo de documentos, nunca aparece na UI |
| `--doc-ink` | `#232A35` | Texto principal (não é preto puro) |
| `--doc-line` | `#D7DCE3` | Toda borda/linha do documento (nunca preto) |
| `--doc-bg-alt` | `#F7F8FA` | Fundo de cards e linhas zebradas |
| `--doc-success` / `--doc-warning` / `--doc-danger` / `--doc-info` | verde / âmbar / vermelho / azul dessaturados | Callouts semânticos |

## 5. Cabeçalho premium

Logo (SVG oficial da marca) + nome da empresa em serif + nome do documento em
caixa alta discreta, à esquerda; código, número, versão, data e um badge de
status dourado, à direita. Fileta inferior em Navy separando do corpo.

## 6. Rodapé

Telefone / WhatsApp / site / e-mail / endereço / CNPJ à esquerda; "Sistema
Salutis Care OS", versão e "Página X de Y" (via `counter(page)`/`counter(pages)`)
à direita. Fileta superior discreta em cinza claro.

## 7. Biblioteca de componentes reutilizáveis

Todos vivem em `document-design-system.css` e são consumidos por classe:

| Componente | Classe | Uso |
|---|---|---|
| Faixa de seção | `.doc-section__band` | Abre toda seção — nunca um título solto |
| Tabela editorial | `.doc-table` | Cabeçalho Navy, texto branco, zebra suave, bordas sem preto |
| Card | `.doc-card` | Bloco de destaque com fundo cinza muito claro |
| Callout | `.doc-callout--info/alerta/sucesso/obs` | Avisos, observações, alertas semânticos |
| Checklist | `.doc-checklist` | Listas de verificação com marcador quadrado teal |
| Bloco 5W2H | `.doc-5w2h` | O quê / Quem / Quando / Onde / Por quê / Como / Quanto |
| Timeline | `.doc-timeline` | Linha do tempo vertical com marcador dourado |
| Assinaturas | `.doc-signatures` / `.doc-signature__qr` | Nome, cargo, data, linha de assinatura, placeholder de QR/assinatura digital |
| Badge | `.doc-badge--navy/teal/gold` | Status inline reutilizável fora do cabeçalho |
| Marca d'água | `.doc-watermark` | Logo a 4% de opacidade, fixo, atrás do conteúdo |

## 8. Ícones

Discretos, monocromáticos (herdam a cor do texto), sem emojis, sem cores
saturadas — mesmo critério da UI (, seção 8),
aplicado em traço fino para impressão.

## 9. Tabelas

Cabeçalho Navy com texto branco, zebra em `--doc-bg-alt`, padding de 2.4–3.4mm,
bordas em `--doc-line` (nunca preto), cantos levemente arredondados (1.4mm) e
sombra de contorno suave — substitui a tabela HTML crua por um componente com
peso editorial.

## 10. Respiração

Ritmo vertical de 6mm entre blocos, seções com `margin-top` de 1.6× o ritmo,
tabelas e cards com padding interno generoso. Zero blocos encostados um no
outro — o problema mais visível do padrão antigo.

## 11. Marca d'água

Logo oficial da Doce Cuidado, centralizada, rotacionada -24°, opacidade 4%,
atrás de todo o conteúdo (`position: fixed`, `z-index: -1`).

## 12. Paginação

Cabeçalho e rodapé repetem em toda página via running elements. O rodapé exibe
"Página X de Y" via contadores nativos de CSS — sem cálculo manual, sem
duplicação de HTML por página.

---

## 13. Como os outros 54 templates herdam este padrão

1. Todo template novo importa **apenas** `document-design-system.css` — nunca
 escreve CSS próprio. Se um template "precisar" de uma cor ou espaçamento
 que não existe no sistema, a decisão correta é propor um novo token aqui
 (com aprovação), nunca hardcodar no template.
2. Todo template usa a mesma estrutura de `.doc-header-region` /
 `.doc-footer-region` definida uma vez — cabeçalho e rodapé já vêm prontos.
3. O corpo de cada documento é montado **apenas** com os componentes da seção 7:
 faixa de seção, tabela editorial, card, callout, checklist, 5W2H, timeline,
 assinaturas. Nenhum documento inventa markup novo para tabela ou título.
4. Os campos dinâmicos (placeholders `[CAMPO]`) continuam vindo do
 `placeholder_catalog` (migration 067) — o Design System não muda a
 camada de dados, apenas a camada visual que os exibe.
5. Quando o motor de geração de PDF (Sprint 3+) processar qualquer um dos 55
 documentos, ele injeta o HTML do template dentro do esqueleto de
 `docs/documentos/templates/_base/document-template.html`, que já referencia
 o CSS mestre. Resultado: qualquer novo documento nasce no padrão, sem
 trabalho de design repetido, e uma alteração futura no CSS mestre atualiza
 a plataforma inteira de uma só vez — exatamente o modelo TEMPLATE_MESTRE.md
 já previa para a estrutura de conteúdo; este documento faz o mesmo para a
 camada visual.

---

*Design System documental congelado em 2026-07-11. Alterações requerem nova
versão aqui e registro em, seguindo
a mesma regra de governança do Design System de UI.*
