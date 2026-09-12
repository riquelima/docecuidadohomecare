# ADR-DS-005 — Infraestrutura de Overlay

**Data:** 2026-07-28
**Status:** ✅ Aceito
**Decisor:** PO (W. Galeno)
**Emenda:** [ADR-DS-004](ADR-DS-004-Familia-Select.md) — D44 (paga a dívida declarada), D45 (limitação de inversão resolvida)
**Origem:** Wave 3 §9.2 — `Select` dentro de NodeView do TipTap

---

## Contexto

A Fase 7 entregou o `Select` com infraestrutura de abertura mínima, e o
ADR-DS-004 · D44 listou explicitamente o que **não** foi construído: portal,
posicionamento no viewport, pilha de camadas, bloqueio de rolagem. A
justificativa foi que *"um listbox ancorado no próprio campo não é uma camada:
é um filho posicionado"*.

A Wave 3 mostrou onde essa justificativa falha. `sdpTiptapExtensions.jsx` foi
classificado como migrável e **não deu para migrar**: o `Select` ali vive
dentro de uma NodeView do TipTap, ou seja, dentro de uma região
`contenteditable`. Sem portal, o painel de opções **é conteúdo editável** — o
editor o trata como texto, gerencia seleção e cursor sobre ele.

Esta fase existe para pagar essa dívida, e só ela. **Não implementa Dialog,
Popover, Tooltip nem qualquer componente final.**

---

## D49 — A infraestrutura é INTEIRAMENTE interna

### A decisão

Nenhuma peça sai por `index.js` **nem** por `internal.js`. Zero exports novos:
a superfície pública continua em 51, a interna em 18.

### Por quê

Publicar portal e posicionamento criaria **uma segunda maneira de fazer
overlay no produto**, concorrendo com os componentes da própria biblioteca.
Quem escreve tela do ERP não monta camada — consome o componente que já usa a
camada. O `Select` foi religado à infraestrutura e ganhou portal sem que uma
única tela migrada precisasse mudar.

O CT-DS-03 passa a falhar se qualquer um dos 14 nomes da infraestrutura
aparecer em qualquer barrel, e a contagem de exports está travada.

### Consequência

A Fase 9, quando construir `Dialog`, publica **o Dialog** — não o portal.

---

## D50 — Portal com contêiner único, e a ordem do DOM no lugar de aritmética de z-index

### O contêiner

Um único `<div id="ds-overlay-root">` no `<body>`, criado sob demanda e
**nunca removido**. Removê-lo abriria corrida entre a última camada a fechar e
a próxima a abrir; um nó vazio no `<body>` não custa nada.

O contêiner **não tem estilo**. Cada camada se posiciona sozinha em
coordenadas de viewport, então geometria no contêiner só atrapalharia.

### A decisão que evitou inventar valores

A pilha **não faz aritmética de z-index**. Camadas do mesmo tipo compartilham
a mesma parada da Fundação (`--ds-z-dropdown`, `--ds-z-modal`…) e **a ordem do
DOM decide** quem pinta por cima — quem abriu depois foi anexado depois.

Somar profundidade ao z-index produziria valores que a Fundação não tem, para
resolver um problema que o navegador já resolve. Há teste de navegador
provando a premissa: com z-index igual, `elementFromPoint` no ponto de
sobreposição devolve a camada anexada por último.

---

## D51 — A pilha existe para uma coisa só: quem responde ao `Esc`

Sem ela, um `Esc` fecharia todas as camadas abertas de uma vez, porque todas
escutam o mesmo evento no documento. Com ela, só a camada do topo consome — e
`stopPropagation` impede a cascata.

Módulo puro, sem React: a pilha é global por natureza, e prendê-la a um
contexto obrigaria toda camada a viver sob um provider.

---

## D52 — O portal cria um defeito de descarte, e é por isso que descarte virou infraestrutura

Na Fase 7, "clique fora" era "fora da âncora", e bastava — a camada era
descendente da âncora.

