// config.mjs — Salutis Launcher: resolucao de raiz, caminhos e leitura do
// Service Registry.
//
// PRINCIPIO: o Launcher e infraestrutura pura. Ele nao conhece nenhum
// servico "por dentro" — tudo vem de `tools/launcher/services.json`
// (versionado) e, opcionalmente, de `tools/launcher/services.local.json`
// (nao versionado, override local por id de servico).
//
// A RAIZ e resolvida dinamicamente, nesta ordem:
//   1. variavel de ambiente SALUTIS_ROOT (permite operar um checkout
//      diferente daquele onde o codigo do Launcher esta — util quando o
//      Launcher e instalado a partir de um worktree e o ambiente de
//      trabalho diario e outro clone);
//   2. arquivo `tools/launcher/.salutis-root` (uma linha, caminho absoluto);
//   3. o proprio repositorio onde este arquivo esta (../..).
// Em todos os casos a raiz e VALIDADA (tem que ser um checkout do Salutis
// Care OS) antes de qualquer spawn — nunca se assume um caminho.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const LAUNCHER_DIR = path.resolve(HERE, '..');
const REPO_OF_LAUNCHER = path.resolve(LAUNCHER_DIR, '..', '..');
const ROOT_HINT_FILE = path.join(LAUNCHER_DIR, '.salutis-root');

export class LauncherError extends Error {
  constructor(message, { code = 'LAUNCHER_ERROR', hint } = {}) {
    super(message);
    this.name = 'LauncherError';
    this.code = code;
    this.hint = hint;
  }
}

/** Um diretorio so e aceito como raiz se tiver a assinatura do monorepo. */
function looksLikeSalutisRoot(dir) {
  const pkg = path.join(dir, 'package.json');
  if (!existsSync(pkg)) return false;
  try {
    return JSON.parse(readFileSync(pkg, 'utf8')).name === 'salutis-care-os';
  } catch {
    return false;
  }
}

function resolveRoot() {
  const candidates = [];
  if (process.env.SALUTIS_ROOT) candidates.push({ dir: path.resolve(process.env.SALUTIS_ROOT), origin: 'SALUTIS_ROOT' });
  if (existsSync(ROOT_HINT_FILE)) {
    const hint = readFileSync(ROOT_HINT_FILE, 'utf8')
      .split(/\r?\n/u)
      .map((line) => line.trim())
      .find((line) => line && !line.startsWith('#'));
    if (hint) candidates.push({ dir: path.resolve(hint), origin: 'tools/launcher/.salutis-root' });
  }
  candidates.push({ dir: REPO_OF_LAUNCHER, origin: 'repositorio do proprio Launcher' });

  for (const candidate of candidates) {
    if (looksLikeSalutisRoot(candidate.dir)) return candidate;
  }
  throw new LauncherError(
    `Nenhuma raiz valida do Salutis Care OS encontrada. Tentado: ${candidates.map((c) => `${c.dir} (${c.origin})`).join('; ')}.`,
    { code: 'ROOT_NOT_FOUND', hint: 'Defina SALUTIS_ROOT ou crie tools/launcher/.salutis-root com o caminho do checkout.' },
  );
}

const resolved = resolveRoot();
export const ROOT = resolved.dir;
export const ROOT_ORIGIN = resolved.origin;

export const RUNTIME_DIR = path.join(ROOT, '.salutis-launcher');
export const LOGS_DIR = path.join(RUNTIME_DIR, 'logs');
export const STATE_FILE = path.join(RUNTIME_DIR, 'state.json');
export const STATUS_FILE = path.join(RUNTIME_DIR, 'status.json');
export const LAUNCHER_LOG = path.join(LOGS_DIR, 'launcher.log');
export const REGISTRY_FILE = path.join(LAUNCHER_DIR, 'services.json');
export const REGISTRY_LOCAL_FILE = path.join(LAUNCHER_DIR, 'services.local.json');

