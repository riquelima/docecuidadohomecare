# Design Doc — CurrencyInput (Família 2 · Campos, primeira máscara do Cap. 4)

**Status:** Construído · 2026-07-29
**Fase:** Data Entry Avançado (construção) — segunda das cinco peças
(DatePicker ✅, **Currency**, Checkbox, Radio, Switch)
**Decisão de arquitetura:** [ADR-DS-009](../adrs/ADR_DS_009_CURRENCY_MASCARA_NAO_LIVE.md)

## 1. Problema

O legado (`components/ui/currency-input.jsx`) resolve a entrada de valor
monetário em BRL: aceita dígitos/vírgula/ponto livremente enquanto a pessoa
digita e só formata ("1.234,56") quando o campo perde o foco — evitando que
a reformatação atropele o cursor no meio da digitação. Usado em **26 call
sites reais** (13 arquivos — medido: `grep -n "<CurrencyInput"
apps/web/src --include="*.jsx"`, excluindo `design-system/`; um 14º arquivo,
`HistoricoPage.jsx`, importa o componente mas nunca o renderiza — import
morto, não é um uso real).

Diferente de `DatePicker`/`Select`, `CurrencyInput` **é** um `<input>`
nativo por baixo — não abre painel, não precisa de overlay. Por isso esta
peça é mais enxuta que `DatePicker`: reaproveita a casca do `Input` já
existente inteiramente, sem token novo.

Medido antes de desenhar a API: todos os 26 call sites passam `value` +
`onChange`; a maioria passa `name` (usado por um `handleChange` genérico
compartilhado com campos nativos, via `e.target.name`); `placeholder`
aparece em todos (formatos inconsistentes no legado — `"0.00"` e `"0,00"` —
mas o valor é só texto estático, sem efeito funcional); `className` aparece
em só 2 dos 26; `disabled` em só 2. Nenhum uso de `prefix`/`suffix` (embora
o `Input` genérico já suporte ambos).

## 2. Por que isto desbloqueia os 14 arquivos represados da Wave 7

`ui/currency-input` é listado no handoff como **exatamente os 14 arquivos
bloqueados da Wave 7 (Classe C)** — telas que já usam `Input`/`Label`
migrados, mas que também têm um campo de moeda, e por isso não puderam
fechar a migração daquela wave até a família Campos ter uma máscara. Esta
construção é o que os desbloqueia — a migração deles em si continua
adiada para a fase consolidada já combinada com o usuário/orquestrador,
mas o BLOQUEIO técnico (a peça não existir no DS) deixa de existir a partir
de agora.

## 3. Decisão de arquitetura — por que não é um preset de uma linha

Ver [ADR-DS-009](../adrs/ADR_DS_009_CURRENCY_MASCARA_NAO_LIVE.md) para o
raciocínio completo. Resumo: o tubo genérico `Input.aoMudar` aplica a
máscara **a cada tecla** — correto para CEP/telefone/CPF/CNPJ (agrupamento
fixo, cresce de forma previsível), errado para dinheiro (reformatar "1" →
"0,01" → "0,12" a cada tecla atropela o cursor e não é o que o legado faz).
`CurrencyInput` é um componente próprio que reaproveita 100% da casca visual
do `Input` mas gerencia o próprio ciclo bruto-ao-editar/formatado-ao-sair
internamente — o MESMO padrão do legado, preservado, não reinventado.

A máscara `'currency'` (format/unformat/isValid) É registrada em
`masks.js`, disponível para qualquer outro consumidor de
`aplicarMascara('currency',...)` — só não é o canal que o próprio
`CurrencyInput` usa para o ciclo de digitação.

## 4. O que foi construído

- `Field/CurrencyInput.jsx` — componente (não é `criarPreset()`);
- `Field/CurrencyInput.test.jsx` — 15 testes, arquivo dedicado (não dentro
 de `Field.test.jsx` — importar `CurrencyInput.jsx` registra a máscara
 como efeito de módulo, e `Field.test.jsx` limpa o registro de máscaras a
 cada teste para os próprios cenários de `cep`/`cpf` de exemplo; misturar
 os dois apagaria o registro real no meio da suíte);
- `presets.jsx` — `CurrencyInput` saiu de `PRESETS_PENDENTES` (comentário
 explica o porquê de não seguir o caminho padrão dos outros seis);
- `Field/index.js`, `design-system/index.js` — export público;
- `Field.types.d.ts` — `CurrencyInputProps` própria (não `typeof Input`,
 porque o contrato de `value`/`onChange` é diferente — ver seção 5);
