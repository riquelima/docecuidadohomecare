# SalutisCareOS

Monorepo em Windows. O shell primário é PowerShell; o Bash (Git Bash) também está
disponível, cada um com sua própria sintaxe.

## Estrutura

- `apps/web` — front-end Vite/React.
- `apps/pocketbase` — PocketBase e hooks JS em `pb_hooks/`. Sobe em `127.0.0.1:8091`.
 É o substrato de persistência ÚNICO, do produto e da plataforma de agentes.
- `apps/pocketbase-homolog` — instância isolada de homologação (não é app).
- `apps/design-docs` — documentação navegável do Design System.
- `apps/site` — site institucional estático, sem dependências, destacável.
- `apps/agent-os-core` — kernel de governança do Salutis Agent OS (genérico).
- `apps/agent-runtime` — runtime dos agentes (IOPS, IESC, IPAD, ICRM, ICON, ISA).
- `tools/launcher` — orquestrador com health check; é o ambiente de referência.
- `tools/portao` — portão de validação (`npm run verificar`, `npm run validar`).
- `tools/seguranca` — varredura de segredo e inspeção de arquivo compactado.

Fronteiras entre eles: `docs/governanca/MODULE_BOUNDARIES.md`. A regra de
sentido único vale sempre: `apps/web` **nunca** importa de `apps/agent-*`.

## Convenções de comandos

Estas regras existem para evitar prompts de autorização desnecessários. O Claude Code
tem portões de segurança que disparam pela **forma** do comando, independentemente das
permissões configuradas — nenhum modo de permissão os desliga. Escrever os comandos
assim elimina a interrupção na origem.

**Para buscar e ler código, use as ferramentas nativas, não o shell.** `Grep`, `Glob` e
`Read` não passam pela análise de comando e nunca pedem autorização. Um `grep -rl... |
grep -v... | head` no Bash pede; a mesma busca via ferramenta `Grep` não pede. Esta é a
regra que mais economiza interrupções, porque busca é a operação mais frequente.

**Não escreva lógica de shell em linha.** Laços (`for`, `while`), substituição de comando
(`$(...)`) e expansão de variável (`$f`, `${k:-padrão}`) tornam o comando impossível de
verificar antes de rodar — sempre pedem confirmação, e sempre vão pedir, porque a
restrição é estrutural. Quando a tarefa exigir essa lógica, escreva um script e execute
o arquivo: a chamada `node caminho/do/script.mjs` é simples, verificável e passa direto.

```bash
# não — laço, substituição e expansão em linha
for f in $(grep -rl "useDataTableController" apps/web/src --include=*.jsx); do
 k=$(grep -A6 "useDataTableController" "$f" | grep -oE "module:\s*'[a-z_]+'"); echo "${k:-vazio}"
done

# sim — a complexidade vai para dentro do arquivo
node "C:/caminho/completo/scratchpad/extrair-modules.mjs"
```

**Encadeie com `;` só o que for do mesmo tipo.** Uma cadeia passa apenas se *todos* os
segmentos estiverem liberados — um único binário desconhecido no meio bloqueia tudo.
`git log -1; node --version` passa; acrescentar `"C:/.../pocketbase.exe" --version` no
fim faz a cadeia inteira pedir autorização. Quando um segmento for um executável fora do
comum, rode-o em chamada separada.

**Nunca use `cd` antes de `git`.** Um `cd` para outro diretório permite que hooks do
repositório de destino sejam executados, e isso sempre pede confirmação. O diretório de
trabalho já é a raiz do projeto.

```bash
# não
cd /c/Users/docec/Documents/SalutisCareOS-NOVO; git log --oneline -3

# sim
git log --oneline -3
git -C "C:/Users/docec/Documents/SalutisCareOS-NOVO" log --oneline -3
```

**Nunca use variáveis de shell no destino de um redirecionamento.** Se o caminho de
escrita só é conhecido em tempo de execução, o comando não pode ser verificado antes de
rodar e pede confirmação. Escreva o caminho completo.

```bash
# não
SP="/tmp/scratch"; npm run build > "$SP/saida.txt" 2>&1

# sim
npm run build > "C:/caminho/completo/scratchpad/saida.txt" 2>&1
```

Variáveis em outras posições (argumentos, filtros) não são problema — a restrição é
específica do alvo de escrita.

## Consultas ao PocketBase

Use `scripts/pb.mjs` em vez de autenticar e consultar a API em linha. O script lê as
credenciais do `.env` da raiz (fora do git, veja `.env.example`), então nenhuma senha
aparece no comando, e a chamada `node scripts/pb.mjs...` é simples o bastante para não
pedir autorização.

```bash
node scripts/pb.mjs health
node scripts/pb.mjs collections
node scripts/pb.mjs collection users
node scripts/pb.mjs count clientes pacientes contratos
node scripts/pb.mjs records contratos --filter "status='vigente'" --fields numero,status
node scripts/pb.mjs crons
node scripts/pb.mjs raw "/api/collections/contratos/records?perPage=1"
```

`--url http://127.0.0.1:8099` consulta uma instância isolada; `--json` imprime JSON cru.

## Dados locais

`apps/pocketbase/pb_data/` contém dados reais de desenvolvimento e não é versionado.
Nenhum `.env` real entra no git — só os `.env.example`.

## Antes de commitar

`npm run verificar` roda o portão rápido (segredo na árvore e dentro de arquivo
compactado). `npm run hooks:instalar` liga o mesmo portão no `pre-commit`.