/** Nome do named pipe de controle — derivado da raiz, para que dois
 *  checkouts diferentes nunca conversem com o supervisor um do outro. */
export function controlPipeName(root = ROOT) {
  let hash = 0;
  const key = path.resolve(root).toLowerCase();
  for (let index = 0; index < key.length; index += 1) hash = (Math.imul(hash, 31) + key.charCodeAt(index)) | 0;
  const suffix = (hash >>> 0).toString(36);
  return process.platform === 'win32'
    ? `\\\\.\\pipe\\salutis-launcher-${suffix}`
    : path.join(RUNTIME_DIR, `control-${suffix}.sock`);
}

const ID_PATTERN = /^[a-z][a-z0-9-]{1,31}$/u;

/** Impede que qualquer caminho do registry escape da raiz (path traversal). */
function resolveInsideRoot(relative, label) {
  if (typeof relative !== 'string' || !relative.trim()) {
    throw new LauncherError(`${label}: caminho vazio no registry.`, { code: 'REGISTRY_INVALID' });
  }
  if (path.isAbsolute(relative)) {
    throw new LauncherError(`${label}: caminho absoluto nao e permitido no registry ("${relative}").`, { code: 'REGISTRY_INVALID' });
  }
  const absolute = path.resolve(ROOT, relative);
  const inside = absolute === ROOT || absolute.startsWith(ROOT + path.sep);
  if (!inside) {
    throw new LauncherError(`${label}: caminho aponta para fora da raiz do projeto ("${relative}").`, { code: 'REGISTRY_INVALID' });
  }
  return absolute;
}

function assertStringArray(value, label) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new LauncherError(`${label} deve ser uma lista de strings.`, { code: 'REGISTRY_INVALID' });
  }
  return value;
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new LauncherError(`Falha ao ler ${path.basename(file)}: ${error.message}`, { code: 'REGISTRY_INVALID' });
  }
}

