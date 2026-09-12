// diagnose.mjs — Salutis Launcher: relatorio de diagnostico do ambiente.
//
// Responde, sem que o usuario precise abrir pasta nenhuma nem lembrar
// comando nenhum (secoes 23 e 32): o que existe, o que esta rodando, em
// que porta, sob qual PID, com qual saude, e o que esta faltando.
// E somente leitura — nao inicia, nao para e nao altera nada.
import { existsSync, readFileSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  LAUNCHER_DIR, LOGS_DIR, REGISTRY_FILE, REGISTRY_LOCAL_FILE, ROOT, ROOT_ORIGIN,
  RUNTIME_DIR, loadRegistry, missingRequirements, resolveCommandPath, verificarConfiguracao,
} from './config.mjs';
import { caminhoLogDoServico } from './log.mjs';
import { descreverProcessos, donoDaPorta, portaEmUso, processoVivo } from './proc.mjs';
import { verificarSaude } from './health.mjs';
import { lerEstado, lerStatus } from './state.mjs';
import { supervisorAtivo } from './ipc.mjs';
import { diagnosticarArmazenamento, janelaAberta, listarNavegadoresDisponiveis, resolverNavegador } from './appwindow.mjs';

function versaoDoNpm() {
  const base = path.dirname(process.execPath);
  const candidatos = [
    path.join(base, 'node_modules', 'npm', 'package.json'),
    path.join(base, 'lib', 'node_modules', 'npm', 'package.json'),
  ];
  for (const candidato of candidatos) {
    if (!existsSync(candidato)) continue;
    try {
      return JSON.parse(readFileSync(candidato, 'utf8')).version ?? null;
    } catch {
      return null;
    }
  }
  return null;
}

function versaoDe(comando, args) {
  const resultado = spawnSync(comando, args, { encoding: 'utf8', shell: false, windowsHide: true, timeout: 10000 });
  if (resultado.error || resultado.status !== 0) return null;
  return (resultado.stdout || resultado.stderr || '').trim().split(/\r?\n/u)[0] || null;
}

