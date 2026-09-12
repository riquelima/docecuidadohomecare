// supervisor.mjs — Salutis Launcher: Process Manager + Dependency Manager +
// Health Monitor + Restart Manager + Status Engine.
//
// O supervisor e um unico processo Node, sem janela, dono de todos os
// processos de servico. Ele:
//   * respeita a topologia de dependencias na subida e na descida;
//   * e IDEMPOTENTE: antes de iniciar qualquer coisa, verifica saude e
//     adota o que ja estiver de pe (inclusive processo iniciado fora do
//     Launcher — que passa a ser observado, mas NUNCA e encerrado por ele);
//   * so considera um servico pronto depois do health check passar, nunca
//     por "o processo foi criado";
//   * reinicia com backoff e teto de tentativas, e para de tentar (FAILED)
//     em vez de entrar em restart storm;
//   * publica um snapshot de status a cada ciclo, para a bandeja e a CLI.
import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  LauncherError, ROOT, loadRegistry, missingRequirements, resolveCommandPath, verificarConfiguracao,
} from './config.mjs';
import { caminhoLogDoServico, criarLogger } from './log.mjs';
import { LAUNCHER_LOG } from './config.mjs';
import {
  descreverProcessos, descreverProcessosAsync, donoDaPorta, encerrarProcesso, espera, iniciarProcesso,
  identidadeConfere, portaEmUso, processoVivo,
} from './proc.mjs';
import { verificarSaude } from './health.mjs';
import { ESTADOS, atualizarEstado, gravarStatus, lerEstado } from './state.mjs';
import { criarServidorControle, obterOuCriarToken } from './ipc.mjs';

const TICK_MS = 2000;
const FALHAS_ATE_REINICIAR = 2;

export class Supervisor {
  constructor({ registry = loadRegistry() } = {}) {
    this.registry = registry;
    this.logger = criarLogger(LAUNCHER_LOG, 'supervisor');
    this.runtime = new Map();
    this.loggers = new Map();
    this.encerrando = false;
    this.timer = null;
    this.controle = null;

    for (const service of registry.services) {
      this.loggers.set(service.id, criarLogger(caminhoLogDoServico(service.logFile), service.id));
      this.runtime.set(service.id, this.estadoInicial(service));
    }
  }

  estadoInicial(service) {
    return {
      id: service.id,
      estado: service.enabled ? ESTADOS.STOPPED : ESTADOS.DISABLED,
      pid: null,
      child: null,
      gerenciado: false,
      iniciadoEm: null,
      onlineDesde: null,
      reinicios: 0,
      falhasSeguidas: 0,
      ultimoErro: null,
      ultimaSaude: null,
      latenciaMs: null,
      proximaTentativaEm: null,
      emTransicao: false,
      pareiDeProposito: false,
      // Contador de "geracao" do processo. Cada spawn recebe um numero; o
      // handler de saida so age se ainda for a geracao corrente. Sem isso,
      // o evento `exit` de um processo que NOS acabamos de encerrar chega
      // depois do inicio do proximo ciclo e e lido como queda inesperada —
      // o que disparava um reinicio concorrente com a partida deliberada
      // (defeito observado no Teste 7).
      geracao: 0,
      executablePath: null,
      creationDate: null,
      indisponivelPor: [],
    };
  }

  servico(id) {
    const service = this.registry.services.find((item) => item.id === id);
    if (!service) throw new LauncherError(`servico desconhecido: ${id}`, { code: 'UNKNOWN_SERVICE' });
    return service;
  }

  // ─── Disponibilidade ──────────────────────────────────────────────────
  // "Indisponivel" (o servico nao existe neste checkout) e diferente de
  // "falhou" (existe e quebrou). Confundir os dois faria o Launcher tentar
  // reiniciar eternamente algo que nunca vai existir aqui.
  avaliarDisponibilidade(service) {
    const runtime = this.runtime.get(service.id);
    if (!service.enabled) {
      runtime.estado = ESTADOS.DISABLED;
      runtime.indisponivelPor = [];
      return false;
    }
    const faltando = missingRequirements(service);
    runtime.indisponivelPor = faltando;
    if (faltando.length) {
      runtime.estado = ESTADOS.UNAVAILABLE;
      return false;
    }
    if (runtime.estado === ESTADOS.UNAVAILABLE || runtime.estado === ESTADOS.DISABLED) runtime.estado = ESTADOS.STOPPED;
    return true;
  }

