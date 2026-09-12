// appwindow.mjs — Salutis Launcher: janela de aplicacao do Salutis Care OS.
//
// DECISAO (ver ADR-LAUNCHER-002): a janela e um Chromium ja instalado na
// maquina (Edge por padrao, Chrome como alternativa) rodando em MODO APP
// com PERFIL PROPRIO. Nao e "abrir o Chrome do usuario":
//
//   * `--app=<url>`          janela sem barra de enderecos, sem abas, sem
//                            favoritos; titulo e icone vem da propria pagina.
//   * `--user-data-dir=<p>`  perfil dedicado do Salutis. Isso troca o
//                            processo-navegador inteiro: cookies,
//                            localStorage, sessionStorage, IndexedDB, cache
//                            e sessao ficam nesse diretorio e NAO tem
//                            nenhuma relacao com o perfil pessoal. Como a
//                            arvore de processos tambem e outra, fechar o
//                            Chrome pessoal nao encosta na janela do Salutis
//                            (e vice-versa).
//
// O Launcher nunca abre a janela antes de o servico do frontend estar
// ONLINE — quem espera pelo READY e o chamador (cli.mjs), usando o mesmo
// health check dos demais servicos.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { LauncherError, ROOT } from './config.mjs';
import { atualizarEstado, lerEstado } from './state.mjs';
import { descreverProcessos, encerrarProcesso, listarProcessos, listarProcessosAsync, processoVivo, trazerParaFrente } from './proc.mjs';

/** Chromium conhecidos, em ordem de preferencia dentro de cada familia. */
const NAVEGADORES = {
  edge: {
    rotulo: 'Microsoft Edge',
    executavel: 'msedge.exe',
    candidatos: [
      ['ProgramFiles(x86)', 'Microsoft\\Edge\\Application\\msedge.exe'],
      ['ProgramFiles', 'Microsoft\\Edge\\Application\\msedge.exe'],
      ['LOCALAPPDATA', 'Microsoft\\Edge\\Application\\msedge.exe'],
    ],
  },
  chrome: {
    rotulo: 'Google Chrome',
    executavel: 'chrome.exe',
    candidatos: [
      ['ProgramFiles', 'Google\\Chrome\\Application\\chrome.exe'],
      ['ProgramFiles(x86)', 'Google\\Chrome\\Application\\chrome.exe'],
      ['LOCALAPPDATA', 'Google\\Chrome\\Application\\chrome.exe'],
    ],
  },
};

// Edge primeiro: vem instalado em toda instalacao de Windows 10/11, entao a
// janela do Salutis nao depende de o usuario ter Chrome — e, com isso, o
// binario do navegador pessoal nem chega a ser envolvido no caminho normal.
const ORDEM_PADRAO = ['edge', 'chrome'];

function caminhoDoNavegador(familia) {
  const definicao = NAVEGADORES[familia];
  if (!definicao) return null;
  for (const [variavel, relativo] of definicao.candidatos) {
    const base = process.env[variavel];
    if (!base) continue;
    const completo = path.join(base, relativo);
    if (existsSync(completo)) return { familia, rotulo: definicao.rotulo, caminho: completo, executavel: definicao.executavel };
  }
  return null;
}

/**
 * Resolve o Chromium a usar. `preferencia`: 'auto' | 'edge' | 'chrome'.
 * Retorna null quando nenhum esta instalado (o chamador cai para o
 * navegador padrao do sistema, com aviso).
 */
export function resolverNavegador(preferencia = 'auto') {
  const ordem = preferencia && preferencia !== 'auto'
    ? [preferencia, ...ORDEM_PADRAO.filter((item) => item !== preferencia)]
    : ORDEM_PADRAO;
  for (const familia of ordem) {
    const encontrado = caminhoDoNavegador(familia);
    if (encontrado) return encontrado;
  }
  return null;
}

export function listarNavegadoresDisponiveis() {
  return ORDEM_PADRAO.map((familia) => caminhoDoNavegador(familia)).filter(Boolean);
}

