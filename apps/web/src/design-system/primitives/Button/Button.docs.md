# Button — Família 1

**DS v1.0.0** · Especificação: Biblioteca Cap. 3 · `FASE1_BOTOES.md`
Decisões: [ADR-DS-001](../../../../../../docs/design-system/adrs/ADR-DS-001-Component-Library-Tokens-v1.md) — D3, D11, D22, D23, D27

> Esta página é a especificação renderizada com o componente real. A matriz de todos os estados vive em `__visual__/Button.matrix.jsx` e é a mesma consumida pelo snapshot e pela suíte de navegador.

## Objetivo

Executar uma ação. Se não executa nada, **não é botão** — é link (`<a>`) ou chip.

## Uso

Uma única ação primária por área de conteúdo, no canto superior direito. Secundárias à esquerda dela. Destrutiva **nunca** adjacente à primária.

Rótulo: verbo no infinitivo, 1–3 palavras, sem reticências, sem caixa alta, sem "clique aqui". "Novo paciente" — não "Adicionar novo paciente ao sistema".

## Anatomia

```
[ padding-x · ícone 16 · gap 8 · rótulo · padding-x ] altura fixa · raio 4
```

O gap de 8 é **normalização autorizada e registrada**: a especificação visual usa 6, que não existe na régua de sete degraus. Mesma razão para o padding-x de 16 no tamanho `default` (a especificação mostra 14).

## Dimensões

| Tamanho | Altura | Padding-x | Tipografia | Uso |
|---|---|---|---|---|
| `compact` | 28 | 12 | 12/600 | toolbar, filtro, ação em linha |
| `default` | 32 | 16 | 13/600 | formulário, ação primária |
| `icon` | 32, quadrado | — | ícone 16 | ação sem rótulo |
| `iconCompact` | 28, quadrado | — | ícone 16 | 2+ botões-ícone lado a lado em espaço denso (ex.: card Kanban) |
| `touch` | 44 | 16 | 14/600 | mobile |

A altura vem de `--ds-size-control*` (camada 1): mudar a altura do botão é mudar a altura de controle do sistema — que é o comportamento sistêmico correto.

**Sem FAB.** Botão flutuante cobre conteúdo e não tem lugar em ERP denso.

## Variantes

| Variante | Fundo | Tinta | Borda | Sombra |
|---|---|---|---|---|
| `primary` | teal-700 | inversa | — | — |
| `secondary` | branco | corpo | controle | control |
| `outline` | transparente | teal-700 | teal-700 | — |
| `ghost` | transparente | teal-700 | — | — |
| `danger` | action-danger | inversa | — | — |
| `success` | teal-800 | inversa | — | — |

`success` existe para confirmação de fluxo concluído e **não** é sinônimo de primary. Na dúvida, use primary.

## Estados (referência: primary)

| Estado | Mudança | Token |
|---|---|---|
| default | — | `--ds-button-primary-bg` |
| hover | escurece · 120ms ease-out | `--ds-button-primary-hover` |
| focus | anel 2px + offset 2px, instantâneo | `--ds-button-ring` |
| pressed | escurece mais · 80ms | `--ds-button-primary-active` |
| disabled | fundo neutro, sem borda, sem sombra, `cursor: not-allowed` | `--ds-button-primary-disabled` / `--ds-button-disabled-text` |
| loading | spinner 12px à esquerda, gerúndio, **largura preservada** | — |

- **Loading nunca encolhe o botão.** A largura é medida enquanto o conteúdo ainda é o original e reservada como `min-width` antes da pintura.
- Disabled perde sombra e borda — não é só opacidade.
- Foco por teclado usa `:focus-visible`; clique de mouse não desenha anel.

## Props

| Prop | Tipo | Default | Descrição |
|---|---|---|---|
| `variant` | `primary \| secondary \| outline \| ghost \| danger \| success` | `secondary` | Papel visual da ação |
| `size` | `compact \| default \| icon \| iconCompact \| touch` | `default` | Altura e tipografia |
| `iconStart` | `ReactNode` | — | Ícone antes do rótulo, decorativo |
| `iconEnd` | `ReactNode` | — | Ícone depois do rótulo, decorativo |
| `loading` | `boolean` | `false` | Bloqueia o clique, troca o conteúdo, preserva a largura |
| `loadingLabel` | `string` | — | Rótulo em gerúndio. **Exigido quando `loading`** (D11) |
| `disabled` | `boolean` | `false` | Atributo nativo |
| `disabledReason` | `string` | — | Motivo, anunciado por `aria-describedby` |
| `fullWidth` | `boolean` | `false` | Só mobile e modal — proibido em desktop |
| `type` | `button \| submit \| reset` | `button` | Tipo nativo |
| `onClick` | `(e) => void` | — | Não dispara quando `disabled` ou `loading` |
| `aria-label` | `string` | — | **Obrigatório** quando `size="icon"` |

`IconButton` é `Button` com `size="icon"` — não é componente separado. É exportado como alias que exige `aria-label`.

## Acessibilidade

- `<button>` nativo com `type` explícito. Nunca `<div onClick>`.
- `size="icon"` sem `aria-label` → aviso em desenvolvimento e falha no axe.
- `loading` → `aria-busy="true"` e `aria-disabled="true"`, **mantendo o foco no elemento** (não usa `disabled`, que o tiraria do fluxo de tabulação).
- `disabledReason` vira texto real associado por `aria-describedby` — leitor de tela não vê tooltip.
- Alvo mínimo 28×28 no desktop, 44×44 no toque.
- Contraste dos pares em uso verificado no Cap. 14; todos acima de 4,5:1. Disabled é a exceção documentada, e nunca é o único sinal — o controle também perde borda e cursor.

## Exemplos reais

```jsx
// 1 · Toolbar de Pacientes
<Button size="compact" variant="secondary" iconStart={<Filtro />}>Filtros</Button>
<Button size="compact" variant="primary">Novo paciente</Button>

// 2 · Modal de alocação
<Button variant="secondary" onClick={fechar}>Cancelar</Button>
<Button variant="primary" loading={salvando} loadingLabel="Alocando" onClick={alocar}>
 Alocar
</Button>

// 3 · Linha de pendência do painel
<Button size="compact" variant="secondary">Gerar aditivo</Button>
```

## Correto / incorreto

**Correto:** uma primária por tela · "Alocar", "Gerar documento" · destrutiva com confirmação · loading com largura estável.

**Incorreto:** duas primárias lado a lado · "Salvar" e "Excluir" adjacentes · botão só com ícone para ação destrutiva · caixa alta no rótulo · `fullWidth` em desktop.

## Personalização (Theme Global)

O botão consome **exclusivamente** tokens da camada 3 (`--ds-button-*`). Consequência prática:

- o administrador repinta o botão pelo Theme Global sem tocar em link, foco, filete da interseção ou gráfico — que continuam na cor da marca;
- trocar `--ds-brand-primary` repinta a cadeia inteira, botão incluído;
- "Restaurar Tema Oficial" remove os overrides e devolve a identidade congelada.

Os três comportamentos são verificados em navegador real (`__browser__/button.spec.ts`).

## Impacto UX

Uma primária por tela elimina a pergunta "qual é a ação certa?". Em fluxos repetidos centenas de vezes por semana, isso vale mais que qualquer refinamento estético.