  // ─── Adocao (idempotencia) ────────────────────────────────────────────
  /**
   * Se o servico ja responde ao health check, nao inicia outro. Descobre o
   * PID pela porta apenas para observabilidade; um processo adotado que o
   * Launcher nao iniciou fica marcado `gerenciado: false` e nunca sera
   * encerrado por `stop`.
   */
  async adotarSeJaSaudavel(service) {
    const runtime = this.runtime.get(service.id);
    const saude = await verificarSaude(service, { pid: runtime.pid });
    if (!saude.ok) return false;

    if (!runtime.gerenciado || !processoVivo(runtime.pid)) {
      const pid = service.port ? donoDaPorta(service.port) : null;
      const descricoes = pid ? descreverProcessos([pid]) : new Map();
      const descricao = descricoes.get(pid) ?? null;

      // Responder ao health check NAO prova que e a instancia certa. Um
      // PocketBase de OUTRO checkout responde 200 em /api/health igual ao
      // nosso — e adota-lo faria o Launcher declarar READY apontando para o
      // banco errado (defeito real: o frontend de um worktree foi adotado
      // como se fosse o do checkout principal, e o login falhava contra um
      // banco vazio). Exigimos que o processo pertenca a ESTA raiz.
      const linha = descricao?.commandLine ?? descricao?.executablePath ?? '';
      const daNossaRaiz = linha ? linha.toLowerCase().includes(ROOT.toLowerCase()) : null;
      if (daNossaRaiz === false) {
        runtime.estado = ESTADOS.FAILED;
        runtime.ultimoErro = `porta ${service.port} atendida por PID ${pid} de OUTRO diretorio — nao adotado, nada foi encerrado`;
        this.logger.error('instancia estranha ocupando a porta', { servico: service.id, porta: service.port, pid });
        this.persistirEstado();
        return false;
      }

      runtime.pid = pid;
      runtime.gerenciado = false;
      runtime.executablePath = descricao?.executablePath ?? null;
      runtime.creationDate = descricao?.creationDate ?? null;
      this.logger.info('servico ja estava ativo — adotado sem reiniciar', { servico: service.id, pid, gerenciado: false });
    }
    runtime.estado = ESTADOS.ONLINE;
    runtime.onlineDesde = runtime.onlineDesde ?? new Date().toISOString();
    runtime.ultimaSaude = saude.detalhe;
    runtime.latenciaMs = saude.latencyMs;
    runtime.falhasSeguidas = 0;
    runtime.ultimoErro = null;
    this.persistirEstado();
    return true;
  }

  // ─── Partida ──────────────────────────────────────────────────────────
  async iniciarServico(id, { motivo = 'start' } = {}) {
    const service = this.servico(id);
    const runtime = this.runtime.get(id);
    if (!this.avaliarDisponibilidade(service)) {
      return { id, estado: runtime.estado, detalhe: runtime.indisponivelPor.length ? `indisponivel neste checkout: ${runtime.indisponivelPor.join(', ')}` : 'desabilitado no registry' };
    }
    if (runtime.emTransicao) return { id, estado: runtime.estado, detalhe: 'ja em transicao' };

    runtime.emTransicao = true;
    runtime.pareiDeProposito = false;
    try {
      if (await this.adotarSeJaSaudavel(service)) {
        return { id, estado: ESTADOS.ONLINE, detalhe: runtime.gerenciado ? 'ja estava ativo' : 'ja estava ativo (processo externo, adotado)' };
      }

      const bloqueio = await this.aguardarDependencias(service);
      if (bloqueio) {
        runtime.estado = ESTADOS.FAILED;
        runtime.ultimoErro = bloqueio;
        this.logger.error('dependencia nao ficou pronta', { servico: id, motivo: bloqueio });
        return { id, estado: ESTADOS.FAILED, detalhe: bloqueio };
      }

      // Conflito de porta: alguem esta escutando, mas nao responde ao
      // health check. Nao iniciamos (criaria duplicata que falharia) e
      // nao encerramos nada que nao seja nosso.
      // Carencia para a porta liberar. Num `restart`, o processo anterior
      // pode levar alguns instantes para soltar o socket; sem esta espera o
      // Launcher declarava "porta ocupada por PID desconhecido" e falhava a
      // propria partida que ele mesmo acabara de pedir (defeito observado).
      if (service.port) {
        const limiteLiberacao = Date.now() + 4000;
        while ((await portaEmUso(service.port)) && Date.now() < limiteLiberacao) {
          await espera(250);
        }
      }

      if (service.port && (await portaEmUso(service.port))) {
        const pid = donoDaPorta(service.port);
        const dono = pid ? descreverProcessos([pid]).get(pid) : null;
        const detalhe = `porta ${service.port} ocupada por PID ${pid ?? 'desconhecido'}${dono?.name ? ` (${dono.name})` : ''} que nao responde ao health check — nada foi encerrado`;
        runtime.estado = ESTADOS.FAILED;
        runtime.ultimoErro = detalhe;
        this.logger.error('conflito de porta', { servico: id, porta: service.port, pid });
        return { id, estado: ESTADOS.FAILED, detalhe };
      }

      return await this.spawnEAguardarSaude(service, motivo);
    } finally {
      runtime.emTransicao = false;
      this.persistirEstado();
    }
  }

