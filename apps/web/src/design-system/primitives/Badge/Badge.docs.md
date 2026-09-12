# Badges — Família 3

**DS v1.0.0** · Especificação: Biblioteca Cap. 7 · `API_REFERENCE.md` §3
Decisões: [ADR-DS-002](../../../../../../docs/design-system/adrs/ADR-DS-002-Theme-Global-Como-Editor-de-Tokens.md) — D22, D23, D32

## Regra dura

**Badge sempre tem texto.** Cor é reforço, nunca informação. Um badge por linha — risco e prioridade aparecem como `StatusDot` ou coluna própria, jamais como segundo badge.

## Quatro formas, quatro significados — nunca trocados

| Componente | Forma | Uso |
|---|---|---|
| `Badge` | retangular, mono caixa alta, raio 2, altura 20 | estado de entidade |
| `Chip` | raio 4, sans 12, altura 24, removível | filtro aplicado |
| `Counter` | pílula, mono tabular | contagem em navegação |
| `StatusDot` | círculo de 6px **+ rótulo** | presença, status de sistema |

Trocar a forma troca o significado. Um badge clicável não existe — o que é clicável é `Chip` (removível) ou `Button`.

## Tons

Os cinco papéis semânticos da Fundação, com o par fundo/tinta **sempre fixo**:

| Tom | Fundo | Tinta | Significado |
|---|---|---|---|
| `positive` | `#CCFBF1` | `#115E59` | vigente, ativo, pago, aprovado, coberto |
| `attention` | `#FEF3C7` | `#92400E` | exige ação humana em prazo — não é erro |
| `critical` | `#FFE4E6` | `#9F1239` | perda, vencido, suspenso, falha |
| `info` | `#E0EAF5` | `#1E40AF` | em processamento, automático |
| `neutral` | `#EEF2F6` | `#5A6B7D` | rascunho, arquivado, sem juízo |

Todos verificados em ≥ 4,5:1 por teste automatizado, e o par pintado é conferido em navegador real.

## Vocabulário fechado

`badgeVocabulary.js` é o que impede deriva: sem ele, "A VENCER" seria âmbar em Contratos e vermelho em Pagamentos.

| Domínio | Estados |
|---|---|
| Paciente | ATIVO · ADMISSÃO · SUSPENSO · ALTA |
| Pagamento | PAGO · A VENCER · VENCIDO · EM PROCESSAMENTO |
| Contrato | VIGENTE · A VENCER · ENCERRADO · RASCUNHO |
| Documento | ASSINADO · AGUARDANDO · RASCUNHO · PUBLICADO |
| Escala | COBERTO · EM ABERTO · FALTA · TROCA |
| Prioridade/risco | `StatusDot` + rótulo: Alto · Médio · Baixo |

> **Pendência 3 do handoff:** os termos são os propostos pelo design e ainda não foram confirmados contra o que o negócio usa ("suspenso" vs "inativo"). O mapa está travado por contrato para que a confirmação seja a alteração de uma linha.

**Forma recomendada de uso** — deixa o tom com o vocabulário, não com o chamador:

```jsx
<StatusBadge domain="paciente" status="SUSPENSO" />
```

Estado fora do vocabulário renderiza como `neutral` e avisa em desenvolvimento — nunca derruba a tela: um estado novo no banco não pode quebrar a lista.

## Props

```
Badge tone?: Tone = 'neutral' children: string (obrigatório)
StatusBadge domain: BadgeDomain status: string
Chip onRemove?: () => void removeLabel?: string children
Counter value: number tone?: 'neutral' | 'attention' = 'neutral'
StatusDot tone?: Tone = 'neutral' label: string (obrigatório)
```

## Acessibilidade

- badge e chip são `<span>` — sem papel interativo;
- o botão de remover do chip é `<button>` real, com rótulo acessível derivado do texto ("Remover Bairro: Boa Viagem") e alcançável por teclado;
- o ponto do `StatusDot` é `aria-hidden`; **o rótulo é obrigatório e sempre renderizado** — cor nunca é canal único (Cap. 14);
- contraste ≥ 4,5:1 nos cinco tons, verificado por teste.

## Correto / incorreto

**Correto:** vocabulário fechado por domínio · caixa alta curta · o mesmo estado com a mesma cor em todos os módulos · contador âmbar só quando exige ação.

**Incorreto:** badge clicável (isso é chip ou botão) · dois badges na mesma célula · badge só colorido sem texto · frase inteira dentro do badge · verde para "pago" e teal para "ativo" no mesmo produto.

## Personalização (Theme Global)

Os badges consomem a camada 3 (`--ds-badge-*`, `--ds-chip-*`, `--ds-counter-*`, `--ds-dot-*`), que por padrão espelha os papéis semânticos. Isso dá dois níveis de controle: trocar `--ds-semantic-critical-bg` repinta badge, campo em erro e alerta juntos; trocar `--ds-badge-critical-bg` repinta só o badge.

Ambos verificados em navegador real (`__browser__/badge.spec.ts`).

## Impacto UX

Com vocabulário fechado, a coluna Situação passa a ser escaneada por forma e posição — o usuário para de ler badge e começa a ver padrão.