**Com portal, deixa de bastar.** A camada não é mais descendente de nada perto
da âncora, então essa mesma verificação passa a ler um clique **na própria
camada** como clique fora, e o painel fecha antes de a escolha acontecer.

A correção — o descarte precisa conhecer **âncora e camada** — não é detalhe
de implementação: é a razão de isso ser infraestrutura em vez de ficar
espalhado por componente. Cada componente que reimplementasse descarte
reintroduziria o mesmo defeito.

Há teste dedicado que prova que a camada não é descendente da âncora **e**
que o clique nela não descarta.

---

## D53 — Devolução de foco não é armadilha de foco

O gancho lembra quem tinha o foco e o devolve **se, e somente se**, o foco
tiver ficado órfão no `<body>`. Se o usuário já foi para outro controle —
clicou fora, deu `Tab` —, roubar o foco de volta seria pior do que não fazer
nada.

**Não prende o `Tab`.** Prender foco em camada não-modal é justamente o
defeito de acessibilidade que a Fase 7 evitou, e o `Select` mantém o foco no
gatilho o tempo todo (padrão APG). Armadilha de foco é responsabilidade de
quem construir `Dialog` — camada modal, outra fase.

---

## D54 — Bloqueio de rolagem existe, e nenhuma camada de hoje o usa

**Um dropdown não bloqueia rolagem.** Rolar com um `Select` aberto é
comportamento normal; o painel acompanha a âncora. Bloquear ali deixaria a
página presa por causa de uma lista de opções.

A peça foi construída porque o escopo pediu a infraestrutura completa e porque
fazê-la agora, com teste, é mais barato do que descobrir na Fase 9 que a
compensação de largura da barra de rolagem foi esquecida — sem ela, a página
inteira salta para a direita no instante em que a camada abre.

É **contador, não booleano**: duas camadas modais aninhadas fecham em ordem, e
a primeira a fechar não pode destravar a rolagem que a segunda ainda precisa.

---

## D55 — Inversão sim, deslocamento e seta não

`useAnchoredPosition` faz três coisas: **ancorar** (coordenadas de viewport
espelhando a largura da âncora), **inverter** (abre para cima quando não cabe
abaixo e cabe melhor acima) e **seguir** (recalcula em rolagem e
redimensionamento).

A inversão paga a limitação que o ADR-DS-004 · D44 registrou como aceita.

O que **não** faz: deslocamento lateral, seta apontando para a âncora, colisão
entre camadas, estratégias configuráveis. Nada disso apareceu no problema real
da Wave 3, e API maior do que o necessário é o que esta fase foi mandada
evitar.

Duas decisões finas, ambas testadas:

- **inverte só quando o lado de cima é maior.** Uma camada alta demais para os
 dois lados fica **abaixo** — abrir para cima sem ganho desorienta, porque a
 lista some de onde o olho a espera;
- mede a altura **natural** da camada, não a já limitada. Usar a limitada
 faria a decisão de inverter depender do resultado da inversão anterior, e o
 painel oscilaria entre os lados a cada rolagem.

O listener de rolagem usa `capture: true`: rolagem de ancestral não borbulha
até `window`, e o ERP tem painéis roláveis por toda parte.

---

## D56 — `useListbox` devolveu o que não era dele

A Fase 7 previu: *"quando a Fase 9 chegar, ela pode absorver este hook — ou
não"*. A resposta é **absorver parcialmente**.

| O que era do `useListbox` | Para onde foi |
|---|---|
| clique fora, `Esc`, portal, posição, pilha, foco | `overlay/useOverlay` |
| abrir/fechar, setas, `Home`/`End`, type-ahead, pular desabilitada | continua no `useListbox` |

O que sobrou é o que sempre foi específico de listbox. **Descartar camada não
é comportamento de lista — é de camada.**

---

## Consequências

**Ganho.** O caso concreto da Wave 3 deixa de ser bloqueio. Todo `Select` do
ERP — os 30 já migrados — passa a escapar de `overflow: hidden`, de
`contenteditable` e a inverter quando falta espaço, sem que nenhuma tela mude
uma linha.