  async aguardarDependencias(service) {
    if (!service.dependsOn.length) return null;
    const limite = Date.now() + service.startupTimeoutMs;
    for (;;) {
      const pendentes = [];
      for (const depId of service.dependsOn) {
        const dep = this.servico(depId);
        const runtimeDep = this.runtime.get(depId);
        if (runtimeDep.estado === ESTADOS.UNAVAILABLE || runtimeDep.estado === ESTADOS.DISABLED) {
          return `dependencia "${depId}" esta ${runtimeDep.estado} neste ambiente`;
        }
        if (runtimeDep.estado === ESTADOS.ONLINE) continue;
        // A dependencia pode ter ficado saudavel entre ciclos: confere ao vivo.
        const saude = await verificarSaude(dep, { pid: runtimeDep.pid });
        if (saude.ok) {
          runtimeDep.estado = ESTADOS.ONLINE;
          runtimeDep.onlineDesde = runtimeDep.onlineDesde ?? new Date().toISOString();
          continue;
        }
        if (runtimeDep.estado === ESTADOS.FAILED) return `dependencia "${depId}" esta FAILED`;
        pendentes.push(depId);
      }
      if (!pendentes.length) return null;
      if (Date.now() >= limite) return `dependencia(s) nao ficaram ONLINE em ${service.startupTimeoutMs} ms: ${pendentes.join(', ')}`;
      await espera(500);
    }
  }

  async spawnEAguardarSaude(service, motivo) {
    const runtime = this.runtime.get(service.id);
    const logger = this.loggers.get(service.id);
    const commandPath = resolveCommandPath(service);
    if (!commandPath) {
      runtime.estado = ESTADOS.UNAVAILABLE;
      return { id: service.id, estado: ESTADOS.UNAVAILABLE, detalhe: 'executavel do servico nao encontrado' };
    }

    // Um servico pode subir e passar no health check e ainda assim estar
    // inutilizavel por falta de configuracao (caso real: login travado).
    // O aviso vai para o log ANTES da partida, com nomes de variaveis —
    // nunca valores.
    const config = verificarConfiguracao(service);
    if (config && (!config.existe || config.faltandoObrigatorias.length)) {
      this.logger.warn('configuracao incompleta — o servico pode subir e mesmo assim nao funcionar', {
        servico: service.id,
        arquivo: path.relative(ROOT, config.arquivo),
        arquivoExiste: config.existe,
        faltando: config.faltandoObrigatorias,
      });
    }

    runtime.estado = ESTADOS.STARTING;
    runtime.ultimoErro = null;
    runtime.onlineDesde = null;
    this.persistirEstado();

    const geracao = runtime.geracao + 1;
    runtime.geracao = geracao;
    const { child, executable, args } = iniciarProcesso(service, commandPath, {
      onStdout: (chunk) => logger.raw(chunk),
      onStderr: (chunk) => logger.raw(chunk),
      onExit: (code, signal) => this.aoSairProcesso(service.id, code, signal, geracao),
    });

    runtime.child = child;
    runtime.pid = child.pid;
    runtime.gerenciado = true;
    runtime.iniciadoEm = new Date().toISOString();
    // A consulta WMI de identidade (executavel + horario de criacao) custa
    // ~600 ms e SO importa na hora de encerrar. Registramos de imediato o
    // que ja sabemos e completamos o resto fora do caminho critico — a
    // defesa contra reuso de PID continua intacta (se o dado ainda nao
    // tiver chegado quando o stop acontecer, `encerrarSeNosso` consulta na
    // hora, como sempre fez).
    runtime.executablePath = executable;
    runtime.creationDate = null;
    this.completarIdentidade(service.id, child.pid, geracao);
    logger.info(`processo iniciado (${motivo})`, { pid: child.pid, comando: path.relative(ROOT, commandPath), args: args.length });
    this.logger.info('processo iniciado', { servico: service.id, pid: child.pid, motivo });
    this.persistirEstado();

    const limite = Date.now() + service.startupTimeoutMs;
    while (Date.now() < limite) {
      if (!processoVivo(child.pid)) {
        const detalhe = `o processo encerrou durante a partida (ver ${path.basename(logger.file)})`;
        runtime.estado = ESTADOS.FAILED;
        runtime.ultimoErro = detalhe;
        runtime.pid = null;
        runtime.gerenciado = false;
        this.logger.error('processo morreu durante a partida', { servico: service.id });
        return { id: service.id, estado: ESTADOS.FAILED, detalhe };
      }
      const saude = await verificarSaude(service, { pid: child.pid });
      runtime.ultimaSaude = saude.detalhe;
      runtime.latenciaMs = saude.latencyMs;
      if (saude.ok) {
        runtime.estado = ESTADOS.ONLINE;
        runtime.onlineDesde = new Date().toISOString();
        runtime.falhasSeguidas = 0;
        logger.info('health check aprovado', { detalhe: saude.detalhe, ms: saude.latencyMs });
        this.logger.info('servico ONLINE', { servico: service.id, pid: child.pid, ms: saude.latencyMs });
        return { id: service.id, estado: ESTADOS.ONLINE, detalhe: saude.detalhe };
      }
      await espera(250);
    }

    // Nao ficou saudavel: encerra o que NOS iniciamos para nao deixar
    // processo orfao segurando porta, e marca FAILED com o motivo real.
    const detalhe = `nao ficou saudavel em ${service.startupTimeoutMs} ms (${runtime.ultimaSaude ?? 'sem resposta'})`;
    this.logger.error('timeout de partida', { servico: service.id, detalhe });
    await this.encerrarSeNosso(service, { motivo: 'timeout de partida' }).catch(() => {});
    // `pareiDeProposito` significa PARADA INTENCIONAL (o usuario mandou
    // parar). Um timeout de partida nao e isso — e falha. `encerrarSeNosso`
    // liga a flag como guarda transitoria enquanto derruba o processo; aqui
    // ela precisa voltar ao que era, senao `agendarReinicio` desiste na
    // entrada e o servico fica FAILED para sempre, sem NENHUMA tentativa,
    // mesmo com cota disponivel (defeito observado: um servico que nunca
    // chega a ficar saudavel parava de tentar antes de esgotar o teto).
    //
    // Silenciar o evento `exit` do processo que acabamos de derrubar NAO
    // depende desta flag: `encerrarSeNosso` ja incrementa `runtime.geracao`,
    // que e o mecanismo proprio para isso.
    //
    // Mesmo tratamento que o ciclo de saude ja da ao derrubar um processo
    // vivo porem insalubre.
    runtime.pareiDeProposito = false;
    runtime.estado = ESTADOS.FAILED;
    runtime.ultimoErro = detalhe;
    // Recuperacao automatica dentro da cota: `agendarReinicio` respeita
    // `maxRestartAttempts` e continua parando em FAILED quando ela acaba.
    this.agendarReinicio(service.id);
    return { id: service.id, estado: ESTADOS.FAILED, detalhe };
  }

