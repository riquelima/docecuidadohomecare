# ADR-LAUNCHER-002 — Janela de aplicação do Salutis e identidade visual

- **Status:** Aceito
- **Data:** 09/09/2026
- **Escopo:** infraestrutura/apresentação. Evolução de
 [ADR-LAUNCHER-001](ADR-LAUNCHER-001_Arquitetura_do_Salutis_Launcher.md);
 nenhuma decisão daquele ADR foi revista.
- **Documentos relacionados:** [`docs/SALUTIS_LAUNCHER.md`](../../SALUTIS_LAUNCHER.md),
 [`docs/SALUTIS_LAUNCHER_ARCHITECTURE.md`](../../SALUTIS_LAUNCHER_ARCHITECTURE.md)

---

## Contexto

O Launcher já subia e supervisionava o ecossistema, mas o passo final da
experiência ainda era "abrir uma aba no Chrome pessoal". Isso trazia três
problemas concretos:

1. O Salutis dividia a janela com as abas pessoais do usuário — fechar o
 Chrome fechava o ERP, e a sessão do sistema convivia com a sessão pessoal.
2. Não havia identidade de aplicativo: nem título próprio, nem ícone próprio,
 nem entrada separada na barra de tarefas.
3. O ícone gerado pela primeira frente era **desenhado** (quadrado teal com
 uma cruz), não o logotipo oficial do produto.

## Decisões

### D1 — Chromium em modo aplicativo com perfil dedicado (e não Electron/WebView2)

A janela é um Chromium **já instalado na máquina** — Edge por padrão, Chrome
como alternativa — executado com:

```
--app=http://127.0.0.1:3001/ janela sem barra de endereços, sem abas, sem favoritos
--user-data-dir=<perfil> perfil próprio do Salutis
--no-first-run --no-default-browser-check --disable-sync
```

Avaliação das alternativas exigidas pelo enunciado:

| Critério | Chromium `--app` + perfil | WebView2 | Electron/Tauri |
| --- | --- | --- | --- |
| Independência do Chrome pessoal | **Total** (outro perfil ⇒ outra árvore de processos) | Total | Total |
| Disponível no Windows sem instalar nada | **Sim** (Edge vem no SO) | Runtime sim, mas o *wrapper*.NET não | Não |
| Dependências novas no repositório | **Nenhuma** | DLLs do NuGet vendorizadas ou toolchain de build | Runtime inteiro (dezenas de MB) |
| Ícone e título próprios | Sim (via favicon/`<title>` da página) | Sim (controle total) | Sim |
| Compatível com React/Vite e localhost | Sim | Sim | Sim |
| Isolamento de sessão | **Por diretório de perfil** | Por pasta de dados | Por pasta de dados |
| Manutenção | Trivial (uma linha de argumentos) | Host a compilar e versionar | Projeto paralelo a manter |

**Escolha: Chromium `--app` com perfil dedicado.** WebView2 daria mais
controle sobre a moldura da janela, mas exigiria vendorizar binários.NET ou
introduzir um passo de build — custo desproporcional para um ganho que o modo
app já entrega. Electron foi descartado pelo mesmo motivo da ADR-001: não há
necessidade arquitetural que o justifique.

**Edge antes de Chrome, deliberadamente:** o Edge existe em toda instalação de
Windows 10/11, então a janela do Salutis não depende de o usuário ter Chrome —
e, no caminho normal, o binário do navegador pessoal sequer é envolvido. Se o
Edge não existir, o Launcher usa o Chrome; se nenhum dos dois existir, avisa e
oferece `salutis open --navegador` (navegador padrão do sistema).

O ponto essencial, e que responde à preocupação que motivou esta frente:
**Chromium isola instâncias pelo `--user-data-dir`, não pelo executável.**
Duas instâncias com diretórios de perfil diferentes são árvores de processos
completamente separadas — mesmo sendo o mesmo `chrome.exe`. Isso foi
verificado ao vivo (ver seção Verificação).

