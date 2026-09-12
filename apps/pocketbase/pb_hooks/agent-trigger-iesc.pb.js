/// <reference path="../pb_data/types.d.ts" />
//
// agent-trigger-iesc.pb.js — Missao 007, Etapa 6 (Trigger automatico e
// seguro para o IESC).
//
// MECANISMO ESCOLHIDO: cronAdd nativo do PocketBase - CONFIRMADO ja em uso
// real neste mesmo repositorio (`reconciliacao-ativacao-contrato.pb.js`,
// `cron=*/2 * * * *`, hook registrado e ativo, ver log de boot) + fila
// persistida (`agent_gatilho_iesc`, migration 227) consumida por POLLING
// pelo Agent Runtime - MESMO padrao "Opcao C Hibrido" (D-006, Missao 003)
// ja usado pelo IOPS desde a Missao 004
// (`agent-watcher-cobertura.pb.js` -> `agent_fila_analise` -> `queue.js`).
//
// Por que este mecanismo e nao outro:
// - Nativo: parte do proprio binario do PocketBase, sobrevive a restart do
//   processo Node do Agent Runtime (a fila fica persistida no banco -
//   nenhum trabalho e perdido se o Node estiver fora do ar quando o cron
//   dispara).
// - NAO e um cron dentro do processo Node (fragil - depende do processo
//   ficar de pe 24/7 sem watchdog) nem nada acoplado ao React (proibido
//   explicitamente pelo enunciado desta missao).
// - So ENFILEIRA - nunca decide se ha lacuna real. Decidir isso aqui
//   exigiria reimplementar `escalaEngine.precisaCobertura`/coverageEngine
//   dentro da JSVM, duplicando regra de negocio (proibido). Quem decide e
//   o Agent Runtime, via Tool Registry (docs/ai/TOOL-GOVERNANCE.md).
//
// Frequencia: diaria, configuravel via AGENT_IESC_TRIGGER_CRON (default
// "0 3 * * *" - 03h, horario de menor carga). Condicao: paciente com
// `status="ativo"` (mesmo campo/valor ja usado por `cuidadoras.status` em
// `iopsAgent.js::carregarContexto` - CONFIRMADO, migration
// 1781320942_001_created_pacientes.js). Data alvo: hoje+1 (planejamento
// de escala e proativo - o objetivo e detectar lacuna ANTES do turno
// acontecer, nao depois).
// Desligamento: AGENT_IESC_TRIGGER_ENABLED=0 faz o hook rodar e retornar
// sem enfileirar nada (kill switch de infraestrutura, independente do
// kill switch do proprio agente em `agentes_tecnicos.ativo` - dois niveis
// distintos, mesmo racional do Agent Registry `definirAtivo` vs. o campo
// de banco, ver docs/ai/AGENT-GOVERNANCE.md).
// Retries: nao no hook (ele so enfileira uma vez por rodada) - retry de
// PROCESSAMENTO e responsabilidade do Agent Runtime consumidor
// (`iniciarLoop`/`marcarFalha`, `queue.js`, MESMO padrao ja usado pelo
// IOPS, `attempt_count`/status volta a "pending" ate o limite).
// Falhas: por paciente, isoladas (uma falha ao enfileirar 1 paciente nao
// impede os demais) - contadas e logadas ao final da rodada.
//
// ⚠️ RESTRICAO DE ESCOPO DO JSVM (diagnosticada empiricamente em
// `reconciliacao-ativacao-contrato.pb.js`, 27/07/2026): o callback de
// cronAdd roda numa VM ISOLADA que NAO enxerga o escopo de topo deste
// arquivo. TUDO fica DENTRO do callback, mesmo com duplicacao.
cronAdd('agent_trigger_iesc', ($os.getenv('AGENT_IESC_TRIGGER_CRON') || '0 3 * * *'), () => {
  const PREFIXO = '[agent-trigger-iesc]';
  try {
    if ($os.getenv('AGENT_IESC_TRIGGER_ENABLED') === '0') {
      console.log(PREFIXO + ' desligado via AGENT_IESC_TRIGGER_ENABLED=0 - nada a fazer.');
      return;
    }

    const amanha = new Date();
    amanha.setUTCDate(amanha.getUTCDate() + 1);
    const dataAlvo = amanha.toISOString().slice(0, 10);

    let pacientes = [];
    try {
      pacientes = $app.findRecordsByFilter('pacientes', 'status = "ativo"', '', 5000, 0);
    } catch (e) {
      console.error(PREFIXO + ' erro ao buscar pacientes ativos: ' + e.message);
      return;
    }

    const colecao = $app.findCollectionByNameOrId('agent_gatilho_iesc');
    let enfileirados = 0, duplicados = 0, falhas = 0;

    for (const paciente of pacientes) {
      const eventId = paciente.id + ':' + dataAlvo;
      try {
        const item = new Record(colecao);
        item.set('event_id', eventId);
        item.set('paciente_id', paciente.id);
        item.set('data_alvo', dataAlvo);
        item.set('correlation_id', 'hook:' + eventId + ':' + Date.now());
        item.set('actor_id', 'hook:agent-trigger-iesc');
        item.set('status', 'pending');
        item.set('attempt_count', 0);
        $app.save(item);
        enfileirados++;
      } catch (e) {
        const msg = e && e.message ? e.message : String(e);
        if (msg.indexOf('must be unique') !== -1 || msg.indexOf('UNIQUE') !== -1) {
          duplicados++; // ja enfileirado para este paciente+data - idempotencia, no-op
        } else {
          falhas++;
          console.error(PREFIXO + ' falha ao enfileirar paciente=' + paciente.id + ': ' + msg);
        }
      }
    }

    console.log(
      PREFIXO + ' rodada concluida: data_alvo=' + dataAlvo +
      ' pacientes_ativos=' + pacientes.length +
      ' enfileirados=' + enfileirados + ' duplicados=' + duplicados + ' falhas=' + falhas
    );
  } catch (e) {
    console.error('[agent-trigger-iesc] ERRO FATAL na rodada: ' + (e && e.message ? e.message : String(e)));
  }
});
