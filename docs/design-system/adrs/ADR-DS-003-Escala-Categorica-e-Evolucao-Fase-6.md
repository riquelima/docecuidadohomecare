# ADR-DS-003 — Escala categórica, cabeçalho de duas linhas e os dois refinamentos avaliados

**Data:** 2026-07-27
**Status:** ✅ Aceito
**Decisor:** PO (W. Galeno)
**Emenda:** [ADR-DS-002](ADR-DS-002-Theme-Global-Como-Editor-de-Tokens.md) — D37 (três qualificadores → quatro)
**Origem:** achados medidos da Wave 1 de migração do ERP §6

---

## Contexto

A Wave 1 migrou duas telas do ERP para o Design System e, ao fazê-lo, encontrou
quatro lacunas. Nenhuma delas veio de revisão de especificação: todas apareceram
porque alguém tentou usar o sistema numa tela real e ele não cobriu o caso.

Esta fase não continua a migração. Ela fecha o que a migração abriu — e só isso.
As decisões abaixo estão numeradas em continuidade a D37.

---

## D38 — Escala categórica é um vocabulário próprio, não uma extensão de `tone`

### O problema medido

`BackupPage` agrupa 40 coleções em oito categorias (Financeiro, Clínico,
Cadastros…) e usa oito matizes para distingui-las. O Design System v1 tinha
cinco tons — e **os cinco significam alguma coisa**: `positive` quer dizer
vigente, ativo, pago, aprovado.

Mapear categoria em tom produziria afirmações falsas. `Badge tone="critical"`
sobre o grupo "Financeiro" diz *este grupo está em estado crítico*. Não está —
ele só é o grupo Financeiro. Foi por isso que a Wave 1 deixou esses badges em
legado, e a decisão está registrada no próprio arquivo.

### A decisão

Criar uma escala categórica **independente**, com vocabulário, tokens e forma
próprios. Os dois sistemas coexistem e não se tocam.

| | tom semântico | escala categórica |
|---|---|---|
| Pergunta | o que este dado **significa**? | a que grupo ele **pertence**? |
| Valores | `positive` `attention` `critical` `info` `neutral` | `1`…`8` |
| Decide | o vocabulário do domínio | a lista oficial de categorias do módulo |
| Componente | `Badge`, `StatusDot`, `Chip`, `Counter` | `Tag` |
| Significado do valor | tudo | nenhum — é ordinal |

### Por que ordinal e não nomeado por matiz

`categorical-3` continua verdadeiro depois de o token ser repintado.
`categorical-lime` viraria mentira no mesmo instante. O nome descreve a posição
na escala, que é a única coisa estável.

### Por que oito, e por que oito é teto

Oito é o número de grupos que `BackupPage` realmente tem. Acima disso o olho
deixa de separar as categorias e a cor para de fazer o trabalho que justifica
sua existência. `mapaDeCategorias` avisa em desenvolvimento quando a lista
excede oito e diz o que fazer: **agrupar categorias**, não criar o nono degrau.

### Por que a escala é fixa entre tenants

O modo white-label deriva a paleta de `--ds-brand-primary`. Oito matizes
distinguíveis **não podem** ser derivados de uma cor só sem colapsar a distinção
que é todo o propósito da escala. A escala categórica, portanto, não entra no
bloco derivado nem no alcance do Theme Global — e isso está travado por
contrato, com a justificativa escrita no próprio teste.

Cada par continua sobrescritível individualmente. A saída existe; ela só não é
o editor de tema.

### Por que uma forma nova, e não uma prop nova no `Badge`

Esta é a parte que decide o resto. O Cap. 7 diz: *quatro formas, quatro
significados, nunca trocados* — `Badge` é **estado de entidade**.

Acrescentar `category` ao `Badge` faria o mesmo componente significar duas
coisas conforme a prop recebida, que é exatamente o que aquele capítulo proíbe.
Pior: com a mesma forma, um degrau categórico pareceria um estado. Os dois
sistemas de cor viveriam separados no código e juntos aos olhos de quem lê — o
que anularia o ganho inteiro.

