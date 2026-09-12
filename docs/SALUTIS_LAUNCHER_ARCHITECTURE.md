# Salutis Launcher — arquitetura

> Documento técnico. Para uso operacional, ver
> [`SALUTIS_LAUNCHER.md`](SALUTIS_LAUNCHER.md). Para as decisões e suas
> alternativas descartadas, ver
> [`ADR-LAUNCHER-001`](architecture/ADR/ADR-LAUNCHER-001_Arquitetura_do_Salutis_Launcher.md)
> (orquestração) e
> [`ADR-LAUNCHER-002`](architecture/ADR/ADR-LAUNCHER-002_Janela_de_Aplicacao_e_Identidade_Visual.md)
> (janela de aplicação e identidade visual).

---

## 1. Princípio central

O Launcher é **infraestrutura**, não domínio. Ele sabe iniciar, supervisionar,
diagnosticar e encerrar processos; não sabe — e não pode passar a saber — o
que é paciente, plantão, contrato ou escala. Não há nenhuma dependência dele
para o código do ERP, e nenhuma do ERP para ele.

Consequência prática: adicionar um agente residente novo é **acrescentar um
objeto JSON no Service Registry**, não alterar o Launcher.

## 2. Componentes

```
tools/launcher/
├── services.json Service Registry (declarativo, versionado)
├── salutis.mjs Entrada da CLI
├── src/
│ ├── config.mjs Resolução de raiz + carga/validação do registry
│ ├── state.mjs state.json (durável) e status.json (snapshot)
│ ├── log.mjs Log com redação de segredos + rotação
│ ├── proc.mjs Spawn, identidade de PID, portas, encerramento
│ ├── health.mjs Health checks http / tcp / process
│ ├── ipc.mjs Canal de controle (named pipe + token)
│ ├── supervisor.mjs Process/Dependency/Health/Restart/Status Manager
│ ├── appwindow.mjs Janela de aplicação (Chromium em modo app)
│ ├── diagnose.mjs Relatório de diagnóstico (somente leitura)
│ ├── cli.mjs Comandos e apresentação
│ └── daemon.mjs Entrada do supervisor como processo próprio
├── bin/
│ ├── salutis.cmd Atalho de linha de comando
│ ├── SalutisLauncher.vbs Inicializador silencioso (wscript, sem janela)
│ └── SalutisTray.ps1 Bandeja + menu de contexto (WinForms)
├── install/ Atalho do Windows, inicialização automática, ícone
└── assets/
 ├── salutis.ico Ícone oficial (gerado por install/make-icon.ps1 a
 │ partir do logotipo do produto; ICO híbrido:
 │ DIB 16-64 px + PNG 128/256)
 └── salutis-256.png Mesmo símbolo em PNG (vira o favicon do app)
```

Zero dependências de npm: só APIs nativas do Node e do Windows. Isso é
deliberado — o orquestrador não pode depender de um `npm install`
bem-sucedido para conseguir subir ou diagnosticar o ambiente que orquestra.

## 3. Topologia de processos

```
 ícone / salutis.cmd / npm run salutis:start
 │
 ▼
 CLI (efêmera)
 │ named pipe + token
 ▼
 SUPERVISOR (1 processo Node, sem janela)
 │ spawn(windowsHide, stdio=pipe)
 ┌─────────────────┼──────────────────┬─────────────────┐
 ▼ ▼ ▼ ▼
 PocketBase Vite (web) ISA runtime IOPS worker
:8091:3001:8095:9301
```

Ao lado — e deliberadamente **fora** dessa árvore — está a janela de
aplicação:

```
 salutis app ──▶ Chromium (Edge/Chrome) --app --user-data-dir=<perfil>
 │
 └── http://127.0.0.1:3001/ (só depois do READY)
```

Ela não é um serviço: não tem health check, não é reiniciada e não entra no
cálculo do estado do sistema. Fechá-la não derruba nada; derrubar os serviços
não a fecha. Ver `ADR-LAUNCHER-002`.

A bandeja (PowerShell/WinForms) **não** participa desse fluxo: ela lê
`status.json` e dispara comandos da CLI. Se a bandeja morrer, nada acontece
com os serviços.

## 4. Ciclo de partida

```
FASE 1 Infraestrutura pocketbase
 ↓ health check HTTP obrigatório
FASE 2 Backend/Frontend web
 ↓
FASE 3 Agentes/Runtimes isa, iops-worker
 ↓
FASE 4 Verificação status geral
 READY | PARTIAL | DEGRADED
```

