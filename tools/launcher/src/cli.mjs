// cli.mjs — Salutis Launcher: interface de linha de comando.
//
// Todo comando e idempotente e devolve exit code util:
//   0  sucesso / sistema pronto
//   1  erro de execucao
//   2  sistema degradado (algum servico com problema)
//   3  uso incorreto
//
// Quando ha supervisor no ar, os comandos sao delegados a ele (unica fonte
// de verdade sobre quem foi iniciado por quem). Quando nao ha, a CLI opera
// em MODO DIRETO: consegue diagnosticar, mostrar status e parar o que o
// Launcher havia iniciado, lendo `state.json` — sem nunca tocar em processo
// de terceiros.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, statSync, watch, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  LAUNCHER_DIR, LAUNCHER_LOG, LauncherError, ROOT, getService,
  loadRegistry, missingRequirements, resolveCommandPath,
} from './config.mjs';
import { caminhoLogDoServico, redigirTexto } from './log.mjs';
import { descreverProcessos, donoDaPorta, encerrarProcesso, espera, identidadeConfere, processoVivo } from './proc.mjs';
import { verificarSaude } from './health.mjs';
import { ESTADOS, atualizarEstado, caminhoRuntime, garantirRuntimeDir, gravarStatus, lerEstado, lerStatus } from './state.mjs';
import { enviarComando, supervisorAtivo } from './ipc.mjs';
import { coletarDiagnostico, formatarDiagnostico } from './diagnose.mjs';
import { abrirJanela, diagnosticarArmazenamento, encerrarJanela, encerrarSessao, fecharJanela, janelaAberta, janelaAbertaAsync, repararArmazenamento } from './appwindow.mjs';

const DAEMON_ENTRY = path.join(LAUNCHER_DIR, 'src', 'daemon.mjs');
const TIMEOUT_OPERACAO_MS = 10 * 60 * 1000;
// CRLF e BOM explicitos: os .ps1 gerados pelo Launcher precisam dos dois
// para o PowerShell 5.1 nao interpretar o conteudo como ANSI.
const CRLF = String.fromCharCode(13, 10);
const BOM_UTF8 = String.fromCharCode(0xFEFF);

const SIMBOLOS = {
  [ESTADOS.ONLINE]: 'ON ',
  [ESTADOS.STARTING]: '...',
  [ESTADOS.STOPPING]: '...',
  [ESTADOS.DEGRADED]: '!! ',
  [ESTADOS.FAILED]: 'XX ',
  [ESTADOS.STOPPED]: '-- ',
  [ESTADOS.UNAVAILABLE]: 'n/d',
  [ESTADOS.DISABLED]: 'off',
  [ESTADOS.UNKNOWN]: ' ? ',
};

function saida(texto) {
  process.stdout.write(`${texto}\n`);
}

// ─── Supervisor ─────────────────────────────────────────────────────────
async function garantirSupervisor() {
  if (await supervisorAtivo()) return { iniciado: false };
  const filho = spawn(process.execPath, [DAEMON_ENTRY], {
    cwd: ROOT,
    env: { ...process.env, SALUTIS_ROOT: ROOT, SALUTIS_LAUNCHER_ROLE: 'supervisor' },
    detached: true,
    windowsHide: true,
    shell: false,
    stdio: 'ignore',
  });
  filho.unref();
  const limite = Date.now() + 20000;
  while (Date.now() < limite) {
    await espera(250);
    if (await supervisorAtivo()) return { iniciado: true, pid: filho.pid };
  }
  throw new LauncherError('o supervisor nao respondeu apos ser iniciado — veja .salutis-launcher/logs/launcher.log', { code: 'SUPERVISOR_TIMEOUT' });
}

async function exigirResposta(comando, args, timeoutMs = TIMEOUT_OPERACAO_MS) {
  const resposta = await enviarComando(comando, args, { timeoutMs });
  if (!resposta) throw new LauncherError('supervisor indisponivel', { code: 'NO_SUPERVISOR' });
  if (!resposta.ok) throw new LauncherError(resposta.erro ?? 'falha no supervisor', { code: resposta.codigo ?? 'SUPERVISOR_ERROR' });
  return resposta.resultado;
}

