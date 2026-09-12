# Portões de validação

Um portão só vale se for executado. Por isso existem três pontos de execução do
mesmo código — `tools/portao/validar.mjs` — e nenhum caminho alternativo que
pule algum deles.

## Os dois níveis

| nível | comando | o que roda | quando |
|---|---|---|---|
| rápido | `npm run verificar` | segredo na árvore, segredo dentro de arquivo compactado | `pre-commit` |
| completo | `npm run validar` | o rápido + lint e build de `apps/web`/`apps/site` e de `apps/design-docs` | `pre-push` e CI |

O nível rápido não é um recorte arbitrário do completo: ele contém exatamente o
que detecta **dano irreversível por publicação**. Um lint quebrado se conserta no
commit seguinte; uma credencial publicada, não. O alvo de tempo dele é de poucos
segundos — se passar de ~10s, corte escopo, porque hook lento é hook contornado
com `--no-verify`.

## Instalação dos hooks

```bash
npm run hooks:instalar
```

Define `core.hooksPath` para `.githooks/`. Os hooks são versionados; não há
dependência nova — nem husky, nem lefthook.

## Contrato de saída

Código 0 quando todos os portões passam; diferente de 0 quando algum falha.
Nenhum passo é envolvido em `|| true`, nenhum erro vira aviso e a saída de um
portão que falhou é impressa inteira.

Nenhum portão é aprovado por mensagem na saída — todos são aprovados por código
de saída. Ferramenta que imprime "ok" e sai com 1 reprova; o contrário também.
Antes de qualquer leitura da saída, os códigos ANSI são removidos: há ferramenta
que colore mesmo com `FORCE_COLOR=0`, e um escape no meio do texto faz qualquer
conferência falhar em silêncio.

## O que o portão de segredo procura

`tools/seguranca/varredorDeSegredos.mjs` procura **forma** de credencial, não uma
lista de valores conhecidos:

- chamada posicional de `authWithPassword`;
- atribuição direta a um nome sensível;
- padrão de falha-aberta.

Ele reconhece como legítimos os nomes de variável de ambiente, `$(...)`,
`${...}`, `process.env`, prefixos de placeholder e tokens de design. O valor
encontrado **nunca** é impresso — só caminho, linha, forma e comprimento.

Uma ocorrência que o varredor aponta e que comprovadamente não é segredo recebe
o marcador na própria linha:

```js
// NAO-E-SEGREDO: <por que este valor não é um segredo>
```

O portão de arquivo compactado abre `tar`, `tar.gz`, `tgz` e `zip` versionados e
inspeciona o conteúdo. Hoje são zero; a guarda existe para o dia em que alguém
adicionar um, porque um `.env` dentro de um arquivo compactado é invisível para
qualquer varredura que só olhe nomes de caminho.

## CI

`.github/workflows/validacao.yml` roda `npm ci` e `npm run validar` em
`windows-latest`, a cada push e a cada pull request. `npm ci` e não
`npm install`: instalação reprodutível, obediente ao lockfile, e que falha se o
lockfile estiver dessincronizado — que é exatamente o sinal que se quer no
portão.