// Preferencias semeadas na CRIACAO do perfil. Dois objetivos distintos:
//
//  1. IMPEDIR A IMPORTACAO AUTOMATICA. Achado real desta frente: com um
//     diretorio de perfil vazio, o Edge executa a importacao de primeiro uso
//     e COPIA para dentro dele as senhas, favoritos e historico do perfil
//     pessoal (verificado: "Login Data" 81 KB, "Bookmarks" 16 KB, "History"
//     270 KB, e o formulario de login do Salutis chegou preenchido com a
//     credencial pessoal do usuario). `--no-first-run` sozinho nao evita
//     isso — ele so esconde a interface. O que evita e o perfil JA EXISTIR
//     do ponto de vista do navegador: sentinela "First Run" + um
//     `Default/Preferences` valido antes do primeiro lancamento.
//
//  2. DESLIGAR o gerenciador de senhas e o preenchimento automatico DENTRO
//     da janela do Salutis. A autenticacao do sistema continua exatamente a
//     mesma — o que sai de cena e o navegador injetar credencial nela.
const PREFERENCIAS_INICIAIS = {
  credentials_enable_service: false,
  credentials_enable_autosignin: false,
  autofill: { profile_enabled: false, credit_card_enabled: false },
  profile: { password_manager_enabled: false, name: 'Salutis Care OS', exit_type: 'Normal' },
  browser: { has_seen_welcome_page: true, show_home_button: false },
  bookmark_bar: { show_on_all_tabs: false },
  distribution: {
    import_bookmarks: false,
    import_history: false,
    import_search_engine: false,
    import_home_page: false,
    make_chrome_default: false,
    skip_first_run_ui: true,
    do_not_create_desktop_shortcut: true,
    do_not_create_quick_launch_shortcut: true,
    do_not_launch_chrome: true,
  },
};

/**
 * Prepara o diretorio de perfil da janela do Salutis. Idempotente: so
 * escreve o que ainda nao existe, para nunca sobrescrever preferencia que o
 * usuario tenha mudado dentro da janela.
 */
export function garantirPerfil(perfil) {
  const novo = !existsSync(perfil);
  if (novo) mkdirSync(perfil, { recursive: true });

  const sentinela = path.join(perfil, 'First Run');
  if (!existsSync(sentinela)) writeFileSync(sentinela, '', 'utf8');

  const padrao = path.join(perfil, 'Default');
  if (!existsSync(padrao)) mkdirSync(padrao, { recursive: true });
  const preferencias = path.join(padrao, 'Preferences');
  if (!existsSync(preferencias)) {
    writeFileSync(preferencias, JSON.stringify(PREFERENCIAS_INICIAIS), 'utf8');
  }
  return { perfil, novo };
}

/**
 * Processo-navegador da janela do Salutis, se houver.
 *
 * Filtro em duas partes porque o Chromium cria dezenas de processos filhos
 * que repetem `--user-data-dir` na linha de comando: o processo-navegador e
 * o unico que tem `--app=` e NAO tem `--type=` (renderer, gpu, utility etc.
 * sempre tem).
 */
export function janelaAberta(app, { usarCache = true } = {}) {
  // Caminho rapido: o PID real da janela, descoberto e memorizado na ultima
  // varredura. A varredura WMI custa ~740 ms; `processoVivo` custa
  // microssegundos. So caimos na varredura quando o cache nao serve — o que
  // e obrigatorio porque o Edge frequentemente relanca a si mesmo com outro
  // PID (`--edge-skip-compat-layer-relaunch`).
  if (usarCache) {
    const memorizado = lerEstado().appWindow ?? null;
    if (memorizado?.pid && memorizado.perfil === path.resolve(app.perfil) && processoVivo(memorizado.pid)) {
      return { pid: memorizado.pid, executavel: memorizado.executavel ?? null, linhaDeComando: null, doCache: true };
    }
  }

  const perfil = path.resolve(app.perfil).toLowerCase();
  const executaveis = [...new Set(ORDEM_PADRAO.map((familia) => NAVEGADORES[familia].executavel))];
  for (const processo of listarProcessos(executaveis)) {
    const linha = (processo.commandLine ?? '').toLowerCase();
    if (!linha.includes('--app=')) continue;
    if (linha.includes('--type=')) continue;
    if (!linha.includes(perfil)) continue;
    if (!processoVivo(processo.pid)) continue;
    memorizarJanela(app, processo.pid, processo.name);
    return { pid: processo.pid, executavel: processo.name, linhaDeComando: processo.commandLine };
  }
  esquecerJanela();
  return null;
}