### D2 — Perfil em `.salutis-launcher/browser-profile/`

Fica no diretório de runtime que a ADR-001 já estabeleceu (por raiz,
gitignored), e não dentro de `tools/launcher/` — dado de sessão não mora junto
do código-fonte. Sobrevive a fechar/reabrir a janela, preservando a sessão do
próprio Salutis.

### D3 — Perfil semeado na criação, para impedir importação automática

**Achado real desta frente.** Com um diretório de perfil vazio, o Edge executa
a importação de primeiro uso e **copia para dentro dele senhas, favoritos e
histórico do perfil pessoal** — verificado: `Login Data` 81 KB, `Bookmarks`
16 KB, `History` 270 KB, e o formulário de login do Salutis apareceu
preenchido com a credencial pessoal do usuário. `--no-first-run` sozinho não
evita isso: ele apenas esconde a interface de primeiro uso.

O que evita é o perfil **já existir** do ponto de vista do navegador. Na
criação, o Launcher escreve a sentinela `First Run` e um
`Default/Preferences` válido que também desliga o gerenciador de senhas e o
preenchimento automático dentro da janela do Salutis. Depois da correção, o
perfil ficou com zero credenciais armazenadas.

Isso **não** enfraquece a autenticação do Salutis — ela continua idêntica. O
que sai de cena é o navegador injetar credencial pessoal no formulário do ERP.

### D4 — Ícone recortado do logotipo oficial, nunca redesenhado

