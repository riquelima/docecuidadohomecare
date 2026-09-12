# Salutis Launcher — manual operacional

> Orquestrador local do ecossistema Salutis Care OS. Um clique inicia,
> supervisiona e recupera todos os processos necessários; nenhuma janela
> técnica precisa ficar aberta.
>
> Código: [`tools/launcher/`](../tools/launcher). Arquitetura e decisões:
> [`SALUTIS_LAUNCHER_ARCHITECTURE.md`](SALUTIS_LAUNCHER_ARCHITECTURE.md) e
> [`ADR-LAUNCHER-001`](architecture/ADR/ADR-LAUNCHER-001_Arquitetura_do_Salutis_Launcher.md)
> (orquestração) e
> [`ADR-LAUNCHER-002`](architecture/ADR/ADR-LAUNCHER-002_Janela_de_Aplicacao_e_Identidade_Visual.md)
> (janela de aplicação e identidade visual).

---

## 1. O que ele resolve

Antes, subir o ambiente exigia abrir terminais e lembrar comandos: um
`npm run dev` (que sobe PocketBase + Web via `concurrently`), outro terminal
para o runtime da ISA, outro para o worker do IOPS — cada um com sua janela
de PowerShell aberta o tempo todo, e nenhuma visão única de "o que está no
ar". Se algo caísse, só se descobria pelo sintoma na tela.

O Launcher é uma **camada de orquestração sobre o ambiente existente**. Ele
não substitui nem altera nenhum script atual: `npm run dev`,
`npm run testenv:start` e os `.bat` de homologação continuam funcionando
exatamente como antes.

## 2. Uso diário

### Pelo ícone (modo normal)

1. Clique no ícone **Salutis Care OS** (barra de tarefas, Área de Trabalho ou
 Menu Iniciar).
2. O ecossistema sobe em segundo plano — **nenhuma janela técnica é aberta**.
3. O logotipo do Salutis aparece na bandeja do sistema (perto do relógio), com
 um pequeno selo colorido indicando a saúde: verde-petróleo = pronto,
 amarelo = iniciando, vermelho = degradado, cinza = parado.