/**
 * Igual a `janelaAberta`, sem bloquear. Existe para que a deteccao (consulta
 * WMI, ~680 ms) rode EM PARALELO com a subida dos servicos, em vez de somar
 * ao cold start: quando os servicos ficam prontos, a resposta ja chegou.
 */
export async function janelaAbertaAsync(app) {
  const memorizado = lerEstado().appWindow ?? null;
  if (memorizado?.pid && memorizado.perfil === path.resolve(app.perfil) && processoVivo(memorizado.pid)) {
    return { pid: memorizado.pid, executavel: memorizado.executavel ?? null, linhaDeComando: null, doCache: true };
  }
  const perfil = path.resolve(app.perfil).toLowerCase();
  const executaveis = [...new Set(ORDEM_PADRAO.map((familia) => NAVEGADORES[familia].executavel))];
  for (const processo of await listarProcessosAsync(executaveis)) {
    const linha = (processo.commandLine ?? '').toLowerCase();
    if (!linha.includes('--app=')) continue;
    if (linha.includes('--type=')) continue;
    if (!linha.includes(perfil)) continue;
    if (!processoVivo(processo.pid)) continue;
    memorizarJanela(app, processo.pid, processo.name);
    return { pid: processo.pid, executavel: processo.name, linhaDeComando: processo.commandLine };
  }
  esquecerJanela();
  return null;
}

function memorizarJanela(app, pid, executavel) {
  try {
    atualizarEstado((estado) => {
      estado.appWindow = { pid, executavel: executavel ?? null, perfil: path.resolve(app.perfil) };
    });
  } catch { /* cache e conveniencia: nunca pode quebrar a abertura */ }
}

function esquecerJanela() {
  try {
    atualizarEstado((estado) => { delete estado.appWindow; });
  } catch { /* idem */ }
}

/**
 * Abre (ou traz para a frente) a janela do Salutis.
 * Nunca recebe segredo: os unicos argumentos variaveis sao a URL loopback e
 * o caminho do perfil.
 */
export function abrirJanela(app, { preferencia = app.navegador, forcarNova = false, existenteJaVerificada } = {}) {
  const existente = forcarNova ? null : (existenteJaVerificada !== undefined ? existenteJaVerificada : janelaAberta(app));
  if (existente) {
    const focou = trazerParaFrente(existente.pid);
    return { acao: focou ? 'focada' : 'ja-aberta', pid: existente.pid, focou };
  }

  const navegador = resolverNavegador(preferencia);
  if (!navegador) {
    throw new LauncherError(
      'nenhum Chromium (Microsoft Edge ou Google Chrome) foi encontrado para abrir a janela do Salutis.',
      { code: 'NO_APP_BROWSER', hint: 'Use "salutis open --navegador" para abrir no navegador padrao do sistema.' },
    );
  }

  garantirPerfil(app.perfil);
  const argumentos = [
    `--app=${app.url}`,
    `--user-data-dir=${app.perfil}`,
    '--no-first-run',
    '--no-default-browser-check',
    // Nenhuma conta de navegador entra nesta janela: sem sync, nao ha como
    // a sessao pessoal (favoritos, senhas, historico) chegar aqui por
    // sincronizacao, nem a sessao do Salutis vazar para fora.
    '--disable-sync',
    '--disable-features=Translate',
    // Quando a janela nasce COMPLETAMENTE coberta por outra (o usuario manda
    // abrir e volta para o aplicativo maximizado em que estava), o detector
    // de oclusao do Chromium marca o documento como `visibilityState=hidden`
    // e estrangula o renderizador: prioridade rebaixada, temporizadores
    // limitados e `requestAnimationFrame` suspenso. Medido nesta maquina, na
    // cadeia real do Launcher: um laco aritmetico puro passa de 3 ms para
    // 18-28 ms, o conteudo da rota demora 4,1 s em vez de 2,3 s, e o titulo
    // da janela (que o Helmet aplica via rAF) so aparece quando a janela
    // deixa de estar coberta.
    //
    // Esta janela e de aplicacao dedicada, nao uma aba de navegacao: manter
    // o renderizador em prioridade normal enquanto ela esta coberta e o
    // comportamento desejado — e tambem o que mantem as assinaturas de tempo
    // real do Salutis em dia. O flag NAO rouba o foco do usuario; a janela
    // continua nascendo atras se ele estiver usando outro aplicativo.
    '--disable-backgrounding-occluded-windows',
    // Abertura MAXIMIZADA: `--start-maximized` e o mecanismo do proprio
    // Chromium para nascer ocupando a area de trabalho do monitor ativo. Ele
    // tem precedencia sobre o tamanho memorizado no perfil — sem isso, a
    // janela reabriria no ultimo tamanho/posicao. `--window-size` continua
    // disponivel para quem preferir um tamanho fixo (maximizada: false).
    ...(app.janela?.maximizada === false
      ? [`--window-size=${app.janela.largura ?? 1440},${app.janela.altura ?? 900}`]
      : ['--start-maximized']),
  ];

  const filho = spawn(navegador.caminho, argumentos, {
    cwd: ROOT,
    detached: true,
    windowsHide: false,
    shell: false,
    stdio: 'ignore',
  });
  filho.unref();

  // O PID que acabamos de criar frequentemente NAO e o da janela final (o
  // Edge relanca a si mesmo). Descobrir o PID real fica para depois, sem
  // atrasar a abertura: a proxima consulta ja encontra o cache pronto.
  setTimeout(() => { try { janelaAberta(app, { usarCache: false }); } catch { /* melhor esforco */ } }, 2500).unref?.();

  return { acao: 'aberta', pid: filho.pid, navegador: navegador.rotulo, caminho: navegador.caminho };
}