Origem: `apps/web/src/assets/branding/logo-login.svg`, marcado "✅ Oficial" em
`apps/web/src/assets/branding/README.md` e usado por `LoginBrand.jsx` ("logo
oficial do Salutis Care OS").

O logotipo é um lockup (símbolo + "Salutis Care OS / INTELIGÊNCIA EM CUIDAR /
powered by ISA"). Em 16–48 px o letreiro é ilegível — lição que o próprio
repositório já registrou em `IconRegistry.js`, onde o ícone usado é o "símbolo
isolado do logotipo oficial (sem o texto... — ilegível no tamanho de ícone,
16px)". `make-icon.ps1` segue o mesmo critério: **recorta** o símbolo do ativo
oficial por detecção de conteúdo (bounding box + separação pelo vão vertical
entre símbolo e letreiro). Nada é redesenhado.

A rasterização do SVG usa o **Chromium já instalado**, em modo headless, com
fundo transparente — nenhum conversor externo é instalado.

### D5 — ICO híbrido: DIB até 64 px, PNG em 128/256

**Segundo achado real.** Um ICO 100% PNG é aceito pelo Explorer, mas
`System.Drawing.Icon` — que é como a bandeja WinForms carrega o ícone — **não
decodifica entradas PNG e devolve ruído** (verificado visualmente). O formato
híbrido é o que as ferramentas de ícone usam e funciona em todos os
consumidores.

### D6 — Bandeja: logo oficial + selo de estado

O ícone da bandeja passa a ser o logotipo oficial, com um selo circular
pequeno (34% do lado, canto inferior direito) na cor do estado do sistema.
Mantém a identidade visual **e** a leitura de saúde num relance, que era a
razão do ícone colorido anterior.

### D7 — Segunda instância do atalho abre o app, em vez de sair calada

A bandeja é instância única por raiz (mutex nomeado). Antes, um segundo clique
no ícone simplesmente encerrava o novo processo — e, se os serviços estivessem
parados, **nada acontecia**, o que é indistinguível de um atalho quebrado.
Agora a segunda instância executa a ação que o usuário pediu (`salutis app`,
idempotente: garante os serviços, espera o READY, reaproveita a janela se já
existir) e encerra, deixando a bandeja original no lugar.

### D8 — A janela não é um serviço supervisionado

`app` é um bloco próprio do registry, não uma entrada em `services`. A janela
não tem health check, não é reiniciada automaticamente e não afeta o estado
`READY` do sistema: é a interface que o usuário abre e fecha, não um processo
do ecossistema. Fechar a janela **não** derruba PocketBase, Vite ou ISA.

### D9 — Menu da bandeja fala a língua do produto, não da infraestrutura

A primeira versão do menu expunha, no nível principal, "Service Registry",
"Diagnóstico completo", "Logs" e "Abrir pasta do projeto". Isso descreve
corretamente o que o Launcher faz — e é exatamente o problema: quem abre o
menu quer **usar o Salutis**, não operar o orquestrador.

A hierarquia passa a ser:

```
[logo] SALUTIS CARE OS
 ● Sistema online — 2 de 2 serviços
 ────────────────────────
 Abrir Salutis (ação principal, em negrito)
 ────────────────────────
 Status do sistema ▸
 Serviços ▸
 Diagnóstico ▸
 ────────────────────────
 Abrir no navegador
 ────────────────────────
 Configurações ▸ → Avançado ▸
 ────────────────────────
 Ocultar ícone (manter o sistema no ar)
 Fechar Salutis
```

**Nenhuma capacidade foi removida.** Service Registry, pasta do projeto,
pasta de logs e terminal em todos os serviços continuam a um clique de
distância, dentro de `Configurações › Avançado`. Por serviço, "Ver registro
(log)" e "Abrir terminal técnico" ficam em `Diagnóstico`.

Dois detalhes de implementação que vieram de defeito observado, não de
preferência:

* **Cabeçalho e linha de estado são `ToolStripLabel`, não item desabilitado.**
 A escolha óbvia (`ToolStripMenuItem` com `Enabled = $false`) faz o WinForms
 renderizar a imagem em tons de cinza: o logo perdia a cor e o ponto de
 estado deixava de comunicar saúde — justamente a informação que a linha
 existe para dar.
* **Texto com acentuação correta.** Os arquivos `.ps1` são gravados em UTF-8
 **com BOM**, que é o que o PowerShell 5.1 exige para não interpretar o
 arquivo como ANSI. Sem o BOM o parser quebra na primeira acentuação; com
 ele, "Serviços", "Diagnóstico" e "Configurações" saem corretos na tela.

### D10 — Instância única por posse de mutex, não pelo `createdNew` do construtor

`New-Object System.Threading.Mutex($true, $nome, [ref] $criouNovo)` é o
padrão citado em toda a documentação, mas o `New-Object` do PowerShell não
devolve valor por `[ref]` de forma confiável. O efeito medido foi **duas
bandejas residentes ao mesmo tempo**.

A posse do mutex passa a ser o próprio teste:

```powershell
$script:Mutex = New-Object System.Threading.Mutex($false, $mutexNome)
$temPosse = $script:Mutex.WaitOne(0)
```

Determinístico e verificado: rajadas de 1, 2, 4 e 10 cliques no atalho
produzem exatamente um supervisor, um PocketBase, um Vite, uma janela e uma
bandeja.

### D11 — Rasterização: mestre vetorial verificado + reamostragem

O ideal seria rasterizar **cada** tamanho do ícone direto do vetor. Foi o que
se tentou primeiro. O único rasterizador disponível na máquina — Chromium
headless — mostrou-se instável por tamanho: numa amostragem controlada
(100, 120, 128, 130, 150, 200, 256 px) três tamanhos **não produziram arquivo
algum** e um saiu com a arte em escala errada (recorte do canto).

O pipeline final: o vetor já recortado no símbolo é rasterizado **uma vez** em
1024 px, o resultado passa por uma verificação geométrica de enquadramento
(o desenho tem de ocupar ≥ 70% da arte em cada eixo, com até 4 tentativas), e
os nove tamanhos saem daí por reamostragem bicúbica de alta qualidade — cada
um verificado de novo. É o que as ferramentas de ícone fazem, é
determinístico, e produz borda limpa em 16 px (validado visualmente nos 9
tamanhos).

### D12 — Janela nasce maximizada, por decisão declarada no registry

`app.janela.maximizada` (padrão `true`) faz o Chromium subir com
`--start-maximized`. `largura`/`altura` só entram em jogo quando
`maximizada` for explicitamente `false` — servem de recuo, não de padrão.

Por que não confiar no argumento: passar `--start-maximized` e ver o
processo nascer não prova nada. A verificação é feita com
`GetWindowPlacement` (`showCmd == 3` = SW_SHOWMAXIMIZED) somada a
`GetWindowRect` comparado com a área de trabalho do monitor. Uma janela
maximizada no Windows extrapola alguns pixels da área útil por causa das
bordas invisíveis, então a comparação tem tolerância de 16 px por eixo.

### D13 — Encerrar o navegador à força corrompe o armazenamento local

Esta é a correção mais importante da Fase 3.2 e vale registrar o modo de
falha por inteiro, porque ele é silencioso.

O Chromium não confirma o `localStorage` em disco a cada `setItem`: acumula
em lote e grava no log de escrita (WAL) do LevelDB. Encerrar o processo à
força no meio dessa gravação deixa um registro parcial no WAL. Na abertura
seguinte, o LevelDB detecta o checksum quebrado e **descarta tudo a partir
daquele ponto** — sem erro visível, sem aviso, para sempre. O sintoma para
o usuário é "o sistema não me mantém logado": o app grava a sessão, tudo
parece funcionar, e na próxima abertura a sessão sumiu.

Foi exatamente o que aconteceu com o perfil desta máquina: o log acusava
`dropping 10169 bytes; Corruption: checksum mismatch` a cada abertura.

Três decisões saíram daí:

1. **Toda saída do navegador é limpa.** O canal de depuração fecha a página
 (`/json/close`) e o Launcher espera o canal parar de responder — só então
 o navegador realmente saiu e confirmou o disco. Esperar o `exit` do
 processo devolvido pelo `spawn` não serve: o Edge repassa o trabalho e
 sai antes.
2. **Nenhum comando devolve o controle com o perfil ocupado.** Depois de
 fechar a janela, `salutis app --fechar` e `salutis conta` esperam sumir
 todo processo do navegador que aponte para o perfil. Voltar antes deixaria
 o comando seguinte abrir o mesmo perfil enquanto o anterior ainda grava.
3. **O dano é detectável e reparável.** `salutis diagnose` lê o `LOG` do
 LevelDB e informa o estado do armazenamento; `salutis app --reparar-perfil`
 reconstrói o banco preservando tudo que ainda for legível e move o
 diretório antigo para `leveldb.corrompido-<carimbo>` — nada é apagado.

### D14 — Operações de sessão rodam com o JavaScript da página desligado

`encerrarSessao` e o reparo abrem o app num Chromium efêmero com
`--blink-settings=scriptEnabled=false`. O documento carrega na origem certa
— e portanto enxerga o mesmo `localStorage` —, mas nenhuma linha do Salutis
executa. Sem isso, o `AuthContext` dispara `authRefresh()` no carregamento e
mexe no `localStorage` no meio da operação. A avaliação pelo CDP continua
funcionando porque não parte da página.

### D15 — A janela do Salutis nunca é encerrada em árvore

A D13 identificou o modo de falha (encerramento à força corrompe o WAL do
LevelDB) e corrigiu o caminho do logout, mas **não** a causa que reaparecia no
uso normal. A causa era `taskkill /T`.

`encerrarProcesso` mandava `taskkill /PID <pid> /T`, propagando o
encerramento para os processos filhos. Para uma árvore Node/npm (PocketBase,
Vite) isso é o correto e continua valendo. Para um Chromium é destrutivo, e
foi medido nesta máquina com a janela do Salutis carregada:

| Comando | Resultado |
|---|---|
| `taskkill /PID <janela>` | encerra limpo em **~1 s**, perfil liberado |
| `taskkill /PID <janela> /T` | derruba renderizadores e utilitários um a um, alguns recusam (`ERRO: o processo... não pôde ser finalizado`), a janela sobrevive **54 s** |

Como a janela de espera suave eram 4 s, o Launcher sempre escalava para
`taskkill /F /T` — matando o processo de armazenamento no meio da gravação.
Resultado: registro parcial no WAL e, a partir daí, descarte silencioso de
tudo que fosse gravado depois. O sintoma de ponta era o pior possível: o
usuário fazia login de verdade, usava o sistema, fechava, e na abertura
seguinte estava deslogado — sem nenhum erro em lugar nenhum.

A correção separa os dois casos. `encerrarProcesso` ganhou `arvore` e
`esperaSuaveMs`; os serviços continuam com o comportamento antigo. A janela
passa por `encerrarJanela`, que manda WM_CLOSE **apenas na janela**, espera
até 20 s antes de considerar forçar, e só devolve o controle quando nenhum
processo do navegador segura mais o perfil. Quando precisa forçar, avisa.

Medição depois da correção: 4 ciclos consecutivos de abrir/fechar pelo
Launcher, fechamento em ~5 s cada, **LevelDB íntegro nos quatro** e o dado
gravado antes do primeiro ciclo intacto no fim.

### D16 — "O canal calou" não é "acabou de gravar"

D13 e D15 corrigiram duas causas reais de corrupção do armazenamento, e
ainda faltava uma terceira — a que de fato derrubava as sessões de login
reais. Ela foi isolada instrumentando o WAL do LevelDB durante uma sessão
autenticada de verdade:

| Momento | WAL |
|---|---|
| Janela autenticada aberta | íntegro, 17 registros |
| Depois de fechar a janela (WM_CLOSE) | íntegro, 18 registros |
| Depois de `salutis conta sair` | **quebra em 17920 de 19275 bytes (93 %)** |

Ou seja: a sessão sobrevivia ao uso e ao fechamento, e morria no **logout**.

A causa: `encerrarSessao` fechava a página pelo canal de depuração e esperava
o canal parar de responder para então encerrar o processo. Mas o canal cai
quando o Chromium **começa** a desligar — a gravação do `localStorage`
termina depois disso, no processo de armazenamento. O `kill` caía exatamente
nesse intervalo e cortava a última escrita, que era justamente a remoção da
chave de autenticação. Resultado perverso: o logout dizia "1 chave removida",
a remoção era perdida, e o log ficava quebrado — de modo que o **login
seguinte**, gravado depois do ponto de quebra, também era descartado. Foi
isso que consumiu duas sessões reais durante a homologação.

Nem o `exit` do processo devolvido pelo `spawn` serve como sinal: o Edge
repassa o trabalho e sai antes. O único sinal confiável de que a gravação
terminou é **não haver mais nenhum processo do navegador com aquele perfil**.
É o que o Launcher espera agora, por até 30 s, e só então devolve o controle;
forçar ficou como último recurso, e avisando.

Medição depois da correção: 3 rodadas de semear/`conta sair`/conferir, WAL
íntegro em todas e a remoção persistindo em disco.

Regra geral que fica: **nenhum caminho do Launcher encerra um Chromium à
força enquanto houver alteração de armazenamento para preservar.** Os únicos
`kill` restantes são o caminho de erro (onde não há nada a preservar) e o
último recurso após o prazo, ambos sem `/T`.

### D17 — Um Chromium dirigido por CDP se desliga com `Browser.close`

Fechar a única página (`/json/close/<alvo>`) **não** encerra um Chromium que
tem `--remote-debugging-port`: o próprio canal de depuração o mantém vivo
sem aba nenhuma. Medido: o processo seguia de pé 26 s depois da leitura
terminar, com toda a árvore de filhos. Consequência prática — a espera por
"perfil livre" da D16 estourava sempre e caía no encerramento à força, ou
seja, reintroduzia exatamente o defeito que a D16 tinha acabado de corrigir.

`Browser.close`, enviado no WebSocket de nível de navegador
(`/json/version` → `webSocketDebuggerUrl`), é o desligamento limpo: fecha as
páginas, confirma o armazenamento e derruba os filhos. `salutis conta sair`
passou de 30 s + kill forçado para **6,6 s, limpo**.

Duas consequências que ficam no código:

- O `crashpad-handler` é excluído da contagem de "quem ainda segura o
 perfil". Ele sobrevive ao navegador de propósito e não toca no
 armazenamento; contá-lo fazia toda espera estourar.
- A verificação do reparo passou a abrir o banco uma vez a mais antes de
 diagnosticar. O `LOG` do LevelDB é escrito na ABERTURA, então diagnosticar
 logo após a regravação leria o estado anterior a ela — o reparo estava
 confirmando a si mesmo.

## Consequências

**Positivas.** O usuário abre "o Salutis", não "o Chrome no Salutis": janela
própria, título e ícone do produto, sem barra de endereços/abas/favoritos.
Sessão e armazenamento isolados do navegador pessoal. Fechar o Chrome pessoal
não afeta o ERP e vice-versa. O ícone oficial passa a valer no atalho, no
Menu Iniciar, na janela, na barra de tarefas, na aba do navegador e na
bandeja. Nenhuma dependência nova foi adicionada.

**Negativas / custos aceitos.**

- A moldura da janela ainda é a do Chromium (botões minimizar/maximizar/fechar
 do navegador). Não há moldura customizada sem um host próprio.
- O ícone da janela e da barra de tarefas vem do **favicon da página**, então
 depende de `apps/web/public/favicon.ico` — que passou a existir nesta frente
 (o `index.html` apontava para `/vite.svg`, arquivo que nunca existiu em
 `public/`, e a aba ficava com o ícone genérico do navegador).
- O perfil dedicado ocupa disco próprio (dezenas de MB de cache).
- Atualizações do Edge/Chrome podem, em tese, mudar o comportamento do modo
 app. É um risco baixo e conhecido: o modo `--app` é usado por PWAs há anos.

## Verificação

Executado ao vivo no Windows 11, com o Chrome pessoal aberto e com trabalho
em andamento (não foi fechado — a mesma propriedade foi provada sem destruir
a sessão do usuário):

- Janela do Salutis: `msedge.exe`, PID próprio, título "Login — Salutis Care
 OS", **sem barra de endereços, sem abas, sem favoritos**, ícone oficial na
 barra de título (captura de tela conferida).
- Árvores de processos disjuntas: binários diferentes, pais diferentes,
 perfis diferentes.
- **Teste decisivo do isolamento**: forçando o caminho Chrome
 (`app.navegador = "chrome"`), a janela do Salutis subiu como `chrome.exe`
 PID 21300 e o Chrome pessoal permaneceu PID 22948 — processos distintos,
 mesmo binário. Fechar a janela do Salutis deixou o Chrome pessoal com o
 mesmo PID e as mesmas 5 janelas.
- Sessão: perfil sobreviveu a fechar/reabrir (Local Storage e Cookies
 intactos, diretório reaproveitado, sem nova semeadura).
- Isolamento após a correção D3: zero credenciais no perfil dedicado.
- 4 cliques seguidos no atalho: 1 supervisor, 1 PocketBase, 1 Vite, 1 janela,
 1 bandeja.
- Regressão da ADR-001: START/STOP/RESTART, health checks, recovery
 automático, diagnose, console, logs sem segredos — tudo PASS.

### Fase 3.2

- **Abertura maximizada**: `GetWindowPlacement` devolveu `showCmd = 3`
 (MAXIMIZADA) e `GetWindowRect` 1938x1038 contra uma área de trabalho de
 1920x1020 — cobre a área útil, em modo `--app` e no perfil dedicado.
- **Menu da bandeja**: 271x305 a 100%, 330x339 a 125% (escala real desta
 máquina) e 388x413 a 150%, os três conferidos em captura de tela sem
 nenhum texto truncado, incluindo a linha de estado completa.
- **Sessão**: token de teste sobreviveu a um processo novo do navegador e a
 um ciclo completo de abrir/fechar a janela real.
- **Logout cirúrgico**: `salutis conta sair` removeu 1 chave de autenticação
 e preservou `dc_primary`, `dc_font` e uma chave de controle não
 relacionada — verificado lendo o `localStorage` com o JavaScript da página
 desligado, para que o próprio app não interferisse na medição.
- **Armazenamento**: perfil reparado (2 chaves preservadas) e mantido íntegro
 ao longo de toda a bateria de testes seguinte.

### Fase 3.4

- **Turnstile real ativo**: widget renderiza em `localhost:3001` e em
 `127.0.0.1:3001`, sem `Error: 110200`, depois da autorização dos hostnames
 no widget existente da Cloudflare.
- **Siteverify server-side comprovado**: com token inválido o PocketBase
 registra `token recusado pelo Cloudflare — errors=["invalid-input-response"]`.
 O código de erro é da própria Cloudflare, o que prova que a chamada saiu e
 que a Secret Key foi aceita (uma chave errada responderia
 `invalid-input-secret`).
- **Causa raiz da perda de sessão encontrada e corrigida** (D15): era
 `taskkill /T` na janela, não o logout.

### Fase 3.4 — sessão real

Com uma sessão autenticada de verdade, banco íntegro:

- **3 ciclos de fechar/abrir**: sessão `PRESENTE` nos três, mesmo registro,
 LevelDB íntegro, janela `MAXIMIZADA` (1938x1038), modo app, perfil
 dedicado, nenhum backup novo de corrupção.
- **Prova de que a autenticação é real, e não só um token parado em disco**:
 a validade do token AVANÇA entre os ciclos (23:24:05 → 23:36:38 →
 23:37:17). O `authRefresh()` roda no servidor, rotaciona o token e a
 gravação persiste.
- **Requisições observadas no boot**: `auth-refresh` 200 e
 `users/records/<id>` 200.
- **Logout cirúrgico**: 1 chave de autenticação removida; preservadas
 `dc_font`, `dc_primary`, `dc_pref_migrated_v2`, `dc_sidebar_collapsed` e
 `ce_pref_user_<id>`.
- **Troca de usuário**: sessão A `AUSENTE`, preferências intactas, janela
 reaberta na tela de login e maximizada.
- **Turnstile real**: o widget resolveu o desafio sozinho, exibindo
 "Sucesso!" — sem interação humana e sem `Error: 110200`.

### Fase 3.5 — o teste manual do usuário

O usuário reportou que, pelo fluxo real (abrir → login → fechar → abrir), o
sistema voltava à tela de login. A homologação automatizada dizia o
contrário. Os dois estavam certos, sobre coisas diferentes.

A sessão **não** era perdida. Decodificando o WAL do LevelDB registro a
registro, sem abrir o banco (para não alterar a evidência):

```
pocketbase_auth — 7 eventos no log
...
 => ULTIMA OPERACAO: GRAVACAO com valor de 955 bytes
 => a chave EXISTE no perfil
```

Armazenamento íntegro, mesmo perfil, nenhum logout depois do login. E a
prova de que a sessão era funcional: indo direto a `/dashboard`, a aplicação
renderizava a área autenticada **sem pedir senha**.

A causa era de rota: `App.jsx` manda `/` para `/login` sem consultar a
sessão, e `LoginPage` só navegava para `/dashboard` dentro do `handleSubmit`
— nada devolvia quem já estava autenticado. Como o Launcher abre o app em
`/`, toda abertura caía no formulário.

Fica registrado também um erro de método da fase anterior: eu usei o título
da janela como sinal de autenticação, e `Salutis Care OS` é apenas o título
padrão do `index.html`. Só dois títulos decidem — `Login — Salutis Care OS`
e `Dashboard Executivo · …`. As leituras "autenticado" dos ciclos 2 e 3 da
Fase 3.4 não provavam o que eu disse que provavam; o que de fato provava a
autenticação era a rotação do token entre os ciclos.
