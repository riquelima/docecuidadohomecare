# apps/site — Site institucional do Salutis Care OS

Site de página única (one-page) que apresenta o produto e conduz o visitante a
solicitar uma demonstração. A linguagem visual vem de um design handoff externo
— o sistema "Industry", do qual o site herda estrutura e tipografia (ver D-03);
o handoff em si não é versionado neste repositório.

**Não faz parte da aplicação operacional.** É um app irmão de `apps/web` dentro
do monorepo, sem nenhuma dependência de código, dado ou build entre os dois.

---

## Como rodar

```bash
npm run dev --prefix apps/site # servidor estático em http://localhost:4180
npm run build --prefix apps/site # carimba os ativos e publica em dist/apps/site (com verificação)
npm run start --prefix apps/site # serve o resultado do build
npm run imagens --prefix apps/site # regenera assets/produto/ a partir das capturas
npm run favicon --prefix apps/site # regenera o conjunto de favicons a partir da marca oficial
npm run selo --prefix apps/site # carimba a versão do conteúdo em CSS e JS (roda dentro do build)
```

Da raiz do monorepo, `npm run site:dev` e `npm run site:build` fazem o mesmo que
os dois primeiros.

---

## Estrutura

```
apps/site/
├── index.html página inteira (todo o conteúdo, sem render por JS)
├── assets/
│ ├── site.css folha única: tokens + componentes + responsivo
│ ├── site.js progressive enhancement (nada essencial depende dele)
│ ├── logo-salutis-care-os.png logo oficial, reduzida da fonte do sistema
│ ├── og-salutis-care-os.jpg imagem de compartilhamento (1200×630)
│ ├── favicon.ico, favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png
│ └── produto/ 11 capturas de tela tratadas, em WebP
├── robots.txt
├── sitemap.xml
└── tools/
 ├── dev-server.mjs servidor estático de desenvolvimento (sem deps)
 ├── build.mjs publicação + verificação do artefato
 ├── selar-assets.mjs carimbo de versão em CSS e JS (roda dentro do build)
 ├── gerar-favicon.mjs conjunto de favicons (executado sob demanda)
 └── preparar-imagens.mjs pipeline de imagens (executado sob demanda)
```

---

## Decisões de arquitetura

### D-01 · Estático, sem dependências e sem bundler

O site é HTML + CSS + JS escritos à mão. Não há React, bundler, pré-processador
nem nenhum pacote de terceiros — `package.json` não tem `dependencies` nem
`devDependencies`.

**Por quê.** O conteúdo é fixo e não há estado de servidor: um bundler
adicionaria uma etapa de build, uma árvore de dependências e uma superfície de
manutenção para produzir exatamente os mesmos três arquivos que já escrevemos.
O ganho direto é de performance (a página carrega ~130 KB de HTML/CSS/JS antes
das imagens, sem compressão) e de longevidade — este site continua publicável
daqui a anos sem `npm install`.

O `build` existe mesmo assim, porque publicar é uma etapa que precisa ser
verificável: ele copia o que é publicável para `dist/apps/site/` e **confere no
disco** que o `index.html` publicado é idêntico à origem e que todo ativo
referenciado pelo HTML chegou lá (mesma disciplina de `apps/web/tools/build.mjs`).

### D-02 · Isolamento total em relação a `apps/web`

O site não importa CSS, componentes, tokens ou serviços da aplicação, e a
aplicação não sabe que ele existe. O único ponto de contato é o **pipeline de
imagens**, que lê arquivos de origem (as capturas em `docs/site/capturas/` e a
logo `apps/web/src/assets/logo-salutis-header.png`) em tempo de preparação, fora
do runtime e fora do build.

**Por quê.** O briefing exige separação arquitetural clara. Compartilhar o design
system da aplicação acoplaria a evolução do site a refatorações internas de
produto — e o site usa outra linguagem visual (o sistema "Industry" do handoff),
não a da aplicação. Essa fronteira é regra, não conveniência.

### D-03 · Estrutura do handoff, paleta do produto

Do design system "Industry" do handoff o site herda a **estrutura**: escala
tipográfica fluida, moldura `blueprint` quadrada com marcas de registro, grades
hairline, ritmo de espaçamento. A **cor** não vem dali — vem do produto
(ver D-08).

### D-04 · Telas reais no lugar das composições ilustrativas

