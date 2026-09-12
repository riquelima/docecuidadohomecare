// iescIndex.js — Missao 006. Bootstrap do agente IESC. Estendido na
// Missao 007 (Etapa 6 - trigger automatico) com um modo de execucao
// continua por fila, alem do modo manual em lote original.
//
// DOIS MODOS DE EXECUCAO (mesmo processo, decidido em runtime):
// - MANUAL (compatibilidade retroativa, Missao 006, inalterado em
//   comportamento): se `IESC_PACIENTE_IDS`/`IESC_DATA_INICIO` estiverem
//   definidas no ambiente, processa exatamente essa lista explicita e
//   encerra - util para backfill/teste controlado.
// - FILA (Missao 007, modo padrao/producao): se as variaveis acima NAO
//   estiverem definidas, consome continuamente `agent_gatilho_iesc`
//   (migration 227), alimentada pelo cron nativo do PocketBase
//   (`pb_hooks/agent-trigger-iesc.pb.js`) - MESMO padrao de polling/retry/
//   GATE 1 ja usado pelo IOPS desde a Missao 004 (`queue.js`,
//   generalizado de forma aditiva na Missao 007 para aceitar qualquer
//   nome de collection de fila).
//
// GATE de rollback (mesmo padrao do IOPS): `isAtivo()` le
// `agentes_tecnicos.ativo` do proprio registro autenticado a cada
// iteracao/rodada. Desativar esse campo interrompe o processamento sem
// tocar em nenhum dado operacional.
import { criarClienteAgente } from './pocketbaseClientOverride.js';
import { processarAnalise } from './iescAgent.js';
import { registrarIESC, sincronizarAtivo, protegerClienteIesc, autorizarExecucaoIesc, IESC_AGENT_ID } from './iescFoundation.js';
import { registrarToolsEngine, ceViaToolRegistry, precisaCoberturaViaToolRegistry } from './engineTools.js';
import { iniciarLoop, marcarProcessando, marcarSucesso, marcarFalha } from './queue.js';
import { registrarClienteDeRede } from './networkIdentityRegistry.js';
import { registrarToolLacunasEscala } from './patientFlowTools.js';

const FILA_IESC = 'agent_gatilho_iesc';

const { pb, ensureAuthenticated, env } = criarClienteAgente({
  techEmailVar: 'AGENT_IESC_TECH_EMAIL',
  techPasswordVar: 'AGENT_IESC_TECH_PASSWORD',
});

registrarIESC();
// Missao 017 (Network Identity): registra o cliente PROPRIO do IESC (ja
// construido acima via `criarClienteAgente` desde a Missao 006 - nenhum
// cliente novo) sob o agentId 'IESC'. Antes desta missao,
// `escalaEngine/resolver.js` (chamado por `precisaCoberturaViaToolRegistry`)
// SEMPRE usava a conta tecnica do IOPS, mesmo quando quem chamava era o
// IESC - o dispatcher generico (`networkIdentityClient.js`) corrige isso
// sem tocar em `iescAgent.js`.
registrarClienteDeRede(IESC_AGENT_ID, { pb, ensureAuthenticated });
const pbProtegido = protegerClienteIesc(pb);

async function isAtivo() {
  try {
    await pbProtegido.collection('agentes_tecnicos').authRefresh();
  } catch {
    // rede/etc - nao trata como desativado, so segue com o ultimo estado conhecido.
  }
  const ativoNoBanco = pb.authStore.record?.ativo !== false;
  sincronizarAtivo(ativoNoBanco);
  return ativoNoBanco;
}

/**
 * Le a lista de pacientes/datas a analisar a partir do ambiente
 * (`IESC_PACIENTE_IDS` — csv; `IESC_DATA_INICIO`/`IESC_DATA_FIM` — YYYY-MM-DD).
 * Escopo minimo do modo manual: lista explicita, sem descoberta automatica
 * (descoberta automatica e o proprio modo FILA, Etapa 6 da Missao 007).
 */