A ordem vem de uma **ordenação topológica real** de `dependsOn`, com
`startupOrder` só desempatando. Um serviço só é iniciado depois que todas as
suas dependências estão `ONLINE` — e "ONLINE" significa **health check
aprovado**, nunca "o processo foi criado". Se uma dependência demora, o
dependente espera até `startupTimeoutMs`; se ela nunca sobe, o dependente vai
para `FAILED` com o motivo explícito, e o sistema **não** é declarado pronto.

## 5. Idempotência e propriedade de processo

Duas regras que se sustentam mutuamente:

**Antes de iniciar**, o Launcher roda o health check. Se o serviço já
responde, ele é **adotado**: o PID é descoberto pela porta e registrado como
`gerenciado: false`. Nenhum processo novo é criado. Isso vale inclusive para
um `npm run dev` que o desenvolvedor já tinha aberto num terminal.

**Antes de encerrar**, o Launcher exige três condições: o PID está em
`state.json`, está marcado `gerenciado: true`, e a **identidade do processo
ainda confere** (executável e horário de criação, consultados via
`Win32_Process`) — defesa contra o reuso de PID pelo Windows. Qualquer
divergência: o processo é **preservado** e reportado, nunca encerrado.

Consequência: `salutis stop` nunca derruba o ambiente de teste isolado
(`tools/test-env`, portas 8191/3111), nem um servidor de outro checkout, nem
nada que o operador tenha subido à mão.

Conflito de porta segue a mesma regra: se alguém escuta na porta mas não
responde ao health check, o serviço vai a `FAILED` com "porta X ocupada por
PID Y — nada foi encerrado". O Launcher não "limpa" a porta.

## 6. Reinício controlado

```
ONLINE ──falha de health (2 ciclos) ou exit inesperado──▶ FAILED
 ▲ │
 │ backoff 2s/6s/15s│ (≤ 3 tentativas)
 └──────────── health check aprovado ◀──── STARTING ◀──────┘

esgotou as tentativas ──▶ FAILED terminal (não tenta mais)
60s contínuos em ONLINE ──▶ contador de tentativas zerado
```

Cada spawn recebe um número de **geração**. O evento `exit` de um processo
que o Launcher acabou de encerrar de propósito chega de forma assíncrona; sem
esse número, ele seria lido como queda inesperada e dispararia um reinício
concorrente com a partida deliberada — defeito real observado e corrigido
durante a validação do `restart`.

## 7. Execução silenciosa

Três camadas, cada uma resolvendo um jeito diferente de o Windows abrir
janela:

1. **Atalho → `wscript.exe` → `.vbs` → `Shell.Run(..., 0, False)`.** Chamar
 `powershell -WindowStyle Hidden` direto de um atalho ainda pisca um
 console; por `wscript` não pisca.
2. **Bandeja → serviços:** `ProcessStartInfo` com `CreateNoWindow = true` e
 `UseShellExecute = false`.
3. **Supervisor → filhos:** `spawn(..., { windowsHide: true, shell: false })`,
 com `stdout`/`stderr` em pipe.

O `shell: false` é também uma decisão de segurança: nenhum comando é montado
por concatenação de string, então caminho com espaço, acento ou aspas nunca
vira injeção.

Para o console de *diagnóstico* (§14 do enunciado) o efeito desejado é o
oposto — uma janela visível. Aí há um detalhe do Windows: `detached` no Node
equivale a `DETACHED_PROCESS`, que deixa o filho **sem console nenhum**, não
cria uma janela nova. Quem cria o console é o `start` do `cmd`; e para não
depender do parser de aspas do `cmd`, o único argumento variável que
atravessa ele é o **caminho** de um `.ps1` gerado pelo Launcher (o conteúdo,
com os valores do registry, vai para arquivo — nunca para a linha de comando).

## 8. Segredos

Serviços reais do ecossistema imprimem segredo no próprio stdout — o runtime
da ISA loga o token de API gerado no boot. Como o Launcher passou a capturar
essa saída em arquivo, ele passou a ser responsável por não materializar
segredo em disco.