function normalizeService(raw, defaults) {
  if (!ID_PATTERN.test(raw.id ?? '')) {
    throw new LauncherError(`id de servico invalido: ${JSON.stringify(raw.id)} (use minusculas, digitos e hifen).`, { code: 'REGISTRY_INVALID' });
  }
  const label = `servico "${raw.id}"`;
  const command = raw.command ?? {};
  if (!['exe', 'node'].includes(command.kind)) {
    throw new LauncherError(`${label}: command.kind deve ser "exe" ou "node".`, { code: 'REGISTRY_INVALID' });
  }
  const candidates = assertStringArray(command.candidates ?? [], `${label}: command.candidates`);
  if (!candidates.length) throw new LauncherError(`${label}: command.candidates vazio.`, { code: 'REGISTRY_INVALID' });

  const service = {
    id: raw.id,
    name: raw.name || raw.id,
    description: raw.description || '',
    type: raw.type || 'service',
    enabled: raw.enabled !== false,
    primary: raw.primary === true,
    startupOrder: Number.isFinite(raw.startupOrder) ? raw.startupOrder : 100,
    dependsOn: assertStringArray(raw.dependsOn ?? [], `${label}: dependsOn`),
    workingDirectory: resolveInsideRoot(raw.workingDirectory || '.', `${label}: workingDirectory`),
    requires: assertStringArray(raw.requires ?? [], `${label}: requires`).map((rel) => resolveInsideRoot(rel, `${label}: requires`)),
    envFile: raw.envFile ? resolveInsideRoot(raw.envFile, `${label}: envFile`) : null,
    commandKind: command.kind,
    commandCandidates: candidates.map((rel) => resolveInsideRoot(rel, `${label}: command.candidates`)),
    nodeArgs: assertStringArray(raw.nodeArgs ?? [], `${label}: nodeArgs`),
    arguments: assertStringArray(raw.arguments ?? [], `${label}: arguments`),
    port: Number.isFinite(raw.port) ? raw.port : null,
    healthCheck: raw.healthCheck ?? { type: 'process' },
    openUrl: typeof raw.openUrl === 'string' ? raw.openUrl : null,
    logFile: raw.logFile || `${raw.id}.log`,
    // Variaveis que o servico PRECISA para funcionar de verdade. O
    // Launcher so verifica se o NOME existe e tem valor — nunca le, nunca
    // guarda e nunca imprime o valor. Existe porque um servico pode subir,
    // passar no health check e ainda assim estar inutilizavel: foi o caso
    // real do login travado por falta de VITE_CAPTCHA_PROVIDER.
    configuracao: raw.configuracao
      ? {
        arquivo: resolveInsideRoot(raw.configuracao.arquivo, `${label}: configuracao.arquivo`),
        obrigatorias: assertStringArray(raw.configuracao.obrigatorias ?? [], `${label}: configuracao.obrigatorias`),
        recomendadas: assertStringArray(raw.configuracao.recomendadas ?? [], `${label}: configuracao.recomendadas`),
        observacao: raw.configuracao.observacao ?? '',
      }
      : null,
    startupTimeoutMs: raw.startupTimeoutMs ?? defaults.startupTimeoutMs ?? 90000,
    healthTimeoutMs: raw.healthTimeoutMs ?? defaults.healthTimeoutMs ?? 4000,
    healthIntervalMs: raw.healthIntervalMs ?? defaults.healthIntervalMs ?? 5000,
    restartPolicy: raw.restartPolicy ?? defaults.restartPolicy ?? 'on-failure',
    maxRestartAttempts: raw.maxRestartAttempts ?? defaults.maxRestartAttempts ?? 3,
    restartBackoffMs: raw.restartBackoffMs ?? defaults.restartBackoffMs ?? [2000, 6000, 15000],
    restartResetMs: raw.restartResetMs ?? defaults.restartResetMs ?? 60000,
    stopTimeoutMs: raw.stopTimeoutMs ?? defaults.stopTimeoutMs ?? 12000,
  };

  if (!['always', 'on-failure', 'never'].includes(service.restartPolicy)) {
    throw new LauncherError(`${label}: restartPolicy invalida ("${service.restartPolicy}").`, { code: 'REGISTRY_INVALID' });
  }
  const check = service.healthCheck;
  if (!['http', 'tcp', 'process'].includes(check.type)) {
    throw new LauncherError(`${label}: healthCheck.type invalido.`, { code: 'REGISTRY_INVALID' });
  }
  if (check.type === 'http') {
    let parsed;
    try {
      parsed = new URL(check.url);
    } catch {
      throw new LauncherError(`${label}: healthCheck.url invalida.`, { code: 'REGISTRY_INVALID' });
    }
    // Guarda de seguranca: o Launcher so sonda servicos locais. Ele nunca
    // faz requisicao para host externo em nome do usuario.
    if (!['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)) {
      throw new LauncherError(`${label}: healthCheck.url deve ser loopback (127.0.0.1/localhost).`, { code: 'REGISTRY_INVALID' });
    }
  }
  return service;
}

/**
 * Bloco `app` do registry: descreve a JANELA DE APLICACAO do Salutis (nao um
 * servico — a janela nao e supervisionada nem reiniciada; e a interface que
 * o usuario abre e fecha). Validado com o mesmo rigor dos servicos: URL
 * obrigatoriamente loopback e perfil obrigatoriamente dentro da raiz.
 */
function normalizeApp(raw = {}, services) {
  const app = {
    titulo: raw.titulo || 'Salutis Care OS',
    servico: raw.servico || services.find((item) => item.primary)?.id || null,
    url: raw.url || null,
    navegador: raw.navegador || 'auto',
    perfil: raw.perfil || '.salutis-launcher/browser-profile',
    janela: {
      // Padrao MAXIMIZADA: a janela nasce ocupando a area de trabalho do
      // monitor ativo. `largura`/`altura` so entram em jogo quando
      // `maximizada` for explicitamente false.
      maximizada: raw.janela?.maximizada !== false,
      largura: Number.isFinite(raw.janela?.largura) ? raw.janela.largura : 1440,
      altura: Number.isFinite(raw.janela?.altura) ? raw.janela.altura : 900,
    },
  };

  if (app.servico && !services.some((item) => item.id === app.servico)) {
    throw new LauncherError(`app.servico aponta para um servico inexistente: "${app.servico}".`, { code: 'REGISTRY_INVALID' });
  }
  if (!app.url) {
    const servico = services.find((item) => item.id === app.servico);
    app.url = servico?.openUrl ?? null;
  }
  if (!app.url) throw new LauncherError('app.url nao definida e o servico da janela nao declara openUrl.', { code: 'REGISTRY_INVALID' });

  let parsed;
  try {
    parsed = new URL(app.url);
  } catch {
    throw new LauncherError(`app.url invalida: ${app.url}`, { code: 'REGISTRY_INVALID' });
  }
  // A janela do app so aponta para o proprio ambiente local. Sem esta
  // guarda, um registry adulterado poderia abrir uma janela sem barra de
  // enderecos (onde o usuario nao ve o destino) num host qualquer.
  if (!['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)) {
    throw new LauncherError('app.url deve ser loopback (127.0.0.1/localhost).', { code: 'REGISTRY_INVALID' });
  }
  if (!['auto', 'edge', 'chrome'].includes(app.navegador)) {
    throw new LauncherError(`app.navegador invalido: "${app.navegador}" (use auto, edge ou chrome).`, { code: 'REGISTRY_INVALID' });
  }
  app.perfil = resolveInsideRoot(app.perfil, 'app.perfil');
  return app;
}

let cachedRegistry = null;

export function loadRegistry({ reload = false } = {}) {
  if (cachedRegistry && !reload) return cachedRegistry;
  if (!existsSync(REGISTRY_FILE)) throw new LauncherError(`Service Registry ausente: ${REGISTRY_FILE}`, { code: 'REGISTRY_MISSING' });
  const base = readJson(REGISTRY_FILE);
  const defaults = { ...(base.defaults ?? {}) };
  const overrides = existsSync(REGISTRY_LOCAL_FILE) ? readJson(REGISTRY_LOCAL_FILE) : {};
  Object.assign(defaults, overrides.defaults ?? {});

  const overrideById = new Map();
  for (const item of overrides.services ?? []) {
    if (!item || typeof item.id !== 'string') {
      throw new LauncherError('services.local.json: cada override precisa de um "id".', { code: 'REGISTRY_INVALID' });
    }
    overrideById.set(item.id, item);
  }

  const seen = new Set();
  const services = [];
  for (const raw of base.services ?? []) {
    const merged = { ...raw, ...(overrideById.get(raw.id) ?? {}) };
    const service = normalizeService(merged, defaults);
    if (seen.has(service.id)) throw new LauncherError(`id de servico duplicado no registry: ${service.id}`, { code: 'REGISTRY_INVALID' });
    seen.add(service.id);
    services.push(service);
    overrideById.delete(raw.id);
  }
  // Overrides podem TAMBEM declarar servicos novos (extensibilidade local).
  for (const raw of overrideById.values()) {
    const service = normalizeService(raw, defaults);
    if (seen.has(service.id)) throw new LauncherError(`id de servico duplicado no registry: ${service.id}`, { code: 'REGISTRY_INVALID' });
    seen.add(service.id);
    services.push(service);
  }

  for (const service of services) {
    for (const dep of service.dependsOn) {
      if (!seen.has(dep)) throw new LauncherError(`servico "${service.id}" depende de "${dep}", que nao existe no registry.`, { code: 'REGISTRY_INVALID' });
      if (dep === service.id) throw new LauncherError(`servico "${service.id}" depende de si mesmo.`, { code: 'REGISTRY_INVALID' });
    }
  }
  detectCycles(services);

  const app = normalizeApp({ ...(base.app ?? {}), ...(overrides.app ?? {}) }, services);
  cachedRegistry = { version: base.version ?? 1, defaults, services, app, order: topologicalOrder(services) };
  return cachedRegistry;
}

function detectCycles(services) {
  const byId = new Map(services.map((service) => [service.id, service]));
  const state = new Map();
  const visit = (id, trail) => {
    const current = state.get(id);
    if (current === 'done') return;
    if (current === 'visiting') {
      throw new LauncherError(`ciclo de dependencia no registry: ${[...trail, id].join(' -> ')}`, { code: 'REGISTRY_INVALID' });
    }
    state.set(id, 'visiting');
    for (const dep of byId.get(id).dependsOn) visit(dep, [...trail, id]);
    state.set(id, 'done');
  };
  for (const service of services) visit(service.id, []);
}

/** Ordem de partida: dependencias primeiro; empate resolvido por
 *  startupOrder e depois por id (deterministico). */
export function topologicalOrder(services) {
  const byId = new Map(services.map((service) => [service.id, service]));
  const emitted = [];
  const done = new Set();
  const pending = [...services].sort((a, b) => a.startupOrder - b.startupOrder || a.id.localeCompare(b.id));
  while (pending.length) {
    const index = pending.findIndex((service) => service.dependsOn.every((dep) => done.has(dep) || !byId.has(dep)));
    if (index === -1) throw new LauncherError('nao foi possivel ordenar os servicos (dependencia irresoluvel).', { code: 'REGISTRY_INVALID' });
    const [service] = pending.splice(index, 1);
    done.add(service.id);
    emitted.push(service.id);
  }
  return emitted;
}

export function getService(id, registry = loadRegistry()) {
  const service = registry.services.find((item) => item.id === id);
  if (!service) {
    throw new LauncherError(
      `servico desconhecido: "${id}". Conhecidos: ${registry.services.map((item) => item.id).join(', ')}.`,
      { code: 'UNKNOWN_SERVICE' },
    );
  }
  return service;
}

/**
 * Verifica a configuracao declarada do servico. Retorna apenas NOMES de
 * variaveis ausentes — nenhum valor sai desta funcao.
 */
export function verificarConfiguracao(service) {
  const config = service.configuracao;
  if (!config) return null;
  const existe = existsSync(config.arquivo);
  const definidas = new Set();
  if (existe) {
    for (const linha of readFileSync(config.arquivo, 'utf8').split(String.fromCharCode(10))) {
      const texto = linha.trim();
      if (!texto || texto.startsWith('#')) continue;
      const separador = texto.indexOf('=');
      if (separador < 1) continue;
      if (texto.slice(separador + 1).trim()) definidas.add(texto.slice(0, separador).trim());
    }
  }
  return {
    arquivo: config.arquivo,
    existe,
    faltandoObrigatorias: config.obrigatorias.filter((nome) => !definidas.has(nome)),
    faltandoRecomendadas: config.recomendadas.filter((nome) => !definidas.has(nome)),
    observacao: config.observacao,
  };
}

/** Primeiro candidato existente do comando; null se nenhum existir. */
export function resolveCommandPath(service) {
  return service.commandCandidates.find((candidate) => existsSync(candidate)) ?? null;
}

/** Pre-condicoes de arquivo: se faltar alguma, o servico e INDISPONIVEL
 *  neste checkout (nunca FALHA — a distincao importa: "nao existe aqui" e
 *  diferente de "existe e quebrou"). */
export function missingRequirements(service) {
  const relative = (file) => path.relative(ROOT, file) || file;
  const missing = service.requires.filter((file) => !existsSync(file)).map(relative);
  if (!resolveCommandPath(service)) {
    missing.push(`${relative(service.commandCandidates[0])} (executavel/script do servico)`);
  }
  return missing;
}
