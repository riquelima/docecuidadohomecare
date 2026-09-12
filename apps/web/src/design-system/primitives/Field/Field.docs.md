# Campos — Família 2

**DS v1.0.0** · Especificação: Biblioteca Cap. 4 · `API_REFERENCE.md` §2
Decisões: [ADR-DS-001](../../../../../../docs/design-system/adrs/ADR-DS-001-Component-Library-Tokens-v1.md) · [ADR-DS-002](../../../../../../docs/design-system/adrs/ADR-DS-002-Theme-Global-Como-Editor-de-Tokens.md) — D11, D22, D23, D31

## Objetivo

Capturar dado com o menor esforço e a menor chance de erro possível.

## Anatomia

```
Rótulo do campo 12/500, caixa natural, sans
[ prefixo · valor · sufixo ] altura 32, padding-x 12, raio 4
texto de ajuda ou mensagem 12px
```

**Rótulo sempre visível.** Placeholder nunca é rótulo — placeholder é exemplo real: "Ex.: Maria Aparecida Souza", não "Digite o nome".

**Caixa natural, não caixa alta.** O rótulo era o micro-label do Cap. 14 — 10px, mono, caixa alta, 0,12em de tracking. A forma serve rótulo de uma palavra; o ERP tem rótulos de quatro, e "RESPONSÁVEL FINANCEIRO E-MAIL" nessa forma vira um bloco que se lê letra a letra.

O motivo decisivo, porém, não é legibilidade: caixa alta **apaga a informação que a capitalização carrega**. Enquanto o rótulo era renderizado em caixa alta, um erro de humanização era invisível — `dataEmissao` e `Data Emissao` produziam o mesmo pixel. Foi assim que `DATAEMISSAO` chegou à tela e sobreviveu. A caixa natural é o que expõe essa classe inteira de defeito em vez de escondê-la.

O tamanho subiu junto, de 10 para 12, porque a exceção de 10px do Cap. 14 é concedida à **forma** (caixa alta + mono + tracking largo) que compensa o tamanho. Sem a forma, não há exceção a invocar e o piso de 12px volta a valer. Peso (500), tinta (`--ds-field-label`) e espaçamento vertical não mudaram.

O micro-label continua existindo — em `Badge` e `Counter`, onde o texto **é** o dado e não o nome de um controle.

A borda, o fundo e o halo de foco vivem no **invólucro**, não no `<input>`. É o que permite prefixo ("R$"), sufixo e spinner dentro da mesma moldura sem padding arbitrário. O foco continua sendo do input real; o invólucro reage com `focus-within`.

## Uso em Modal/Dialog/Drawer/Wizard/Stepper

`Field` é o wrapper único de rótulo de formulário no ERP — inclusive dentro de
`BaseModal`, `Dialog`, `Drawer`, `Wizard` ou `Stepper`. Não existe uma segunda
convenção para telas em modal: **`ModalField`** (`components/BaseModal.jsx`,
fora do Design System) é um wrapper legado de **escopo fechado**, mantido
apenas nos poucos arquivos do cluster comercial (Lead/Proposta/Contrato/
Aditivo) que já o usavam antes desta decisão — nenhum formulário novo deve
importá-lo. Ver [ADR-DS-011](../../../../../../docs/design-system/adrs/ADR_DS_011_FIELD_MODALFIELD_CONVENCAO.md)
para o levantamento de uso que fundamenta esta convenção.

## Componentes

| Componente | Papel |
|---|---|
| `Field` | Invólucro: rótulo + controle + ajuda/mensagem. Gera ids e distribui estado por contexto |
| `Input` | Controle base de todos os tipos |
| `Textarea` | Texto longo, 3 linhas mínimo, redimensionável só na vertical |
| `PasswordInput` `SearchInput` `NumberInput` `EmailInput` `UrlInput` `TelInput` | Presets tipados de `Input` |

## Variantes

| Variante | Fundo | Borda | Origem |
|---|---|---|---|
| `default` | branco | controle | **Cap. 4 — congelada** |
| `filled` | neutral-50 | — | Valor Institucional Default (D31) |
| `outline` | transparente | controle | Valor Institucional Default (D31) |
| `ghost` | transparente | — | Valor Institucional Default (D31) |

## Estados

| Estado | Borda | Fundo | Extra | Origem |
|---|---|---|---|---|
| vazio | controle | branco | placeholder desabilitado | Cap. 4 |
| foco | teal-700 | — | halo 3px teal-100, instantâneo | Cap. 4 |
| erro | action-danger | — | mensagem em critical-fg, `role="alert"` | Cap. 4 |
| readonly | hairline | neutral-50 | texto legível, focável e copiável | Cap. 4 |
| disabled | hairline | neutral-100 | tinta apagada + `disabledReason` obrigatório | Cap. 4 |
| loading | controle | — | spinner 12px à esquerda, campo bloqueado | Cap. 4 |
| success | positive-fg | — | mensagem no mesmo tom do badge ATIVO | D31 |
| warning | signal-attention | — | mensagem em attention-fg | D31 |
| hover | neutral-400 | — | só onde o campo é editável | D31 |

**Erro vence aviso e sucesso** — um campo não está simultaneamente certo e errado.