  /** Preenche a identidade do processo em segundo plano (nunca bloqueia). */
  completarIdentidade(id, pid, geracao) {
    setTimeout(async () => {
      const runtime = this.runtime.get(id);
      if (!runtime || runtime.geracao !== geracao || runtime.pid !== pid) return;
      const descricao = (await descreverProcessosAsync([pid])).get(pid) ?? null;
      if (!descricao) return;
      if (runtime.geracao !== geracao || runtime.pid !== pid) return;
      runtime.executablePath = descricao.executablePath ?? runtime.executablePath;
      runtime.creationDate = descricao.creationDate ?? null;
      this.persistirEstado();
    }, 0).unref?.();
  }

  aoSairProcesso(id, code, signal, geracao) {
    const runtime = this.runtime.get(id);
    if (!runtime) return;
    if (geracao !== undefined && geracao !== runtime.geracao) return; // saida de um processo ja substituido
    const logger = this.loggers.get(id);
    logger.info('processo encerrou', { exitCode: code, signal: signal ?? null });
    runtime.child = null;
    runtime.pid = null;
    runtime.gerenciado = false;
    runtime.onlineDesde = null;
    if (runtime.pareiDeProposito || this.encerrando) {
      if (runtime.estado !== ESTADOS.FAILED) runtime.estado = ESTADOS.STOPPED;
      this.persistirEstado();
      return;
    }
    runtime.estado = ESTADOS.FAILED;
    runtime.ultimoErro = `processo encerrou inesperadamente (exit ${code ?? 'null'}${signal ? `, sinal ${signal}` : ''})`;
    this.logger.error('queda inesperada', { servico: id, exitCode: code, signal: signal ?? null });
    this.persistirEstado();
    this.agendarReinicio(id);
  }

