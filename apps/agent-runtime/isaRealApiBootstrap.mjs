// isaRealApiBootstrap.mjs — Missão 033 (ISA Real Pilot / API Bootstrap).
//
// Composition root do PILOTO REAL, CONTROLADO e READ-ONLY (enunciado:
// "Este NÃO é go-live. Este NÃO é produção aberta. Usuário inicial: o
// responsável pelo projeto"). Adaptado DIRETAMENTE de `pilotBootstrap.mjs`
// (Missão 032, ambiente descartável) — MESMA composição, MESMAS peças de
// produção já existentes (isaConversationalApi.js/isaSessionBootstrap.js/
// isaNluBootstrap.js/{agent}Foundation.js/{agent}Tools.js/engineTools.js/
// patientFlowTools.js/isaWorkflowExamples.js/agentAuditStore.js/
// workflowAuditPersistenceSink.js/workflowExecutionStore.js — Missões
// 004-033) — nenhum caminho de execução paralelo, nenhuma segunda ISA,
// nenhum segundo Decision Engine/Tool Registry/Workflow Engine. Este
// arquivo só FAZ A LIGAÇÃO que nenhum bootstrap de produção fazia até
// agora (achado B2, Missões 032/033).
//
// DIFERENÇA DELIBERADA em relação a `pilotBootstrap.mjs`: aquele recusava
// rodar fora de um `pb_data_pilot` isolado (porta 8092). Este roda contra
// o PocketBase REAL do responsável do projeto ("ambiente base", não
// produção pública) — a guarda de segurança aqui é outra: `POCKETBASE_URL`
// tem que ser LOOPBACK (127.0.0.1/localhost), nunca um host de rede
// externo/produção pública, e o próprio servidor HTTP desta API só escuta
// em 127.0.0.1 (Missão 033, ver `isaConversationalApi.js::
// iniciarServidorApiConversacional`, alteração aditiva — nunca 0.0.0.0).
//
// AUTONOMIA: LOW/READ-ONLY em todos os 6 agentes, herdada sem alteração
// dos registros já existentes (`{agent}Foundation.js`) — este arquivo não
// eleva, não concede, não modifica nenhuma autonomia.
import { randomUUID } from 'node:crypto';
import { configurarClienteSessaoIsaSeDisponivel } from './src/isa/isaSessionBootstrap.js';
import { registrarISA, ISA_AGENT_ID } from './src/isa/isaFoundation.js';
import { configurarProviderAnthropicSeDisponivel } from './src/isa/isaNluBootstrap.js';
import { obterProviderAtivo } from './src/isa/isaNluProviderRegistry.js';
import { criarAdapterConversacional, iniciarServidorApiConversacional } from './src/isa/channel/isaConversationalApi.js';
import { registrarWorkflowsExemplo, MISSION_ID_ICRM_ICON, MISSION_ID_PATIENT_SCALE_COVERAGE } from './src/isa/isaWorkflowExamples.js';
import { criarClienteAgente } from './src/pocketbaseClientOverride.js';
import { registrarClienteDeRede } from './src/networkIdentityRegistry.js';
import { registrarToolsEngine } from './src/engineTools.js';
import { registrarToolLacunasEscala, registrarToolAnaliseCobertura } from './src/patientFlowTools.js';
import { registrarICRM, sincronizarAtivo as sincronizarAtivoIcrm, ICRM_AGENT_ID } from './src/icrmFoundation.js';
import { registrarICON, sincronizarAtivo as sincronizarAtivoIcon, ICON_AGENT_ID } from './src/iconFoundation.js';
import { registrarIPAD, sincronizarAtivo as sincronizarAtivoIpad, IPAD_AGENT_ID } from './src/ipadFoundation.js';
import { registrarIESC, sincronizarAtivo as sincronizarAtivoIesc, IESC_AGENT_ID } from './src/iescFoundation.js';
import { registrarIOPS, sincronizarAtivo as sincronizarAtivoIops, IOPS_AGENT_ID } from './src/iopsFoundation.js';
import { registrarToolsIcrm } from './src/icrmTools.js';
import { registrarToolsIcon } from './src/iconTools.js';
import { registrarToolsIpad } from './src/ipadTools.js';
import { obterAgente, definirActionAuditSink, definirMirrorPersistenteApproval, criarMirrorApproval, definirIdempotencyStore } from 'agent-os-core';
import * as isaAudit from './src/isa/isaAudit.js';
import * as channelAudit from './src/isa/channel/channelAudit.js';
import * as isaWorkflowAudit from './src/isa/isaWorkflowAudit.js';
import { definirStoreExecucaoPersistente } from './src/isa/isaWorkflowEngine.js';
import { criarSinkAgentAudit } from './src/isa/agentAuditStore.js';
import { criarSinkAuditoriaWorkflow } from './src/isa/workflowAuditPersistenceSink.js';
import { iniciarExecucao, finalizarExecucao } from './src/isa/workflowExecutionStore.js';
// Missao 048, Parte A (Direct Write Audit Integrity) — fecha o gap real
// encontrado (nao "escrita sem auditoria", que ja nao existia desde a
// Missao 042/Gate 2 — ver comentario do proprio arquivo): o ActionAuditSink
// ficava preso ao default em memoria, nunca ligado a persistencia real como
// os outros 3 modulos de auditoria abaixo.
import { criarActionAuditPersistenceSink } from './src/isa/actionAuditPersistenceSink.js';
import { criarIdempotencyStorePocketBase } from './src/isa/pocketbaseIdempotencyStore.js';
// Missao 049, Frente I (Approval Mirror Persistence) — achado real (DISCOVER
// desta missao): `approvalStore.js::criarMirrorApproval` (collection
// `approval`, migration 240) ja existia, pronto e sem nenhum uso — nunca
// era ligado em nenhum bootstrap de producao, ao contrario das 4 camadas de
// auditoria acima. Fire-and-forget, PURAMENTE INFORMATIVA (nunca autoriza
// nada por si so — garantia do proprio approvalLayer.js, preservada aqui
// sem alteracao): a fonte de verdade sincrona de aprovacao continua sendo o
// Map em memoria de `approvalLayer.js`, exatamente como antes desta missao.