**Custo.** Sete módulos internos e ~600 linhas de infraestrutura. Zero tokens
novos: `--ds-shadow-overlay` e `--ds-z-dropdown` já existiam desde a Fase 0.
Zero exports novos.

**Risco assumido.** O painel agora vive fora da árvore do campo. Testes que
procuravam opções dentro do container do componente precisaram passar a
procurar globalmente — aconteceu com a suíte do `GerarDocumentoWizard`, e está
registrado ali no código.

**Pendências.** `Dialog`, `Popover` e `Tooltip` continuam fora — são
componentes, não infraestrutura. Armadilha de foco e `aria-modal` são deles.

---

## Adendo — WAVE 4.5 (2026-07-28): D50 tinha uma premissa não testada

**Status do adendo:** ✅ Aceito · **Decisor:** PO (W. Galeno), aprovado via
`AskUserQuestion` em duas etapas (migrar `SmartHeaderSettingsModal` para
`Dialog` do DS; depois, corrigir a escala de z-index da Fundação)
**Gatilho:** investigação do Smart Header (`ERP_MIGRATION_HANDOFF.md` §6.2/6.3)

### O que o D50 não previu

D50 registrou corretamente que **"a pilha não faz aritmética de z-index"** e
que **"camadas do mesmo tipo compartilham a mesma parada"**. Isso está certo e
continua certo — para camadas do MESMO tipo.

O que faltou nomear é a pergunta seguinte, que só apareceu quando o `Dialog`
(Fase 9) e o `Select` (Fase 8) passaram a compor na mesma tela: **quando duas
camadas de TIPOS diferentes se sobrepõem, quem vence não é a ordem do DOM — é
a Fundação (`tokens.css` §17), que atribuía a cada tipo uma parada fixa e
crescente**: `base(0) < sticky(10) < chrome(20) < dropdown(30) < drawer(40) <
modal(50) < toast(60) < tooltip(70)`.

Essa ordem tinha uma premissa implícita nunca escrita nem testada: que uma
camada de tipo "maior" na lista sempre deveria pintar por cima de uma "menor"
— em particular, que um `Dialog` (modal, 50) deveria sempre pintar por cima de
um `Select` (dropdown, 30).

### Onde a premissa quebra

A premissa vale quando as duas camadas são **irmãs** — um diálogo aberto por
cima de um dropdown que já estava aberto numa parte diferente da tela. Ela
**não vale** quando o dropdown abre **de dentro** do próprio diálogo, como
parte do formulário que ele contém. Nesse caso o dropdown é, lógica e
visualmente, a camada mais recente e mais "de dentro" — mas a Fundação dava a
ele a parada mais baixa das duas.

Efeito em produção: um `Select` do DS aberto de dentro de um `Dialog` do DS
renderiza normalmente (o painel aparece na tela, com sombra e opções), mas
**não recebe clique** — o palco do diálogo (`z-index: 50`) intercepta o
ponteiro antes dele chegar às opções (`z-index: 30`). Foi exatamente isso que,
sob a via legada (Radix `Dialog` com `z-50` hardcoded), gerou o relato que
motivou o revert documentado em `ERP_MIGRATION_HANDOFF.md` §6.3 — e o mesmo
defeito, reproduzido em Chromium real com componentes 100% DS (nenhum legado
envolvido), provou que a causa nunca esteve no `Select` nem no `Dialog`
isoladamente: estava na ordem da escala.

Como `BaseModal` (Fase 9) e `Select` (Fase 8) já compõem em produção — o
levantamento encontrou **25+ arquivos** que usam os dois juntos —, o risco não
era só do Smart Header: era de qualquer tela do ERP que abra um `Select`
dentro de um modal.

### A decisão

Reordenar `--ds-z-dropdown` de 30 para **55**, entre `--ds-z-modal` (50) e
`--ds-z-toast` (60). Nova ordem: `base(0) < sticky(10) < chrome(20) <
drawer(40) < modal(50) < dropdown(55) < toast(60) < tooltip(70)`.

