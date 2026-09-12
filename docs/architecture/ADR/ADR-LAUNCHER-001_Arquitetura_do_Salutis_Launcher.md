# ADR-LAUNCHER-001 — Arquitetura do Salutis Launcher

- **Status:** Aceito
- **Data:** 09/09/2026
- **Escopo:** infraestrutura/orquestração local. Não toca em regra de negócio,
 contrato, banco, workflow, agente, prompt ou memória de agente.
- **Documentos relacionados:** [`docs/SALUTIS_LAUNCHER.md`](../../SALUTIS_LAUNCHER.md),
 [`docs/SALUTIS_LAUNCHER_ARCHITECTURE.md`](../../SALUTIS_LAUNCHER_ARCHITECTURE.md)

---

## Contexto

Subir o ecossistema Salutis Care OS exigia abrir vários terminais e lembrar
comandos diferentes: `npm run dev` (PocketBase + Vite via `concurrently`),
o runtime da ISA (`isaRealApiBootstrap.mjs`), o worker de fila do IOPS
(`src/index.js`), cada um com sua janela de PowerShell permanentemente
aberta. Não havia visão única de "o que está no ar", nem recuperação
automática, nem lugar padronizado para log de serviço.

A auditoria do ambiente (feita antes de qualquer implementação) estabeleceu
três fatos que restringem o desenho:

1. **Não existe um processo por agente de domínio.** ICRM, ICON, IPAD, IESC e
 IOPS são módulos carregados dentro do processo da ISA. O único agente com
 processo residente próprio é o worker de fila do IOPS. A lista de agentes
 "DC-*" mencionada no pedido original **não existe no código** — a
 taxonomia real é ISA / IRMA / ISEC / agentes de domínio.
2. **Nem todo serviço existe em todo checkout.** `apps/agent-runtime` e
 `apps/agent-os-core` existem em alguns branches/worktrees e não em outros.
 O orquestrador precisa distinguir "não existe aqui" de "existe e quebrou".
3. **Há processos de terceiros legítimos no mesmo host**: o ambiente de teste
 isolado (`tools/test-env`, portas 8191/3111), o servidor do site
 institucional, outros checkouts. Nenhum deles pode ser encerrado por
 engano.

## Decisões

### D1 — Camada de orquestração, não substituição

O Launcher roda **sobre** o ambiente existente. Nenhum script atual foi
alterado: `npm run dev`, `npm run testenv:*` e os `.bat` de homologação
continuam idênticos. O Launcher reproduz **os mesmos comandos** que esses
scripts executam.

*Alternativa descartada:* refatorar `npm run dev` para delegar ao Launcher.
Ganho nulo e risco alto de quebrar fluxos de trabalho em andamento.

### D2 — Node.js sem dependências, e não Electron/Tauri/serviço do Windows

O núcleo é Node puro (APIs nativas), reaproveitando o runtime que o projeto
já exige. Consequência importante: o orquestrador **não depende de um
`npm install` bem-sucedido** para conseguir subir ou diagnosticar o ambiente
que ele orquestra.

*Alternativas descartadas:* Electron (dezenas de MB e um segundo runtime só
para desenhar um ícone); serviço do Windows (exige administrador, é invisível
para quem não souber onde procurar, e não combina com um ambiente de
desenvolvimento); PM2 (dependência externa, modelo de processo próprio,
sobreposto ao que precisamos).

### D3 — Bandeja em PowerShell + WinForms

A interface é `NotifyIcon` do WinForms via PowerShell — já presente em
qualquer Windows, sem build, sem dependência. Ela é **apresentação pura**:
lê `status.json` e dispara comandos da CLI. Se morrer, nenhum serviço é
afetado.

*Alternativa descartada:* interface web servida pelo próprio Launcher —
acrescentaria um servidor HTTP e uma porta ao ambiente, exatamente o que a
frente pedia para evitar.

### D4 — Service Registry declarativo

Todo conhecimento sobre serviços vive em `tools/launcher/services.json`
(versionado) + `services.local.json` (override local, não versionado). O
código do Launcher não menciona nenhum serviço pelo nome.

Adicionar um agente residente = acrescentar um objeto JSON. A carga valida
caminhos (relativos e **dentro** da raiz), health check (**loopback
obrigatório**), ausência de ciclos e de ids duplicados — e recusa iniciar se
algo estiver errado, em vez de falhar no meio da subida.

### D5 — Propriedade de processo explícita e fail-safe

O Launcher só encerra um processo se as três condições valerem: está em
`state.json`, marcado `gerenciado: true`, e a identidade do PID ainda confere
(executável + horário de criação via `Win32_Process`, contra reuso de PID).
Qualquer divergência: **preserva e reporta**.