/** Encerra apenas a janela do Salutis (nunca o navegador pessoal). */
/**
 * Encerra a SESSAO do Salutis dentro do perfil dedicado — e SOMENTE ela.
 *
 * A aplicacao guarda a autenticacao em `localStorage`, chave
 * `pocketbase_auth` (o cliente e um `new Pocketbase(url)` sem store
 * customizado, entao vale o LocalAuthStore padrao do SDK). Mas o MESMO
 * `localStorage` guarda as preferencias visuais do usuario (`dc_primary`,
 * `dc_font`, `dc_mode`, ...). Apagar o diretorio de Local Storage inteiro
 * derrubaria essas preferencias junto — por isso a remocao e cirurgica:
 * abre-se o proprio app num Chromium headless, no mesmo perfil, e remove-se
 * apenas a chave de autenticacao, pelo mecanismo da propria aplicacao.
 *
 * Requisitos: a janela do app precisa estar FECHADA (o Chromium tranca o
 * perfil) e o frontend precisa estar no ar (a chave vive na origem dele).
 */
export async function encerrarSessao(app, { navegador } = {}) {
  const alvo = navegador ?? resolverNavegador(app.navegador);
  if (!alvo) throw new LauncherError('nenhum Chromium encontrado para encerrar a sessao.', { code: 'SEM_NAVEGADOR' });

  const removidas = await noCanalDeDepuracao(app, alvo, async (avaliar) => avaliar(EXPRESSAO_REMOVER_SESSAO));
  return { removidas, preservadas: 'preferencias visuais (dc_*) mantidas' };
}

const EXPRESSAO_REMOVER_SESSAO = `(() => {
  const chaves = Object.keys(localStorage).filter((k) => /^pocketbase_auth$|token|auth/i.test(k));
  for (const k of chaves) localStorage.removeItem(k);
  return chaves.length;
})()`;