export async function coletarDiagnostico() {
  const registry = loadRegistry();
  const estado = lerEstado();
  const status = lerStatus();

  const ambiente = {
    plataforma: `${os.type()} ${os.release()} (${process.arch})`,
    hostname: os.hostname(),
    usuario: os.userInfo().username,
    node: process.version,
    nodeExecutavel: process.execPath,
    npm: versaoDoNpm(),
    powershell: process.platform === 'win32' ? versaoDe('powershell.exe', ['-NoProfile', '-Command', '$PSVersionTable.PSVersion.ToString()']) : null,
    memoriaLivreMb: Math.round(os.freemem() / 1024 / 1024),
    uptimeHoras: Math.round((os.uptime() / 3600) * 10) / 10,
  };

  const caminhos = {
    raiz: ROOT,
    raizOrigem: ROOT_ORIGIN,
    launcher: LAUNCHER_DIR,
    registry: REGISTRY_FILE,
    registryLocal: existsSync(REGISTRY_LOCAL_FILE) ? REGISTRY_LOCAL_FILE : null,
    runtime: RUNTIME_DIR,
    logs: LOGS_DIR,
    runtimeExiste: existsSync(RUNTIME_DIR),
  };

  const supervisor = {
    respondendo: await supervisorAtivo(),
    pidRegistrado: estado.supervisor?.pid ?? null,
    pidVivo: estado.supervisor?.pid ? processoVivo(estado.supervisor.pid) : false,
    statusPublicadoEm: status?.atualizadoEm ?? null,
  };

  const pidsConhecidos = Object.values(estado.services ?? {}).map((item) => item.pid).filter(Boolean);
  const descricoes = descreverProcessos(pidsConhecidos);

  const servicos = [];
  for (const service of registry.services) {
    const faltando = missingRequirements(service);
    const registrado = estado.services?.[service.id] ?? null;
    const comando = resolveCommandPath(service);
    const donoPorta = service.port ? donoDaPorta(service.port) : null;
    const portaOcupada = service.port ? await portaEmUso(service.port) : null;
    const saude = faltando.length ? { ok: false, detalhe: 'nao aplicavel (servico indisponivel)', latencyMs: null } : await verificarSaude(service, { pid: registrado?.pid ?? donoPorta });
    const logFile = caminhoLogDoServico(service.logFile);

    servicos.push({
      id: service.id,
      nome: service.name,
      tipo: service.type,
      habilitado: service.enabled,
      disponivel: faltando.length === 0,
      faltando,
      workingDirectory: path.relative(ROOT, service.workingDirectory) || '.',
      comando: comando ? path.relative(ROOT, comando) : null,
      envFile: service.envFile ? { caminho: path.relative(ROOT, service.envFile), existe: existsSync(service.envFile) } : null,
      dependeDe: service.dependsOn,
      porta: service.port,
      portaOcupada,
      pidNaPorta: donoPorta,
      pidRegistrado: registrado?.pid ?? null,
      pidRegistradoVivo: registrado?.pid ? processoVivo(registrado.pid) : false,
      processo: registrado?.pid ? descricoes.get(registrado.pid) ?? null : null,
      configuracao: (() => {
        const check = verificarConfiguracao(service);
        if (!check) return null;
        return {
          arquivo: path.relative(ROOT, check.arquivo),
          existe: check.existe,
          faltandoObrigatorias: check.faltandoObrigatorias,
          faltandoRecomendadas: check.faltandoRecomendadas,
          observacao: check.observacao,
        };
      })(),
      saudavel: saude.ok,
      saude: saude.detalhe,
      latenciaMs: saude.latencyMs,
      log: {
        caminho: path.relative(ROOT, logFile),
        existe: existsSync(logFile),
        bytes: existsSync(logFile) ? statSync(logFile).size : 0,
      },
    });
  }

  const portasEmUso = [];
  for (const service of registry.services) {
    if (!service.port) continue;
    if (await portaEmUso(service.port)) {
      portasEmUso.push({ porta: service.port, servico: service.id, pid: donoDaPorta(service.port) });
    }
  }

  // Janela de aplicacao: nao e um servico supervisionado, mas e a primeira
  // coisa que o usuario ve — entra no diagnostico com a mesma clareza.
  const escolhido = resolverNavegador(registry.app.navegador);
  const aberta = janelaAberta(registry.app);
  const janela = {
    url: registry.app.url,
    titulo: registry.app.titulo,
    servicoDeOrigem: registry.app.servico,
    preferencia: registry.app.navegador,
    navegadorEscolhido: escolhido ? `${escolhido.rotulo} (${escolhido.caminho})` : null,
    navegadoresDisponiveis: listarNavegadoresDisponiveis().map((item) => item.rotulo),
    perfil: path.relative(ROOT, registry.app.perfil),
    perfilExiste: existsSync(registry.app.perfil),
    aberta: Boolean(aberta),
    pid: aberta?.pid ?? null,
    armazenamento: diagnosticarArmazenamento(registry.app),
  };

  return { geradoEm: new Date().toISOString(), ambiente, caminhos, supervisor, janela, servicos, portasEmUso };
}

function simNao(valor) {
  return valor ? 'sim' : 'nao';
}

