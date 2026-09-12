// proc.mjs — Salutis Launcher: camada de processos e portas (Windows-first).
//
// REGRAS DE SEGURANCA DESTE MODULO (secoes 19 e 25 do enunciado):
//  1. `shell: false` SEMPRE. Nenhum comando e montado por concatenacao de
//     string — argumentos vao como array. Caminho com espaco, acento ou
//     aspas nao vira injecao porque nunca passa por um interpretador.
//  2. O Launcher SO encerra processo que ele mesmo iniciou e registrou.
//     Antes de matar, o PID e reconferido contra o executavel e o horario
//     de criacao registrados (defesa contra reuso de PID pelo Windows).
//     Processo de terceiros que esteja ocupando uma porta e REPORTADO,
//     nunca encerrado.
//  3. Valores de `.env` sao lidos para o ambiente do filho e nunca
//     retornados, logados ou colocados em status/state.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import net from 'node:net';
import { LauncherError } from './config.mjs';

const ENV_KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/u;

/** Le um arquivo .env no mesmo dialeto do `--env-file` do Node (KEY=VALUE,
 *  sem interpolacao). Retorna {} se o arquivo nao existir. */
export function lerEnvFile(file) {
  if (!file || !existsSync(file)) return {};
  const values = {};
  for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/u)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const separator = line.indexOf('=');
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    if (!ENV_KEY_PATTERN.test(key)) continue;
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

/** True se o PID existe e e visivel para este usuario. */
export function processoVivo(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error?.code === 'EPERM';
  }
}

function powershell(script) {
  const result = spawnSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
    { encoding: 'utf8', shell: false, windowsHide: true, timeout: 20000 },
  );
  if (result.error || result.status !== 0) return null;
  return result.stdout;
}

/**
 * Descreve processos por PID (executavel, linha de comando e horario de
 * criacao). Uma unica consulta para todos os PIDs — usada tanto pelo
 * `diagnose` quanto pela verificacao de identidade antes de encerrar.
 * Retorna Map<pid, {name, executablePath, commandLine, creationDate}>.
 * Map vazio quando a consulta nao esta disponivel (nao e erro fatal).
 */
export function descreverProcessos(pids) {
  const unique = [...new Set(pids.filter((pid) => Number.isInteger(pid) && pid > 0))];
  if (!unique.length || process.platform !== 'win32') return new Map();
  const filter = unique.map((pid) => `ProcessId=${pid}`).join(' OR ');
  const output = powershell(
    `Get-CimInstance Win32_Process -Filter "${filter}" | Select-Object ProcessId,Name,ExecutablePath,CommandLine,CreationDate | ConvertTo-Json -Compress -Depth 3`,
  );
  return interpretarProcessos(output);
}

/** Interpreta a saida JSON do Get-CimInstance (compartilhada pelas duas vias). */
function interpretarProcessos(output) {
  const found = new Map();
  if (!output || !output.trim()) return found;
  let parsed;
  try {
    parsed = JSON.parse(output);
  } catch {
    return found;
  }
  for (const item of Array.isArray(parsed) ? parsed : [parsed]) {
    if (!item || !Number.isInteger(item.ProcessId)) continue;
    found.set(item.ProcessId, {
      name: item.Name ?? null,
      executablePath: item.ExecutablePath ?? null,
      commandLine: item.CommandLine ?? null,
      creationDate: normalizarData(item.CreationDate),
    });
  }
  return found;
}

/**
 * Mesma consulta de `descreverProcessos`, porem SEM bloquear o event loop.
 * O supervisor usa esta versao para completar a identidade do PID em segundo
 * plano: `spawnSync` ali travava o loop por ~600 ms por servico e atrasava a
 * resposta do proprio comando de partida.
 */