  // ─── Reinicio controlado ──────────────────────────────────────────────
  agendarReinicio(id) {
    const service = this.servico(id);
    const runtime = this.runtime.get(id);
    if (this.encerrando || runtime.pareiDeProposito) return;
    if (service.restartPolicy === 'never') {
      this.logger.warn('restartPolicy=never: nenhuma tentativa sera feita', { servico: id });
      return;
    }
    if (runtime.reinicios >= service.maxRestartAttempts) {
      runtime.estado = ESTADOS.FAILED;
      runtime.ultimoErro = `${runtime.ultimoErro ?? 'falha'} — limite de ${service.maxRestartAttempts} tentativas atingido`;
      this.logger.error('limite de reinicios atingido; servico permanece FAILED', { servico: id, tentativas: runtime.reinicios });
      this.persistirEstado();
      return;
    }
    const backoff = service.restartBackoffMs[Math.min(runtime.reinicios, service.restartBackoffMs.length - 1)] ?? 15000;
    runtime.reinicios += 1;
    runtime.proximaTentativaEm = new Date(Date.now() + backoff).toISOString();
    this.logger.warn('reinicio agendado', { servico: id, tentativa: runtime.reinicios, emMs: backoff });
    this.persistirEstado();
    setTimeout(() => {
      if (this.encerrando || runtime.pareiDeProposito) return;
      runtime.proximaTentativaEm = null;
      this.iniciarServico(id, { motivo: `restart ${runtime.reinicios}/${service.maxRestartAttempts}` }).catch((error) => {
        this.logger.error('falha ao reiniciar', { servico: id, erro: error.message });
      });
    }, backoff).unref?.();
  }

  // ─── Parada ───────────────────────────────────────────────────────────
  /** Encerra o processo do servico SOMENTE se o Launcher o iniciou e a
   *  identidade do PID ainda confere. Caso contrario, preserva e reporta. */
  async encerrarSeNosso(service, { motivo = 'stop' } = {}) {
    const runtime = this.runtime.get(service.id);
    const pid = runtime.pid;
    if (!pid || !processoVivo(pid)) {
      runtime.pid = null;
      runtime.child = null;
      // UNAVAILABLE/DISABLED nao viram STOPPED: "nao existe aqui" e
      // "desligado no registry" continuam sendo a informacao correta.
      if (![ESTADOS.FAILED, ESTADOS.UNAVAILABLE, ESTADOS.DISABLED].includes(runtime.estado)) runtime.estado = ESTADOS.STOPPED;
      const detalhe = runtime.estado === ESTADOS.UNAVAILABLE
        ? 'indisponivel neste checkout'
        : (runtime.estado === ESTADOS.DISABLED ? 'desabilitado no registry' : 'ja estava parado');
      return { id: service.id, estado: runtime.estado, detalhe };
    }
    if (!runtime.gerenciado) {
      return { id: service.id, estado: runtime.estado, preservado: true, detalhe: `processo ${pid} nao foi iniciado pelo Launcher — preservado` };
    }
    const descricao = descreverProcessos([pid]).get(pid) ?? null;
    if (!identidadeConfere(pid, { executablePath: runtime.executablePath, creationDate: runtime.creationDate }, descricao)) {
      this.logger.warn('PID divergente do registrado; nada foi encerrado', { servico: service.id, pid });
      runtime.pid = null;
      runtime.gerenciado = false;
      runtime.estado = ESTADOS.UNKNOWN;
      return { id: service.id, estado: ESTADOS.UNKNOWN, preservado: true, detalhe: `PID ${pid} nao corresponde mais ao processo registrado — preservado` };
    }

    runtime.estado = ESTADOS.STOPPING;
    runtime.pareiDeProposito = true;
    this.persistirEstado();
    const resultado = await encerrarProcesso(pid, { timeoutMs: service.stopTimeoutMs });
    runtime.geracao += 1; // qualquer evento `exit` pendente deste processo passa a ser ignorado
    runtime.pid = null;
    runtime.child = null;
    runtime.gerenciado = false;
    runtime.onlineDesde = null;
    runtime.estado = ESTADOS.STOPPED;
    this.loggers.get(service.id).info(`processo encerrado (${motivo})`, { forcado: resultado.forcado });
    this.logger.info('servico parado', { servico: service.id, pid, forcado: resultado.forcado, motivo });
    this.persistirEstado();
    return { id: service.id, estado: ESTADOS.STOPPED, detalhe: resultado.forcado ? 'encerrado (forcado)' : 'encerrado' };
  }

  // ─── Operacoes de conjunto ────────────────────────────────────────────
  alvos(ids) {
    if (!ids?.length) return this.registry.order.filter((id) => this.servico(id).enabled);
    const alvo = new Set();
    const incluir = (id) => {
      if (alvo.has(id)) return;
      alvo.add(id);
      for (const dep of this.servico(id).dependsOn) incluir(dep);
    };
    for (const id of ids) incluir(id);
    return this.registry.order.filter((id) => alvo.has(id));
  }