export function formatarDiagnostico(relatorio) {
  const linhas = [];
  const titulo = (texto) => {
    linhas.push('');
    linhas.push(texto);
    linhas.push('-'.repeat(texto.length));
  };

  linhas.push('SALUTIS CARE OS — DIAGNOSTICO DO LAUNCHER');
  linhas.push(`gerado em ${relatorio.geradoEm}`);

  titulo('Ambiente');
  linhas.push(`  Sistema        ${relatorio.ambiente.plataforma}`);
  linhas.push(`  Maquina        ${relatorio.ambiente.hostname} (usuario ${relatorio.ambiente.usuario})`);
  linhas.push(`  Node           ${relatorio.ambiente.node} — ${relatorio.ambiente.nodeExecutavel}`);
  linhas.push(`  npm            ${relatorio.ambiente.npm ?? 'nao localizado junto ao Node'}`);
  linhas.push(`  PowerShell     ${relatorio.ambiente.powershell ?? 'nao disponivel'}`);
  linhas.push(`  Memoria livre  ${relatorio.ambiente.memoriaLivreMb} MB`);

  titulo('Caminhos');
  linhas.push(`  Raiz do projeto  ${relatorio.caminhos.raiz}`);
  linhas.push(`  Origem da raiz   ${relatorio.caminhos.raizOrigem}`);
  linhas.push(`  Service Registry ${relatorio.caminhos.registry}`);
  linhas.push(`  Override local   ${relatorio.caminhos.registryLocal ?? '(nenhum)'}`);
  linhas.push(`  Runtime/logs     ${relatorio.caminhos.runtime} (existe: ${simNao(relatorio.caminhos.runtimeExiste)})`);

  titulo('Supervisor');
  linhas.push(`  Respondendo no canal de controle: ${simNao(relatorio.supervisor.respondendo)}`);
  linhas.push(`  PID registrado: ${relatorio.supervisor.pidRegistrado ?? '(nenhum)'} — vivo: ${simNao(relatorio.supervisor.pidVivo)}`);
  linhas.push(`  Ultimo status publicado: ${relatorio.supervisor.statusPublicadoEm ?? '(nunca)'}`);

  titulo('Janela de aplicacao');
  linhas.push(`  URL              ${relatorio.janela.url} (servico "${relatorio.janela.servicoDeOrigem}")`);
  linhas.push(`  Navegador        ${relatorio.janela.navegadorEscolhido ?? 'NENHUM Chromium encontrado (usara o navegador padrao)'}`);
  linhas.push(`  Disponiveis      ${relatorio.janela.navegadoresDisponiveis.join(', ') || '(nenhum)'} | preferencia: ${relatorio.janela.preferencia}`);
  linhas.push(`  Perfil dedicado  ${relatorio.janela.perfil} (existe: ${simNao(relatorio.janela.perfilExiste)})`);
  linhas.push(`  Janela aberta    ${relatorio.janela.aberta ? `sim (PID ${relatorio.janela.pid})` : 'nao'}`);
  const armazenamento = relatorio.janela.armazenamento;
  linhas.push(`  Armazenamento    ${armazenamento.estado.toUpperCase()} — ${armazenamento.detalhe}`);
  if (armazenamento.estado === 'corrompido') linhas.push('                   -> repare com: salutis app --reparar-perfil');

  titulo('Servicos');
  for (const servico of relatorio.servicos) {
    linhas.push('');
    linhas.push(`  [${servico.id}] ${servico.nome} (${servico.tipo})`);
    linhas.push(`     habilitado: ${simNao(servico.habilitado)} | disponivel neste checkout: ${simNao(servico.disponivel)}`);
    if (servico.faltando.length) linhas.push(`     faltando: ${servico.faltando.join(', ')}`);
    linhas.push(`     diretorio: ${servico.workingDirectory}`);
    linhas.push(`     comando:   ${servico.comando ?? '(nao encontrado)'}`);
    if (servico.envFile) linhas.push(`     .env:      ${servico.envFile.caminho} (existe: ${simNao(servico.envFile.existe)})`);
    if (servico.dependeDe.length) linhas.push(`     depende de: ${servico.dependeDe.join(', ')}`);
    if (servico.porta !== null) {
      linhas.push(`     porta ${servico.porta}: ${servico.portaOcupada ? `EM USO (PID ${servico.pidNaPorta ?? 'desconhecido'})` : 'livre'}`);
    }
    linhas.push(`     PID registrado: ${servico.pidRegistrado ?? '(nenhum)'}${servico.pidRegistrado ? ` — vivo: ${simNao(servico.pidRegistradoVivo)}` : ''}`);
    if (servico.processo?.executablePath) linhas.push(`     executavel do PID: ${servico.processo.executablePath}`);
    if (servico.configuracao) {
      const cfg = servico.configuracao;
      const estado = !cfg.existe
        ? 'ARQUIVO AUSENTE'
        : (cfg.faltandoObrigatorias.length ? `FALTAM OBRIGATORIAS: ${cfg.faltandoObrigatorias.join(', ')}` : 'ok');
      linhas.push(`     configuracao (${cfg.arquivo}): ${estado}`);
      if (cfg.faltandoRecomendadas.length) linhas.push(`       recomendadas ausentes: ${cfg.faltandoRecomendadas.join(', ')}`);
      if ((!cfg.existe || cfg.faltandoObrigatorias.length) && cfg.observacao) linhas.push(`       -> ${cfg.observacao}`);
    }
    linhas.push(`     health check: ${servico.saudavel ? 'OK' : 'FALHOU'} — ${servico.saude}`);
    linhas.push(`     log: ${servico.log.caminho} (${servico.log.existe ? `${Math.round(servico.log.bytes / 1024)} KB` : 'ainda nao criado'})`);
  }

  titulo('Portas em uso (entre as declaradas no registry)');
  if (!relatorio.portasEmUso.length) linhas.push('  (nenhuma)');
  for (const item of relatorio.portasEmUso) linhas.push(`  ${item.porta} — servico "${item.servico}" — PID ${item.pid ?? 'desconhecido'}`);

  linhas.push('');
  return linhas.join('\n');
}