/**
 * Abre um Chromium efemero no perfil do Salutis, entrega ao chamador um
 * `avaliar(expressao)` que roda na origem do app e fecha tudo com cuidado.
 *
 * Dois detalhes que nao sao opcionais:
 *
 *   * `--blink-settings=scriptEnabled=false` — a pagina carrega mas NENHUM
 *     script do Salutis executa. Sem isso, o AuthContext dispara um
 *     `authRefresh()` no carregamento e mexe no `localStorage` no meio da
 *     operacao; a avaliacao pelo CDP continua funcionando porque nao parte
 *     da pagina.
 *   * a saida e pelo canal de depuracao, esperando o processo sair. O
 *     Chromium confirma o `localStorage` em disco em LOTE: encerrar a forca
 *     no meio da gravacao perde a alteracao e — pior — deixa o log do
 *     LevelDB com checksum quebrado, o que faz o proprio navegador descartar
 *     silenciosamente tudo que vier depois, em toda abertura seguinte.
 */
async function noCanalDeDepuracao(app, alvo, trabalho) {
  const porta = await portaLivreParaDepuracao();
  const perfil = path.resolve(app.perfil);
  const filho = spawn(alvo.caminho, [
    '--headless=new',
    `--remote-debugging-port=${porta}`,
    `--user-data-dir=${perfil}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-sync',
    '--blink-settings=scriptEnabled=false',
    app.url,
  ], { detached: false, windowsHide: true, shell: false, stdio: 'ignore' });

  try {
    const pagina = await aguardarAlvoDevTools(porta, app.url, 20000);
    if (!pagina) throw new LauncherError('o navegador nao expos a pagina do Salutis.', { code: 'SESSAO_SEM_ALVO' });
    const resultado = await comSessaoCdp(pagina.webSocketDebuggerUrl, trabalho);
    // NAO encerrar a forca aqui. O caminho de sucesso fecha a pagina e
    // espera o navegador terminar de gravar por conta propria — ver
    // `encerrarNavegadorDeDepuracao`.
    await encerrarNavegadorDeDepuracao(porta, pagina.id, perfil, alvo.executavel);
    return resultado;
  } catch (erro) {
    // No caminho de erro nao ha alteracao para preservar, entao vale
    // encerrar seco para nao deixar processo orfao segurando o perfil.
    try { filho.kill(); } catch { /* ja saiu */ }
    await aguardarPerfilLivre(perfil, alvo.executavel);
    throw erro;
  }
}

/**
 * Espera o perfil ficar sem nenhum processo do navegador. O processo que o
 * `spawn` devolve nem sempre e o ultimo a morrer, e abrir o perfil enquanto
 * o anterior ainda o segura leva a leituras de um banco meio fechado.
 */
async function aguardarPerfilLivre(perfil, executavel, timeoutMs = 20000) {
  if (process.platform !== 'win32') return;
  const limite = Date.now() + timeoutMs;
  while (Date.now() < limite) {
    const vivos = (await listarProcessosAsync([executavel]))
      .filter((item) => {
        const linha = (item.commandLine ?? '').toLowerCase();
        // O crashpad-handler sobrevive de proposito ao navegador e nao toca no
        // armazenamento: contá-lo faria a espera estourar sempre.
        return linha.includes(perfil.toLowerCase()) && !linha.includes('--type=crashpad-handler');
      });
    if (vivos.length === 0) return;
    await new Promise((r) => { setTimeout(r, 400); });
  }
}

/** Porta local livre para o canal de depuracao efemero. */
function portaLivreParaDepuracao() {
  return new Promise((resolve, reject) => {
    const servidor = net.createServer();
    servidor.once('error', reject);
    servidor.listen({ host: '127.0.0.1', port: 0 }, () => {
      const { port } = servidor.address();
      servidor.close(() => resolve(port));
    });
  });
}

/** Espera a pagina do app aparecer no canal de depuracao. */
async function aguardarAlvoDevTools(porta, url, timeoutMs) {
  const limite = Date.now() + timeoutMs;
  const origem = new URL(url).origin;
  while (Date.now() < limite) {
    try {
      const resposta = await fetch(`http://127.0.0.1:${porta}/json/list`, { signal: AbortSignal.timeout(2000) });
      if (resposta.ok) {
        const alvos = await resposta.json();
        const pagina = alvos.find((item) => item.type === 'page' && String(item.url).startsWith(origem));
        if (pagina?.webSocketDebuggerUrl) return pagina;
      }
    } catch { /* ainda subindo */ }
    await new Promise((r) => { setTimeout(r, 300); });
  }
  return null;
}