  async iniciarTodos(ids) {
    const resultados = [];
    for (const id of this.alvos(ids)) {
      // Um `start` DELIBERADO devolve a cota de reinicios ao servico que nao
      // esta no ar. Sem isto, um servico que ja gastou a cota (tipicamente
      // num pico de carga passageiro) ate subia pelo `start`, mas voltava a
      // FAILED na primeira falha seguinte sem NENHUMA tentativa — e so
      // `stop` + `start` recuperava. Defeito observado: o frontend reprovou
      // no health check enquanto a maquina estava sob carga, esgotou 3/3, e
      // dai em diante todo `start` era inutil.
      //
      // Por que aqui e nao em `iniciarServico`: a recuperacao automatica
      // (`agendarReinicio`) chama `iniciarServico` DIRETO, sem passar por
      // este metodo. Manter o reset neste ponto garante que so o pedido
      // explicito do usuario zera a cota — a recuperacao automatica continua
      // limitada, e nao ha risco de restart storm.
      //
      // Servico ONLINE nao e tocado: nao ha o que recuperar, e `start` sobre
      // um servico saudavel continua sendo idempotente.
      const runtime = this.runtime.get(id);
      if (runtime.estado !== ESTADOS.ONLINE) runtime.reinicios = 0;
      resultados.push(await this.iniciarServico(id));
    }
    await this.cicloDeSaude();
    return { acao: 'start', resultados, status: this.montarStatus() };
  }

  async pararTodos(ids) {
    // Parada usa a lista LITERAL de ids (nunca `alvos`, que puxa
    // dependencias): pedir `stop web` nao pode derrubar o PocketBase,
    // e `restart <servico>` nao pode reiniciar a infraestrutura inteira.
    const ordem = [...(ids?.length ? this.registry.order.filter((id) => ids.includes(id)) : this.registry.order)].reverse();
    const resultados = [];
    for (const id of ordem) {
      const service = this.servico(id);
      const runtime = this.runtime.get(id);
      runtime.reinicios = 0;
      runtime.pareiDeProposito = true;
      const resultado = await this.encerrarSeNosso(service, { motivo: 'stop' });
      // Parada explicita zera o historico de falha: manter FAILED depois de
      // um `stop` deliberado faria o status mentir. Mas um processo que foi
      // PRESERVADO (externo, ou PID divergente) continua no ar — reportar
      // STOPPED nesse caso seria a mentira oposta.
      if (!resultado.preservado && ![ESTADOS.UNAVAILABLE, ESTADOS.DISABLED].includes(runtime.estado)) {
        runtime.estado = ESTADOS.STOPPED;
        runtime.ultimoErro = null;
        resultado.estado = ESTADOS.STOPPED;
      }
      resultados.push(resultado);
    }
    return { acao: 'stop', resultados, status: this.montarStatus() };
  }

  async reiniciarTodos(ids) {
    await this.pararTodos(ids);
    // So os servicos efetivamente parados voltam do zero; dependencias
    // saudaveis sao apenas readotadas pelo `iniciarTodos` abaixo.
    for (const id of (ids?.length ? ids : this.registry.order)) {
      const runtime = this.runtime.get(id);
      runtime.pareiDeProposito = false;
      runtime.reinicios = 0;
      runtime.estado = runtime.estado === ESTADOS.UNAVAILABLE || runtime.estado === ESTADOS.DISABLED ? runtime.estado : ESTADOS.STOPPED;
      runtime.ultimoErro = null;
    }
    const resultado = await this.iniciarTodos(ids);
    return { ...resultado, acao: 'restart' };
  }