Toda linha que entra em qualquer log passa por `redigirLinha` antes da
escrita: chaves `sk-ant-*`, `Bearer`, `Authorization`, qualquer
`<algo>password|senha|secret|token|api_key|encryption_key|credential<algo> =
valor`, e frases em linguagem natural terminando em `...: <valor>`. Uma lista
curta de palavras (`cannot`, `blank`, `missing`, `invalido`…) evita destruir
a mensagem de erro que o operador precisa ler — `password: cannot be blank`
continua legível.

O Launcher lê `.env` apenas para injetar no ambiente do processo filho
(mesmo mecanismo do `apps/pocketbase/scripts/start-with-env.mjs` já existente). Nenhum valor
lido volta para o chamador, para `state.json`, para `status.json` ou para
log.

O canal de controle é um **named pipe** (`\\.\pipe\salutis-launcher-<hash da
raiz>`), não uma porta TCP: não acrescenta superfície de rede. O nome deriva
da raiz, então dois checkouts nunca comandam o supervisor um do outro. Como
named pipes no Windows são acessíveis a outros processos locais, toda
requisição carrega um token de `.salutis-launcher/control.token` (comparado
com `timingSafeEqual`).

## 8.1 Janela de aplicação e isolamento de sessão

A janela é um Chromium já instalado (Edge por padrão) em modo `--app` com
`--user-data-dir` próprio. O `--user-data-dir` é o mecanismo de isolamento: o
Chromium separa instâncias por **diretório de perfil**, não por executável —
duas instâncias com perfis diferentes são árvores de processos independentes,
mesmo sendo o mesmo binário. Daí decorrem, sem esforço adicional, a sessão
separada, o "fechar um não fecha o outro" e a ausência de dependência do
navegador pessoal.

Dois detalhes que só apareceram na execução real e viraram código:

- **Importação automática do Edge.** Com um diretório de perfil vazio, o Edge
 copia senhas, favoritos e histórico do perfil pessoal para dentro dele —
 `--no-first-run` apenas esconde a interface de primeiro uso. O Launcher
 **semeia** o perfil na criação (sentinela `First Run` + `Default/Preferences`
 válido, com gerenciador de senhas e autopreenchimento desligados), o que faz
 o navegador tratá-lo como perfil já existente. Verificado depois da
 correção: zero credenciais no perfil dedicado.
- **`System.Drawing.Icon` não lê ICO com entradas PNG.** O ícone da bandeja
 saía como ruído. O ICO passou a ser híbrido: DIB até 64 px (compatível com
 tudo, inclusive WinForms) e PNG em 128/256.

## 9. Estado e observabilidade

`state.json` é a verdade **mínima e durável**: só quem o Launcher iniciou,
com a identidade necessária para encerrar com segurança. É o que faz
`salutis stop` funcionar mesmo depois de o supervisor ter sido morto à força.

`status.json` é o snapshot **legível**, reescrito a cada ciclo de saúde
(2 s). Existe para que a bandeja e o `status` não precisem sondar nada quando
o supervisor já está sondando. Escrita atômica (`.tmp` + rename), para que um
leitor concorrente nunca veja JSON pela metade.

Juntos respondem, a qualquer momento: o que está rodando, o que não está, por
quê, sob qual PID, em que porta, desde quando, com qual latência de health
check, quantas vezes reiniciou e qual foi o último erro.

## 10. Degradação prevista

O Launcher funciona em três níveis, do mais completo ao mais degradado:

| Situação | O que ainda funciona |
| --- | --- |
| Supervisor ativo | Tudo: start/stop/restart, supervisão, auto-restart, status ao vivo. |
| Supervisor morto, serviços de pé | `status` e `diagnose` sondam ao vivo; `stop` encerra pelo `state.json`; `start` readota o que estiver saudável. |
| Serviço ausente no checkout | `UNAVAILABLE` com a lista do que falta; o resto do sistema sobe normalmente e o status diz `PARTIAL`. |

## 11. Limites deliberados

- **Um supervisor por raiz.** Não há coordenação entre checkouts, por
 desenho: cada um é um ambiente independente.
- **Sem banco de dados, sem servidor HTTP próprio, sem serviço do Windows,
 sem Electron.** Ver ADR-LAUNCHER-001 para o porquê de cada descarte.
- **Encerramento no Windows é `taskkill` (tentativa suave, depois `/F`).** O
 Windows não tem sinal equivalente a `SIGTERM` para processo de console sem
 janela. A ordem inversa de dependências garante que ninguém está escrevendo
 através de um serviço já derrubado, e o SQLite do PocketBase é resiliente a
 encerramento abrupto (journal/WAL).