- `Field.matrix.jsx` — nova linha "moeda" (valor preenchido + vazio) —
 aumenta de graça a cobertura de acessibilidade e ausência-de-literal já
 medidas pela suíte da família inteira;
- `ADR_DS_009_CURRENCY_MASCARA_NAO_LIVE.md`.

**Zero tokens novos.** Toda a superfície visual (moldura, borda, halo de
foco, alinhamento à direita, mono tabular) já existe em `Field.classes.js`
— a mesma classe que qualquer outro `Input`. Nenhuma cor, geometria ou
sombra nova no produto.

## 5. Contrato de `onChange` — por que é diferente do Select/DatePicker

`Select` e `DatePicker` (controles NÃO-nativos, sem `<input>` real por
baixo) expõem `onChange(valor: string)`. `CurrencyInput` **é** um
`<input>` nativo por baixo — segue a convenção oposta, `onChange(evento)`,
com uma regra dura: `evento.target.value` é sempre **número** (ou `''`),
nunca a string formatada. Dinheiro em cálculo financeiro
(`pricingEngine`, `escalaShared`) não pode trafegar como texto — e os 26
call sites reais já esperam um número em `e.target.value` (o mesmo
`handleChange` genérico usado por campos nativos). Preservar esse contrato
byte-a-byte do legado significa que a migração futura troca só o import,
sem reescrever `handleChange`.

## 6. Uma fragilidade herdada do legado, não introduzida — registrada para quem for migrar

A sincronização de exibição fora do foco depende do `onChange` refletir de
volta no `value` **no mesmo ciclo de render** (mesmo padrão do componente
legado que este substitui). Nos 26 call sites reais isso sempre acontece
— `handleChange` grava direto no estado do formulário, que volta como
`value` na renderização seguinte. Um `value` que não reflete o `onChange`
mais recente (ex.: um consumidor que valida/debounça antes de commitar o
estado) faria a exibição pós-blur não bater com o número computado
internamente. Não é um comportamento novo desta construção — é idêntico ao
que `components/ui/currency-input.jsx` já faz — mas vale registrar aqui
para quem for migrar um call site futuro com uma lógica de estado mais
elaborada.

## 7. Testes adicionados

- `CurrencyInput.test.jsx` (15 testes): registro da máscara,
 casca-de-campo (classes, `inputMode`, alinhamento, mono tabular),
 contrato número-nunca-string (valor preenchido, vazio, digitar filtra
 caracteres inválidos, `name` no evento sintético, blur formata e
 reenvia, blur inválido limpa), foco seleciona tudo, valor externo não
 atropela digitação em andamento, acessibilidade (jest-axe);
- `Field.test.jsx` — `PRESETS_PENDENTES` atualizado (`CurrencyInput`
 removido da lista, com comentário explicando o porquê); comentários
 atualizados no describe de máscaras para não alegar "nenhuma
 implementada" quando uma já está; snapshot da matriz regenerado (linha
 nova, sem violação de acessibilidade);
- `ct-ds-03-api-publica.test.js` — `CurrencyInput` na superfície pública,
 contagem de exports 66 → 67.

## 8. Validação

- **ESLint:** `npm run lint` (projeto inteiro) — 0 erros;
- **Vitest (suíte design-system):** todos os arquivos passando, incluindo
 os 15 novos testes de `CurrencyInput.test.jsx` e os 79 de
 `Field.test.jsx` (snapshot regenerado);
- **Vitest (monorepo completo):** mesma baseline conhecida (2 falhas
 históricas + 4 artefato do sandbox), zero regressão;
- **Build:** sucesso;
- **Playwright (suíte de navegador do DS):** mesma pendência real já
 registrada no Design Doc do `DatePicker` — este sandbox perdeu saída de
 rede para `fonts.googleapis.com` nesta sessão, o que quebra
 `page.addStyleTag` em TODA a suíte (nenhuma família tocada por este
 trabalho tem spec de navegador própria, então não há teste específico de
 `CurrencyInput` a rodar mesmo com rede íntegra — mesmo status de
 pendência que `Empty`/`Skeleton`/`Alert`/`DatePicker`).

## 9. Pendências

- Migração dos 26 call sites reais (13 arquivos, mais o import morto de
 `HistoricoPage.jsx`) — adiada para a fase consolidada já combinada;
- Confirmar a suíte Playwright do Design System em ambiente com rede
 íntegra (pendência compartilhada com `DatePicker`, não específica desta
 peça).