/**
 * Abre uma sessao CDP na pagina e entrega `avaliar(expressao)` ao chamador.
 * O resultado devolvido e o do `trabalho`; nada do conteudo avaliado vai
 * para log — as expressoes daqui mexem em tokens de sessao.
 */
function comSessaoCdp(enderecoWs, trabalho) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(enderecoWs);
    let proximoId = 0;
    const pendentes = new Map();
    const encerrar = () => { try { ws.close(); } catch { /* ok */ } };
    const prazo = setTimeout(() => { encerrar(); reject(new LauncherError('tempo esgotado no canal de depuracao.', { code: 'SESSAO_TIMEOUT' })); }, 30000);

    ws.addEventListener('message', (evento) => {
      let dados;
      try { dados = JSON.parse(evento.data); } catch { return; }
      const pendente = pendentes.get(dados.id);
      if (!pendente) return;
      pendentes.delete(dados.id);
      if (dados.error) pendente.reject(new LauncherError(`o navegador recusou o comando: ${dados.error.message}`, { code: 'SESSAO_CANAL' }));
      else pendente.resolve(dados.result);
    });
    ws.addEventListener('error', () => { clearTimeout(prazo); reject(new LauncherError('falha no canal de depuracao.', { code: 'SESSAO_CANAL' })); });

    const avaliar = (expressao) => {
      const id = ++proximoId;
      return new Promise((ok, falha) => {
        pendentes.set(id, {
          resolve: (resultado) => {
            if (resultado.exceptionDetails) { falha(new LauncherError('a expressao falhou na pagina do Salutis.', { code: 'SESSAO_EXPRESSAO' })); return; }
            ok(resultado.result?.value);
          },
          reject: falha,
        });
        ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: expressao, returnByValue: true, awaitPromise: false } }));
      });
    };

    ws.addEventListener('open', () => {
      Promise.resolve()
        .then(() => trabalho(avaliar))
        .then((valor) => { clearTimeout(prazo); encerrar(); resolve(valor); })
        .catch((erro) => { clearTimeout(prazo); encerrar(); reject(erro); });
    });
  });
}

/**
 * Fecha o Chromium efemero de forma limpa, para que ele confirme em disco o
 * que foi alterado no localStorage. Resolve assim que o processo sai, ou no
 * fim do prazo (o chamador ainda encerra a forca, por garantia).
 */
async function encerrarNavegadorDeDepuracao(porta, alvoId, perfil, executavel, timeoutMs = 30000) {
  // `Browser.close` e o desligamento LIMPO do Chromium: ele fecha as paginas,
  // confirma o armazenamento em disco e encerra os processos filhos. Fechar
  // so a pagina (`/json/close`) nao serve num Chromium dirigido por CDP — o
  // proprio canal de depuracao mantem o navegador vivo mesmo sem aba nenhuma,
  // e a espera terminava em encerramento forcado (medido: 30 s e um kill).
  let fechouPeloProtocolo = false;
  try {
    const versao = await fetch(`http://127.0.0.1:${porta}/json/version`, { signal: AbortSignal.timeout(4000) });
    const endereco = versao.ok ? (await versao.json()).webSocketDebuggerUrl : null;
    if (endereco) {
      await new Promise((resolve) => {
        const ws = new WebSocket(endereco);
        const pronto = () => { try { ws.close(); } catch { /* ok */ } resolve(); };
        const prazo = setTimeout(pronto, 8000);
        ws.addEventListener('open', () => ws.send(JSON.stringify({ id: 1, method: 'Browser.close' })));
        ws.addEventListener('message', () => { fechouPeloProtocolo = true; clearTimeout(prazo); pronto(); });
        ws.addEventListener('close', () => { clearTimeout(prazo); resolve(); });
        ws.addEventListener('error', () => { clearTimeout(prazo); resolve(); });
      });
    }
  } catch { /* sem canal: cai no plano B */ }

  if (!fechouPeloProtocolo) {
    await fetch(`http://127.0.0.1:${porta}/json/close/${alvoId}`, { signal: AbortSignal.timeout(4000) }).catch(() => {});
  }

  // Confirmacao: o sinal de "acabou de gravar" nao e o canal calar nem o
  // `exit` do processo do spawn (o Edge repassa o trabalho e sai antes) — e
  // nao restar NENHUM processo do navegador com este perfil. O
  // `crashpad-handler` fica de fora: sobrevive de proposito e nao toca no
  // armazenamento.
  const ocupantes = async () => (await listarProcessosAsync([executavel]))
    .filter((item) => {
      const linha = (item.commandLine ?? '').toLowerCase();
      return linha.includes(perfil.toLowerCase()) && !linha.includes('--type=crashpad-handler');
    });

  const limite = Date.now() + timeoutMs;
  while (Date.now() < limite) {
    if ((await ocupantes()).length === 0) return { forcado: false };
    await new Promise((r) => { setTimeout(r, 400); });
  }

  // Ultimo recurso: nao da para deixar o perfil preso para sempre.
  for (const item of await ocupantes()) {
    try { await encerrarProcesso(item.pid, { timeoutMs: 8000, arvore: false }); } catch { /* segue */ }
  }
  return { forcado: true };
}

