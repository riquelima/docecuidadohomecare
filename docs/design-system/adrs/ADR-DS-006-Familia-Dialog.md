# ADR-DS-006 — Família Dialog

**Data:** 2026-07-28
**Status:** ✅ Aceito
**Decisor:** PO (W. Galeno)
**Consome:** [ADR-DS-005](ADR-DS-005-Infraestrutura-de-Overlay.md) — primeira família a usar a infraestrutura de camada
**Emenda:** ADR-DS-005 · D54 (o bloqueio de rolagem deixa de ser código sem uso)

---

## Contexto

A Fase 8 entregou a infraestrutura de camada e disse, em D53 e D54, o que
ficava para quem construísse `Dialog`: a armadilha de foco e o primeiro uso
real do bloqueio de rolagem. Esta fase constrói exatamente isso.

O ERP tem **50 telas** que dependem de `BaseModal` ou `ui/dialog`.

---

## D57 — A família não tem infraestrutura própria

`Dialog.Content` não abre portal, não empilha, não escuta clique fora, não
devolve foco e não trava rolagem. Ele **usa** `useOverlay`, que faz as cinco
coisas.

A única peça própria é `useFocusTrap`, e ela mora aqui por decisão anterior:
prender `Tab` numa camada não-modal é defeito de acessibilidade (D53), então
prender foco é propriedade do que é **modal** — e modal é este componente. A
infraestrutura segue intocada.

CT-DS-03 falha se `useFocusTrap` vazar para qualquer barrel.

---

## D58 — API composta, com gatilho e fechamento por clone

Nove componentes: `Dialog`, `.Trigger`, `.Content`, `.Header`, `.Title`,
`.Description`, `.Body`, `.Footer`, `.Close`.

`Trigger` e `Close` **não desenham nada** — clonam o filho e acrescentam o
`onClick` e o ARIA. Assim o botão continua sendo o `Button` do Design System,
com a variante e o tamanho que a tela escolheu. Um gatilho que renderizasse o
próprio botão obrigaria a duplicar a API do `Button` dentro desta família.

Aceita as duas formas de controle: **controlado** (`open` + `onOpenChange`) e
**não controlado** (estado interno). A segunda existe porque a maioria dos
diálogos do ERP nasce de um botão e não precisa que a tela guarde esse estado.

---

## D59 — Modal fecha no PRÓPRIO VÉU, não em "qualquer coisa fora"

Esta é a decisão mais importante da fase, e ela veio de um defeito real.

Depois que o `BaseModal` passou a usar esta família, um teste existente
(`NovoTemplateModal`) quebrou. A causa: um `Select` **legado** (Radix) dentro
de um diálogo renderiza suas opções no portal **dele**, fora do painel do
diálogo. Com a regra genérica de "clique fora do painel", clicar numa opção
contava como clique fora — e o diálogo fechava antes de a escolha acontecer.

A regra correta para um modal não é "fora do painel": é **no véu**. O véu é o
que torna o resto inalcançável; qualquer coisa desenhada acima dele por outro
sistema não é "fora", é uma camada empilhada.

A implementação não toca a infraestrutura. `useDismiss` pergunta "o alvo está
dentro de alguma região?" chamando `contains` em cada uma; a âncora — que um
diálogo não usa para nada — recebe uma região que responde **tudo, menos o
véu**.

Consequência: camadas de terceiros empilhadas sobre o diálogo deixam de
derrubá-lo. Um `Select` do próprio Design System já estava seguro, porque se
registra na pilha e vira o topo — mas nada garantia isso para o legado, e
metade do ERP ainda é legado.

---

## D60 — As cinco larguras são as que já estavam em produção

`--ds-dialog-width-{sm,md,lg,xl,2xl}` = 440, 600, 720, 900, 1100 — exatamente
o `BaseModal.SIZE_MAP`.

Não são medidas escolhidas: são as que o ERP usa hoje. Inventar uma régua nova
mudaria a largura de **todos** os modais do produto de uma vez, numa fase cujo
objetivo é migrar sem regressão. Seis literais autorizados na camada 3, com a
justificativa registrada ao lado da definição.