Simetricamente, antes de iniciar ele roda o health check e **adota** o que já
estiver saudável, inclusive processo iniciado fora do Launcher. Porta ocupada
por processo que não responde vira `FAILED` com o PID identificado — nunca um
`kill` "para liberar".

*Alternativa descartada:* matar por porta/nome de imagem. Simples de escrever
e capaz de derrubar o ambiente de teste isolado de outra sessão.

### D6 — Health check é a definição de "pronto"

"Processo criado" nunca conta como serviço no ar. Cada serviço declara seu
health check (`http` / `tcp` / `process`), e um dependente só parte quando as
dependências estão `ONLINE` de fato. Isso é o que impede o sistema de ser
declarado `READY` prematuramente quando o PocketBase demora a subir.

### D7 — Reinício com teto, e `UNAVAILABLE` ≠ `FAILED`

Backoff 2 s / 6 s / 15 s, no máximo 3 tentativas, depois `FAILED` terminal;
contador zerado após 60 s contínuos em `ONLINE`. Serviço ausente no checkout
é `UNAVAILABLE` e **nunca** entra na política de reinício — sem isso o
Launcher tentaria eternamente reiniciar algo que não existe ali.

### D8 — Named pipe com token para o canal de controle

Controle por named pipe local (`\\.\pipe\salutis-launcher-<hash da raiz>`),
não por porta TCP: não acrescenta superfície de rede. O nome deriva da raiz,
isolando checkouts entre si. Como named pipes são acessíveis a outros
processos locais no Windows, toda requisição carrega um token de
`.salutis-launcher/control.token`, comparado com `timingSafeEqual`.

### D9 — Redação de segredos no caminho de escrita do log

Serviços reais imprimem segredo em stdout (o runtime da ISA loga o token de
API gerado no boot). Como o Launcher passou a capturar essa saída em arquivo,
a redação acontece **antes da escrita**, por padrão de texto — nunca por
lista de valores conhecidos, que exigiria manter segredos em memória.

### D10 — Inicialização com o Windows por atalho em *Inicializar*, desligada por padrão

Atalho na pasta *Inicializar* do usuário: reversível, visível no Gerenciador
de Tarefas, sem privilégio de administrador. Não é ativado por nenhum outro
script — subir o ecossistema inteiro a cada boot é decisão do operador.

*Alternativas descartadas:* chave `Run` do registro (invisível e mais difícil
de reverter à mão); Tarefa Agendada (mais poderosa, mas opaca para o usuário
final e desnecessária aqui).

## Consequências

**Positivas.** Um clique sobe o ecossistema sem nenhuma janela; status,
logs e console por serviço a dois cliques; queda de serviço é detectada e
recuperada sozinha; nada de terceiros é encerrado por acidente; um agente
novo entra por configuração; o Launcher funciona (degradado, mas útil) mesmo
sem supervisor no ar.

**Negativas / custos aceitos.**

- Encerramento no Windows termina em `taskkill /F` quando o pedido suave é
 ignorado — o Windows não oferece equivalente a `SIGTERM` para processo de
 console sem janela. Mitigado pela ordem inversa de dependências e pela
 resiliência do SQLite.
- A bandeja em PowerShell aparece no Gerenciador de Tarefas como
 `powershell.exe`, o que é menos legível que um executável próprio.
- A verificação de identidade de PID usa `Get-CimInstance Win32_Process`
 (~300 ms). Só ocorre em parada e diagnóstico, não no ciclo de saúde.
- Um segundo supervisor por raiz é impedido pelo named pipe, mas dois
 checkouts do repositório configurados para a **mesma** raiz externa via
 `SALUTIS_ROOT` compartilhariam estado — cenário possível e documentado, não
 bloqueado por código.

## Verificação

Validado com processos reais (PocketBase 8091 e Vite 3001 neste checkout):
partida do zero, partida com o sistema parcialmente no ar (PocketBase subido
por `npm run dev` externo → adotado, sem duplicata), partida repetida sem
duplicação, queda forçada com recuperação automática, falha persistente com
teto de tentativas respeitado, parada em ordem inversa preservando processo
externo, `restart` sem afetar dependências saudáveis, consoles de
diagnóstico, logs sem segredo, e atalho do Windows abrindo tudo sem nenhuma
janela.

O caminho de serviço no formato da ISA (`kind: node` + `nodeArgs` com
`--env-file-if-exists` + health HTTP com partida lenta) foi exercitado com um
serviço de teste equivalente, incluindo partida atrasada e falha persistente.
A partida do runtime real da ISA **não foi executada nesta sessão**: ela
exige o checkout que contém `apps/agent-runtime` e sobe o PocketBase de
desenvolvimento real, cujo hook `reconciliacao-ativacao` grava em dados
operacionais — fora do escopo desta frente de infraestrutura. A detecção do
serviço nesse checkout foi verificada em modo somente leitura.
