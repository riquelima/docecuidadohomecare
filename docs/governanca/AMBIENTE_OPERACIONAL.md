# Ambiente operacional

Onde o Salutis Care OS roda, em que portas, e o que precisa estar configurado
para ele subir.

## Serviços e portas

Tudo escuta em **loopback**. Nenhum serviço é publicado na rede local.

| serviço | porta | o que é |
|---|---:|---|
| `pocketbase` | 8091 | banco e hooks de servidor — o substrato de persistência |
| `web` | 3001 | front-end Vite/React, a aplicação |
| `isa` | 8095 | API conversacional do Salutis Agent OS |
| `iops-worker` | 9301 | worker do agente de operação |
| `design-docs` | 3002 | documentação navegável do Design System |
| `site` | 4180 | site institucional estático |
| `pocketbase-homolog` | 8099 | instância isolada de homologação |

A ligação é declarada em `tools/launcher/services.json`. O `healthCheck` e o
`openUrl` de cada serviço usam `127.0.0.1`.

**O bind é loopback por decisão, não por acaso.** `0.0.0.0` numa máquina de
trabalho publica o banco de pacientes — inclusive o painel `/_/` — para qualquer
dispositivo da mesma rede Wi-Fi. Depender de regra de firewall para conter isso é
frágil: no Windows a regra é indexada pelo caminho do executável e para de valer
quando a pasta muda de lugar. Se algum dia houver necessidade real de acesso
remoto, ele deve vir por proxy com TLS e autenticação, não por bind aberto.

## Configuração necessária

Nenhum `.env` real é versionado. Copie de `.env.example` e preencha.

| arquivo | o que define |
|---|---|
| `.env` (raiz) | `PB_URL`, `PB_ADMIN_EMAIL`, `PB_ADMIN_PASSWORD` — usados por `scripts/pb.mjs` |
| `apps/pocketbase/.env` | `PB_ENCRYPTION_KEY`, `TURNSTILE_SECRET_KEY`, as seis `AGENT_*_TECH_PASSWORD`, e a configuração de e-mail/template (`BUILDER_MAILER_*`, `TEMPLATE_*`) |
| `apps/web/.env` | `VITE_POCKETBASE_URL`, `VITE_CAPTCHA_PROVIDER`, `VITE_TURNSTILE_SITE_KEY` |
| `apps/agent-runtime/.env` | configuração do runtime dos agentes |
| `apps/pocketbase-homolog/.env` | chave da instância de homologação |

Três guardas são **fail-closed** de propósito, e a ausência de variável
interrompe a operação em vez de gerar um valor padrão:

- o superusuário do PocketBase não nasce sem `PB_SUPERUSER_EMAIL`/`PB_SUPERUSER_PASSWORD`
  (exigidas só no **primeiro** boot, com `pb_data` vazio — num banco que já existe
  elas são dispensáveis, e por isso não estão no `.env` deste ambiente);
- as contas técnicas de agente não nascem sem `AGENT_*_TECH_PASSWORD`;
- `/api/captcha/validate` recusa toda validação sem `TURNSTILE_SECRET_KEY`.

`PB_ENCRYPTION_KEY` precisa ter **exatamente 32 bytes** (`openssl rand -hex 16`).

## Subir

```bash
npm install
npm run dev
```

Pelo Launcher, com health check e supervisão:

```bash
npm run salutis:start
npm run salutis:status
```

O Launcher resolve a raiz do projeto por `SALUTIS_ROOT`, depois por
`.salutis-root`, e por último pelo repositório onde ele próprio está. Numa
máquina com mais de um checkout do Salutis, **defina `SALUTIS_ROOT`** — sem isso
ele opera o checkout de onde foi lançado, que pode não ser o oficial.

## Entrar no sistema

`VITE_CAPTCHA_PROVIDER` decide o desafio de segurança da tela de login:

| valor | efeito |
|---|---|
| `turnstile` | Cloudflare Turnstile real. O botão **Entrar** só habilita depois que o widget resolve. |
| `dummy` | Sem desafio: aprova sozinho em 300 ms e o front **não** chama `/api/captcha/validate`. Desenvolvimento e teste. |

O hostname local **está** autorizado no painel do widget: em `127.0.0.1:3001`
o Turnstile monta e apresenta o desafio interativo ("Confirme que é humano").
Um humano marca a caixa, o campo `cf-turnstile-response` recebe o token e o
botão habilita.

