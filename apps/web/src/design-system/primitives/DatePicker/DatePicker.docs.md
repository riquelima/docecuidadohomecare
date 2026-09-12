# DatePicker — Família 10

**DS v1.0.0** · Especificação: `API_REFERENCE.md` §10 · Fase Data Entry Avançado (construção)
Decisão: [Design Doc](../../../../../../docs/design-system/anexos/DESIGN_DOC_DATEPICKER.md)
Camada: [ADR-DS-008](../../../../../../docs/design-system/adrs/ADR_DS_008_DATEPICKER_OVERLAY.md) —
segunda família pública sobre a infraestrutura de Overlay, depois de Dialog.

## Objetivo

Escolher uma data sem depender do calendário nativo do navegador — cuja
rolagem de ano é pouco funcional para data antiga (ex.: data de nascimento).
Substitui `<input type="date">` legado 1:1 no domínio: entra e sai
`'YYYY-MM-DD'`.

## Uso

```jsx
<DatePicker value={form.data_nascimento} onChange={(iso) => setForm(f => ({...f, data_nascimento: iso }))} />

<DatePicker value={form.vigencia_inicio} onChange={setInicio} disabled />
```

## `onChange(value)`, não `onChange(evento)`

Decisão deliberada, não migração mecânica: `DatePicker` não envolve um
`<input>` nativo — é um botão que abre um painel, exatamente como o `Select`.
O `Select` já estabeleceu que controles NÃO-nativos da biblioteca expõem
`onChange(valor: string)`, não `onChange(evento)` — a mesma régua aplicada
aqui mantém as duas famílias consistentes entre si. Quem migra um callsite do
legado troca `e => setX(e.target.value)` por `iso => setX(iso)`.

## Um datepicker é um campo

O gatilho reaproveita a casca da família Campos (`INVOLUCRO_BASE`,
`classesDoCampo`, `HOVER_EDITAVEL`) — a MESMA moldura, borda e halo de foco
de um `Input`, exatamente a mesma decisão que o `Select` tomou ("um select é
um campo"). Isso significa: repintar a borda de foco de um campo pelo Theme
Global repinta o `DatePicker` junto, para sempre, sem precisar lembrar de um
terceiro lugar.

## Navegação de mês/ano é o Select da própria biblioteca

O cabeçalho do calendário usa o `Select` (família 5) para escolher mês e
ano — nenhuma segunda implementação de combo, nenhum `<select>` nativo sem
estilo. As setas de mês anterior/próximo são um botão circular pequeno
(medida própria — ver Design Doc), não o `IconButton` do Button (cujo alvo
de toque é maior do que a densidade deste cabeçalho pede).

## Regras duras

- **valor de domínio é sempre `'YYYY-MM-DD'` ou `''`** — a mesma
 representação usada em toda a base (PocketBase, `pricingEngine`,
 `escalaShared`), com conversão em meio-dia fixo (`T12:00:00`) para nunca
 sofrer off-by-one por fuso horário — mesma convenção do `DatePicker`
 legado que esta família substitui;
- **um calendário só, uma data só** — sem intervalo (`range`), sem múltiplas
 datas: nenhum dos 31 usos reais mede essa necessidade;
- **ícone fixo** — não é slot do consumidor: nenhum dos usos reais troca o
 ícone do calendário;
- **sem sombra na grade de dias** — só o painel flutuante tem elevação
 (Fundação 2.7).

## Teclado (padrão APG "Date Picker Dialog")

- `←`/`→` — dia anterior/seguinte;
- `↑`/`↓` — semana anterior/seguinte;
- `Home`/`End` — primeiro/último dia da semana visível;
- `PageUp`/`PageDown` — mês anterior/seguinte (`Shift` + a mesma tecla — ano
 anterior/seguinte);
- `Enter`/`Espaço` — escolhe o dia focado;
- `Esc` — fecha sem escolher.

Roving tabindex: só o dia focado é alcançável por `Tab`; as setas movem o
foco sem sair da grade — mesmo padrão que o `Select` já usa na lista.

## Acessibilidade

- painel com `role="dialog"` e `aria-label="Escolher data"`;
- cada dia é um `<button>` com `aria-label` da data por extenso
 (`toLocaleDateString('pt-BR', { weekday: 'long',... })`), `aria-current="date"`
 no dia de hoje e `aria-pressed` no dia selecionado;
- grade com `role="group"` e `aria-label` do mês/ano visível;
- verificado com jest-axe na matriz.

## Personalização (Theme Global)

Camada 3: painel (`--ds-datepicker-panel-*`) segue a MESMA convenção de
superfície do painel do `Select`. A grade de dias tem cor própria
(`--ds-datepicker-day-*`), toda reaproveitando tokens de camada 1/2 já
existentes — nenhum tom novo no produto. Dois literais de geometria
(`--ds-datepicker-cell-size`, `--ds-datepicker-nav-button-size`), medidos do
`DatePicker` legado já em produção.

## Impacto UX

O calendário nunca abre "preso" numa navegação anterior — reabre sempre no
mês da data selecionada, ou no mês atual quando ainda não há data. A grade
tem sempre 6 semanas (42 dias), para o painel nunca "pular" de altura ao
trocar de mês — mesma correção que o legado já tinha, preservada aqui.