export function descreverProcessosAsync(pids) {
  const unique = [...new Set(pids.filter((pid) => Number.isInteger(pid) && pid > 0))];
  if (!unique.length || process.platform !== 'win32') return Promise.resolve(new Map());
  const filter = unique.map((pid) => `ProcessId=${pid}`).join(' OR ');
  const script = `Get-CimInstance Win32_Process -Filter "${filter}" | Select-Object ProcessId,Name,ExecutablePath,CommandLine,CreationDate | ConvertTo-Json -Compress -Depth 3`;
  return new Promise((resolve) => {
    const filho = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script], {
      windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'ignore'],
    });
    let saida = '';
    const encerrar = (valor) => { try { filho.kill(); } catch { /* ja saiu */ } resolve(valor); };
    const timer = setTimeout(() => encerrar(new Map()), 20000);
    timer.unref?.();
    filho.stdout.setEncoding('utf8');
    filho.stdout.on('data', (parte) => { saida += parte; });
    filho.on('error', () => { clearTimeout(timer); encerrar(new Map()); });
    filho.on('close', () => {
      clearTimeout(timer);
      resolve(interpretarProcessos(saida));
    });
  });
}

/** ConvertTo-Json serializa DateTime como "/Date(ms)/" ou ISO, conforme a versao. */
function normalizarData(value) {
  if (!value) return null;
  if (typeof value === 'string') {
    const match = /\/Date\((\d+)\)\//u.exec(value);
    if (match) return new Date(Number(match[1])).toISOString();
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
  }
  if (typeof value === 'object' && typeof value.value === 'string') return normalizarData(value.value);
  return null;
}

/**
 * Lista processos por nome de executavel (ex.: msedge.exe, chrome.exe), com
 * a linha de comando. O filtro WQL usa apenas nomes fixos vindos do codigo —
 * nenhum dado externo entra na consulta; a distincao fina (qual processo e a
 * janela do Salutis) e feita em JavaScript, sobre o resultado.
 */
export function listarProcessos(nomesDeExecutavel) {
  const nomes = nomesDeExecutavel.filter((nome) => /^[A-Za-z0-9_.-]+$/u.test(nome));
  if (!nomes.length || process.platform !== 'win32') return [];
  const filtro = nomes.map((nome) => `Name='${nome}'`).join(' OR ');
  const output = powershell(
    `Get-CimInstance Win32_Process -Filter "${filtro}" | Select-Object ProcessId,Name,CommandLine | ConvertTo-Json -Compress -Depth 3`,
  );
  if (!output || !output.trim()) return [];
  let parsed;
  try {
    parsed = JSON.parse(output);
  } catch {
    return [];
  }
  return (Array.isArray(parsed) ? parsed : [parsed])
    .filter((item) => item && Number.isInteger(item.ProcessId))
    .map((item) => ({ pid: item.ProcessId, name: item.Name ?? null, commandLine: item.CommandLine ?? null }));
}

/** Versao assincrona de `listarProcessos` (nao bloqueia o event loop). */
export function listarProcessosAsync(nomesDeExecutavel) {
  const nomes = nomesDeExecutavel.filter((nome) => /^[A-Za-z0-9_.-]+$/u.test(nome));
  if (!nomes.length || process.platform !== 'win32') return Promise.resolve([]);
  const filtro = nomes.map((nome) => `Name='${nome}'`).join(' OR ');
  const script = `Get-CimInstance Win32_Process -Filter "${filtro}" | Select-Object ProcessId,Name,CommandLine | ConvertTo-Json -Compress -Depth 3`;
  return new Promise((resolve) => {
    const filho = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script], {
      windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'ignore'],
    });
    let saida = '';
    const timer = setTimeout(() => { try { filho.kill(); } catch { /* ja saiu */ } resolve([]); }, 20000);
    timer.unref?.();
    filho.stdout.setEncoding('utf8');
    filho.stdout.on('data', (parte) => { saida += parte; });
    filho.on('error', () => { clearTimeout(timer); resolve([]); });
    filho.on('close', () => {
      clearTimeout(timer);
      resolve([...interpretarProcessos(saida).entries()].map(([pid, dados]) => ({ pid, name: dados.name, commandLine: dados.commandLine })));
    });
  });
}

