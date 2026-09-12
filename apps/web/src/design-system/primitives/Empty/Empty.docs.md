# Empty — Família 7

**DS v1.0.0** · Especificação: `API_REFERENCE.md` §7 · Fase Feedback (construção)
Decisão: [Design Doc](../../../../../../docs/design-system/anexos/DESIGN_DOC_EMPTY.md)

## Objetivo

Indicar "nada aqui ainda" dentro de um espaço que já tem dono — uma célula de
tabela, um painel, um widget, um card. É o irmão **embutível** do `EmptyCard`
(família 4, Cards §7m): mesma linguagem de título e texto, sem a superfície do
Card.

## Por que não é o `EmptyCard`

`EmptyCard` já resolve a primeira tela de todo cliente novo — Card completo,
borda, `action` obrigatória. O levantamento da Fase Feedback (2026-07-29)
mediu os 9 usos reais do `Empty` legado no produto e achou um padrão
diferente: nenhum tinha botão de próximo passo — são indicadores secundários
(um painel sem seleção, uma busca sem resultado, uma célula de tabela vazia),
não a primeira tela. Por isso `Empty`:

- **não tem borda, raio nem fundo** — quem hospeda já tem essas três coisas;
- **`action` é opcional** — ao contrário do `EmptyCard`, funciona plenamente
 sem ela.

## Uso

```jsx
<Empty
 icon={<Inbox />}
 title="Nenhum recebimento encontrado"
 description="Recebimentos são gerados pelo fechamento da Competência."
/>
```

Com ação, quando existe um próximo passo real:

```jsx
<Empty
 icon={<FolderOpen />}
 title="Nenhum documento gerado ainda"
 description='Use "Novo Documento" para criar o primeiro.'
 action={<Button variant="primary" size="compact">Novo documento</Button>}
/>
```

Tom crítico, para o mesmo componente cobrir também o estado de erro (o chip
do ícone troca de neutro para vermelho — a mensagem continua sendo lida pelo
texto, não pela cor):

```jsx
<Empty icon={<FileSearch />} title="Não foi possível carregar" tone="critical" />
```

## Regras duras

- **título nomeia o que aconteceu, nunca a ausência** — mesma régua do
 `EmptyCard`: "Sem dados" e variações disparam aviso em desenvolvimento;
- **sem ícone, sem chip** — o chip só existe para hospedar um ícone;
- **dois tons só** — `neutral` (default) e `critical`, sem recombinação.

## Acessibilidade

- `Empty` é um `<div>` genérico — a semântica de alerta (`role="alert"`), se
 o caso pedir, é responsabilidade de quem compõe, não do componente (nem
 todo tom `critical` é um alerta ativo; às vezes é só "não achamos nada");
- verificado com jest-axe sozinho e na matriz completa.

## Personalização (Theme Global)

Camada 3: `--ds-empty-icon-*` (tamanho, raio, e os dois tons). Reaproveita
`--ds-empty-title`/`--ds-empty-text` já existentes (família Cards) — trocar a
cor do título do `EmptyCard` também troca a do `Empty`, e vice-versa: é a
mesma mensagem visual, só sem a superfície. Não bridgeado ao editor de
propósito (mesmo raciocínio do `interactive` do Card, Wave 8b): geometria e
tom fixos, não identidade de marca.

## Impacto UX

Um estado vazio sem ação nem sempre é um beco — às vezes é só "ainda não,
volte depois" ou "ajuste o filtro". Separar `Empty` do `EmptyCard` deixa essa
diferença explícita no código, não só na cabeça de quem escreveu a tela.