// ─── Status em modo direto (sem supervisor) ─────────────────────────────
async function montarStatusDireto() {
  const registry = loadRegistry();
  const estado = lerEstado();
  const services = [];
  for (const service of registry.services) {
    const faltando = missingRequirements(service);
    const registrado = estado.services?.[service.id] ?? null;
    const pidVivo = registrado?.pid && processoVivo(registrado.pid) ? registrado.pid : null;
    let estadoServico;
    let saude = null;
    if (!service.enabled) estadoServico = ESTADOS.DISABLED;
    else if (faltando.length) estadoServico = ESTADOS.UNAVAILABLE;
    else {
      saude = await verificarSaude(service, { pid: pidVivo });
      if (saude.ok) estadoServico = ESTADOS.ONLINE;
      else if (pidVivo) estadoServico = ESTADOS.DEGRADED;
      else estadoServico = ESTADOS.STOPPED;
    }
    services.push({
      id: service.id,
      nome: service.name,
      tipo: service.type,
      estado: estadoServico,
      pid: pidVivo ?? (service.port && saude?.ok ? donoDaPorta(service.port) : null),
      gerenciado: Boolean(pidVivo && registrado?.gerenciado),
      porta: service.port,
      url: service.openUrl,
      principal: service.primary,
      iniciadoEm: registrado?.iniciadoEm ?? null,
      onlineDesde: null,
      reinicios: 0,
      maxReinicios: service.maxRestartAttempts,
      proximaTentativaEm: null,
      ultimoErro: null,
      saude: saude?.detalhe ?? null,
      latenciaMs: saude?.latencyMs ?? null,
      logFile: path.basename(caminhoLogDoServico(service.logFile)),
      indisponivelPor: faltando,
      descricao: service.description,
    });
  }
  const consideraveis = services.filter((item) => item.estado !== ESTADOS.DISABLED);
  const disponiveis = consideraveis.filter((item) => item.estado !== ESTADOS.UNAVAILABLE);
  const online = disponiveis.filter((item) => item.estado === ESTADOS.ONLINE);
  const problema = disponiveis.filter((item) => [ESTADOS.FAILED, ESTADOS.DEGRADED].includes(item.estado));
  const indisponiveis = consideraveis.filter((item) => item.estado === ESTADOS.UNAVAILABLE);
  let geral;
  if (problema.length) geral = 'DEGRADED';
  else if (disponiveis.length && online.length === disponiveis.length) geral = indisponiveis.length ? 'PARTIAL' : 'READY';
  else if (online.length) geral = 'PARTIAL';
  else geral = 'STOPPED';
  return {
    schema: 1,
    atualizadoEm: new Date().toISOString(),
    root: ROOT,
    supervisor: { pid: estado.supervisor?.pid ?? null, ativo: false },
    geral,
    resumo: { online: online.length, disponiveis: disponiveis.length, indisponiveis: indisponiveis.length, comProblema: problema.length },
    services,
  };
}

async function obterStatus({ preferirCache = false } = {}) {
  if (preferirCache) {
    const cache = lerStatus();
    if (cache && Date.now() - Date.parse(cache.atualizadoEm) < 8000) return cache;
  }
  if (await supervisorAtivo()) return exigirResposta('status', {}, 60000);
  // Sem supervisor, quem publica o snapshot e a propria CLI — assim a
  // bandeja continua tendo uma unica fonte de leitura (status.json),
  // mesmo com a supervisao desligada.
  const direto = await montarStatusDireto();
  try {
    gravarStatus(direto);
  } catch {
    // snapshot e conveniencia: nunca pode derrubar o comando.
  }
  return direto;
}

/**
 * Espera um servico chegar a ONLINE. E o que garante que a janela do app so
 * apareca depois do READY — nunca sobre um frontend que ainda nao responde.
 */
async function aguardarServicoOnline(id, timeoutMs) {
  if (!id) return { ok: true };
  const limite = Date.now() + timeoutMs;
  const service = getService(id);
  let ultimo = null;
  let proximoStatusEm = 0;
  let status = null;
  for (;;) {
    // Sondar a saude do servico custa ~27 ms; pedir o status ao supervisor
    // dispara um ciclo de saude COMPLETO. Por isso o caminho rapido e o
    // health check direto, e o status so e consultado a cada 2 s — apenas
    // para detectar estados terminais (FAILED/UNAVAILABLE).
    if (!service.enabled || !missingRequirements(service).length) {
      const saude = await verificarSaude(service);
      if (saude.ok) return { ok: true };
    }
    if (Date.now() >= proximoStatusEm) {
      status = await obterStatus();
      proximoStatusEm = Date.now() + 2000;
    }
    const servico = status?.services.find((item) => item.id === id);
    if (!servico) { await espera(300); continue; }
    ultimo = servico;
    if (servico.estado === ESTADOS.ONLINE) return { ok: true };
    if ([ESTADOS.UNAVAILABLE, ESTADOS.DISABLED].includes(servico.estado)) {
      return { ok: false, motivo: `${servico.nome} esta ${servico.estado} neste checkout` };
    }
    if (servico.estado === ESTADOS.FAILED && !servico.proximaTentativaEm) {
      return { ok: false, motivo: `${servico.nome} falhou — ${servico.ultimoErro ?? 'ver log'}` };
    }
    if (Date.now() >= limite) {
      return { ok: false, motivo: `${servico.nome} nao ficou ONLINE em ${Math.round(timeoutMs / 1000)}s (estado ${ultimo.estado})` };
    }
    await espera(300);
  }
}