/** Onde o Chromium guarda o localStorage do perfil dedicado. */
function diretorioDeArmazenamento(app) {
  return path.join(path.resolve(app.perfil), 'Default', 'Local Storage', 'leveldb');
}

/**
 * Diz se o localStorage do perfil esta saudavel.
 *
 * O LevelDB do Chromium registra em `LOG` o que aconteceu na abertura. Quando
 * o navegador e encerrado a forca no meio de uma gravacao, o log de escrita
 * fica com checksum quebrado e a recuperacao passa a DESCARTAR tudo a partir
 * do ponto corrompido — em toda abertura, silenciosamente. Na pratica o
 * perfil congela: o app grava, parece funcionar, e na proxima abertura a
 * gravacao sumiu. E o modo de falha exato que derruba "continuar logado".
 */
export function diagnosticarArmazenamento(app) {
  const diretorio = diretorioDeArmazenamento(app);
  if (!existsSync(diretorio)) return { estado: 'ausente', diretorio, detalhe: 'o perfil ainda nao gravou nada' };
  // So o LOG atual: `LOG.old` descreve a abertura ANTERIOR e acusaria uma
  // corrupcao que ja pode ter sido reparada.
  const arquivo = path.join(diretorio, 'LOG');
  let registro = '';
  if (existsSync(arquivo)) {
    try { registro = readFileSync(arquivo, 'utf8'); } catch { /* sem permissao: trata como sem informacao */ }
  }
  const linha = registro.split(/\r?\n/u).find((item) => /Corruption|dropping \d+ bytes/u.test(item));
  if (!linha) return { estado: 'ok', diretorio, detalhe: 'sem indicio de corrupcao no log do armazenamento' };
  const bytes = /dropping (\d+) bytes/u.exec(linha)?.[1] ?? '?';
  return {
    estado: 'corrompido',
    diretorio,
    detalhe: `o navegador descarta ${bytes} bytes do armazenamento a cada abertura — gravacoes novas nao sobrevivem`,
  };
}

const EXPRESSAO_LER_TUDO = `JSON.stringify(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)]))`;

/**
 * Reconstroi o localStorage do perfil preservando tudo que o navegador ainda
 * consegue ler. Nao e uma limpeza: o que sai do banco corrompido entra no
 * banco novo. O diretorio antigo e movido para o lado, nunca apagado.
 */