O handoff desenhou painéis ilustrativos em HTML/CSS para o hero e para a seção
de visão executiva, por falta de capturas de tela adequadas. No lugar deles o
site publica **11 capturas reais** do produto — ambiente de homologação, base
fictícia — dentro das mesmas molduras `blueprint` previstas pelo handoff: hero,
uma por módulo no explorador, e a da seção de visão executiva.

**Consequências:**

- **O produto é protagonista de verdade** — a prioridade nº 1 do briefing.
- **Nenhum número inventado aparece na página.** Os painéis ilustrativos do
 protótipo traziam indicadores fictícios (96%, 84%, 91%, 88%, herdados do
 deck), e saíram junto com os painéis. Todo valor visível vem de uma captura
 real, e cada legenda diz que a base é fictícia e de demonstração.
- Captura com estado vazio, com quadro majoritariamente em branco ou exibindo
 defeito conhecido da interface não entra no catálogo.

Trocar a captura de um slot é editar uma linha do catálogo em
`apps/site/tools/preparar-imagens.mjs` e rodar `npm run imagens` — o HTML não muda, porque
os nomes de saída são estáveis.

### D-05 · Capturas em WebP de 1600px

As capturas de origem ficam em `docs/site/capturas/` (PNG 2880×1800 — 1440×900
CSS com `deviceScaleFactor` 2) e não são versionadas.
`apps/site/tools/preparar-imagens.mjs` converte cada captura escolhida em WebP
de **1600px** de largura, acima do maior tamanho de exibição da página: mantém
densidade de tela retina sem publicar os 2880px que ninguém veria.

Reduzir mais que isso não compensa: o texto da interface perde nitidez, e numa
página cujo objetivo é fazer o visitante **confiar que existe um produto real**
screenshot embaçado custa mais do que os quilobytes economizados.

Densidade resultante, medida no navegador:

| Onde | Exibido | Publicado | Densidade |
| --- | --- | --- | --- |
| Hero | 1134px | 1600px | 1,41x |
| Painel de módulo | 802px | 1600px | **2,00x** |
| Visão executiva | 534px | 1600px | **3,00x** |

Peso: **762 KB** nas 11 imagens, dos quais só o hero (72 KB) entra na carga
inicial — os outros dez são `loading="lazy"`.

O encoder é o Chromium (`canvas.toDataURL('image/webp', q)`), acionado pelo
Playwright: não existe encoder WebP no `zlib` do Node, e `sharp` traria uma
dependência binária ao monorepo por causa de 11 arquivos. O Playwright **não é
dependência deste monorepo** — instale-o sob demanda para rodar
`npm run imagens`. Como o resultado tratado é versionado, nem o site nem o build
dependem disso.

A imagem de Open Graph sai separada, em **JPEG 1200×630** — vários consumidores
de OG (prévias de WhatsApp, LinkedIn, clientes de e-mail) ainda não decodificam
WebP, e uma prévia quebrada custa mais que os KB.

Os arquivos tratados são versionados; o script só roda quando as capturas de
origem mudam.

### D-06 · Logo oficial, não recriada

`assets/logo-salutis-care-os.png` é o mesmo arquivo que a aplicação usa no
cabeçalho da Sidebar (`apps/web/src/assets/logo-salutis-header.png`), apenas
reduzido de 186×240 para 93×120. As outras opções foram descartadas:
`logo-salutis-care-os.svg` é uma exportação traçada de 205 KB, e
`logo-salutis-full.svg` é uma reconstrução com `<text>` em fonte de sistema, que
renderiza diferente em cada máquina.

### D-07 · Progressive enhancement, sem exceção

Todo o conteúdo comercial está no HTML entregue. `site.js` só liga interações
(explorador de módulos, menu em telas estreitas, revelação no scroll, seção ativa
na navegação) e é a **última** coisa da qual a página depende:

- sem JS, `<html class="sem-js">` mantém tudo visível e um `<noscript>` abre os
 nove painéis de módulo empilhados;
- a revelação no scroll é a primeira rotina do arquivo, para que uma falha em
 qualquer outra não possa deixar a página em branco;
- `<details>` do FAQ é nativo — funciona sem JS.

### D-08 · A paleta é transcrita do design system da aplicação