// ─── Parada em modo direto ──────────────────────────────────────────────
async function pararDireto(ids) {
  const registry = loadRegistry();
  const estado = lerEstado();
  const ordem = [...registry.order].reverse().filter((id) => !ids?.length || ids.includes(id));
  const resultados = [];
  const pids = Object.values(estado.services ?? {}).map((item) => item.pid).filter(Boolean);
  const descricoes = descreverProcessos(pids);

  for (const id of ordem) {
    const registrado = estado.services?.[id];
    if (!registrado?.pid) {
      resultados.push({ id, estado: ESTADOS.STOPPED, detalhe: 'nao havia processo registrado' });
      continue;
    }
    if (!processoVivo(registrado.pid)) {
      resultados.push({ id, estado: ESTADOS.STOPPED, detalhe: 'processo ja havia encerrado' });
      atualizarEstado((atual) => { delete atual.services[id]; });
      continue;
    }
    if (registrado.gerenciado !== true) {
      resultados.push({ id, estado: ESTADOS.UNKNOWN, detalhe: `PID ${registrado.pid} nao foi iniciado pelo Launcher — preservado` });
      continue;
    }
    if (!identidadeConfere(registrado.pid, registrado, descricoes.get(registrado.pid) ?? null)) {
      resultados.push({ id, estado: ESTADOS.UNKNOWN, detalhe: `PID ${registrado.pid} nao corresponde ao processo registrado — preservado` });
      atualizarEstado((atual) => { delete atual.services[id]; });
      continue;
    }
    const resultado = await encerrarProcesso(registrado.pid, { timeoutMs: getService(id).stopTimeoutMs });
    atualizarEstado((atual) => { delete atual.services[id]; });
    resultados.push({ id, estado: ESTADOS.STOPPED, detalhe: resultado.forcado ? 'encerrado (forcado)' : 'encerrado' });
  }
  return { acao: 'stop', resultados, status: await montarStatusDireto() };
}

// ─── Apresentacao ───────────────────────────────────────────────────────
function tempoRelativo(iso) {
  if (!iso) return null;
  const segundos = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (segundos < 60) return `${segundos}s`;
  if (segundos < 3600) return `${Math.floor(segundos / 60)}min`;
  return `${Math.floor(segundos / 3600)}h${String(Math.floor((segundos % 3600) / 60)).padStart(2, '0')}`;
}

function imprimirStatus(status) {
  saida('');
  saida('  SALUTIS CARE OS');
  saida(`  ${ROOT}`);
  saida('');
  const largura = Math.max(...status.services.map((item) => item.nome.length), 12);
  for (const servico of status.services) {
    if (servico.estado === ESTADOS.DISABLED) continue;
    const simbolo = SIMBOLOS[servico.estado] ?? ' ? ';
    const detalhes = [];
    if (servico.pid) detalhes.push(`pid ${servico.pid}${servico.gerenciado ? '' : ' (externo)'}`);
    if (servico.porta) detalhes.push(`porta ${servico.porta}`);
    if (servico.onlineDesde) detalhes.push(`ha ${tempoRelativo(servico.onlineDesde)}`);
    if (servico.reinicios) detalhes.push(`reinicios ${servico.reinicios}/${servico.maxReinicios}`);
    saida(`  [${simbolo}] ${servico.nome.padEnd(largura)}  ${servico.estado.padEnd(11)} ${detalhes.join('  ')}`);
    if (servico.estado === ESTADOS.UNAVAILABLE && servico.indisponivelPor.length) {
      saida(`        ausente neste checkout: ${servico.indisponivelPor.join(', ')}`);
    }
    if (servico.ultimoErro) saida(`        ${servico.ultimoErro}`);
  }
  saida('');
  const rotulos = {
    READY: 'SISTEMA PRONTO',
    PARTIAL: 'SISTEMA PRONTO (parcial — ha servicos indisponiveis neste checkout)',
    DEGRADED: 'SISTEMA DEGRADADO',
    STARTING: 'SISTEMA INICIANDO',
    STOPPED: 'SISTEMA PARADO',
  };
  saida(`  ${rotulos[status.geral] ?? status.geral}`);
  if (!status.supervisor?.ativo) saida('  (supervisao automatica desligada — rode "salutis start" para ligar)');
  saida('');
}

function imprimirResultados(resposta) {
  for (const item of resposta.resultados ?? []) {
    saida(`  ${item.id.padEnd(14)} ${String(item.estado).padEnd(11)} ${item.detalhe ?? ''}`);
  }
}

function codigoDeSaida(status) {
  if (status.geral === 'DEGRADED') return 2;
  return 0;
}

// ─── Consoles PowerShell ────────────────────────────────────────────────
function psQuote(texto) {
  return `'${String(texto).replaceAll("'", "''")}'`;
}

