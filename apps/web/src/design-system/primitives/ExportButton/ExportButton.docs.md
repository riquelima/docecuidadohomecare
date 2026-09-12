# ExportButton — Família ExportButton

**DS v1.0.0** · Especificação: "PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (EXPORT ACTIONS)" (2026-08-01, a pedido do usuário)

> Esta página é a especificação renderizada com o componente real. A matriz de todos os estados vive em `__visual__/ExportButton.matrix.jsx` e é a mesma consumida pelos testes.

## Objetivo

Dar a cada ação de exportação uma identidade visual reconhecível pelo **formato** — o usuário deve reconhecer Excel/PDF/Word/CSV/Imprimir pelo ícone antes mesmo de ler o texto. Substitui o padrão anterior, em que cada tela montava seu próprio botão "Exportar" com ícone genérico (`Download`) e nenhuma distinção visual entre formatos.

## Uso

Sempre que uma tela oferece exportação de dados/documento em mais de um formato, ou mesmo em um único formato quando ele precisa ser reconhecível (ex.: uma tela que só exporta Excel ainda ganha o ícone verde de planilha, não um `Download` genérico). Nenhuma tela deve montar esse botão manualmente com `Button`/`SecondaryActionButton` + ícone avulso — sempre `<ExportButton type="..." />`.

`ExportButton` é só a casca visual. Continua sendo responsabilidade de quem chama fornecer `onClick` com a lógica real de geração do arquivo (a lib de Excel/PDF/Word/CSV/print já usada na tela não muda).

## Anatomia

```
[ padding-x 16 · ícone 20 (colorido por formato) · gap 8 · rótulo 13/600 · padding-x 16 ]
altura 32 · raio 4 (herdados de Button variant="secondary" size="default")
```

**Por que não 40px/8px de raio, como o rascunho da especificação pedia:** a régua de tamanho de controle do sistema só tem 28/32/44px, e a régua de raio só tem 2/4/6/20/9999px — nenhuma bate exatamente com 40/8. Em vez de criar dois tokens novos só para esta família (o que faria o ExportButton medir diferente de todo outro botão secundário do produto), o componente reaplica `Button variant="secondary" size="default"` sem alteração de chrome — mesma decisão já tomada para a ActionBar institucional ("PADRONIZAÇÃO GLOBAL DA ACTION BAR", `components/ui/action-bar.jsx`: *"sem inventar cor/altura/raio novos"*). Padding-x (16), gap (8) e tipografia (13/600, ~14/600 pedido) já batem com a especificação sem qualquer ajuste. Detalhe completo em `ExportButton.classes.js`.

## Tipos (`type`)

| `type` | Rótulo padrão | Ícone (lucide-react) | Cor do ícone | Token reaproveitado |
|---|---|---|---|---|
| `excel` | Excel | `FileSpreadsheet` | verde | `text-ds-badge-positive-fg` |
| `pdf` | PDF | `FileType2` | vermelho | `text-ds-badge-critical-fg` |
| `word` | Word | `FileText` | azul | `text-ds-badge-info-fg` |
| `csv` | CSV | `Sheet` | neutro | `text-ds-badge-neutral-fg` |
| `print` | Imprimir | `Printer` | neutro | `text-ds-badge-neutral-fg` |

Nenhuma cor nova: as 4 cores reaproveitam exatamente os pares fundo/tinta de `tone` já usados por Badge/Chip/Counter/StatusDot (`BADGE_TONS`), só a tinta (`-fg`), sem pintar o fundo do botão inteiro — o botão continua com o chrome neutro de `variant="secondary"`, só o ícone carrega a cor do formato. Não são logos oficiais da Microsoft/Adobe (risco de marca registrada) — são ícones vetoriais de alta fidelidade da biblioteca já usada no projeto.

Ícones não usam SVG bitmap nem emoji — todos vetoriais via `lucide-react`, já instalado no projeto.

## Estados

| Estado | Comportamento |
|---|---|
| default | herdado de `Button` `variant="secondary"` |
| hover | herdado — escurece o fundo, 120ms |
| focus | herdado — anel de 2px, só teclado (`:focus-visible`) |
| active/pressed | herdado — escurece mais, 80ms |
| disabled | herdado — perde sombra/borda, `cursor: not-allowed` |
| loading | ícone colorido some, `Button` mostra spinner de 12px; rótulo vira `loadingLabel` (default: "Gerando {formato}…"); largura não encolhe |

Todos os 6 estados pedidos pela especificação (Default/Hover/Focus/Active/Disabled/Loading) vêm de graça do `Button` — nenhum estado foi reimplementado.

## Responsividade

Desktop/tablet: botão completo (`[ Ícone Excel ]`). Abaixo do breakpoint `sm` (mobile): o rótulo de texto some (`hidden sm:inline`), sobra só o ícone colorido — `title`/`aria-label` continuam presentes em qualquer tamanho de tela, então o tooltip nativo do navegador funciona igual.

## Ordem padrão

`EXPORT_TYPES = ['excel', 'pdf', 'word', 'csv', 'print']` — exportado pelo componente para quem quiser validar a ordem numa tela ou teste. `ExportButtonGroup` NÃO reordena os filhos automaticamente (reordenar em runtime esconderia um erro de ordem em vez de sinalizá-lo) — a disciplina de ordem é responsabilidade de quem monta a tela, e cada tela migrada tem um teste de conteúdo conferindo a sequência real do JSX.