Continuam **oito** paradas — nenhuma foi criada ou removida, só reordenada.
`tokens.contract.test.js` (a trava de inventário do Cap. 2) foi atualizado
para a nova sequência de valores, com o motivo registrado no próprio teste.

### Alternativa descartada: aritmética por profundidade de aninhamento

Cogitada e descartada: dar a cada camada um z-index calculado a partir de
`document.querySelectorAll('[data-ds-overlay-root] > *').length` ou
equivalente, para que uma camada aninhada sempre vencesse a que a contém,
não importa o tipo.

Descartada porque:

1. É exatamente o que D50 já rejeitou, pela mesma razão — resolve com
 aritmética um problema que já tem solução mais simples;
2. O ERP não tem, hoje, nenhum caso de aninhamento de 3+ níveis (dropdown
 dentro de modal dentro de outro modal). Construir para esse caso agora
 seria complexidade sem problema real correspondente — o mesmo critério que
 já limitou o escopo do D55 (sem deslocamento lateral, sem seta);
3. Reordenar a escala estática resolve 100% dos casos reais levantados (dois
 níveis: um overlay dentro de outro) sem tocar em `overlayStack.js`, sem
 introduzir estado novo e sem risco de regressão em como camadas do
 **mesmo** tipo se resolvem (isso continua sendo ordem do DOM, D50,
 intacto).

Se o produto um dia precisar de aninhamento de tipos em 3+ níveis, a
aritmética por profundidade volta a ser candidata — mas resolve um problema
que ainda não existe, então fica registrada aqui como opção futura, não como
trabalho feito.

### Validação

- **`integration-tests/dialogSelectAninhado.spec.ts`** (novo, permanente): monta
 `Dialog` e `Select` do DS como componentes React reais (não fixture
 estática) em Chromium real, abre o diálogo, abre o Select de dentro dele e
 clica numa opção. Falhava antes da correção (painel intercepta o clique);
 passa depois.
- `overlay.spec.ts`, `select.spec.ts` e `dialog.spec.ts` (suíte de navegador
 do DS): as três asserções que dependiam do valor ou da ordem relativa de
 `--ds-z-dropdown` foram atualizadas para a nova escala — incluindo o teste
 de `dialog.spec.ts` que antes afirmava o inverso ("o diálogo pinta acima de
 um painel de dropdown") e cuja premissa era, ela mesma, o defeito.
- Suíte completa de Vitest (3274 testes) e build de produção revalidados sem
 regressão nova após a mudança.

### Consequência

Todo `Select` do DS aninhado dentro de um `Dialog` do DS — os já existentes e
os futuros — passa a receber clique corretamente, sem que nenhuma tela
precise mudar uma linha. `SmartHeaderSettingsModal.jsx` foi, nesta mesma onda,
migrado do `Dialog` legado (Radix, `z-50` fixo) para o `Dialog` do DS,
fechando também a causa original que levou ao revert de 2026-07 registrado em
`ERP_MIGRATION_HANDOFF.md` §6.3.

---

## Anexo — `larguraDaCamada` e referências de código

**`larguraDaCamada` — opção de largura fixa em `useAnchoredPosition`.** Achado da
auditoria de Overlay de 31/07/2026: a regra original de D55 (painel herda a largura da
âncora) não servia a todos os consumidores — o calendário do `DatePicker` (ADR-DS-008)
tem largura própria, independente da largura do campo. `useAnchoredPosition.js` ganhou
uma opção `larguraDaCamada` para os casos em que o conteúdo da camada não deriva da
largura da âncora. É uma extensão aditiva de D55, não uma nova decisão: as demais três
regras de posicionamento (ancorar, inverter, seguir) permanecem como descritas acima.

**Referências de código adicionais:** `overlay/useOverlay.js`, `useDismiss.js`,
`overlayStack.js`, `useFocusRestore.js`, `useScrollLock.js`.