export async function repararArmazenamento(app, { navegador } = {}) {
  const alvo = navegador ?? resolverNavegador(app.navegador);
  if (!alvo) throw new LauncherError('nenhum Chromium encontrado para reparar o perfil.', { code: 'SEM_NAVEGADOR' });
  if (janelaAberta(app, { usarCache: false })) {
    throw new LauncherError('feche a janela do Salutis antes de reparar o perfil (o navegador tranca o armazenamento).', { code: 'PERFIL_EM_USO' });
  }

  const bruto = await noCanalDeDepuracao(app, alvo, async (avaliar) => avaliar(EXPRESSAO_LER_TUDO));
  let preservadas = [];
  try { preservadas = JSON.parse(bruto ?? '[]'); } catch { preservadas = []; }

  const diretorio = diretorioDeArmazenamento(app);
  let backup = null;
  if (existsSync(diretorio)) {
    const carimbo = new Date().toISOString().replace(/[:.]/gu, '-');
    backup = `${diretorio}.corrompido-${carimbo}`;
    renameSync(diretorio, backup);
  }

  // Regrava chave a chave. O valor nunca aparece em log nem em argumento de
  // processo: vai pelo canal de depuracao, dentro da expressao.
  const restauradas = await noCanalDeDepuracao(app, alvo, async (avaliar) => {
    let total = 0;
    for (const [chave, valor] of preservadas) {
      if (typeof chave !== 'string' || typeof valor !== 'string') continue;
      await avaliar(`localStorage.setItem(${JSON.stringify(chave)}, ${JSON.stringify(valor)}); 1`);
      total += 1;
    }
    return total;
  });

  // O `LOG` do LevelDB e escrito na ABERTURA. Diagnosticar agora leria o log
  // da abertura que fez a regravacao — ou seja, o estado ANTES dela. Uma
  // abertura extra, de leitura, faz o diagnostico refletir o banco ja
  // regravado. Sem isso o reparo "confirmaria" a si mesmo.
  await noCanalDeDepuracao(app, alvo, async (avaliar) => avaliar('1'));
  const depois = diagnosticarArmazenamento(app);
  return { restauradas, chaves: preservadas.map(([chave]) => chave), backup, estado: depois.estado };
}

/**
 * Encerra a janela do Salutis do jeito que o Chromium espera ser encerrado.
 *
 * O caminho generico (`encerrarProcesso`) manda `taskkill /T`, que propaga o
 * encerramento para os processos FILHOS. Numa arvore Node/npm isso e o
 * correto. Num Chromium e destrutivo, e foi medido nesta maquina:
 *
 *   taskkill /PID <janela>        -> encerra limpo em ~1 s, perfil liberado
 *   taskkill /PID <janela> /T     -> derruba renderizadores e utilitarios um
 *                                    a um, alguns recusam, a janela sobrevive
 *                                    54 s e o Launcher acaba escalando para
 *                                    /F — com o processo de armazenamento
 *                                    morto no meio da gravacao
 *
 * O resultado dessa segunda forma e um registro parcial no log de escrita do
 * LevelDB: na abertura seguinte o Chromium descarta em silencio tudo que veio
 * depois do ponto corrompido, e a sessao do usuario "some" sem erro nenhum.
 *
 * Por isso aqui: WM_CLOSE so na janela, espera generosa, e forca apenas como
 * ultimo recurso — informando ao chamador que foi preciso forcar.
 */
export async function encerrarJanela(app, pid, { navegador } = {}) {
  const alvo = navegador ?? resolverNavegador(app.navegador);
  const perfil = path.resolve(app.perfil);

  const resultado = await encerrarProcesso(pid, { timeoutMs: 25000, arvore: false, esperaSuaveMs: 20000 });
  // Fechar a janela nao basta: o Chromium ainda confirma o armazenamento em
  // disco depois que o processo principal sai. So devolvemos o controle
  // quando nenhum processo do navegador segura mais o perfil.
  if (alvo) await aguardarPerfilLivre(perfil, alvo.executavel);
  return resultado;
}

export function fecharJanela(app) {
  // Sem cache: encerrar exige a identidade fresca do processo.
  const existente = janelaAberta(app, { usarCache: false });
  if (!existente) return { fechada: false, motivo: 'nenhuma janela do Salutis aberta' };
  const descricao = descreverProcessos([existente.pid]).get(existente.pid) ?? null;
  const linha = (descricao?.commandLine ?? existente.linhaDeComando ?? '').toLowerCase();
  // Confere de novo, imediatamente antes de encerrar: o PID so e encerrado
  // se AINDA for a janela do Salutis (defesa contra reuso de PID).
  if (!linha.includes('--app=') || !linha.includes(path.resolve(app.perfil).toLowerCase())) {
    return { fechada: false, motivo: `PID ${existente.pid} nao corresponde mais a janela do Salutis — preservado` };
  }
  return { fechada: true, pid: existente.pid };
}