## Props

| Prop | Tipo | Default | Descrição |
|---|---|---|---|
| `type` | `excel \| pdf \| word \| csv \| print` | — (obrigatório) | Formato — decide ícone, cor e rótulo padrão |
| `label` | `string` | rótulo padrão do `type` | Sobrescreve o texto (ex.: "Exportar planilha" em vez de "Excel") |
| `shortcut` | `string` | — | Atalho de teclado, se existir na tela — aparece em `title`/`aria-label` como "Excel (Ctrl+E)" |
| `loading` | `boolean` | `false` | Mesmo contrato do `Button` — bloqueia clique, troca ícone por spinner |
| `loadingLabel` | `string` | `"Gerando {formato}…"` | Sobrescreve o rótulo em gerúndio |
| `disabled` | `boolean` | `false` | Atributo nativo |
| `onClick` | `(e) => void \| Promise<void>` | — | Handler real de exportação — dono da lógica continua sendo a tela |
| `className` | `string` | — | Extensão pontual, mesclada por `cx` (nunca sobrescreve silenciosamente o chrome) |
| `aria-label` / `title` | `string` | rótulo (+ atalho, se houver) | Sobrescrevíveis explicitamente |
| `variant` | igual ao `Button` | `secondary` | Só troque para caber numa toolbar densa **já existente** (ver nota abaixo) |
| `size` | `compact \| default \| touch` | `default` | Idem |

**`variant`/`size` — quando (não) trocar:** o padrão (`secondary`/`default`) é o que a especificação pede e o que toda tela **nova** deve usar. As duas props existem só para acomodar toolbars densas já homologadas com o usuário ANTES desta padronização — ex.: `DocumentCenterToolbar` (8 botões `variant="ghost" size="compact"` numa única linha; trocar só os 3 de exportação para o padrão quebraria a altura uniforme da fileira). Fora desse tipo de caso, não troque — é assim que a "mesma largura visual quando agrupados" da especificação se mantém.

`ExportButtonGroup({ children, className })` — só aplica o espaçamento padrão (`gap-ds-2`, `flex-wrap`) entre botões agrupados.

## Acessibilidade

- `aria-label` e `title` presentes sempre (default = rótulo do formato, ou rótulo + atalho) — funciona como tooltip nativo mesmo sem rótulo de texto visível (modo mobile).
- Ícone marcado `aria-hidden` (herdado do `Button`, que já envolve `iconStart` em `<span aria-hidden="true">`) — o nome acessível vem do `aria-label`/rótulo, nunca do ícone.
- `loading` usa `aria-busy`/`aria-disabled` mantendo o foco no elemento (mesmo contrato do `Button` — não usa o atributo `disabled` nativo enquanto carrega, para não tirar o botão do fluxo de tabulação).
- Atalho de teclado (`shortcut`), quando informado pela tela, aparece no texto do `title`/`aria-label` — o componente não registra o atalho globalmente (cada tela é dona do seu próprio `keydown`, se tiver um).

## Exemplos reais

```jsx
// 1 · Dashboard — 3 formatos lado a lado (RelatorioPreview/DashboardPage)
<ExportButtonGroup>
 <ExportButton type="excel" onClick={handleExcel} />
 <ExportButton type="pdf" onClick={handlePDF} loading={gerandoPdf} />
 <ExportButton type="print" onClick={handlePrint} />
</ExportButtonGroup>

// 2 · Central de Documentos — trio Imprimir/PDF/Word, "Imprimir" continua
// semanticamente distinto de "Baixar PDF" (regra de negócio existente:
// nunca usar Ctrl+P para exportar PDF)
<ExportButtonGroup>
 <ExportButton type="print" label="Imprimir" onClick={handleImprimir} loading={imprimindo} />
 <ExportButton type="pdf" label="Baixar PDF" onClick={handleBaixarPdf} />
 <ExportButton type="word" label="Baixar Word" onClick={handleBaixarWord} />
</ExportButtonGroup>

// 3 · Tela com um único formato (ex.: EscalaPage — hoje só Excel)
<ExportButton type="excel" onClick={handleExport} />
```

## Correto / incorreto

**Correto:** `<ExportButton type="excel" />` · ordem Excel→PDF→Word→CSV→Imprimir · `loading` durante a geração real do arquivo · ícone colorido, sem fundo colorido.

**Incorreto:** montar `<Button iconStart={<Download />}>Exportar</Button>` manualmente numa tela nova · inventar uma 6ª cor fora do vocabulário de `tone` · usar emoji (🟩🟥🟦) ou logo bitmap da Microsoft/Adobe · reordenar os botões fora da sequência oficial.

## Personalização (Theme Global)

O componente não define nenhuma cor própria — herda 100% do `Button` (`--ds-button-*`) para o chrome e do vocabulário `tone` (`--ds-badge-*-fg`) para a cor do ícone. Repintar o Theme Global repinta o ExportButton automaticamente, sem tocar neste arquivo.

## Impacto UX

Reconhecimento de formato por cor/ícone é mais rápido que leitura de texto — em telas com 3+ opções de exportação lado a lado (Relatórios, Central de Documentos), o usuário deixa de precisar ler cada rótulo para saber qual botão gera o quê.