4. Quando o frontend passa no health check, o Salutis abre em **janela
 própria** — sem barra de endereços, sem abas, sem favoritos, com título e
 ícone do produto. Ver [seção 2.1](#21-a-janela-do-salutis).

Clicar de novo no ícone com o Salutis já aberto **não** cria uma segunda
janela: a existente é trazida para a frente. Com os serviços parados, o clique
sobe tudo de novo e abre.

Clique com o **botão direito** no ícone da bandeja:

```
[logo] SALUTIS CARE OS
 ● Sistema online — 2 de 2 serviços
 ────────────────────────
 Abrir Salutis
 ────────────────────────
 Status do sistema ▸ Acompanhar ao vivo · Atualizar agora
 Serviços ▸ Iniciar/Reiniciar/Parar tudo · cada serviço
 Diagnóstico ▸ por serviço: registro e terminal · Relatório completo
 ────────────────────────
 Abrir no navegador
 ────────────────────────
 Configurações ▸ Iniciar com o Windows · Avançado ▸
 ────────────────────────
 Ocultar ícone (manter o sistema no ar)
 Fechar Salutis
```

`Configurações › Avançado` reúne o que é técnico: Service Registry, pasta do
projeto, pasta de registros (logs) e terminal em todos os serviços.

Duplo clique no ícone da bandeja abre a janela do Salutis.

### 2.1 A janela do Salutis

A janela é um **Chromium já instalado na máquina** (Microsoft Edge por
padrão, Google Chrome como alternativa) rodando em modo aplicativo com um
**perfil dedicado ao Salutis**. Na prática:

| | |
| --- | --- |
| Barra de endereços, abas, favoritos | não existem |
| Título | vem da página (`Salutis Care OS`) |
| Ícone da janela e da barra de tarefas | logotipo oficial do Salutis |
| Cookies, localStorage, sessão, cache | ficam em `.salutis-launcher/browser-profile/` — **nada é compartilhado com o navegador pessoal** |
| Gerenciador de senhas e autopreenchimento do navegador | desligados dentro dessa janela |
| Fechar o Chrome pessoal | não afeta o Salutis |
| Fechar o Salutis | não afeta o Chrome pessoal, nem para os serviços |

O isolamento vem do `--user-data-dir`: o Chromium separa instâncias por
diretório de perfil, não por executável. Mesmo quando o Launcher usa o
`chrome.exe`, a janela do Salutis é uma árvore de processos totalmente
distinta da do Chrome pessoal.

O perfil **sobrevive** a fechar e reabrir — a sessão do Salutis continua onde
parou. Para começar do zero (equivale a limpar dados do navegador só do
Salutis): feche a janela e apague `.salutis-launcher/browser-profile/`.

Comandos:

```bash
npm run salutis -- app # abre (ou traz para a frente) a janela
npm run salutis -- app --fechar # fecha só a janela; serviços seguem no ar
npm run salutis -- open --navegador # abre no navegador padrão do sistema
npm run salutis -- open pocketbase # abre o painel do PocketBase no navegador padrão
```

Para forçar um navegador específico, crie:

```json
{ "app": { "navegador": "chrome" } }
```

Valores: `auto` (padrão, Edge → Chrome), `edge`, `chrome`. Se nenhum estiver
instalado, o Launcher avisa e sugere `open --navegador`.

### Pela linha de comando

```bash
npm run salutis:start
```

Outros comandos (todos idempotentes):

| Comando | O que faz |
| --- | --- |
| `npm run salutis:start` | Sobe tudo, respeitando dependências. Não duplica o que já está no ar. |
| `npm run salutis:stop` | Para **apenas o que o Launcher iniciou**, na ordem inversa das dependências. |
| `npm run salutis:status` | Estado atual de cada serviço. |
| `npm run salutis:diagnose` | Relatório completo do ambiente (somente leitura). |
| `npm run salutis -- restart [serviço]` | Parada limpa + nova partida. |
| `npm run salutis -- logs <serviço> --follow` | Acompanha o log de um serviço. |
| `npm run salutis -- console <serviço\|all>` | Abre um PowerShell de diagnóstico no diretório do serviço. |
| `npm run salutis -- app` | Abre o Salutis em janela propria (ou traz a existente para a frente). |
| `npm run salutis -- app --fechar` | Fecha so a janela; os servicos continuam no ar. |
| `npm run salutis -- app --reparar-perfil` | Reconstroi o armazenamento local do perfil preservando o que ainda for legivel (ver a linha correspondente na secao 12). |
| `npm run salutis -- open --navegador` | Abre o Salutis no navegador padrao do sistema. |
| `npm run salutis -- conta sair` | Encerra a sessao do Salutis. Nenhuma senha e guardada. |
| `npm run salutis -- conta trocar` | Encerra a sessao e reabre a janela na tela de login. |
| `npm run salutis -- banco` | Abre o PocketBase Admin no navegador padrao. |
| `npm run salutis -- services` | Lista os serviços do Service Registry. |
| `npm run salutis -- supervisor status` | Diz se a supervisão automática está ativa. |

Sem `npm`, o mesmo se faz com `node tools/launcher/salutis.mjs <comando>` ou
com `tools\launcher\bin\salutis.cmd <comando>`.

**Exit codes:** `0` pronto · `1` erro · `2` sistema degradado · `3` uso
incorreto. Úteis para automação e CI.

## 3. Instalação do ícone

```powershell
powershell -ExecutionPolicy Bypass -File tools\launcher\install\install-shortcut.ps1
```

Cria "Salutis Care OS" na Área de Trabalho e no Menu Iniciar, com o
**logotipo oficial do Salutis** (gerado por `install/make-icon.ps1` a partir
de `apps/web/src/assets/branding/logo-login.svg`, sem dependência externa).

Para **fixar na barra de tarefas**: Menu Iniciar → procure "Salutis Care OS"
→ botão direito → *Fixar na barra de tarefas*. (O Windows 11 não permite
fixar por script — é a única etapa manual.)

Para operar um checkout diferente daquele onde o Launcher está instalado:

```powershell
powershell -ExecutionPolicy Bypass -File tools\launcher\install\install-shortcut.ps1 -Root "C:\Users\...\SalutisCareOS"
```

Remover: `install\uninstall-shortcut.ps1`.

## 4. Iniciar junto com o Windows (opcional, desligado por padrão)

```powershell
powershell -ExecutionPolicy Bypass -File tools\launcher\install\install-startup.ps1
```

Cria um atalho na pasta *Inicializar* do usuário — reversível, visível no
Gerenciador de Tarefas → *Aplicativos de Inicialização*, e sem exigir
privilégio de administrador. **Não é ativado automaticamente por nenhum
outro script**: subir o ecossistema inteiro a cada boot é decisão do
operador.

Desativar: `install\uninstall-startup.ps1` (ou desabilitar pelo Gerenciador
de Tarefas).

Para iniciar com o Windows sem abrir a janela automaticamente:
`install-startup.ps1 -SemAbrirNavegador` (os serviços sobem; a janela fica
por conta do primeiro clique).

## 5. Serviços orquestrados

Definidos em [`tools/launcher/services.json`](../tools/launcher/services.json).

| ID | Serviço | Comando real | Porta | Depende de | Padrão |
| --- | --- | --- | ---: | --- | --- |
| `pocketbase` | PocketBase (dev) | `apps/pocketbase/pocketbase.exe serve --http=0.0.0.0:8091 --encryptionEnv=PB_ENCRYPTION_KEY --hooksWatch=false` | 8091 | — | habilitado |
| `web` | Salutis Web (Vite) | `node node_modules/vite/bin/vite.js --host:: --port 3001 --strictPort` | 3001 | `pocketbase` | habilitado |
| `isa` | Runtime da ISA | `node --env-file-if-exists=.env --import./src/registerLoader.mjs isaRealApiBootstrap.mjs` | 8095 | `pocketbase` | habilitado |
| `iops-worker` | Worker de fila do IOPS | `node --env-file-if-exists=.env --import./src/registerLoader.mjs src/index.js` | 9301 | `pocketbase` | desabilitado |
| `design-docs` | Documentação do Design System | `node node_modules/vite/bin/vite.js --port 3002` | 3002 | — | desabilitado |
| `site` | Site institucional | `node apps/site/tools/dev-server.mjs` | 4180 | — | desabilitado |

Notas importantes:

- **Não existe um processo por agente de domínio.** ICRM, ICON, IPAD, IESC e
 IOPS são módulos carregados **dentro do processo da ISA**
 (`isaRealApiBootstrap.mjs`). O `iops-worker` é a única exceção: um loop de
 fila que já existia como processo separado por desenho anterior.
- `isa` e `iops-worker` só existem nos checkouts que contêm
 `apps/agent-runtime`. Onde o diretório não existe, o Launcher marca o
 serviço como **UNAVAILABLE** (indisponível) — nunca como falha, e nunca
 tenta reiniciá-lo.
- `site` e `design-docs` vêm **desabilitados**: não pertencem ao ecossistema
 operacional do ERP e o site é mantido por outro fluxo de trabalho.

## 6. Estados

| Estado | Significado |
| --- | --- |
| `STOPPED` | Parado. |
| `STARTING` | Processo criado, aguardando o health check passar. |
| `ONLINE` | Health check aprovado. |
| `DEGRADED` | Uma falha de health check; ainda dentro da tolerância. |
| `FAILED` | Caiu, ou não ficou saudável, ou esgotou as tentativas de reinício. |
| `STOPPING` | Encerrando. |
| `UNAVAILABLE` | O serviço **não existe neste checkout** (arquivo/`.env` ausente). |
| `DISABLED` | Desligado no Service Registry. |
| `UNKNOWN` | PID registrado não corresponde mais ao processo esperado. |

Estado do sistema: `READY` · `PARTIAL` (tudo que existe está no ar, mas há
serviços indisponíveis neste checkout) · `DEGRADED` · `STARTING` · `STOPPED`.

## 7. Logs

```
.salutis-launcher/
├── logs/
│ ├── launcher.log supervisor: partidas, quedas, reinícios, health
│ ├── pocketbase.log saída real do processo
│ ├── web.log
│ ├── isa.log
│ └── iops-worker.log
├── browser-profile/ perfil dedicado da janela do Salutis (cookies,
│ sessão, cache) — isolado do navegador pessoal
├── state.json PIDs que o Launcher iniciou (para parar com segurança)
├── status.json último snapshot de saúde (lido pela bandeja)
└── control.token segredo do canal de controle (nunca versionado)
```

Toda linha escrita em qualquer log passa por **redação de segredos** antes de
ir ao disco (senhas, tokens, chaves de API, `Authorization`). Isso existe
porque serviços reais do ecossistema imprimem segredo no próprio stdout — o
runtime da ISA, por exemplo, loga o token de API gerado no boot.

Rotação automática: 5 MB por arquivo, 3 gerações (`.1`, `.2`, `.3`).

Ver logs: `npm run salutis -- logs pocketbase --tail 100 --follow`, ou pelo
menu **Logs** da bandeja.

## 8. Diagnóstico

```bash
npm run salutis:diagnose
```

Relatório somente leitura com: ambiente (Windows, Node, npm, PowerShell,
PATH), caminhos, estado do supervisor, e por serviço — diretório, comando
resolvido, `.env` presente ou não, dependências, porta livre/ocupada e quem a
ocupa, PID registrado e se ele ainda é o processo esperado, resultado do
health check e tamanho do log.

Pela bandeja: **Diagnóstico completo**.

Para abrir um PowerShell já posicionado no diretório do serviço, com o
comando real na tela:

```bash
npm run salutis -- console pocketbase # ou: web, isa, all
```

O console **não executa** o serviço — iniciá-lo por ali criaria uma segunda
instância fora da supervisão. Ele mostra o comando exato, o log e os atalhos
(`restart`, `Get-Content -Wait`).

## 9. Reinício automático

Se um serviço cair ou parar de responder ao health check, o Launcher
reinicia com backoff (2 s → 6 s → 15 s), no máximo 3 tentativas. Esgotadas as
tentativas, o serviço fica `FAILED` e **para de tentar** — não há restart
storm. O contador zera sozinho depois de 60 s contínuos em `ONLINE`.

Desativar o auto-restart de um serviço: em
 (não versionado), declare

```json
{ "services": [ { "id": "web", "restartPolicy": "never" } ] }
```

Valores: `on-failure` (padrão), `always`, `never`.

## 10. Como adicionar um novo serviço/agente residente

Acrescente um objeto em `services` no Service Registry — **não é preciso
tocar em nenhum código do Launcher**:

```json
{
 "id": "meu-agente",
 "name": "Meu Agente",
 "description": "O que ele faz.",
 "type": "agent-runtime",
 "enabled": true,
 "startupOrder": 5,
 "dependsOn": ["pocketbase"],
 "workingDirectory": "apps/agent-runtime",
 "requires": ["apps/agent-runtime/meuAgente.mjs", "apps/agent-runtime/.env"],
 "command": { "kind": "node", "candidates": ["apps/agent-runtime/meuAgente.mjs"] },
 "nodeArgs": ["--env-file-if-exists=.env"],
 "arguments": [],
 "port": 8097,
 "healthCheck": { "type": "http", "url": "http://127.0.0.1:8097/health" },
 "logFile": "meu-agente.log"
}
```

Campos aceitos: `id`, `name`, `description`, `type`, `enabled`, `primary`,
`startupOrder`, `dependsOn`, `workingDirectory`, `requires`, `envFile`,
`command` (`kind`: `exe` \| `node`; `candidates`: caminhos relativos à raiz,
o primeiro que existir é usado), `nodeArgs`, `arguments`, `port`,
`healthCheck` (`http` \| `tcp` \| `process`), `openUrl`, `logFile`,
`startupTimeoutMs`, `healthTimeoutMs`, `healthIntervalMs`, `restartPolicy`,
`maxRestartAttempts`, `restartBackoffMs`, `restartResetMs`, `stopTimeoutMs`.

Regras validadas na carga (o Launcher recusa iniciar se violadas):

- caminhos **sempre relativos à raiz** e **dentro** dela (sem `..`, sem
 caminho absoluto);
- `healthCheck.url` **tem que ser loopback**;
- sem ciclo de dependência, sem `id` duplicado, sem dependência inexistente.

Depois de editar, `npm run salutis -- restart` recarrega o registry.

**Remover um serviço:** apague o objeto (ou marque `"enabled": false` — mais
seguro, porque preserva a documentação do que existia).

**Override local sem versionar:** com o
mesmo formato; cada objeto com um `id` já existente sobrescreve campo a
campo, e `id` novo acrescenta um serviço.

## 11. Operar um checkout diferente

O Launcher descobre a raiz nesta ordem:

1. variável de ambiente `SALUTIS_ROOT`;
2. arquivo `tools/launcher/.salutis-root` (uma linha com o caminho absoluto);
3. o próprio repositório onde o Launcher está.

Em todos os casos o diretório é validado (tem que ser um checkout do Salutis
Care OS) antes de qualquer processo ser iniciado.

```bash
SALUTIS_ROOT="C:\Users\...\SalutisCareOS" npm run salutis:status
```

## 12. Troubleshooting

| Sintoma | O que verificar |
| --- | --- |
| `PocketBase FAILED` logo na partida | `npm run salutis -- logs pocketbase`. Num checkout novo, o erro típico é `failed to apply migration... create_superuser`: falta `apps/pocketbase/.env` com `PB_ENCRYPTION_KEY`, `PB_SUPERUSER_EMAIL` e `PB_SUPERUSER_PASSWORD` (veja `.env.example`). O `diagnose` mostra se o `.env` existe. |
| `porta X ocupada por PID Y... nada foi encerrado` | Outro processo (outro checkout, um `npm run dev` esquecido) está na porta. O Launcher **nunca** mata processo que não iniciou. Encerre-o você, ou mude a porta em `services.local.json`. |
| Botão **Entrar** não habilita (fica cinza, sem clique) | Falta configuração do frontend. Com `VITE_CAPTCHA_PROVIDER=turnstile` e `VITE_TURNSTILE_SITE_KEY` vazia, o widget de captcha **não é montado** e o botão fica permanentemente desabilitado. `npm run salutis:diagnose` mostra a linha `configuracao (apps/web/.env)`. Em desenvolvimento use `VITE_CAPTCHA_PROVIDER=dummy` (provedor previsto pelo projeto, o mesmo que `tools/test-env` injeta); em produção mantenha `turnstile` com a site key real. |
| Login aceita a senha mas não entra | O endpoint `/api/captcha/validate` falha fechado sem `TURNSTILE_SECRET_KEY` em `apps/pocketbase/.env`. O `diagnose` lista essa variável como recomendada ausente. |
| `ISA UNAVAILABLE` | Esperado nos checkouts sem `apps/agent-runtime`. Onde ele existe, confira `apps/agent-runtime/.env` (`POCKETBASE_URL` tem que ser loopback e as credenciais das contas técnicas precisam existir). |
| Sistema `DEGRADED` e serviço em `FAILED` com "limite de tentativas atingido" | O reinício automático desistiu de propósito. Corrija a causa (log do serviço) e rode `npm run salutis -- restart <serviço>` — isso zera o contador. |
| Bandeja sumiu, serviços continuam no ar | Normal: a bandeja é só apresentação. Clique de novo no ícone; a instância é única por raiz (mutex) e ela readota o que já está rodando. |
| `supervisor: inativo` mas há serviços no ar | O supervisor foi encerrado sem parar os serviços (ex.: `Fechar bandeja (mantendo serviços)`). `npm run salutis:start` readota tudo; `npm run salutis:stop` encerra o que era dele. |
| A janela do Salutis não abre | `npm run salutis:diagnose` mostra, na seção **Janela de aplicação**, qual Chromium foi encontrado e se a janela está aberta. Sem Edge nem Chrome instalados, use `npm run salutis -- open --navegador`. |
| Quero limpar a sessão do Salutis (só dela) | `npm run salutis -- conta sair`. A remoção é cirúrgica: sai a chave de autenticação do PocketBase, ficam as preferências visuais (`dc_*`). Apagar o diretório do perfil inteiro também funciona, mas leva as preferências junto. |
| **Abro o Salutis e ele mostra a tela de login, mesmo eu já tendo entrado** | Havia DUAS causas diferentes, ambas corrigidas. (1) A sessão era realmente perdida — ver a linha abaixo. (2) A sessão continuava intacta e a aplicação a ignorava: `/` redireciona para `/login` sem consultar a sessão (`App.jsx`) e a tela de login não verificava se já existia uma. Corrigido em `apps/web/src/pages/LoginPage.jsx`: quem já está autenticado é levado para `/dashboard`, espelhando o `ProtectedRoute`. Para distinguir os dois casos: `npm run salutis:diagnose` mostra a integridade do armazenamento, e o título da janela diz onde a aplicação parou (`Salutis Care OS` é só o título padrão do `index.html` — não significa autenticado). |
| **O Salutis não me mantém logado: a sessão some a cada abertura** | Corrigido na Fase 3.4 (ADR-LAUNCHER-002, D15 e D16): o Launcher encerrava o navegador antes de ele terminar de gravar — na janela (`taskkill /T`) e no logout (esperava o canal de depuração calar, que acontece antes da gravação acabar). Hoje nenhum caminho encerra um Chromium à força havendo alteração a preservar. Se um perfil ainda carregar o dano de antes, o `localStorage` fica congelado. O Chromium grava esse armazenamento em lote; um encerramento à força no meio da gravação quebra o checksum do log do LevelDB e, a partir daí, o navegador **descarta em silêncio** tudo que for gravado depois — em toda abertura. `npm run salutis:diagnose` mostra o estado na seção **Janela de aplicação**, linha `Armazenamento`. Repare com `npm run salutis -- app --reparar-perfil`: o que ainda for legível é preservado e o banco antigo é movido para `leveldb.corrompido-<carimbo>`, sem apagar nada. |
| A janela abriu com a aba/ícone genérico | O ícone vem de `apps/web/public/favicon.ico`. Regere com `tools/launcher/install/make-icon.ps1 -Forcar` e copie para `apps/web/public/` (ver seção 5 do relatório da frente). |
| Cliquei no ícone e nada aconteceu | Se a bandeja já estava residente e o sistema parado, a segunda instância executa `salutis app` — aguarde o READY. Se persistir, `npm run salutis:status`. |
| Quero parar tudo mesmo o que não foi o Launcher que iniciou | O Launcher não faz isso por desenho. Use o Gerenciador de Tarefas; `npm run salutis:diagnose` mostra os PIDs e portas. |

## 13. O que o Launcher **não** faz

- Não encerra processo que não foi ele que iniciou (nem para "liberar" porta).
- Não conhece nenhuma regra de negócio: não sabe o que é paciente, escala,
 contrato ou plantão. É infraestrutura.
- Não altera `.env`, banco, migrations, hooks nem qualquer script existente.
- Não expõe porta de rede: o canal de controle é um *named pipe* local
 protegido por token.
- Não sobe nada com privilégio de administrador.
- Não usa o perfil pessoal do navegador, não lê nem escreve os dados dele, e
 não depende de o Chrome estar aberto.
- Não supervisiona a janela do Salutis: fechá-la não derruba nenhum serviço, e
 ela não é reiniciada automaticamente.