`hover` não é prop: é comportamento de CSS, e não se aplica a campo desabilitado ou somente leitura — reagir ao ponteiro sugeriria que aceita edição.

## Props principais

### `Field`

`label` (obrigatório) · `htmlFor` · `hint` · `error` · `warning` · `success` · `optional` · `required` · `disabled` · `readOnly` · `loading`

Marca-se o **opcional** quando a maioria é obrigatória, e vice-versa. Nunca asterisco em tudo.

### `Input`

`variant` · `state` · `type` · `mask` · `align` · `numeric` · `prefix` · `suffix` · `placeholder` · `disabled` · `disabledReason` · `readOnly` · `loading` · `loadingLabel` · `invalid` · `validate` · `onValidationChange`

## Validação

Formato valida no **blur**. Negócio valida no **submit**. **Nunca a cada tecla.** Campo corrigido limpa o erro imediatamente.

A mensagem diz o que fazer: "CPF inválido — confira os dígitos", nunca "Campo inválido".

```jsx
<Field label="CPF do responsável" error={erro}>
 <Input mask="cpf" validate={validarCpf} onValidationChange={setErro} />
</Field>
```

## Máscaras — arquitetura pronta, uma implementada

`masks.js` traz o registro e as sete máscaras previstas no Cap. 4 (`cpf`,
`cnpj`, `phone`, `cep`, `date`, `time`, `currency`). **`currency` foi
implementada na Fase Data Entry Avançado** (ver `CurrencyInput` abaixo) — as
outras seis continuam pendentes (`PRESETS_PENDENTES`).

Enquanto uma máscara não é registrada, o campo funciona como texto e avisa em desenvolvimento. As seis restantes nascem de uma linha cada, quando chegar a vez:

```js
registrarMascara('cep', { format, unformat, isValid });
export const CepInput = criarPreset('CepInput', { mask: 'cep', inputMode: 'numeric' });
```

`currency` e `number` já alinham à direita mesmo sem máscara registrada
(atalho hardcoded em `alinhamentoDe()`, Fase 2).

### `CurrencyInput` — a primeira máscara implementada (ADR-DS-009)

```jsx
<CurrencyInput name="valor_plantao" value={form.valor_plantao} onChange={handleChange} />
```

**Não** é `criarPreset('CurrencyInput', { mask: 'currency' })` como os
demais presets seriam. O tubo genérico de `Input.aoMudar` reformata a cada
tecla — correto para CEP/telefone/CPF/CNPJ, errado para dinheiro (atropela
o cursor). `CurrencyInput` é um componente próprio que reaproveita 100% da
casca do `Input` mas gerencia o próprio ciclo bruto-ao-editar/
formatado-ao-sair — o mesmo padrão do componente legado que substitui. Ver
[ADR-DS-009](../../../../../../docs/design-system/adrs/ADR_DS_009_CURRENCY_MASCARA_NAO_LIVE.md).

**Valor de domínio é número, nunca a string formatada.** `onChange`
entrega `{ target: { name, value } }` com `value` sempre número (ou `''`)
— o mesmo formato do legado, para que migrar um call site troque só o
import. Zero tokens novos: toda a superfície visual já existe em
`Field.classes.js`.

## Acessibilidade

- `<label for>` real, sempre no DOM;
- `aria-invalid` no erro, `aria-required` quando obrigatório, `aria-busy` no loading, `aria-disabled` no desabilitado;
- `aria-describedby` aponta para ajuda **e** mensagem;
- mensagem de erro em `role="alert"`;
- readonly usa `readOnly`, não `disabled` — o valor permanece focável e copiável;
- `disabledReason` vira texto real em `sr-only`: leitor de tela não vê tooltip;
- `loadingLabel` é anunciado em `aria-live="polite"`.

Verificado com jest-axe em todas as variantes e todos os estados.

## Exemplos reais

```jsx
// 1 · Cadastro de paciente
<Field label="Nome do paciente" required>
 <Input placeholder="Ex.: Maria Aparecida Souza" />
</Field>

// 2 · Contrato — valor sugerido pela tabela
<Field label="Valor mensal" hint="Sugerido pela tabela: R$ 8.400">
 <Input prefix="R$" numeric align="right" defaultValue="8.400,00" />
</Field>

// 3 · Alocação — campo que depende de outro
<Field label="Cuidadora">
 <Input disabled disabledReason="Selecione o plantão primeiro" />
</Field>
```

## Correto / incorreto

**Correto:** rótulo sempre visível · exemplo real no placeholder · erro que ensina a corrigir · desabilitado que explica a razão · moeda à direita em mono tabular.

**Incorreto:** placeholder como rótulo · "Campo inválido" · asterisco em todos os campos · validar a cada tecla · campo de moeda sem alinhamento à direita.

## Personalização (Theme Global)

Os campos consomem **exclusivamente** a camada 3 (`--ds-field-*`). O administrador repinta campo sem tocar em botão, link ou gráfico. Trocar `--ds-brand-primary` repinta o foco. "Restaurar Tema Oficial" devolve a identidade congelada.

Os três comportamentos são verificados em navegador real (`__browser__/field.spec.ts`).

## Impacto UX

Em cadastro de paciente com mais de 20 campos, rótulo persistente e erro específico cortam retrabalho de digitação — a maior fonte de irritação relatada em ERPs.