/**
 * Traz a janela principal de um processo para a frente. Usa AppActivate do
 * WScript.Shell (disponivel em qualquer Windows, sem compilar nada). Retorna
 * false quando o Windows recusa o foco — o que acontece legitimamente se
 * outra aplicacao estiver em primeiro plano; nesse caso a janela apenas
 * pisca na barra de tarefas, que e o comportamento padrao do sistema.
 */
export function trazerParaFrente(pid) {
  if (!Number.isInteger(pid) || pid <= 0 || process.platform !== 'win32') return false;
  const output = powershell(
    `try { (New-Object -ComObject WScript.Shell).AppActivate(${pid}) } catch { $false }`,
  );
  return /true/iu.test((output ?? '').trim());
}

/** Quem esta escutando numa porta TCP local (somente leitura, diagnostico). */
export function donoDaPorta(port) {
  if (process.platform !== 'win32') return null;
  const output = powershell(
    `Get-NetTCPConnection -State Listen -LocalPort ${Number(port)} -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess`,
  );
  const pid = Number.parseInt((output ?? '').trim(), 10);
  return Number.isInteger(pid) && pid > 0 ? pid : null;
}

/**
 * Alguem esta ACEITANDO conexao nesta porta? Sonda TCP pura, em Node: custa
 * ~1 ms e, ao contrario do bind de teste, enxerga corretamente ouvintes
 * dual-stack (`::`) como PocketBase e Vite.
 */
export function portaAceitaConexao(port, host = '127.0.0.1', timeoutMs = 800) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const encerrar = (valor) => { socket.destroy(); resolve(valor); };
    socket.setTimeout(timeoutMs, () => encerrar(false));
    socket.once('connect', () => encerrar(true));
    socket.once('error', () => encerrar(false));
  });
}

/**
 * Uma porta esta EM USO se alguem aceita conexao nela OU se o bind exclusivo
 * falha.
 *
 * ANTES esta funcao chamava `donoDaPorta` (Get-NetTCPConnection via
 * PowerShell) primeiro: 2,3 s por chamada, em cada partida de cada servico —
 * o maior item isolado do cold start. O PID do ocupante nao e necessario para
 * DECIDIR se a porta esta livre, so para RELATAR um conflito; agora ele e
 * buscado apenas nesse caminho (raro), e a decisao usa duas sondas nativas.
 */
export async function portaEmUso(port) {
  if (!Number.isFinite(port)) return false;
  if (await portaAceitaConexao(port)) return true;
  return !(await portaLivre(port));
}

export function portaLivre(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => server.close(() => resolve(true)));
    server.listen({ host, port, exclusive: true });
  });
}

/**
 * Ambiente do processo filho: herda o ambiente do supervisor (necessario
 * para PATH/APPDATA/temp — e o mesmo que `npm run dev` faz hoje), remove as
 * variaveis internas do Launcher e aplica o `.env` do servico por cima.
 * Nenhum valor lido aqui e devolvido ao chamador.
 */
export function montarEnvDoFilho(service) {
  const env = { ...process.env };
  delete env.SALUTIS_LAUNCHER_ROLE;
  delete env.SALUTIS_LAUNCHER_SERVICE;
  Object.assign(env, lerEnvFile(service.envFile));
  env.SALUTIS_LAUNCHER_SERVICE = service.id;
  return env;
}

/**
 * Inicia o processo de um servico. `stdout`/`stderr` sao capturados por pipe
 * para que a saida passe pela redacao de segredos antes de ir ao disco
 * (ver log.mjs). `windowsHide: true` + ausencia de console e o que garante a
 * execucao silenciosa exigida pela secao 13 — nenhuma janela e criada.
 */
