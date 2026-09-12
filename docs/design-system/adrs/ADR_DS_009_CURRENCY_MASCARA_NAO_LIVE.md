# ADR-DS-009 — Nem toda máscara do Cap. 4 formata a cada tecla

**Status:** Aceita · 2026-07-29
**Contexto:** Fase Data Entry Avançado (construção) · Design System v1.0.0
**Relacionada:** Fase 2 (arquitetura de máscaras, `masks.js`/`presets.jsx`)

## Contexto

A Fase 2 preparou a arquitetura de máscaras do Cap. 4 (`masks.js`,
`presets.jsx`, `PRESETS_PENDENTES`) com uma suposição implícita, nunca
testada contra um caso real até agora: que TODA máscara é aplicada por
`Input.aoMudar` **a cada tecla** —

```js
const aoMudar = useCallback((evento) => {
 const formatado = aplicarMascara(mask, evento.target.value);
 if (formatado !== evento.target.value) evento.target.value = formatado;
 onChange?.(evento);
}, [mask, onChange]);
```

Essa suposição é correta para as máscaras de agrupamento fixo do Cap. 4 —
CEP (`51020-200`), telefone, CPF, CNPJ: o formato cresce de forma previsível
enquanto a pessoa digita, e reformatar a cada tecla é exatamente o
comportamento esperado (o mesmo padrão de um `<input>` com máscara clássica).

`currency` é a primeira máscara construída, e ela **quebra essa suposição**.
Reformatar um valor monetário a cada tecla — transformar "1" em "0,01",
depois "12" em "0,12", depois "123" em "1,23" — não é o que o produto
precisa nem o que o componente legado (`components/ui/currency-input.jsx`,
já validado nos 26 call sites reais) faz. O legado usa um padrão diferente:
**bruto enquanto edita, formatado ao sair** — o campo aceita dígito/vírgula/
ponto livremente durante a digitação, e só remonta para "1.234,56" no blur.
Forçar `currency` pelo tubo genérico de `Input.aoMudar` reescreveria esse
comportamento já testado em produção só para caber numa suposição
arquitetural que nunca tinha sido validada contra dinheiro de verdade.

## Decisão

`CurrencyInput` **não é** `criarPreset('CurrencyInput', { mask: 'currency' })`
como os demais presets do Cap. 4. É um componente próprio
(`Field/CurrencyInput.jsx`), que:

1. reaproveita `Input` para TODA a casca visual (moldura, borda, halo de
 foco, `align`, `numeric`) — zero token novo, zero superfície própria;
2. gerencia o próprio ciclo bruto-ao-editar/formatado-ao-sair internamente
 (estado `display` + `focado`), o MESMO padrão do legado;
3. registra a máscara `'currency'` em `masks.js` (`format`/`unformat`/
 `isValid`/`align: 'right'`) — para que `aplicarMascara('currency',...)`
 continue funcionando para QUALQUER outro consumidor (ex.: uma exibição
 estática formatada), mas **não é esse canal que o próprio componente usa**
 para o ciclo de digitação — ele chama as funções de conversão
 diretamente, não via `Input.aoMudar`.

`Input` com `mask="currency"` cru (sem passar por `CurrencyInput`) continua
existindo e continua se comportando como antes desta fase — sem
reformatação por tecla, porque a suposição do tubo genérico simplesmente não
se aplica a esta máscara. Isso não é regressão: é a mesma coisa que já
acontecia enquanto `currency` não estava implementada.

## Por que agora, e por que este nome

`Currency` é a primeira das cinco peças da Fase Data Entry Avançado e a
primeira máscara do Cap. 4 a sair de "prevista" para "implementada". O
gatilho concreto foi tentar encaixar o comportamento já validado do legado
no tubo genérico de `Input.aoMudar` e constatar que a suposição
"toda máscara é live" não se sustenta para dinheiro — decisão registrada
aqui em vez de silenciosamente reescrita ou contornada.

## Consequências

- `PRESETS_PENDENTES` perde a entrada `CurrencyInput` — mas por um caminho
 diferente dos outros seis (que continuarão nascendo de
 `criarPreset({ mask })` quando chegar a vez, SE nenhum deles apresentar a
 mesma tensão que `currency` apresentou; `date`/`time` são candidatos a
 também precisarem de tratamento especial, quando chegar a vez — não
 decidido aqui, só sinalizado);
- `masks.js`/`presets.jsx`/`Input.jsx` não mudam de código — a suposição
 "toda máscara é live" continua valendo para quem passa por
 `Input.aoMudar` diretamente; só ficou clara a EXCEÇÃO;
- migração futura dos 26 call sites reais do `CurrencyInput` legado troca só
 o import: o formato do evento sintético (`{ target: { name, value } }`,
 `value` sempre número) é preservado 1:1.

## Alternativas consideradas

1. **Fazer `format()` ser "ciente de foco"** (receber um segundo argumento
 indicando se o campo está focado, e formatar diferente em cada caso).
 Rejeitada — mudaria a assinatura de `Mascara.format(valor)` para TODAS as
 sete máscaras previstas no Cap. 4 por causa de uma exceção só; a
 complexidade deveria ficar isolada em `currency`, não vazar para a
 interface genérica que `cpf`/`cnpj`/`phone`/`cep` continuam usando sem
 problema.
2. **Reformatar a cada tecla mesmo assim**, aceitando o atropelo de cursor
 como um custo. Rejeitada — é uma regressão de UX mensurável contra um
 componente já em produção e validado; nenhum call site real pede esse
 comportamento, e a Fase Data Entry Avançado existe para CONSTRUIR sobre o
 que já funciona, não para piorar.
