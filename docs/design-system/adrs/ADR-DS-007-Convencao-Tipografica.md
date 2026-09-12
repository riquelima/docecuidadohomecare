# ADR-DS-007 — Convenção Tipográfica como parte da Fundação

**Status:** Aceito · 2026-07-28 · Wave 4.5
**Contexto:** Design System v1.0.0 · Fundação Cap. 2.4 e Cap. 14
**Regra completa:** [`DESIGN_TYPOGRAPHY_GUIDELINES.md`](../anexos/DESIGN_TYPOGRAPHY_GUIDELINES.md)
**Verificação:**

---

## Contexto

Três defeitos seguidos tinham a mesma raiz, e ninguém a tinha nomeado.

1. `dataEmissao` chegou à tela como `DATAEMISSAO` — faltava humanização.
2. `Data Emissao` continuou aparecendo como `DATA EMISSAO` — o CSS do rótulo
 impunha caixa alta.
3. Corrigidos os dois, o rótulo passou a dizer "nome completo" ao lado de
 "Responsável Financeiro" — nada impunha caixa, e nada dizia qual usar.

Os dois primeiros foram tratados como bugs pontuais. O terceiro mostrou que não
eram: **o sistema tinha regra para a forma do texto e nenhuma para o conteúdo**.
Cada tela decidia sozinha, e o resultado só ficava visível quando duas telas
apareciam lado a lado.

A Fundação (Cap. 2.4) fixa onze níveis tipográficos — tamanho, peso, família,
entrelinha. Nada sobre capitalização. O vazio não era omissão consciente: era
uma pergunta que nunca tinha sido feita.

---

## Decisão

**A capitalização do texto exibido passa a integrar a Fundação do Design
System, com régua por PAPEL do texto.**

| Papel | Convenção |
|---|---|
| Rótulo de formulário, título de página, título de card, cabeçalho de modal, cabeçalho de tabela, item de menu | **Title Case** |
| Botão e nome acessível (`aria-label`) | **Sentence case** |
| Badge e status | **CAIXA ALTA** |

Três exceções permanentes acompanham a régua, porque sem elas ela recusaria o
que a própria convenção manda escrever: **siglas** intactas em qualquer
posição, **palavras de ligação** minúsculas fora da primeira, e **frase de
apoio** (parêntese, dois-pontos, travessão) fora do julgamento de título.

---

## Por que por papel, e não uma regra só

Uma convenção única seria mais fácil de lembrar e erraria em metade dos casos,
porque os textos não fazem a mesma coisa:

| | função gramatical | consequência |
|---|---|---|
| rótulo, título, cabeçalho | **nomeiam** — substantivo | Title Case marca como nome próprio da coisa |
| botão | **manda** — frase verbal | frase se escreve como frase |
| badge | **é o dado** — termo de vocabulário fechado | caixa alta alinha a coluna e vira padrão visual |

"Salvar alterações" é uma ordem. "Salvar Alterações" parece o nome de um
relatório. A diferença não é estética — é o usuário lendo um comando ou
procurando um substantivo.

---

## Por que o Badge fica de fora, e por que isso não abre precedente

`Badge` e `Counter` mantêm caixa alta porque neles o texto **é** o dado, não o
nome de um controle: termo único de vocabulário fechado, curto por contrato
(Cap. 7), lido por varredura numa coluna. É a caixa alta com mono tabular que
faz a coluna "Situação" virar padrão em vez de texto corrido.

A exceção não se espalha porque está numa **lista de um item só**, verificada
por `tipografia-rotulos.test.jsx`. Um componente novo que imponha
`text-transform: uppercase` reprova até ser adicionado à lista — e adicioná-lo
exige justificar por que aquele texto é dado, e não nome.

E-01 (Counter em micro 10 caixa alta) permanece integralmente em vigor.

---

## Por que verificação automática, e não revisão

As três telas do defeito original passaram por revisão. A capitalização é
exatamente o tipo de detalhe que o olho normaliza: quem escreveu "nome completo"
leu "Nome Completo", porque era isso que queria dizer.

O teste varre 249 rótulos, 30 títulos e 64 botões a cada execução. Custa
milissegundos e não cansa.

**O que ele não cobre, e é declarado:** texto vindo de variável, de serviço ou
do banco. O que é estático é verificado estaticamente; o resto é revisão — mas
agora é revisão contra uma regra escrita, não contra o gosto de quem revisa.

---

## Consequências

**Imediatas.** 133 textos normalizados na Wave 4.5. Nove testes passaram a
consultar a tela pelo texto novo — o teste refletindo a decisão de produto, não
a decisão cedendo ao teste.

**Permanentes.** Componente novo do Design System nasce obrigado à convenção.
Tela nova que fuja da régua reprova no CI antes de chegar à revisão humana.

**Custo aceito.** Renomear texto visível quebra teste que consulta por texto.
É o preço de tratar a interface como contrato — e é preferível ao alternativo,
em que o texto muda e nada avisa.

**Risco declarado.** A régua é linguística e o português tem casos que nenhuma
lista resolve (nome próprio no meio da frase, estrangeirismo, jargão clínico).
Quando aparecer, a resposta é ampliar a lista de siglas ou de ligações — nunca
adicionar exceção por arquivo. Ampliação vale para todo o sistema; exceção
local é o começo do fim de qualquer convenção.

---

## Alternativas descartadas

**Uma convenção única (tudo Title Case).** Mais simples de lembrar, e
transformaria todo botão em nome de relatório. A simplicidade estaria na regra,
não na leitura — que é onde ela importa.

**Sentence case em tudo.** Resolveria o botão e apagaria a distinção entre
rótulo e frase de ajuda logo abaixo dele, que hoje o usuário separa pela caixa
antes de ler.

**Deixar como convenção escrita, sem teste.** Foi o estado anterior a este ADR,
exceto pela parte escrita. Produziu três hotfixes.

**Normalizar em tempo de execução, no componente.** O Design System capitalizar
o que recebe. Descartado: esconderia o texto real do código, tornaria o
resultado impossível de prever ao ler a tela, e transformaria uma decisão
editorial em comportamento — que é justamente o que esta fase foi mandada não
fazer.

---

## Anexo — Listas de referência: siglas e ligações reconhecidas

- **Siglas** que permanecem em caixa alta em qualquer posição do Title Case: `CPF`,
 `CNPJ`, `RG`, `CRM`, `COREN`, `PIX`, `CID`, `LGPD`, `SUS`, `PAD`, `CEP`, `UF`, `ID`,
 `CNS`, `RQE`, `IR`, `INSS`, `FGTS`, `DRE`, `KPI`, `PDF`, `CSV`, `JSON`, `API`, `URL`,
 `SLA`, `ERP`, `NF`, `NFS`, `ANS`, `OS` (lista viva em `convencao-tipografica.test.js`,
 `SIGLAS`).
- **Ligações do português** que permanecem minúsculas fora da primeira palavra: `de`,
 `do`, `da`, `dos`, `das`, `e`, `em`, `no`, `na`, `nos`, `nas`, `para`, `por`, `com`,
 `a`, `o`, `ao`, `à`, `ou`, `vs`, `pela`, `pelo`.
- **`aria-label` fica fora da convenção de rótulo visível de propósito** — é nome
 acessível (papel de "Botão e nome acessível" na tabela acima, Sentence case), não
 rótulo de formulário; confundir os dois foi um erro já cometido e corrigido numa
 versão anterior da auditoria que originou esta regra.

Verificação:.
