// index.js - bootstrap do Agent Runtime (Missao 004, fundacao Missao 005).
//
// Uso: node --import ./src/registerLoader.mjs src/index.js
//
// GATE de rollback (Missao 004, inalterado): `isAtivo()` le
// `agentes_tecnicos.ativo` do PROPRIO registro autenticado a cada
// iteracao do loop (queue.js). Desativar esse campo (via superuser, sem
// tocar em nenhum dado operacional) faz o loop parar de processar novos
// itens dentro de, no maximo, 1 intervalo de polling - sem precisar
// derrubar o processo. Ver docs/ai/IOPS-IMPLEMENTATION.md "Rollback".
//
// Missao 005 (Agent OS Foundation, docs/ai/AGENT-OS-FOUNDATION.md):
// `iopsFoundation.js` registra o IOPS no Agent Registry, consulta o
// Policy Layer antes de cada execucao, e o cliente `pb` usado a partir
// daqui e SEMPRE o cliente protegido pelo Permission Model (nunca o cru).
// `iopsAgent.js` (nucleo de decisao, GATE 4 da Missao 004) nao foi
// alterado - continua recebendo `pb` por injecao de dependencia, so que
// agora essa injecao vem protegida.
import http from 'node:http';
import { loadEnv } from './env.js';
import { pb, ensureAuthenticated } from './pocketbaseClientOverride.js';
import { createMetrics } from './metrics.js';
import { iniciarLoop, marcarProcessando, marcarSucesso, marcarFalha } from './queue.js';
import { processarItemFila } from './iopsAgent.js';
import { registrarIOPS, sincronizarAtivo, protegerClienteIops, autorizarExecucaoIops, IOPS_AGENT_ID } from './iopsFoundation.js';
import { registrarToolsEngine, ceViaToolRegistry, precisaCoberturaViaToolRegistry } from './engineTools.js';
import { registrarClienteDeRede } from './networkIdentityRegistry.js';
import { registrarToolAnaliseCobertura } from './patientFlowTools.js';

registrarIOPS();
// Missao 017 (Network Identity): registra o cliente de rede JA existente
// do IOPS (o mesmo `pb`/`ensureAuthenticated` de sempre, desde a Missao
// 004 - nenhum cliente novo e criado) sob o proprio agentId, para que o
// dispatcher generico (`networkIdentityClient.js`) o encontre quando o
// IOPS estiver executando dentro do seu proprio contexto
// (`engineTools.js::precisaCoberturaViaToolRegistry`).
registrarClienteDeRede(IOPS_AGENT_ID, { pb, ensureAuthenticated });
const pbProtegido = protegerClienteIops(pb);

async function isAtivo() {
  try {
    await pbProtegido.collection('agentes_tecnicos').authRefresh();
  } catch {
    // authRefresh pode falhar por motivos nao relacionados a 'ativo'
    // (ex.: rede) - nao trata como desativado, so loga e segue tentando.
  }
  const ativoNoBanco = pb.authStore.record?.ativo !== false;
  sincronizarAtivo(ativoNoBanco); // Missao 005: mantem o Agent Registry coerente com o banco (fonte de verdade)
  return ativoNoBanco;
}