/**
 * Abre um PowerShell no diretorio do servico, ja com o contexto tecnico na
 * tela: comando real, porta, log e estado. NAO executa o servico — o
 * console e para diagnostico; iniciar por ali criaria uma segunda instancia
 * fora da supervisao.
 *
 * Detalhe do Windows que obriga o desvio por `cmd /c start`: `detached` no
 * Node equivale a DETACHED_PROCESS, que deixa o filho SEM console nenhum —
 * nao cria uma janela nova. Como aqui a janela e justamente o objetivo,
 * quem cria o console e o `start` do cmd. Para nao depender do parser de
 * aspas do cmd, o unico argumento variavel que atravessa ele e o CAMINHO de
 * um .ps1 gerado por nos (o conteudo, com os valores do registry, e escrito
 * em arquivo — nunca concatenado na linha de comando).
 */
function abrirConsole(service, status) {
  const commandPath = resolveCommandPath(service);
  const executavel = service.commandKind === 'node' ? process.execPath : commandPath;
  const argumentos = service.commandKind === 'node'
    ? [...service.nodeArgs, commandPath ?? '(nao encontrado)', ...service.arguments]
    : [...service.arguments];
  const linhaComando = [executavel, ...argumentos]
    .map((parte) => (String(parte).includes(' ') ? `"${parte}"` : parte))
    .join(' ');
  const info = status?.services?.find((item) => item.id === service.id);
  const log = caminhoLogDoServico(service.logFile);
  const cli = path.join(LAUNCHER_DIR, 'salutis.mjs');

  const script = [
    `$Host.UI.RawUI.WindowTitle = ${psQuote(`Salutis - ${service.name}`)}`,
    `Set-Location -LiteralPath ${psQuote(service.workingDirectory)}`,
    "Write-Host ''",
    "Write-Host 'SALUTIS CARE OS - console de diagnostico' -ForegroundColor Cyan",
    `Write-Host ${psQuote(`Servico : ${service.name} [${service.id}]`)}`,
    `Write-Host ${psQuote(`Estado  : ${info?.estado ?? 'desconhecido'}${info?.pid ? ` (PID ${info.pid})` : ''}`)}`,
    `Write-Host ${psQuote(`Pasta   : ${service.workingDirectory}`)}`,
    `Write-Host ${psQuote(`Porta   : ${service.port ?? '(nenhuma)'}`)}`,
    `Write-Host ${psQuote(`Log     : ${log}`)}`,
    "Write-Host ''",
    "Write-Host 'Comando real deste servico (NAO executado automaticamente):' -ForegroundColor Yellow",
    `Write-Host ${psQuote(`  ${linhaComando}`)}`,
    "Write-Host ''",
    "Write-Host 'Atalhos uteis:' -ForegroundColor Yellow",
    `Write-Host ${psQuote(`  Get-Content -Wait -Tail 50 "${log}"`)}`,
    `Write-Host ${psQuote(`  node "${cli}" status`)}`,
    `Write-Host ${psQuote(`  node "${cli}" restart ${service.id}`)}`,
    "Write-Host ''",
    "Write-Host 'Iniciar o servico aqui em primeiro plano cria uma SEGUNDA instancia,' -ForegroundColor DarkYellow",
    "Write-Host 'fora da supervisao. Prefira o comando restart acima.' -ForegroundColor DarkYellow",
    "Write-Host ''",
  ].join(CRLF);

  garantirRuntimeDir();
  const arquivo = caminhoRuntime(`console-${service.id}.ps1`);
  // BOM: o PowerShell 5.1 le .ps1 sem BOM como ANSI.
  writeFileSync(arquivo, BOM_UTF8 + script + CRLF, 'utf8');

  const filho = spawn(
    'cmd.exe',
    ['/c', 'start', '', 'powershell.exe', '-NoExit', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', arquivo],
    { cwd: service.workingDirectory, detached: true, windowsHide: false, shell: false, stdio: 'ignore' },
  );
  filho.unref();
}

function abrirNoSistema(alvo) {
  const filho = spawn('explorer.exe', [alvo], { detached: true, windowsHide: true, shell: false, stdio: 'ignore' });
  filho.unref();
}

// ─── Logs ───────────────────────────────────────────────────────────────
function resolverArquivoDeLog(alvo) {
  if (!alvo || alvo === 'launcher') return LAUNCHER_LOG;
  const service = getService(alvo);
  return caminhoLogDoServico(service.logFile);
}

async function mostrarLog(alvo, { tail = 80, seguir = false }) {
  const file = resolverArquivoDeLog(alvo);
  if (!existsSync(file)) {
    saida(`(sem log ainda: ${file})`);
    return;
  }
  const imprimirUltimas = async () => {
    const conteudo = await lerFinalDoArquivo(file, 256 * 1024);
    const linhas = redigirTexto(conteudo).split(/\r?\n/u).filter(Boolean);
    for (const linha of linhas.slice(-tail)) saida(linha);
  };
  await imprimirUltimas();
  if (!seguir) return;
  saida(`--- acompanhando ${file} (Ctrl+C para sair) ---`);
  let posicao = statSync(file).size;
  watch(file, { persistent: true }, () => {
    let tamanho;
    try {
      tamanho = statSync(file).size;
    } catch {
      return;
    }
    if (tamanho <= posicao) {
      posicao = tamanho;
      return;
    }
    const stream = createReadStream(file, { start: posicao, end: tamanho - 1, encoding: 'utf8' });
    posicao = tamanho;
    stream.on('data', (chunk) => process.stdout.write(redigirTexto(chunk)));
  });
  await new Promise(() => {});
}

function lerFinalDoArquivo(file, maxBytes) {
  const tamanho = statSync(file).size;
  const inicio = Math.max(0, tamanho - maxBytes);
  return new Promise((resolve, reject) => {
    let dados = '';
    createReadStream(file, { start: inicio, encoding: 'utf8' })
      .on('data', (chunk) => { dados += chunk; })
      .on('end', () => resolve(dados))
      .on('error', reject);
  });
}

// ─── Ajuda ──────────────────────────────────────────────────────────────
function ajuda() {
  saida(`
SALUTIS LAUNCHER — orquestrador local do ecossistema Salutis Care OS

  salutis start [servico...]      inicia tudo (ou so os servicos indicados) e liga a supervisao
  salutis stop [servico...]       para o que o Launcher iniciou, na ordem inversa das dependencias
  salutis restart [servico...]    parada limpa + nova partida
  salutis status [--json] [--watch]
  salutis diagnose [--json]       relatorio completo do ambiente (somente leitura)
  salutis logs [servico|launcher] [--tail N] [--follow]
  salutis console <servico|all>   abre PowerShell de diagnostico no diretorio do servico
  salutis app                     abre o Salutis em JANELA PROPRIA (perfil dedicado)
       --navegador                abre no navegador padrao do sistema, em vez da janela
       --fechar                   encerra apenas a janela do Salutis
       --sem-iniciar              nao sobe servico nenhum; so abre a janela
       --reparar-perfil           reconstroi o armazenamento local do perfil
                                  preservando o que ainda for legivel
  salutis open [servico]          sem servico: igual a "app"; com servico: abre a URL dele
  salutis conta <sair|trocar>     encerra a sessao do Salutis (nao guarda senha)
  salutis banco                   abre a administracao do PocketBase no navegador
  salutis folder                  abre a pasta do projeto
  salutis services                lista os servicos do registry
  salutis root                    imprime a raiz do projeto em uso
  salutis supervisor <status|stop>

Servicos conhecidos: ${loadRegistry().services.map((item) => item.id).join(', ')}
Raiz em uso: ${ROOT}

Exit codes: 0 pronto | 1 erro | 2 degradado | 3 uso incorreto
`.trim());
}

function listarServicos() {
  const registry = loadRegistry();
  saida('');
  for (const service of registry.services) {
    const faltando = missingRequirements(service);
    saida(`  ${service.id.padEnd(14)} ${service.enabled ? 'habilitado ' : 'desabilitado'} ${faltando.length ? 'INDISPONIVEL' : 'disponivel  '} ${service.port ? `porta ${service.port}` : ''}`);
    saida(`      ${service.description}`);
    if (faltando.length) saida(`      falta: ${faltando.join(', ')}`);
  }
  saida('');
}

// ─── Dispatcher ─────────────────────────────────────────────────────────
function separarArgumentos(argv) {
  const flags = new Map();
  const positional = [];
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (item.startsWith('--')) {
      const [chave, valorInline] = item.slice(2).split('=');
      const proximo = argv[index + 1];
      if (valorInline !== undefined) flags.set(chave, valorInline);
      else if (proximo && !proximo.startsWith('--')) { flags.set(chave, proximo); index += 1; }
      else flags.set(chave, true);
    } else positional.push(item);
  }
  return { flags, positional };
}