  // ─── Monitor ──────────────────────────────────────────────────────────
  async cicloDeSaude() {
    const agora = Date.now();
    for (const service of this.registry.services) {
      const runtime = this.runtime.get(service.id);
      if (!this.avaliarDisponibilidade(service)) continue;
      if (runtime.emTransicao || runtime.estado === ESTADOS.STOPPING) continue;
      if (runtime.estado === ESTADOS.STOPPED && !runtime.gerenciado) {
        // Mesmo parado, um servico pode ter sido iniciado por fora (npm run
        // dev num terminal). Detecta e adota, para nunca duplicar.
        const saude = await verificarSaude(service, { pid: runtime.pid });
        if (saude.ok) await this.adotarSeJaSaudavel(service);
        continue;
      }
      if (runtime.estado === ESTADOS.FAILED && !runtime.pid) continue;

      const saude = await verificarSaude(service, { pid: runtime.pid });
      runtime.ultimaSaude = saude.detalhe;
      runtime.latenciaMs = saude.latencyMs;
      if (saude.ok) {
        runtime.falhasSeguidas = 0;
        runtime.estado = ESTADOS.ONLINE;
        runtime.onlineDesde = runtime.onlineDesde ?? new Date().toISOString();
        runtime.ultimoErro = null;
        // Estabilidade prolongada zera o contador de tentativas: uma queda
        // isolada hoje nao pode consumir a cota de reinicios de amanha.
        if (runtime.reinicios && agora - Date.parse(runtime.onlineDesde) > service.restartResetMs) runtime.reinicios = 0;
        continue;
      }

      runtime.falhasSeguidas += 1;
      if (runtime.falhasSeguidas < FALHAS_ATE_REINICIAR) {
        runtime.estado = ESTADOS.DEGRADED;
        runtime.ultimoErro = saude.detalhe;
        continue;
      }
      if (runtime.gerenciado && runtime.pid && processoVivo(runtime.pid)) {
        // Processo vivo mas nao saudavel: derruba o nosso e deixa a
        // politica de reinicio decidir (evita "zumbi ocupando a porta").
        this.logger.warn('servico vivo porem nao saudavel; reiniciando', { servico: service.id, detalhe: saude.detalhe });
        runtime.estado = ESTADOS.FAILED;
        runtime.ultimoErro = saude.detalhe;
        await this.encerrarSeNosso(service, { motivo: 'health check reprovado' }).catch(() => {});
        runtime.pareiDeProposito = false;
        this.agendarReinicio(service.id);
        continue;
      }
      if (runtime.estado !== ESTADOS.FAILED) {
        runtime.estado = ESTADOS.FAILED;
        runtime.ultimoErro = saude.detalhe;
        if (runtime.gerenciado) this.agendarReinicio(service.id);
      }
    }
    this.publicarStatus();
  }

  // ─── Status ───────────────────────────────────────────────────────────
  montarStatus() {
    const services = this.registry.services.map((service) => {
      const runtime = this.runtime.get(service.id);
      return {
        id: service.id,
        nome: service.name,
        tipo: service.type,
        estado: runtime.estado,
        pid: runtime.pid,
        gerenciado: runtime.gerenciado,
        porta: service.port,
        url: service.openUrl,
        principal: service.primary,
        iniciadoEm: runtime.iniciadoEm,
        onlineDesde: runtime.onlineDesde,
        reinicios: runtime.reinicios,
        maxReinicios: service.maxRestartAttempts,
        proximaTentativaEm: runtime.proximaTentativaEm,
        ultimoErro: runtime.ultimoErro,
        saude: runtime.ultimaSaude,
        latenciaMs: runtime.latenciaMs,
        logFile: path.basename(caminhoLogDoServico(service.logFile)),
        indisponivelPor: runtime.indisponivelPor,
        descricao: service.description,
      };
    });

    const consideraveis = services.filter((item) => item.estado !== ESTADOS.DISABLED);
    const disponiveis = consideraveis.filter((item) => item.estado !== ESTADOS.UNAVAILABLE);
    const online = disponiveis.filter((item) => item.estado === ESTADOS.ONLINE);
    const problema = disponiveis.filter((item) => [ESTADOS.FAILED, ESTADOS.DEGRADED, ESTADOS.UNKNOWN].includes(item.estado));
    const subindo = disponiveis.filter((item) => [ESTADOS.STARTING, ESTADOS.STOPPING].includes(item.estado));
    const indisponiveis = consideraveis.filter((item) => item.estado === ESTADOS.UNAVAILABLE);

    let geral;
    if (problema.length) geral = 'DEGRADED';
    else if (subindo.length) geral = 'STARTING';
    else if (disponiveis.length && online.length === disponiveis.length) geral = indisponiveis.length ? 'PARTIAL' : 'READY';
    else if (online.length) geral = 'PARTIAL';
    else geral = 'STOPPED';

    return {
      schema: 1,
      atualizadoEm: new Date().toISOString(),
      root: ROOT,
      supervisor: { pid: process.pid, ativo: true },
      geral,
      resumo: { online: online.length, disponiveis: disponiveis.length, indisponiveis: indisponiveis.length, comProblema: problema.length },
      services,
    };
  }

  publicarStatus() {
    try {
      gravarStatus(this.montarStatus());
    } catch (error) {
      this.logger.warn('nao foi possivel publicar status.json', { erro: error.message });
    }
  }

  persistirEstado() {
    try {
      atualizarEstado((estado) => {
        estado.root = ROOT;
        estado.supervisor = { pid: process.pid, iniciadoEm: this.iniciadoEm ?? null, pipe: this.pipe ?? null };
        estado.services = {};
        for (const [id, runtime] of this.runtime) {
          if (!runtime.pid) continue;
          estado.services[id] = {
            pid: runtime.pid,
            gerenciado: runtime.gerenciado,
            iniciadoEm: runtime.iniciadoEm,
            executablePath: runtime.executablePath,
            creationDate: runtime.creationDate,
          };
        }
      });
    } catch (error) {
      this.logger.warn('nao foi possivel gravar state.json', { erro: error.message });
    }
  }