async function processarComMetricas({ ce, precisaCobertura, filaItem, metrics, maxAttempts }) {
  const inicio = Date.now();
  let correlationId;
  try {
    // Missao 005: Policy Layer decide SE esta execucao pode acontecer,
    // antes de qualquer leitura/escrita - falha aqui (agente inativo, ou
    // uma classificacao de acao acima de LOW no futuro) e tratada
    // exatamente como qualquer outra falha (retry/terminal), nunca
    // ignorada silenciosamente.
    const autorizacao = autorizarExecucaoIops();
    correlationId = autorizacao.correlationId;

    await marcarProcessando(pbProtegido, filaItem);
    const resultado = await processarItemFila({ pb: pbProtegido, ce, precisaCobertura, filaItem, correlationId });
    await marcarSucesso(pbProtegido, filaItem);
    metrics.registrarSucesso();
    metrics.registrarRecomendacoes(resultado.decisoes.length);
    metrics.registrarCoberturaDetectada(
      resultado.decisoes.filter((d) => d.resultado === 'sugerido_shadow').length
    );
    for (const _ of (resultado.duplicados || [])) metrics.registrarDuplicidade();
    console.log(`[iops] item=${filaItem.id} ok turnos=${resultado.turnosAvaliados.join(',')} decisoes=${resultado.decisoes.length} duplicados=${(resultado.duplicados || []).length}`);
  } catch (err) {
    metrics.registrarFalha();
    metrics.registrarRetry();
    await marcarFalha(pbProtegido, filaItem, err, maxAttempts).catch((e2) => {
      console.error('[iops] falha ao marcar erro na fila:', e2.message);
    });
    console.error(`[iops] item=${filaItem.id} ERRO: ${err.message}`);
  } finally {
    metrics.registrarExecucao(Date.now() - inicio);
  }
}

function iniciarServidorMetricas(metrics, port) {
  const server = http.createServer((req, res) => {
    if (req.url === '/metrics') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(metrics.snapshot(), null, 2));
      return;
    }
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    res.writeHead(404);
    res.end();
  });
  server.listen(port, () => console.log(`[iops] metricas em http://127.0.0.1:${port}/metrics`));
  return server;
}

export async function main() {
  const env = loadEnv();
  await ensureAuthenticated();
  console.log('[iops] autenticado como', pb.authStore.record?.email);

  // Import dinamico do escalaEngine real - so acontece apos a autenticacao,
  // e usa o mesmo alias loader que resolve @/lib/pocketbaseClient para o
  // cliente ja autenticado deste processo.
  const { precisaCobertura: precisaCoberturaReal } = await import('@/lib/escalaEngine/generator.js');
  const { ce: ceReal } = await import('@/lib/coverageEngine');

  // Missao 007, Etapa 2 (Tool Registry): registra o Engine real UMA vez e
  // troca a referencia usada pelo processamento (`processarComMetricas` ->
  // `processarItemFila`) por wrappers que chamam `chamarTool` por baixo -
  // `iopsAgent.js` nao muda nenhuma linha (ver apps/agent-runtime/src/engineTools.js e
  // docs/ai/TOOL-GOVERNANCE.md).
  registrarToolsEngine(IOPS_AGENT_ID, { ce: ceReal, precisaCobertura: precisaCoberturaReal });
  // Missao 018 (IPAD Foundation + primeiro fluxo multiagente): tool
  // adicional, so usada quando a ISA invoca o IOPS via
  // `isaPatientScaleFlow.js` — nenhum efeito no loop de fila abaixo.
  registrarToolAnaliseCobertura(IOPS_AGENT_ID, { pb: pbProtegido, ce: ceReal });
  const ce = ceViaToolRegistry(IOPS_AGENT_ID);
  const precisaCobertura = precisaCoberturaViaToolRegistry(IOPS_AGENT_ID);

  const metrics = createMetrics();
  const metricsServer = iniciarServidorMetricas(metrics, env.metricsPort);

  const controller = new AbortController();
  process.on('SIGINT', () => { console.log('[iops] SIGINT recebido, encerrando...'); controller.abort(); });
  process.on('SIGTERM', () => { console.log('[iops] SIGTERM recebido, encerrando...'); controller.abort(); });

  await iniciarLoop({
    pb: pbProtegido,
    isAtivo,
    pollIntervalMs: env.pollIntervalMs,
    signal: controller.signal,
    onItem: (item) => processarComMetricas({ ce, precisaCobertura, filaItem: item, metrics, maxAttempts: env.maxAttempts }),
  });

  metricsServer.close();
  console.log('[iops] loop encerrado.');
}

// So executa main() quando chamado diretamente (nao quando importado por testes).
if (process.argv[1] && process.argv[1].endsWith('index.js')) {
  main().catch((err) => { console.error('[iops] erro fatal:', err); process.exit(1); });
}