export function iniciarProcesso(service, commandPath, { onStdout, onStderr, onExit }) {
  const executable = service.commandKind === 'node' ? process.execPath : commandPath;
  const args = service.commandKind === 'node'
    ? [...service.nodeArgs, commandPath, ...service.arguments]
    : [...service.arguments];

  const child = spawn(executable, args, {
    cwd: service.workingDirectory,
    env: montarEnvDoFilho(service),
    windowsHide: true,
    detached: false,
    shell: false,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout?.setEncoding('utf8');
  child.stderr?.setEncoding('utf8');
  if (onStdout) child.stdout?.on('data', onStdout);
  if (onStderr) child.stderr?.on('data', onStderr);
  child.on('exit', (code, signal) => onExit?.(code, signal));
  // Sem handler, um EPIPE/ECONNRESET no pipe derrubaria o supervisor.
  child.on('error', (error) => onStderr?.(`[launcher] falha no processo: ${error.message}\n`));

  return { child, executable, args };
}

/**
 * Confere se o PID ainda e o processo que o Launcher iniciou. Protege
 * contra reuso de PID: o Windows recicla PIDs rapidamente e matar um PID
 * "herdado" de outro programa seria destrutivo.
 */
export function identidadeConfere(pid, registro, descricao) {
  if (!registro) return false;
  if (!descricao) return true; // consulta indisponivel: confia no proprio registro
  if (registro.executablePath && descricao.executablePath && registro.executablePath !== descricao.executablePath) return false;
  if (registro.creationDate && descricao.creationDate && registro.creationDate !== descricao.creationDate) return false;
  return true;
}

function taskkill(pid, forcar, arvore = true) {
  const args = ['/PID', String(pid)];
  // `/T` propaga o encerramento para os FILHOS. E o que se quer de uma
  // arvore Node/npm, mas e destrutivo num Chromium: o sinal chega aos
  // processos utilitarios (rede, armazenamento, GPU) um a um, alguns
  // recusam, e o navegador fica pendurado enquanto quem grava o banco do
  // localStorage ja foi derrubado no meio da escrita. Ver `encerrarJanela`.
  if (arvore) args.push('/T');
  if (forcar) args.push('/F');
  spawnSync('taskkill.exe', args, { encoding: 'utf8', shell: false, windowsHide: true, timeout: 15000 });
}

const espera = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/**
 * Encerra um processo iniciado pelo Launcher. Tenta o encerramento suave
 * primeiro (`taskkill` sem /F, que entrega WM_CLOSE) e so entao forca.
 * Servicos de console no Windows normalmente ignoram o pedido suave — por
 * isso o /F existe; o SQLite do PocketBase e resiliente a isso (journal),
 * e a ordem inversa de dependencias garante que ninguem esta escrevendo
 * atraves de um servico ja derrubado.
 */
export async function encerrarProcesso(pid, { timeoutMs = 12000, arvore = true, esperaSuaveMs = 4000 } = {}) {
  if (!processoVivo(pid)) return { encerrado: true, forcado: false };
  if (process.platform === 'win32') taskkill(pid, false, arvore);
  else {
    try { process.kill(pid, 'SIGTERM'); } catch { /* ja saiu */ }
  }

  const suaveAte = Date.now() + Math.min(esperaSuaveMs, timeoutMs);
  while (processoVivo(pid) && Date.now() < suaveAte) await espera(150);
  if (!processoVivo(pid)) return { encerrado: true, forcado: false };

  if (process.platform === 'win32') taskkill(pid, true, arvore);
  else {
    try { process.kill(pid, 'SIGKILL'); } catch { /* ja saiu */ }
  }
  const duroAte = Date.now() + timeoutMs;
  while (processoVivo(pid) && Date.now() < duroAte) await espera(150);
  if (processoVivo(pid)) throw new LauncherError(`processo ${pid} nao encerrou dentro de ${timeoutMs} ms.`, { code: 'STOP_TIMEOUT' });
  return { encerrado: true, forcado: true };
}

export { espera };