O mesmo vale para o teto de 90vh e para o contrato de layout — cabeçalho e
rodapé presos, corpo como único ponto de rolagem. Reproduzi-lo é o que permite
migrar 50 telas sem tocar em nenhuma.

---

## D61 — O véu e o palco são irmãos

Aninhar o palco dentro do véu faria o diálogo inteiro herdar a opacidade de
50% e nascer translúcido. São dois elementos irmãos na mesma parada de
z-index: o véu pinta, o palco centraliza.

Verificado em navegador: véu com `opacity: 0.5`, painel com `opacity: 1`.

---

## D62 — `aria-describedby` só existe quando há descrição

Um `aria-describedby` apontando para um `id` inexistente é atributo pendurado:
o axe acusa e o leitor de tela ignora em silêncio.

`Dialog.Description` anuncia a própria existência **em efeito**, e o painel só
passa a apontar para ela depois. A alternativa — mutar o contexto durante a
renderização — funcionaria por acaso e quebraria no StrictMode, que renderiza
duas vezes.

O custo é um render extra, sem efeito prático: o foco também entra no diálogo
em efeito.

---

## D63 — `BaseModal` reescrito por dentro, com a API intacta

O `BaseModal` **não foi substituído** nas 50 telas que o consomem — foi
reescrito sobre `Dialog`, preservando exatamente as suas props (`isOpen`,
`onClose`, `title`, `size`, `footer`, `fixedHeight`, `scrollResetKey`…).

Migrar as cinco telas elegíveis uma a uma teria reconstruído o layout
cabeçalho/corpo/rodapé em cinco arquivos — o oposto do que o `BaseModal`
existe para fazer. Reescrever a base migra a camada modal do ERP inteiro numa
alteração de um arquivo, e as telas não precisam saber que a camada por baixo
mudou.

**Uma diferença exigiu código explícito:** o `DialogContent` do Radix
desenhava um botão de fechar (X) sozinho. O do Design System não desenha o que
não foi pedido. Sem uma linha explícita, 50 modais perderiam o X.

**Risco assumido:** 50 telas mudam de camada de uma vez, e nenhuma delas tem
verificação visual individual possível hoje. Build, ESLint e as 3.223 provas
da suíte passam; a verificação visual é do time.

---

## Consequências

**Ganho.** A camada modal do ERP inteiro passa a ser Design System. As 50
telas herdam foco preso, `aria-modal`, `aria-labelledby`, devolução de foco,
`Esc`, bloqueio de rolagem e empilhamento correto — a maioria delas ganhando
comportamentos que o `BaseModal` só tinha porque o Radix os trazia.

**Custo.** 18 tokens de camada 3 (6 literais autorizados), 9 exports públicos
(51 → 60), uma família a mais no manifesto.

**Achado que vale para as próximas fases.** Camadas de sistemas diferentes não
se compõem sozinhas: enquanto houver overlay legado no produto, toda camada
nova precisa decidir o que conta como "fora". Para modal, a resposta é o véu.

**Pendências.** `AlertDialog`, `Popover`, `Tooltip`, `Drawer` e `ContextMenu`
continuam fora — cada um exige a sua fase e o seu ADR.

---

## Anexo — Trava de fronteira do contrato de API pública

O contrato de API pública (CT-DS-03) trava explicitamente, por nome, que nenhuma
outra família de camada seja publicada sem ADR própria: uma lista nomeada de
proibidos (`Popover`, `Overlay`, `Portal`, `Tooltip`, `Drawer`, `Sheet`, `Combobox`,
`Autocomplete`, `ContextMenu`, `MultiSelect`, `AlertDialog`) falha o teste se
qualquer um desses nomes aparecer nos exports públicos ou internos. Remover um nome
dessa lista é, por construção, um evento que exige a mesma decisão registrada que
produziu esta ADR — foi esse mecanismo que, mais tarde, forçou a existência da
ADR-DS-008 quando `DatePicker` precisou sair da lista de proibidos.
