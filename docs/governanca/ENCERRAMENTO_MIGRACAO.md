# Encerramento da migração

**Data: 12 de setembro de 2026.** A partir daqui o Salutis Care OS deixa o ciclo
de migração e entra em ciclo de evolução. Trabalho novo — CRM, agentes, domínio,
UX — é evolução desta base, não continuação da migração.

## O que a migração resolvia

O repositório antigo carregava 383 commits, 18 branches divergentes e um
histórico com credenciais reais dentro. Não era um problema de organização: era
um repositório que não podia ser publicado nem compartilhado sem vazar segredo, e
cuja história tornava impossível saber o que era verdade sobre o sistema.

A decisão foi recomeçar o Git a partir do estado bom, sem herdar história.

## Origem e destino

| | |
|---|---|
| origem | `C:\Users\docec\Documents\SalutisCareOS` — 383 commits, 18 branches |
| destino | `C:\Users\docec\Documents\SalutisCareOS-NOVO` |
| GitHub | `admdocecuidadohomecare-dev/SalutisCareOS-NOVO` (privado) |
| branch | `main`, única · 0 tags |
| primeiro commit | `ec89570` — 11/09/2026 |

> **Os dois nomes acima são históricos e ficam como estão.** Era assim que a
> pasta e o repositório se chamavam durante a migração, e reescrevê-los aqui
> apagaria a rastreabilidade de quem for conferir um commit ou um relatório de
> fase. Terminada a migração, o sufixo perdeu a razão de existir e a instalação
> foi renomeada em 12/09/2026: o repositório passou a
> `admdocecuidadohomecare-dev/SalutisCareOS` e a pasta, depois de uma volta
> curta por `Salutis Care OS`, assentou em `SalutisCareOS` — o mesmo nome que
> um `git clone` produz, e que só não era possível antes porque o checkout
> antigo ocupava. Os renames foram só de nome: mesmo repositório, mesmo
> histórico, `HEAD a8ca1a6` preservado.
>
> `Salutis Care OS`, com espaços, segue sendo o nome do produto — no rótulo do
> atalho, na interface e nestes documentos. Pasta e repositório usam a forma
> sem espaço porque são caminho, e caminho com espaço cobra aspas de toda
> ferramenta que passa por ele.

## Independência do Git

O histórico novo **não deriva** do antigo. Verificado por amostragem de 10
commits do repositório antigo: nenhum existe aqui, e o controle confirmou que os
dez são reais lá — a ausência é a esperada, não um erro de consulta. O commit
raiz não tem pai.

Nenhum objeto da base nova contém a chave de criptografia que estava publicada no
remoto antigo: 2.906 blobs de texto inspecionados por busca literal do valor vivo.

## Cutover do banco

O banco foi movido pelo mecanismo nativo do PocketBase (`POST /api/backups`), não
por cópia de arquivo a quente — um SQLite em modo WAL copiado com `cp` produz uma
cópia que abre e está inconsistente, e o defeito só aparece na recuperação.

A conferência não precisou ser por contagem:

```
data.db      sha256 7e38a5ad398dbb344ab2c2771818c3830f6ee0e70cd0ba09feac62d2c0405e6e
             — idêntico byte a byte entre origem e destino
auxiliary.db — idêntico
storage/     — 2 arquivos, idênticos
```

Coleções 99/99, 0 divergentes, **8.635 registros**, 0 migrations aplicadas no
primeiro boot — o código novo lê o banco atual sem convertê-lo.

Descartado na passagem: 14 arquivos `.fuse_hidden*`, byte-idênticos entre si e
com assinatura de índice WAL zerada, restos de um mount FUSE. E `pb_data/backups/`
(111 MB, 7 snapshots), que fica no legado — um snapshot novo não carrega os
anteriores.

## Runtime

| serviço | porta | endereço |
|---|---:|---|
| PocketBase | 8091 | `127.0.0.1` |
| Web (Vite) | 3001 | `127.0.0.1` |
| ISA | 8095 | `127.0.0.1` |

Nenhuma outra porta é aberta por processo do Salutis. Antes do cutover, PocketBase
e Vite escutavam em todas as interfaces, e o que os mantinha fora da rede local
não era o código — era uma regra de firewall casada com o caminho do executável
antigo, que deixaria de valer assim que a árvore mudasse de lugar.

## Launcher e bandeja

Entrada única: o atalho do Menu Iniciar, apontando para este checkout. Cinco
cenários validados por execução:

| cenário | resultado |
|---|---|
| nada rodando → atalho | três serviços no ar em ~12 s |
| atalho disparado duas vezes | idempotente — os mesmos PIDs, nenhum processo duplicado |
| bandeja viva, serviços parados, janela fechada | recupera em ~12 s |
| bandeja viva, serviços parados, **janela aberta** | recupera em ~12 s |
| encerramento | serviços caem; bandeja e janela sobrevivem ao `stop` (é assim de propósito, e há comando próprio para cada uma); zero órfãos |

O quarto cenário era um defeito real: `app` tratava "já existe janela" como prova
de "os serviços estão no ar", e pulava a etapa que existe para nunca mostrar uma
janela quebrada. São estados independentes — `stop` derruba os serviços e não
fecha a janela.

## Segurança

**Segredos.** Nenhum `.env` real, arquivo compactado ou credencial embutida na
árvore versionada. O detector foi endurecido depois de falhar num teste ao vivo:
uma cópia de `apps/pocketbase/.env` renomeada para `.txt` passou pelo `pre-commit`
e o commit entrou. As três formas existentes exigiam o valor entre aspas, e uma
linha dotenv não tem aspas — a defesa contra `.env` dependia só do *nome* do
arquivo. Hoje 10 formas de esconder uma credencial são detectadas e 8 controles
não geram falso positivo.

**XSS armazenado.** `conteudo_html` ia cru para `dangerouslySetInnerHTML` em dois
painéis. Agora passa por `sanitizarHtml`; todo ponto de injeção precisa sanitizar
ou declarar `HTML-CONFIAVEL` com justificativa, e as isenções são contadas.

**Dependências.** `npm audit` e `npm audit --omit=dev` reportam **0
vulnerabilidades**. Eram 39 pacotes e 16 advisories distintos no início.

## Testes

`npm test` — 10 testes, sem nenhuma dependência nova. Estratégia e limites em
[TESTES.md](TESTES.md). É o sétimo portão de `npm run validar`.

## O legado

Preservado, sem função operacional:

- `SalutisCareOS` — checkout antigo, intacto; `data.db` com o hash acima
- `SalutisCareOS.zip`, `SalutisCareOS-Arquivos`, `SalutisCareOS-PRESERVADO-*`
- `SalutisCareOS-BACKUP-FASE9-*` — 383 commits e 18 branches do repositório antigo
- `SalutisCareOS-BACKUP-FASE11-BANCO` e `-FASE12-PRE-CUTOVER` — snapshots do banco

**Zero dependência operacional**: nenhuma linha de arquivo executável versionado
cita o caminho antigo, nenhum processo do legado precisa estar de pé, nenhum
atalho, tarefa agendada, chave de registro ou variável de ambiente aponta para lá.

## Rollback

Enquanto o legado existir, voltar é rodar o launcher a partir dele. O banco
antigo está no lugar e não foi tocado — o hash acima é a prova, e pode ser
reconferido a qualquer momento.

A decisão de apagar o legado é do operador e é irreversível. Não há prazo técnico
para ela; há apenas a condição de que não seja tomada enquanto ele for a única
cópia de alguma coisa. Hoje ele não é: banco, código e história têm cópia
verificada em outro lugar.

## Riscos residuais

**O repositório antigo no GitHub ainda contém credenciais de desenvolvimento
publicadas.** São fictícias e não bloqueiam nada, mas enquanto aquele repositório
existir o valor continua legível. Aposentá-lo é a higiene que fecha o assunto.

**`@tiptap/extension-bubble-menu` e `-floating-menu` ficam em 3.31.3** enquanto o
resto da família está em 3.30.6. São `optionalDependencies` do `@tiptap/react`
declaradas como `^3.30.6`; o produto não as importa e elas não aparecem em nenhum
dos 256 chunks do build. Alinhá-las exigiria editar o lockfile à mão — npm
mantém a resolução por três caminhos diferentes que foram tentados. Reabrir se o
produto passar a usar BubbleMenu ou FloatingMenu.

**`xlsx` vem de `@e965/xlsx`**, um espelho no registry, porque o pacote oficial
está congelado em 0.18.5 e as correções não estão lá. O conteúdo foi conferido:
24 dos 26 arquivos byte-idênticos ao tarball oficial, e os dois que diferem são
`package.json` e `README.md`. Versão pinada exata — uma atualização futura precisa
repetir essa comparação.