  /** Reconecta a processos registrados por uma execucao anterior do
   *  supervisor (ex.: supervisor morto a forca, servicos ainda de pe). */
  readotarDoEstado() {
    const estado = lerEstado();
    const registrados = Object.entries(estado.services ?? {});
    if (!registrados.length) return;
    const descricoes = descreverProcessos(registrados.map(([, dados]) => dados.pid));
    for (const [id, dados] of registrados) {
      const runtime = this.runtime.get(id);
      if (!runtime || !processoVivo(dados.pid)) continue;
      const descricao = descricoes.get(dados.pid) ?? null;
      if (!identidadeConfere(dados.pid, dados, descricao)) continue;
      runtime.pid = dados.pid;
      runtime.gerenciado = dados.gerenciado === true;
      runtime.iniciadoEm = dados.iniciadoEm ?? null;
      runtime.executablePath = dados.executablePath ?? null;
      runtime.creationDate = dados.creationDate ?? null;
      runtime.estado = ESTADOS.UNKNOWN;
      this.logger.info('processo de execucao anterior readotado', { servico: id, pid: dados.pid, gerenciado: runtime.gerenciado });
    }
  }

  // ─── Ciclo de vida do supervisor ──────────────────────────────────────
  async iniciar() {
    this.iniciadoEm = new Date().toISOString();
    const token = obterOuCriarToken();
    this.controle = criarServidorControle({
      token,
      handler: (mensagem) => this.tratarComando(mensagem),
      onError: (error) => this.logger.error('erro no canal de controle', { erro: error.message }),
    });
    this.pipe = await this.controle.escutar();
    this.logger.info('supervisor iniciado', { pid: process.pid, root: ROOT, pipe: this.pipe });
    this.readotarDoEstado();
    for (const service of this.registry.services) this.avaliarDisponibilidade(service);
    await this.cicloDeSaude();
    this.timer = setInterval(() => {
      this.cicloDeSaude().catch((error) => this.logger.error('falha no ciclo de saude', { erro: error.message }));
    }, TICK_MS);
    this.timer.unref?.();
    // Mantem o processo vivo mesmo com todos os timers "unref".
    this.keepAlive = setInterval(() => {}, 1 << 30);
    for (const sinal of ['SIGINT', 'SIGTERM', 'SIGBREAK']) {
      process.on(sinal, () => {
        this.desligar('sinal do sistema').catch(() => process.exit(1));
      });
    }
    process.on('uncaughtException', (error) => this.logger.error('excecao nao tratada', { erro: error.message, stack: error.stack?.split('\n')[1]?.trim() }));
    process.on('unhandledRejection', (motivo) => this.logger.error('promessa rejeitada sem tratamento', { erro: String(motivo) }));
  }

  async tratarComando({ comando, args }) {
    switch (comando) {
      case 'ping':
        return { pid: process.pid, root: ROOT, iniciadoEm: this.iniciadoEm };
      case 'status':
        if (args?.atualizar !== false) await this.cicloDeSaude();
        return this.montarStatus();
      case 'start':
        return this.iniciarTodos(args?.ids);
      case 'stop':
        return this.pararTodos(args?.ids);
      case 'restart':
        return this.reiniciarTodos(args?.ids);
      case 'shutdown':
        setTimeout(() => { this.desligar('comando shutdown').catch(() => process.exit(1)); }, 50).unref?.();
        return { desligando: true };
      default:
        throw new LauncherError(`comando desconhecido: ${comando}`, { code: 'UNKNOWN_COMMAND' });
    }
  }

  async desligar(motivo) {
    if (this.encerrando) return;
    this.encerrando = true;
    this.logger.info('desligando supervisor', { motivo });
    clearInterval(this.timer);
    clearInterval(this.keepAlive);
    for (const id of [...this.registry.order].reverse()) {
      const runtime = this.runtime.get(id);
      if (!runtime?.gerenciado || !runtime.pid) continue;
      runtime.pareiDeProposito = true;
      await this.encerrarSeNosso(this.servico(id), { motivo: 'supervisor desligando' }).catch(() => {});
    }
    this.persistirEstado();
    this.publicarStatus();
    await this.controle?.fechar().catch(() => {});
    process.exit(0);
  }
}

/** Entrada usada quando este arquivo e executado como processo (modo daemon). */
export async function executarComoDaemon() {
  if (!existsSync(ROOT)) throw new LauncherError(`raiz inexistente: ${ROOT}`, { code: 'ROOT_NOT_FOUND' });
  const supervisor = new Supervisor();
  await supervisor.iniciar();
  return supervisor;
}