function lerPlanoDeAnalise(envSource = process.env) {
  const pacienteIds = (envSource.IESC_PACIENTE_IDS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const dataInicio = envSource.IESC_DATA_INICIO;
  const dataFim = envSource.IESC_DATA_FIM || dataInicio;
  if (!pacienteIds.length || !dataInicio) return null;
  const datas = [];
  for (let d = new Date(`${dataInicio}T12:00:00Z`); d <= new Date(`${dataFim}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    datas.push(d.toISOString().slice(0, 10));
  }
  return { pacienteIds, datas };
}

/** Modo MANUAL (Missao 006, comportamento preservado). */
async function processarRodadaManual({ ce, precisaCobertura, plano }) {
  const autorizacao = autorizarExecucaoIesc();
  let sucesso = 0, duplicados = 0, falhas = 0;
  for (const pacienteId of plano.pacienteIds) {
    for (const dataStr of plano.datas) {
      try {
        const resultado = await processarAnalise({
          pb: pbProtegido, ce, precisaCobertura, pacienteId, dataStr,
          correlationId: autorizacao.correlationId,
        });
        if (resultado.duplicado) { duplicados++; console.log(`[iesc] paciente=${pacienteId} data=${dataStr} JA ANALISADO (idempotente)`); }
        else { sucesso++; console.log(`[iesc] paciente=${pacienteId} data=${dataStr} OK achados=${resultado.achados.length}`); }
      } catch (err) {
        falhas++;
        console.error(`[iesc] paciente=${pacienteId} data=${dataStr} ERRO: ${err.message}`);
      }
    }
  }
  console.log(`[iesc] rodada manual concluida: sucesso=${sucesso} duplicados=${duplicados} falhas=${falhas}`);
}

/**
 * Modo FILA (Missao 007, Etapa 6): processa UM job de `agent_gatilho_iesc`
 * por vez, com a MESMA disciplina de autorizacao/retry/auditoria do IOPS
 * (`index.js::processarComMetricas`) - autoriza (Policy Layer) ANTES de
 * qualquer leitura/escrita, marca processing/done/error via `queue.js`
 * generalizado.
 */
async function processarJobDaFila({ item, ce, precisaCobertura, maxAttempts }) {
  try {
    const autorizacao = autorizarExecucaoIesc();
    await marcarProcessando(pbProtegido, item, FILA_IESC);
    const resultado = await processarAnalise({
      pb: pbProtegido, ce, precisaCobertura,
      pacienteId: item.paciente_id, dataStr: item.data_alvo,
      correlationId: autorizacao.correlationId,
    });
    await marcarSucesso(pbProtegido, item, FILA_IESC);
    console.log(
      `[iesc] job=${item.id} paciente=${item.paciente_id} data=${item.data_alvo} ` +
      `${resultado.duplicado ? 'JA ANALISADO (idempotente)' : `OK achados=${resultado.achados.length}`}`
    );
  } catch (err) {
    await marcarFalha(pbProtegido, item, err, maxAttempts, FILA_IESC).catch((e2) => {
      console.error('[iesc] falha ao marcar erro na fila:', e2.message);
    });
    console.error(`[iesc] job=${item.id} paciente=${item.paciente_id} data=${item.data_alvo} ERRO: ${err.message}`);
  }
}

export async function main() {
  await ensureAuthenticated();
  console.log('[iesc] autenticado como', pb.authStore.record?.email);

  if (!(await isAtivo())) {
    console.log('[iesc] agente inativo (kill switch) - encerrando sem processar.');
    return;
  }

  // Import dinamico do escalaEngine/coverageEngine reais - mesmo alias
  // loader ja usado por index.js (IOPS).
  const { precisaCobertura: precisaCoberturaReal } = await import('@/lib/escalaEngine/generator.js');
  const { ce: ceReal } = await import('@/lib/coverageEngine');

  // Missao 007, Etapa 2 (Tool Registry) - mesma migracao aplicada ao IOPS
  // (docs/ai/TOOL-GOVERNANCE.md): registra o Engine real UMA vez, troca a
  // referencia usada pelo processamento por wrappers via chamarTool().
  registrarToolsEngine(IESC_AGENT_ID, { ce: ceReal, precisaCobertura: precisaCoberturaReal });
  // Missao 018 (IPAD Foundation + primeiro fluxo multiagente): tool
  // adicional, so usada quando a ISA invoca o IESC via
  // `isaPatientScaleFlow.js` — nenhum efeito nos modos MANUAL/FILA abaixo.
  registrarToolLacunasEscala(IESC_AGENT_ID, { pb: pbProtegido, precisaCobertura: precisaCoberturaReal });
  const ce = ceViaToolRegistry(IESC_AGENT_ID);
  const precisaCobertura = precisaCoberturaViaToolRegistry(IESC_AGENT_ID);

  const plano = lerPlanoDeAnalise();
  if (plano) {
    console.log('[iesc] modo MANUAL (IESC_PACIENTE_IDS definido) - processando lista explicita.');
    await processarRodadaManual({ ce, precisaCobertura, plano });
    return;
  }

  console.log('[iesc] modo FILA (padrao) - consumindo agent_gatilho_iesc continuamente.');
  const controller = new AbortController();
  process.on('SIGINT', () => { console.log('[iesc] SIGINT recebido, encerrando...'); controller.abort(); });
  process.on('SIGTERM', () => { console.log('[iesc] SIGTERM recebido, encerrando...'); controller.abort(); });

  await iniciarLoop({
    pb: pbProtegido,
    isAtivo,
    pollIntervalMs: env.pollIntervalMs,
    signal: controller.signal,
    filaCollection: FILA_IESC,
    onItem: (item) => processarJobDaFila({ item, ce, precisaCobertura, maxAttempts: env.maxAttempts }),
  });
  console.log('[iesc] loop encerrado.');
}

if (process.argv[1] && process.argv[1].endsWith('iescIndex.js')) {
  main().catch((err) => { console.error('[iesc] erro fatal:', err); process.exit(1); });
}