export async function executarCli(argv) {
  const [comando = 'status', ...resto] = argv;
  const { flags, positional } = separarArgumentos(resto);
  const json = flags.has('json');

  switch (comando) {
    case 'help':
    case '--help':
    case '-h':
      ajuda();
      return 0;

    case 'services':
      listarServicos();
      return 0;

    case 'root':
      // Usado pela bandeja para nao duplicar a regra de resolucao de raiz.
      saida(ROOT);
      return 0;

    case 'start': {
      const ids = positional.map((id) => getService(id).id);
      await garantirSupervisor();
      const resposta = await exigirResposta('start', { ids });
      if (json) { saida(JSON.stringify(resposta, null, 2)); return codigoDeSaida(resposta.status); }
      imprimirResultados(resposta);
      imprimirStatus(resposta.status);
      return codigoDeSaida(resposta.status);
    }

    case 'stop': {
      const ids = positional.map((id) => getService(id).id);
      const comSupervisor = await supervisorAtivo();
      const resposta = comSupervisor ? await exigirResposta('stop', { ids }) : await pararDireto(ids);
      if (comSupervisor && !ids.length && !flags.has('keep-supervisor')) {
        await enviarComando('shutdown', {}, { timeoutMs: 15000 }).catch(() => null);
      }
      if (json) { saida(JSON.stringify(resposta, null, 2)); return 0; }
      imprimirResultados(resposta);
      // Um processo adotado (iniciado fora do Launcher) continua no ar de
      // proposito. Anunciar "SISTEMA PARADO" nesse caso seria falso, entao o
      // fechamento reflete o estado real.
      const preservados = (resposta.resultados ?? []).filter((item) => item.estado === ESTADOS.ONLINE);
      saida('');
      if (preservados.length) {
        saida(`  SERVICOS DO LAUNCHER PARADOS. Continuam no ar (nao foram iniciados por ele): ${preservados.map((item) => item.id).join(', ')}`);
      } else {
        saida('  SISTEMA PARADO (nenhum processo de terceiros foi encerrado)');
      }
      saida('');
      return 0;
    }

    case 'restart': {
      const ids = positional.map((id) => getService(id).id);
      await garantirSupervisor();
      const resposta = await exigirResposta('restart', { ids });
      if (json) { saida(JSON.stringify(resposta, null, 2)); return codigoDeSaida(resposta.status); }
      imprimirResultados(resposta);
      imprimirStatus(resposta.status);
      return codigoDeSaida(resposta.status);
    }

    case 'status': {
      const status = await obterStatus({ preferirCache: flags.has('cache') });
      if (json) { saida(JSON.stringify(status, null, 2)); return codigoDeSaida(status); }
      if (flags.has('watch')) {
        for (;;) {
          const atual = await obterStatus();
          process.stdout.write("\u001b[2J\u001b[H");
          imprimirStatus(atual);
          await espera(3000);
        }
      }
      imprimirStatus(status);
      return codigoDeSaida(status);
    }

    case 'diagnose':
    case 'doctor': {
      const relatorio = await coletarDiagnostico();
      saida(json ? JSON.stringify(relatorio, null, 2) : formatarDiagnostico(relatorio));
      const quebrado = relatorio.servicos.some((item) => item.habilitado && item.disponivel && !item.saudavel && item.pidRegistradoVivo);
      return quebrado ? 2 : 0;
    }

    case 'logs': {
      const tail = Number.parseInt(flags.get('tail'), 10);
      await mostrarLog(positional[0], { tail: Number.isFinite(tail) ? tail : 80, seguir: flags.has('follow') });
      return 0;
    }

    case 'console': {
      const alvo = positional[0];
      if (!alvo) { saida('uso: salutis console <servico|all>'); return 3; }
      const status = await obterStatus({ preferirCache: true });
      const registry = loadRegistry();
      const servicos = alvo === 'all'
        ? registry.services.filter((service) => service.enabled && !missingRequirements(service).length)
        : [getService(alvo)];
      for (const service of servicos) abrirConsole(service, status);
      saida(`Console(s) aberto(s): ${servicos.map((item) => item.id).join(', ')}`);
      return 0;
    }

    case 'app':
    case 'open': {
      const registry = loadRegistry();

      // `open <servico>` continua sendo "abra a URL deste servico no
      // navegador padrao" (ex.: o painel do PocketBase). Sem servico, o
      // comando abre a JANELA DE APLICACAO do Salutis.
      if (positional[0]) {
        const service = getService(positional[0]);
        if (!service.openUrl) { saida(`o servico "${service.id}" nao declara URL para abrir`); return 3; }
        abrirNoSistema(service.openUrl);
        saida(`Abrindo ${service.openUrl} no navegador padrao`);
        return 0;
      }

      if (flags.has('fechar')) {
        const resultado = fecharJanela(registry.app);
        if (!resultado.fechada) { saida(`  ${resultado.motivo}`); return 0; }
        // `encerrarJanela` (e nao `encerrarProcesso`) porque o Chromium nao
        // suporta o encerramento em arvore: ver a explicacao em appwindow.mjs.
        const fim = await encerrarJanela(registry.app, resultado.pid);
        saida(`  janela do Salutis encerrada (PID ${resultado.pid}); nenhum outro navegador foi tocado`);
        if (fim.forcado) saida('  AVISO: a janela nao respondeu ao fechamento normal e precisou ser forcada.');
        return 0;
      }

      // Reparo do armazenamento do perfil. Existe porque um encerramento
      // abrupto do navegador quebra o checksum do log do LevelDB, e a partir
      // dai o Chromium DESCARTA em silencio tudo que for gravado depois do
      // ponto corrompido — a sessao "some" a cada abertura sem nenhum erro
      // visivel. O reparo preserva o que ainda e legivel.
      if (flags.has('reparar-perfil')) {
        const antes = diagnosticarArmazenamento(registry.app);
        saida(`  armazenamento do perfil: ${antes.estado.toUpperCase()} — ${antes.detalhe}`);
        if (antes.estado === 'ok') { saida('  nada a reparar.'); return 0; }
        if (antes.estado === 'ausente') { saida('  o perfil ainda nao tem armazenamento; abra o Salutis uma vez.'); return 0; }

        const janela = fecharJanela(registry.app);
        if (janela.fechada) {
          await encerrarJanela(registry.app, janela.pid);
          await espera(1200);
        }
        const pronto = await aguardarServicoOnline(registry.app.servico, 60000);
        if (!pronto.ok) { saida(`  o frontend nao esta pronto: ${pronto.motivo}`); return 1; }

        const resultado = await repararArmazenamento(registry.app);
        saida(`  ${resultado.restauradas} chave(s) preservada(s): ${resultado.chaves.join(', ') || '(nenhuma)'}`);
        saida(`  banco antigo movido para ${resultado.backup ?? '(nao havia)'} — nada foi apagado`);
        saida(`  estado apos o reparo: ${resultado.estado.toUpperCase()}`);
        return resultado.estado === 'ok' ? 0 : 1;
      }

      // Escape hatch documentado: abrir no navegador padrao do sistema em
      // vez da janela dedicada (util para depurar com as DevTools do perfil
      // pessoal, ou quando nao ha Chromium instalado).
      if (flags.has('navegador')) {
        abrirNoSistema(registry.app.url);
        saida(`Abrindo ${registry.app.url} no navegador padrao do sistema`);
        return 0;
      }

      // A deteccao de janela ja aberta (consulta WMI, ~680 ms) roda EM
      // PARALELO com a subida dos servicos: quando eles ficam prontos, a
      // resposta ja esta disponivel e nao soma ao tempo de abertura. Ela e
      // aguardada so em `abrirJanela`, que e onde a resposta importa.
      const deteccao = janelaAbertaAsync(registry.app);
      // A garantia dos servicos NAO depende mais de haver janela aberta.
      //
      // Antes a condicao era `if (!jaAberta && ...)`, e isso tratava "ja tem
      // janela" como prova de "os servicos estao no ar". Sao estados
      // independentes: `salutis stop` derruba os servicos e NAO fecha a
      // janela (fecha-la e um comando a parte, `app --fechar`). Com uma
      // janela sobrevivente e o sistema parado, `app` pulava exatamente a
      // etapa que existe para nunca mostrar uma janela quebrada, e o unico
      // start restante — o do fim deste bloco — vai por IPC ao supervisor
      // com `.catch(() => null)`: sem supervisor vivo ele falha calado.
      // Resultado observado: clicar no icone abria a aplicacao contra um
      // back-end morto.
      //
      // `start` e idempotente (verificado: com tudo no ar devolve os MESMOS
      // PIDs e exit 0), entao rodar sempre nao reinicia nada nem custa mais
      // que uma ida ao supervisor quando ja esta tudo de pe.
      if (!flags.has('sem-iniciar')) {
        // Nunca abrir uma janela quebrada: garante os servicos e espera o
        // frontend passar no health check antes de mostrar qualquer coisa.
        await garantirSupervisor();
        // Primeiro so a cadeia do frontend: e o que a janela precisa, e
        // subir tudo aqui atrasaria a abertura pelo tempo de boot dos
        // agentes. O restante do ecossistema sobe logo depois da janela.
        await exigirResposta('start', { ids: registry.app.servico ? [registry.app.servico] : [] });
        const pronto = await aguardarServicoOnline(registry.app.servico, 120000);
        if (!pronto.ok) {
          saida('');
          saida(`  Nao foi possivel abrir o Salutis: ${pronto.motivo}`);
          saida('');
          imprimirStatus(await obterStatus());
          saida('  Diagnostico: npm run salutis:diagnose');
          return 2;
        }
      }

      const resultado = abrirJanela(registry.app, { existenteJaVerificada: await deteccao });
      if (resultado.acao === 'aberta') {
        saida(`  Salutis Care OS aberto em janela propria (${resultado.navegador}, perfil dedicado) — ${registry.app.url}`);
      } else if (resultado.acao === 'focada') {
        saida(`  Salutis Care OS ja estava aberto (PID ${resultado.pid}) — janela trazida para a frente`);
      } else {
        saida(`  Salutis Care OS ja estava aberto (PID ${resultado.pid})`);
      }

      // Com a janela ja na tela, sobe o RESTANTE do ecossistema (ISA e
      // demais agentes residentes). Sem esta segunda passada, clicar no
      // icone deixava a ISA parada: o passo anterior inicia apenas a cadeia
      // do frontend, de proposito, para a janela aparecer rapido.
      if (!flags.has('sem-iniciar')) {
        const completo = await enviarComando('start', {}, { timeoutMs: TIMEOUT_OPERACAO_MS }).catch(() => null);
        const pendentes = (completo?.resultado?.status?.services ?? [])
          .filter((item) => [ESTADOS.FAILED, ESTADOS.DEGRADED].includes(item.estado));
        for (const item of pendentes) saida(`  atencao: ${item.nome} — ${item.ultimoErro ?? item.estado}`);
      }
      return 0;
    }

    case 'conta': {
      // "Sair da conta" e "Trocar usuario" usam o MESMO mecanismo de sessao
      // da aplicacao (o LocalAuthStore do SDK do PocketBase, em
      // localStorage). O Launcher nao guarda senha e nao autentica ninguem:
      // ele so encerra a sessao no perfil dedicado e devolve a tela de login.
      const registry = loadRegistry();
      const acao = positional[0] ?? 'sair';
      if (!['sair', 'trocar'].includes(acao)) {
        saida('uso: salutis conta <sair|trocar>');
        return 3;
      }

      const aberta = janelaAberta(registry.app, { usarCache: false });
      if (aberta) {
        const resultado = fecharJanela(registry.app);
        if (resultado.fechada) await encerrarJanela(registry.app, resultado.pid);
        // O Chromium mantem o banco de sessao aberto por um instante depois
        // de encerrar; sem esta folga a limpeza falha por arquivo em uso.
        await espera(1200);
      }

      // A limpeza acontece na origem do frontend, entao ele precisa estar no ar.
      const prontoParaLimpar = await aguardarServicoOnline(registry.app.servico, 60000);
      if (!prontoParaLimpar.ok) {
        saida(`  o frontend nao esta pronto: ${prontoParaLimpar.motivo}`);
        saida('  a sessao nao foi alterada.');
        return 2;
      }
      const { removidas, preservadas } = await encerrarSessao(registry.app);
      saida(removidas
        ? `  sessao do Salutis encerrada (${removidas} chave(s) de autenticacao removida(s))`
        : '  nenhuma sessao ativa para encerrar');
      saida(`  ${preservadas}`);
      saida('  nenhuma senha e guardada pelo Launcher; o proximo acesso passa pela tela de login normal');

      if (acao === 'trocar') {
        const pronto = await aguardarServicoOnline(registry.app.servico, 60000);
        if (!pronto.ok) {
          saida(`  o frontend nao esta pronto: ${pronto.motivo}`);
          return 2;
        }
        abrirJanela(registry.app, { existenteJaVerificada: null });
        saida('  janela reaberta na tela de login — entre com o outro usuario');
      }
      return 0;
    }

    case 'banco': {
      // Funcao ADMINISTRATIVA, deliberadamente separada de "abrir o sistema".
      // Abre no navegador PADRAO (nao na janela do Salutis) para deixar claro
      // que e outro contexto, com autenticacao propria do PocketBase. O
      // Launcher nao guarda nem repassa credencial administrativa.
      const registry = loadRegistry();
      const pb = getService('pocketbase');
      if (!pb.openUrl) { saida('o servico pocketbase nao declara URL de administracao'); return 3; }

      const saude = await verificarSaude(pb);
      if (!saude.ok) {
        saida('');
        saida(`  O PocketBase nao esta respondendo (${saude.detalhe}).`);
        saida('  A administracao do banco nao foi aberta para nao mostrar uma pagina quebrada.');
        saida('');
        saida('  Suba o servico com:  npm run salutis:start');
        saida('  Ou investigue com:   npm run salutis:diagnose');
        saida('');
        return 2;
      }
      abrirNoSistema(pb.openUrl);
      saida(`  Administracao do banco aberta no navegador padrao — ${pb.openUrl}`);
      saida('  autenticacao propria do PocketBase; o Launcher nao repassa credencial');
      return 0;
    }

    case 'folder':
      abrirNoSistema(ROOT);
      return 0;

    case 'supervisor': {
      const sub = positional[0] ?? 'status';
      if (sub === 'status') {
        const ativo = await supervisorAtivo();
        const estado = lerEstado();
        saida(`supervisor: ${ativo ? 'ATIVO' : 'inativo'}${estado.supervisor?.pid ? ` (pid registrado ${estado.supervisor.pid})` : ''}`);
        return ativo ? 0 : 1;
      }
      if (sub === 'stop') {
        const resposta = await enviarComando('shutdown', {}, { timeoutMs: 15000 });
        saida(resposta?.ok ? 'supervisor encerrando (servicos gerenciados tambem sao parados)' : 'nenhum supervisor ativo');
        return 0;
      }
      saida('uso: salutis supervisor <status|stop>');
      return 3;
    }

    default:
      saida(`comando desconhecido: ${comando}`);
      ajuda();
      return 3;
  }
}