**O widget demora alguns segundos para aparecer.** Medido aqui: aos 6 s a
caixa ainda não estava na página, aos 11 s estava. Nesse intervalo o sintoma
é idêntico ao de um domínio não autorizado — `window.turnstile` existe, nenhum
iframe de desafio, botão desabilitado — e foi exatamente assim que esta seção
chegou a afirmar, errado, que o login estava bloqueado. Antes de concluir que
o widget não monta, espere.

Para automação, `VITE_CAPTCHA_PROVIDER=dummy` é a saída própria do projeto:
aprova sozinho e o front nem chama `/api/captcha/validate`. É o que serve para
validar os fluxos autenticados sem contornar o desafio real. Nunca em produção.

O lado servidor é independente disso e **falha fechado**: sem
`TURNSTILE_SECRET_KEY`, `/api/captcha/validate` recusa toda validação. Com o
provedor `dummy` esse endpoint nem chega a ser chamado.

## Portas ocupadas

`npm run salutis:diagnose` reporta conflito. Duas instâncias do PocketBase não
sobem na mesma porta: a segunda falha no bind, não sobrescreve a primeira.

## A bandeja não cai com o `stop`

`npm run salutis:stop` encerra os serviços supervisionados — PocketBase, web,
ISA — e **não** encerra `SalutisTray.ps1`, o ícone da bandeja. Ele é um
processo de apresentação: lê `.salutis-launcher/status.json` e dispara comandos
da CLI contra a raiz com que foi aberto.

Consequência prática numa máquina com mais de um checkout: uma bandeja aberta
a partir de um checkout antigo sobrevive ao `stop`, continua na área de
notificação, e um clique nela levanta **aquele** checkout — não o atual. Para
trocar de ambiente de verdade, encerre a bandeja antiga junto:

```bash
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*SalutisTray.ps1*' } | Select-Object ProcessId, CommandLine"
```

## `xlsx` não vem do npm

`apps/web/package.json` aponta `xlsx` para um **tarball do CDN do SheetJS**,
não para o registry:

```
https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz
```

Não é preferência. O pacote no npm parou em **0.18.5**, e essa versão carrega
duas falhas altas que o produto alcança pelo único ponto onde ele lê planilha
de terceiro (`ImportacaoModal`, `XLSX.read` sobre o arquivo que o operador
escolhe): poluição de protótipo, corrigida em 0.19.3, e ReDoS, corrigida em
0.20.2. As duas correções existem só no CDN. `npm audit fix` não resolve —
ele informa `fixAvailable: false`, porque do ponto de vista do registry não há
para onde subir.

O que isso custa, dito de frente:

- **`npm ci` precisa alcançar `cdn.sheetjs.com`.** Sem rede para esse host, a
  instalação falha. Verificado: com rede, `npm ci` fecha em 20 s e traz
  `xlsx@0.20.3`.
- **O pacote sai da proveniência do npm.** Em troca, o `package-lock.json`
  guarda `integrity: sha512-…` do tarball — depois da primeira instalação, um
  arquivo trocado no CDN é recusado pelo próprio npm.

A alternativa seria trocar a biblioteca, o que mexeria em sete arquivos de
exportação que hoje funcionam. Para o ganho de segurança, é a correção maior,
não a menor.

## O que o `npm audit` ainda aponta, e por quê

Quatro pacotes, seis advisories, **nenhum alcançável pela aplicação em
execução**: `brace-expansion`, `js-yaml`, `nanoid` e `postcss`. Todos entram
por ferramenta de build e todos são negação de serviço por entrada
controlada — uma máquina de build processando a própria árvore do projeto não
tem atacante no caminho.

Vale registrar o que **saiu** da lista, porque foi trabalho com risco real:
`@tiptap` (a família inteira movida junto, de 3.28.0 para 3.30.6 — mover só
parte dela quebra os peers, e foi o que o `npm audit fix` tentou fazer),
`xlsx`, `dompurify` e `react-router`.

## O que o portão verifica antes de publicar

```bash
npm run verificar   # segredo na árvore e dentro de arquivo compactado
npm test            # a suíte automatizada
npm run validar     # os dois acima + lint e build das duas frentes
```

`npm run hooks:instalar` liga o rápido no `pre-commit` e o completo no
`pre-push`.

O portão completo tem **sete** passos, e `testes` é um deles — vem antes de
lint e build porque é o mais barato e é o único que fala do comportamento do
sistema. A estratégia, o que cada teste trava e o que deliberadamente ficou de
fora estão em [TESTES.md](TESTES.md).