`Tag` é a quinta forma. Divide a altura com o `Badge` de propósito (convivem na
mesma linha sem degrau) e difere no raio e na tipografia:

```
Badge mono · CAIXA ALTA · raio 2 · altura 20 → qualifica
Tag sans · caixa normal · raio 4 · altura 20 → classifica
```

**É a forma que carrega a distinção do sistema; a cor carrega só a distinção do
grupo.** Registrado como emenda [E-03](../anexos/EMENDAS_FUNDACAO.md#e-03).

### `category` como quarto qualificador

D37 fechou o vocabulário em `tone` × `state` × `signal` e escreveu: *nenhuma
quarta sem ADR*. Este é o ADR. `category` entra pelo caminho previsto, e é a
única das quatro que **classifica** em vez de qualificar.

CT-DS-03 passa a exigir que os vocabulários de `tone` e `category` não tenham
nenhum termo em comum. Se algum dia tiverem, "o que significa" e "a que grupo
pertence" voltaram a ser a mesma pergunta — e o build quebra.

---

## D39 — O cabeçalho de card ganha uma segunda forma, sem perder a primeira

### O problema medido

O `Card.Header` é uma faixa única de 36px. O cabeçalho mais comum do ERP é
"título em negrito + linha de apoio" — o de `BackupPage`, entre outros. Não
cabia. `InfoCard` contornava jogando a descrição para o **corpo**, que é
justamente o que se queria evitar: a linha de apoio pertence ao cabeçalho.

### A decisão

`Card.Header` aceita `description`. Quando — e **somente** quando — ela existe,
o cabeçalho empilha e passa a ter altura própria, dada por padding vertical.

```
sem description faixa de 36, tudo numa linha ← anatomia original, intacta
com description duas linhas, altura própria ← forma nova
```

### Por que isto não viola a anatomia congelada

A faixa de 36 continua sendo a anatomia do cabeçalho **simples**. Nada nela
mudou: sem `description`, a marcação e as classes são as de antes, byte a byte —
verificado por teste, não por inspeção.

As duas formas são **alternativas e nunca se compõem**. Altura fixa e padding
vertical jamais aparecem na mesma string de classes, o que mantém o CT-DS-02
satisfeito por construção e torna a retrocompatibilidade uma propriedade do
código, não uma promessa.

`InfoCard` **não muda**: sua `description` continua no corpo. Alterá-lo
repintaria telas existentes, e a Fase 6.0 não migra nem altera tela.

Registrado como emenda [E-04](../anexos/EMENDAS_FUNDACAO.md#e-04).

### O que foi recusado: `actions` no plural

O escopo da fase pedia `title`, `description` e **`actions`**. As duas primeiras
foram implementadas; a terceira, não.

O Cap. 5 congela: *no máximo uma ação no cabeçalho*. Isso é anatomia, e o
enunciado da fase é explícito — *não alterar anatomia já congelada sem
justificativa arquitetural*. A justificativa teria de vir de evidência, e a
Wave 1 **não produziu nenhuma**: o achado registrado foi título + descrição, e
só. Nenhuma tela auditada pediu duas ações no cabeçalho.

Implementar `actions` seria alargar a anatomia com base no enunciado do pedido
em vez de no uso medido — que é o inverso do método que produziu todas as outras
decisões deste sistema.

**Fica registrado como proposta de emenda E-05, aguardando ratificação.** Se o
PO decidir que a plural é desejada, é uma linha de mudança e o contrato
correspondente é ampliado. `action` (singular) permanece inalterada até lá.

---

## D40 — `Button.attention` não será criado

### A pergunta

`Badge` tem o tom `attention`; `Button` não tem a variante. A Wave 1 registrou
a assimetria como possível incoerência. É?

### A auditoria

Não é. A assimetria é consequência direta de D37:

```
tone responde "o que este DADO significa" → decide o domínio
variant responde "qual o PESO desta AÇÃO" → decide a tela
```

São eixos diferentes. Os vocabulários são **deliberadamente disjuntos**, e a
ausência de `attention` entre as variantes é tão esperada quanto a ausência de
`ghost` entre os tons — que ninguém estranhou.

Criar `Button.attention` importaria um termo de um eixo para o outro e reabriria
a confusão que D37 fechou: existiria um botão que *significa atenção* sem dizer
**o que faz**.

### O caso concreto que motivou a pergunta

O botão "Restaurar a partir deste backup" era âmbar no legado. Restaurar um
backup **sobrescreve o banco de dados** — é destrutivo. Logo é `danger`, que já
existe.

O âmbar era hesitação do legado diante de uma ação destrutiva, não um papel
ausente no sistema. O Design System, ao não oferecer o meio-termo, força a
classificação correta. A recomendação para a Wave 2 é usar `danger` ali — e
essa recomendação vale mais que a variante que não foi criada.

### Travado por contrato

CT-DS-03 passa a verificar que nenhum termo de `DS_TONES` aparece em
`DS_BUTTON_VARIANTS`. A decisão deixou de depender de quem se lembra dela.

---

## D41 — `Badge` aceita ícone decorativo

### A avaliação

A Wave 1 perdeu os ícones dos badges de resultado porque `children` é tipado
`string` — não foi escolha do migrador.

Impacto na API pública: `icon?: ReactNode` é prop **opcional nova** em interface
existente. Pela política de versionamento do Freeze v1, isso é **MINOR**, não
breaking. Nenhum chamador existente muda de comportamento.

### A decisão

Implementado, com três restrições que preservam o Cap. 14:

1. **`children` continua obrigatório.** O ícone acompanha o texto; nunca o
 substitui. O aviso de badge sem texto permanece.
2. **O ícone é `aria-hidden`.** Quem usa leitor de tela recebe o texto, que é o
 canal da informação. O ícone só acelera o reconhecimento de quem já conhece
 a tela.
3. **O tamanho acompanha o texto do badge**
 (`--ds-badge-icon-size: var(--ds-text-micro-size)`) em vez de ter medida
 própria — assim o ícone nunca cresce mais que o rótulo, e mexer na
 tipografia do badge move os dois juntos.

O `gap` entrou na classe base e é inerte sem ícone: badge de um filho só
renderiza exatamente como antes, o que o snapshot de DOM confirma.

---

## Consequências

**Ganho.** As quatro lacunas que a Wave 1 mediu estão fechadas ou decididas com
justificativa. Duas viraram capacidade nova; duas viraram decisão registrada e
travada por contrato — que, para um sistema de design, vale o mesmo.

**Custo.** A família Badges tem cinco formas em vez de quatro, e o vocabulário
de qualificação tem quatro props em vez de três. Ambos os números estão
congelados por contrato: o próximo aumento exige o próximo ADR.

**Risco assumido.** A escala categórica é fixa entre tenants. Um cliente
white-label que queira categorias na sua paleta terá de sobrescrever oito pares
de token à mão. É o preço de manter os grupos distinguíveis, e é reversível.

**Pendência aberta.** E-05 (`actions` no plural) aguarda ratificação do PO.

---

## Anexo — Referências de código

- `apps/web/src/design-system/vocabulary.js` (`DS_QUALIFIERS`, `DS_QUALIFIER_PROPS`) —
 vocabulário fechado como parte da API pública congelada.
- — importa
 `DS_QUALIFIERS`/`DS_QUALIFIER_PROPS` diretamente de `vocabulary.js`.
- `apps/web/src/design-system/primitives/Badge/Badge.jsx` (D32) — badge é sempre
 um-por-linha e nunca comunica status só por cor.
- — consumidor citado como origem do achado (D38).