export const RESUMO_BOOTSTRAP = { agentesOk: [], agentesFalha: [] };

function urlSupabaseValida(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  } catch {
    return false;
  }
}

export async function bootstrapRealApi({ apiPort = 8095, apiHost = '127.0.0.1', usarResolucaoContextual = false } = {}) {
  const supabaseUrl = process.env.SUPABASE_URL || '';
  if (!urlSupabaseValida(supabaseUrl)) {
    throw new Error(
      `[isa-real-pilot] GUARDA DE SEGURANCA: SUPABASE_URL invalida (${supabaseUrl || 'vazia'}). ` +
      `Configure SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY em apps/agent-runtime/.env.`
    );
  }

  // 0) REGISTRO DA PROPRIA ISA (Missao 011) — achado D-212 (Missao 032),
  // ainda valido: sem isso, autorizarExecucaoIsa (Policy Layer) nega TODA
  // mensagem por padrao fail-closed. Nenhum bootstrap de producao chama
  // isso ainda — este arquivo e o composition root que faz essa ligacao.
  registrarISA();
  console.log('[isa-real-pilot] ISA registrada no Agent Registry (camada MAE_OPERACIONAL, autonomia LOW)');

  // 1) SESSAO (Missao 025) — cliente proprio agente:isa.
  const sessao = configurarClienteSessaoIsaSeDisponivel();
  if (!sessao.configurado) throw new Error(`[isa-real-pilot] sessao ISA nao configurada: ${sessao.motivo}`);
  await sessao.ensureAuthenticated();
  console.log('[isa-real-pilot] ISA (sessao) autenticada como', sessao.pb.authStore.record?.email);

  // 2) NLU (Missao 024) — real se ISA_NLU_ANTHROPIC_API_KEY presente,
  // senao fallback deterministico/lexico (nunca lanca por ausencia).
  const nlu = configurarProviderAnthropicSeDisponivel();
  console.log('[isa-real-pilot] NLU:', nlu && nlu.configurado ? `provider real ativo (${nlu.modelo || 'default'})` : 'fallback deterministico (sem chave configurada)');

  // 3) AUDITORIA/TRACE (Missao 030/031) — persistida na MESMA pb da
  // sessao ISA (unica conta com is_agente_isa=true).
  isaAudit.definirSinkPersistente(criarSinkAgentAudit(sessao.pb));
  channelAudit.definirSinkPersistente(criarSinkAgentAudit(sessao.pb));
  isaWorkflowAudit.definirSinkPersistente(criarSinkAuditoriaWorkflow(sessao.pb));
  definirStoreExecucaoPersistente({
    async iniciar(dados) { return iniciarExecucao(sessao.pb, dados); },
    async finalizar(workflowId, dados) { return finalizarExecucao(sessao.pb, workflowId, dados); },
  });
  // Missao 048, Parte A — mesma collection (agent_audit), mesma conta
  // tecnica (sessao.pb, ISA), `source:'ACTION'` distingue a origem. Cobre
  // TODA execucao de `executarAcaoDeAgente` (direta ou roteada) que antes
  // desta missao so existia em memoria e se perdia a cada restart.
  definirActionAuditSink(criarActionAuditPersistenceSink(sessao.pb));
  // Missao 049, Frente I — mesma conta tecnica (sessao.pb, ISA), collection
  // `approval` ja existente (migration 240). Nunca substitui Policy/
  // Permission, nunca aprova nada, nunca cria a collection.
  definirMirrorPersistenteApproval(criarMirrorApproval(sessao.pb));
  // ISA-055, Frente R (Idempotencia) — achado: `pocketbaseIdempotencyStore.js`
  // (Missao 030) e uma implementacao REAL, testada e pronta (atomicidade
  // cross-processo via indice UNICO em `cache_key`, migration 237) mas
  // NUNCA foi ligada a este bootstrap — o unico lugar real onde `definirIdempotencyStore`
  // e chamado antes desta frente era em teste. Isso significava que
  // `executarAcaoDeAgente` usava, em producao/piloto, o cache em memoria
  // (`criarIdempotencyStoreMemoria`, default do agent-os-core) — que NAO
  // sobrevive a restart/crash e NAO e compartilhado entre instancias. Esse
  // gap era teoricamente aceitavel enquanto nenhuma escrita real existia
  // (comentario historico em `pocketbaseIdempotencyStore.js`: "hoje toda
  // acao e LOW/read-only"), mas deixou de ser verdade a partir da Missao
  // 045 (Frente A/B), que introduziu a primeira escrita real roteavel por
  // linguagem natural (`icrm.atualizarObservacoesLead`, com idempotencyKey
  // construido justamente para este proposito). Mesma conta tecnica
  // (sessao.pb, ISA) das demais stores acima — nenhuma nova collection,
  // nenhuma nova conta, so a persistencia ja pronta finalmente ligada.
  definirIdempotencyStore(criarIdempotencyStorePocketBase(sessao.pb));
  console.log('[isa-real-pilot] auditoria/trace: persistencia real ligada (agent_audit/workflow_execution/workflow_steps, incluindo ActionAuditSink de escrita direta — Missao 048; approval mirror — Missao 049; idempotency store cross-processo — ISA-055 Frente R)');

  // 4) AGENTES DE DOMINIO — identidade de rede PROPRIA por agente (Missao
  // 017, migrations 242-250/Missao 033 para RBAC de ICRM/ICON/IPAD), tools
  // REAIS (Services reais de apps/web/src, nunca fakes). Mesma logica de
  // sincronizacao de kill switch de `pilotBootstrap.mjs`.
  async function sincronizarKillSwitch(pb, sincronizarAtivoFn) {
    try { await pb.collection('agentes_tecnicos').authRefresh(); } catch { /* segue com o ultimo estado conhecido */ }
    const ativoNoBanco = pb.authStore.record?.ativo !== false;
    sincronizarAtivoFn(ativoNoBanco);
    return ativoNoBanco;
  }

  async function ligarAgente(nome, fn) {
    try {
      await fn();
      RESUMO_BOOTSTRAP.agentesOk.push(nome);
      console.log(`[isa-real-pilot] ${nome}: OK`);
    } catch (erro) {
      RESUMO_BOOTSTRAP.agentesFalha.push({ nome, erro: erro.message });
      console.error(`[isa-real-pilot] ${nome}: FALHA — ${erro.message}`);
    }
  }

  await ligarAgente('ICRM', async () => {
    const { pb, ensureAuthenticated } = criarClienteAgente({ techEmailVar: 'AGENT_ICRM_TECH_EMAIL', techPasswordVar: 'AGENT_ICRM_TECH_PASSWORD' });
    await ensureAuthenticated();
    registrarICRM();
    await sincronizarKillSwitch(pb, sincronizarAtivoIcrm);
    registrarClienteDeRede(ICRM_AGENT_ID, { pb, ensureAuthenticated });
    const leadService = await import('@/services/leadService.js');
    const estudoComercialService = await import('@/services/estudoComercialService.js');
    const { propostas } = await import('@/services/proposalsService.js');
    const timelineService = await import('@/services/timelineService.js');
    registrarToolsIcrm(ICRM_AGENT_ID, { leads: leadService, estudosComerciais: estudoComercialService, propostas, timeline: timelineService });
  });

  await ligarAgente('ICON', async () => {
    const { pb, ensureAuthenticated } = criarClienteAgente({ techEmailVar: 'AGENT_ICON_TECH_EMAIL', techPasswordVar: 'AGENT_ICON_TECH_PASSWORD' });
    await ensureAuthenticated();
    registrarICON();
    await sincronizarKillSwitch(pb, sincronizarAtivoIcon);
    registrarClienteDeRede(ICON_AGENT_ID, { pb, ensureAuthenticated });
    const { contratos } = await import('@/services/contratosService.js');
    const contratoDocumento = await import('@/services/contratoDocumentoService.js');
    registrarToolsIcon(ICON_AGENT_ID, { contratos, contratoDocumento });
  });

  await ligarAgente('IPAD', async () => {
    const { pb, ensureAuthenticated } = criarClienteAgente({ techEmailVar: 'AGENT_IPAD_TECH_EMAIL', techPasswordVar: 'AGENT_IPAD_TECH_PASSWORD' });
    await ensureAuthenticated();
    registrarIPAD();
    await sincronizarKillSwitch(pb, sincronizarAtivoIpad);
    registrarClienteDeRede(IPAD_AGENT_ID, { pb, ensureAuthenticated });
    const pacientesService = await import('@/services/pacientesService.js');
    const documentoVinculosService = await import('@/services/documentoVinculosService.js');
    registrarToolsIpad(IPAD_AGENT_ID, { pacientes: pacientesService, documentoVinculos: documentoVinculosService });
  });

  await ligarAgente('IESC', async () => {
    const { pb, ensureAuthenticated } = criarClienteAgente({ techEmailVar: 'AGENT_IESC_TECH_EMAIL', techPasswordVar: 'AGENT_IESC_TECH_PASSWORD' });
    await ensureAuthenticated();
    registrarIESC();
    await sincronizarKillSwitch(pb, sincronizarAtivoIesc);
    registrarClienteDeRede(IESC_AGENT_ID, { pb, ensureAuthenticated });
    const { precisaCobertura } = await import('@/lib/escalaEngine/generator.js');
    const { ce } = await import('@/lib/coverageEngine');
    registrarToolsEngine(IESC_AGENT_ID, { ce, precisaCobertura });
    registrarToolLacunasEscala(IESC_AGENT_ID, { pb, precisaCobertura });
  });

  await ligarAgente('IOPS', async () => {
    const { pb, ensureAuthenticated } = criarClienteAgente({ techEmailVar: 'AGENT_IOPS_TECH_EMAIL', techPasswordVar: 'AGENT_IOPS_TECH_PASSWORD' });
    await ensureAuthenticated();
    registrarIOPS();
    await sincronizarKillSwitch(pb, sincronizarAtivoIops);
    registrarClienteDeRede(IOPS_AGENT_ID, { pb, ensureAuthenticated });
    const { precisaCobertura } = await import('@/lib/escalaEngine/generator.js');
    const { ce } = await import('@/lib/coverageEngine');
    registrarToolsEngine(IOPS_AGENT_ID, { ce, precisaCobertura });
    registrarToolAnaliseCobertura(IOPS_AGENT_ID, { pb, ce });
  });

  // 5) WORKFLOWS DE EXEMPLO (Missao 021/022) — nenhum workflow novo.
  registrarWorkflowsExemplo();
  console.log('[isa-real-pilot] workflows registrados:', MISSION_ID_ICRM_ICON, '|', MISSION_ID_PATIENT_SCALE_COVERAGE);

  // 6) HEALTH CHECK (enunciado secao 6) — 100% leitura de estado JA
  // existente (Agent Registry + NLU Provider Registry + authStore da
  // sessao ISA). NUNCA inclui secret/token/dado de negocio — cada campo
  // abaixo e um booleano/enum derivado, nunca um valor bruto.
  async function healthCheck() {
    const agentesEsperados = [ISA_AGENT_ID, ICRM_AGENT_ID, ICON_AGENT_ID, IPAD_AGENT_ID, IESC_AGENT_ID, IOPS_AGENT_ID];
    const agentes = {};
    for (const id of agentesEsperados) {
      const registro = obterAgente(id);
      agentes[id] = registro ? (registro.ativo ? 'ativo' : 'inativo') : 'nao_registrado';
    }
    const providerAtivo = obterProviderAtivo();
    let pocketbaseOk = false;
    try {
      await sessao.pb.collection('agentes_tecnicos').authRefresh();
      pocketbaseOk = true;
    } catch { pocketbaseOk = false; }
    return {
      status: pocketbaseOk && Object.values(agentes).every((v) => v === 'ativo') ? 'ok' : 'degradado',
      runtime: 'apps/agent-runtime (isaRealApiBootstrap.mjs)',
      isa: agentes[ISA_AGENT_ID],
      agentes,
      pocketbase: pocketbaseOk ? 'autenticado' : 'indisponivel',
      nluProvider: providerAtivo ? providerAtivo.id : 'fallback_deterministico',
      operationalState: {
        agentesOk: RESUMO_BOOTSTRAP.agentesOk,
        agentesFalha: RESUMO_BOOTSTRAP.agentesFalha.map((a) => a.nome),
      },
    };
  }

  // 7) API CONVERSACIONAL (Missao 025) — composicao do runtime existente,
  // nunca uma segunda ISA/pipeline. Host explicito 127.0.0.1 (Missao 033,
  // alteracao aditiva em isaConversationalApi.js — nunca 0.0.0.0/publico).
  const tokensValidos = [process.env.ISA_REAL_PILOT_API_TOKEN || randomUUID()];
  // usarResolucaoContextual (ISA-058, Frente B): ate esta missao, este
  // bootstrap nao expunha NENHUM parametro para essa flag (ao contrario
  // de pilotBootstrap.mjs, Missao 053-I, que ja a repassava com default
  // seguro) — quem quisesse ligar a resolucao contextual no piloto real
  // controlado por este arquivo simplesmente nao tinha como, mesmo
  // sabendo que o mecanismo existe e ja foi validado ao vivo em
  // pilotConversationalMemory053I.mjs. Mesma disciplina aditiva: default
  // `false` preserva o comportamento de toda execucao existente que nao
  // passa esta opcao.
  const adapter = criarAdapterConversacional({ tokensValidos, pb: sessao.pb, isaOpts: { usarDecisionEngine: true, usarNlu: true }, usarResolucaoContextual });
  const server = iniciarServidorApiConversacional(adapter, { port: apiPort, host: apiHost, healthCheck });

  return { adapter, server, isaPb: sessao.pb, tokensValidos, resumo: RESUMO_BOOTSTRAP, healthCheck };
}

// So executa quando chamado diretamente (nunca quando importado por teste).
if (process.argv[1] && process.argv[1].endsWith('isaRealApiBootstrap.mjs')) {
  // ISA-058, Frente B: mesmo padrao de override por variavel de ambiente
  // ja usado por ISA_REAL_PILOT_API_TOKEN neste mesmo arquivo — nenhuma
  // abstracao nova, so a mesma convencao aplicada a esta flag.
  bootstrapRealApi({ usarResolucaoContextual: process.env.ISA_REAL_PILOT_USAR_RESOLUCAO_CONTEXTUAL === 'true' })
    .then(({ tokensValidos }) => {
      console.log('[isa-real-pilot] bootstrap concluido. Token de API (gerado nesta execucao, nunca persistido):', tokensValidos[0]);
      console.log('[isa-real-pilot] Ctrl+C para encerrar.');
    })
    .catch((erro) => { console.error('[isa-real-pilot] erro fatal no bootstrap:', erro.message); process.exit(1); });
}