O site não usa o azul do material comercial (`#1B3C6F`), e a razão não é
estética: **o produto não é azul.** O Salutis Care OS tem um design system
congelado (`apps/web/src/design-system/tokens/tokens.css`, DS v1.0.0,
ADR-DS-001) cuja marca é o **teal `#0F766E`** — a cor de toda ação primária
dentro do sistema — sobre um chrome navy `#0D1B2A`/`#16293D`. Com screenshots
reais na página, a divergência ficaria explícita: um CTA azul ao lado de botões
teal na captura logo abaixo.

Por isso a paleta do site é transcrita do produto. Os valores não são derivados
nem aproximados — são os mesmos hex:

| Papel no site | Token do site | Origem no design system |
| --- | --- | --- |
| Marca / ação primária | `--brand-700` | `--ds-brand-primary` `#0F766E` |
| Hover / active | `--brand-600` / `--brand-800` | `--ds-color-teal-600/800` |
| Lavagens claras | `--brand-50` / `--brand-100` | `--ds-color-teal-50/100` |
| Chrome escuro | `--ink-900` / `--ink-700` | `--ds-color-navy-900/700` |
| Fundo de conteúdo | `--bg` | `--ds-bg-content` `#F4F6F8` |
| Linhas | `--line` / `--line-strong` | `--ds-border-surface/control` |
| Elevação | `--shadow-*` | tinta `rgba(13,27,42,…)` do sistema |

**Gradientes.** O sistema define três, e só três. O site usa cada um no papel
equivalente, uma vez cada, para o gradiente continuar sendo evento e não textura:

- `--gradient-chrome` → seção "A solução" e a **barra de título dos painéis de
 produto**. Essa segunda aplicação é o gesto central da página: a moldura de cada
 captura é pintada com o mesmo gradiente que o AppShell usa no seu plano de
 topo, então a moldura encosta na barra de topo da própria tela capturada e as
 duas leem como uma coisa só.
- `--gradient-brand` → seção de contato (dentro do produto, é o gradiente do
 login: "entre"). Recebe um véu `rgba(13,27,42,.46)` porque a ponta clara do
 gradiente (`#2DA39A`) não sustenta texto em AA. O token segue transcrito sem
 alteração; o véu é camada de legibilidade.
- `--gradient-quiet` → base da faixa do hero, terminando em `--bg` em vez de
 branco para dissolver na página.

A seção "Diferenciais" fica em `--ink-900` chapado de propósito: é argumento,
não superfície de marca.

**Tipografia.** Display e corpo seguem o handoff (Barlow Condensed / Barlow). O
**IBM Plex Mono** do sistema (`--ds-font-mono`) entra nos rótulos micro, nos
numerais e nos contadores — exatamente os papéis que ele tem dentro do produto
(`--ds-text-micro-family`, `--ds-text-numeric-family`). É a ponte tipográfica
entre site e aplicação, sem abrir mão do caráter editorial do handoff.

**O dourado** `#A98547` permanece como único valor fora do design system: é o
acento institucional do material comercial, usado uma vez, como pontuação.

Os valores são transcritos, não derivados: se o design system mudar, o site
precisa ser revisitado — não há derivação automática que o mantenha em dia.

---

## Conteúdo: o que pode e o que não pode

O site só afirma o que o produto realmente faz e só publica contatos oficiais.
Estas regras são vinculantes:

- **Contatos.** Apenas WhatsApp `(16) 99703-1567` e `comercial@salutiscareos.com.br`.
 Nenhum outro e-mail, telefone, endereço, CNPJ ou rede social.
- **Sem prova social fabricada.** Nenhum depoimento, case, cliente ou logotipo de
 terceiro.
- **Sem métrica apresentada como resultado.** Toda figura de produto declara na
 legenda que a base é fictícia e de demonstração.
- **Sem certificação ou integração alegada** sem lastro no produto.
- **Taxonomia verdadeira.** Os nove módulos são a leitura comercial; a seção
 "Amplitude operacional" mostra os seis domínios reais do sistema (Comercial,
 Assistência, Financeiro, Documentos, Gerencial, Administração) e o texto liga
 explicitamente as duas leituras.

---

## Publicação

`dist/apps/site/` é um diretório estático — publicável em qualquer host ou CDN,
sem runtime. Não há variáveis de ambiente nem segredos.

**Antes de publicar:** o domínio `https://salutiscareos.com.br/` aparece em
`index.html` (canonical, Open Graph), `robots.txt` e `sitemap.xml`. Ele foi
inferido do e-mail comercial oficial; confirme o domínio real de publicação e
ajuste os três arquivos se for outro.
