// iescAgent.js — Missao 006.
//
// Nucleo de decisao do agente IESC (Intelligence Escalas — planejamento de
// escala), docs/ai/IESC-SPECIFICATION.md. Dominio DISTINTO do IOPS
// (docs/ai/AGENT-TOPOLOGY.md §2): IESC olha a GRADE CONFIGURADA
// (planejamento, proativo) e cruza contra o que existe de fato em
// `atendimentos`; IOPS reage a um atendimento real que ja existe mas
// carece de cuidadora (excecao/cobertura, reativo). Este arquivo nunca
// decide nem executa cobertura — apenas classifica e, quando aplicavel,
// pede ao nucleo do IOPS uma recomendacao SIMULADA (nunca uma execucao
// real).
//
// Fluxo (docs/ai/IESC-IOPS-INTEGRATION.md): paciente+data -> escalaEngine.
// precisaCobertura (REAL, a MESMA funcao ja usada por IOPS, injetada por
// dependencia — nunca reimplementada) -> classifica cada turno contra os
// atendimentos reais -> para 'lacuna_parcial', REUTILIZA
// `carregarContexto`/`avaliarTurno` de `iopsAgent.js` (mesmo codigo, zero
// duplicacao) para simular o que o IOPS recomendaria -> grava UM registro
// de auditoria em `agent_analises_escala` + `timeline_events`.
//
// GATE (isolamento): as UNICAS escritas desta funcao sao
// `agent_analises_escala` (insert) e `timeline_events` (insert) — nunca
// `atendimentos`, `pacientes`, `cuidadoras`, `profissional_clientes`,
// `agent_fila_analise` ou `agent_decisoes_cobertura` (essas duas ultimas
// sao escrita EXCLUSIVA do IOPS — IESC nunca aciona a fila real nem grava
// uma decisao de cobertura em nome do IOPS). Verificado em teste
// (test/iescAgent.test.js, "zero efeito colateral") com o mesmo cliente
// espiao ja usado pelos testes do IOPS (test/helpers.js).
import { carregarContexto as carregarContextoIops, avaliarTurno as avaliarTurnoIops } from './iopsAgent.js';
import { autorizarAcessoEscalaPaciente } from './iescAuthorization.js';

export const ACTOR_ID = 'agente:iesc';
export const TURNOS = ['diurno', 'noturno'];

/**
 * Le paciente + atendimentos existentes na data (leitura apenas). Mesmo
 * espirito de `carregarContexto` do IOPS, mas escopado por paciente+data
 * em vez de por atendimentoId — IESC pode nao ter nenhum atendimento
 * ainda, e esse e exatamente um dos casos que ele detecta
 * ('ausencia_atendimento').
 */
export async function carregarContextoPaciente(pb, { pacienteId, dataStr }) {
  const paciente = await pb.collection('pacientes').getOne(pacienteId, { $autoCancel: false });
  const atendimentosPage = await pb.collection('atendimentos').getList(1, 10, {
    filter: `paciente_id="${pacienteId}" && data >= "${dataStr} 00:00:00" && data <= "${dataStr} 23:59:59"`,
    $autoCancel: false,
  });
  return { paciente, atendimentos: atendimentosPage.items };
}

/**
 * Classifica UM turno de UM paciente/data: 'alinhado' (grade exige e
 * atendimento+cuidadora existem), 'lacuna_parcial' (atendimento existe mas
 * falta cuidadora — candidato a simulacao com o nucleo do IOPS),
 * 'ausencia_atendimento' (grade exige mas nao ha atendimento algum
 * registrado — achado exclusivo do IESC, fora do alcance do IOPS), ou
 * 'sem_necessidade' (grade nao exige o turno). Nunca escreve nada.
 */
export function classificarTurno({ atendimentos, turno, necessidade }) {
  if (!necessidade[turno]) return { turno, resultado: 'sem_necessidade' };
  const atendimento = atendimentos[0] || null;
  if (!atendimento) return { turno, resultado: 'ausencia_atendimento' };
  const campoCuidadora = turno === 'diurno' ? 'cuidadora_diurno_id' : 'cuidadora_noturno_id';
  if (atendimento[campoCuidadora]) return { turno, resultado: 'alinhado', atendimentoId: atendimento.id };
  return { turno, resultado: 'lacuna_parcial', atendimentoId: atendimento.id };
}

/**
 * Analisa um paciente/data por completo (funcao pura — nunca escreve).
 * `ce`/`precisaCobertura` sao injetados por dependencia (mesmo padrao de
 * `iopsAgent.js`) — em producao sao os modulos reais de
 * `@/lib/coverageEngine`/`@/lib/escalaEngine/generator.js`; em teste, dublês.
 */
export async function analisarPacienteData({ pb, ce, precisaCobertura, pacienteId, dataStr }) {
  const { paciente, atendimentos } = await carregarContextoPaciente(pb, { pacienteId, dataStr });
  const necessidade = await precisaCobertura(paciente, dataStr);

  const achados = [];
  for (const turno of TURNOS) {
    const achado = classificarTurno({ atendimentos, turno, necessidade });
    if (achado.resultado === 'lacuna_parcial') {
      // Handoff IESC -> IOPS: reuso DIRETO do nucleo real do IOPS (mesma
      // funcao, mesmo comportamento ja testado no GATE 4 da Missao 004) —
      // resultado e SEMPRE rotulado 'simulado', nunca gravado como decisao
      // real do IOPS.
      const ctxIops = await carregarContextoIops(pb, { atendimentoId: achado.atendimentoId });
      achado.recomendacaoSimulada = await avaliarTurnoIops({ ce, ctx: ctxIops, turno });
    }
    if (achado.resultado !== 'sem_necessidade') achados.push(achado);
  }

  return { pacienteId, dataStr, achados };
}

/**
 * Missao 018 (IPAD Foundation + primeiro fluxo multiagente) — variante
 * SOMENTE LEITURA de `analisarPacienteData` (acima), reutilizando as MESMAS
 * funcoes puras ja exportadas deste arquivo (`carregarContextoPaciente`,
 * `classificarTurno`) SEM o passo de "handoff simulado para o nucleo do
 * IOPS" (que `analisarPacienteData` faz internamente, por reuso direto de
 * codigo). Esta variante existe porque o fluxo multiagente da Missao 018
 * (`isa/isaPatientScaleFlow.js`) precisa que a analise de cobertura de CADA
 * turno com lacuna passe pela IDENTIDADE PROPRIA do IOPS (Policy Layer +
 * Tool Registry + auditoria de IOPS, enunciado secao 6 — "sem bypass"),
 * nao pela reutilizacao de codigo em processo unico que
 * `analisarPacienteData` usa para o modo shadow original (Missao 006).
 *
 * NAO duplica nenhuma regra: `classificarTurno` (unica logica de decisao
 * aqui) e a MESMA funcao, ja exportada, ja testada, usada tanto por esta
 * funcao quanto por `analisarPacienteData`. NUNCA escreve nada — nem em
 * `agent_analises_escala` nem em `timeline_events` (essa auditoria
 * continua sendo responsabilidade exclusiva de `processarAnalise`, o modo
 * shadow original, inalterado por esta missao).
 */
export async function identificarLacunasEscala({ pb, precisaCobertura, pacienteId, dataStr }) {
  const { paciente, atendimentos } = await carregarContextoPaciente(pb, { pacienteId, dataStr });
  const necessidade = await precisaCobertura(paciente, dataStr);

  const achados = [];
  for (const turno of TURNOS) {
    const achado = classificarTurno({ atendimentos, turno, necessidade });
    if (achado.resultado !== 'sem_necessidade') achados.push(achado);
  }

  return { pacienteId, dataStr, achados };
}

/**
 * Missao POS-053-I (Hardening de Seguranca de Identidade, FRENTE 1) —
 * variante de `identificarLacunasEscala` (acima) que aplica a autorizacao
 * de ENTIDADE (`iescAuthorization.js::autorizarAcessoEscalaPaciente`)
 * ANTES de ler qualquer dado do paciente — mesmo padrao de
 * `ipadAgent.js::buscarEAutorizar`. Existe como funcao NOVA/ADITIVA (nao
 * uma alteracao de `identificarLacunasEscala`) porque essa funcao
 * original continua sendo usada, sem identidade de chamador nenhuma, pelo
 * modo shadow interno do proprio IESC (`processarAnalise`/
 * `analisarPacienteData`, cron/fila — Missoes 004/006/007) — um contexto
 * puramente interno/de sistema que nunca teve (nem precisa ter) uma
 * identidade de usuario final para autorizar. Esta variante e a UNICA
 * usada pela tool exposta a ISA (`patientFlowTools.js::
 * registrarToolLacunasEscala`), o unico caminho por onde uma identidade
 * de usuario final (paciente/cliente/etc.) pode chegar a este agente.
 *
 * Retorna, em caso de negacao, o MESMO vocabulario ja usado por
 * IPAD/ICON/ICRM (`estado: 'ACESSO_NEGADO'|'IDENTIDADE_OBRIGATORIA'`,
 * reconhecido por `isaResultModel.js::ESTADOS_DOMINIO_NEGADO`) — nenhuma
 * classificacao nova em `isaResponse.js`/`isaResultModel.js` foi
 * necessaria; o resultado ja cai corretamente no balde `negados[]`
 * existente. Em caso de autorizacao concedida, delega 100% para
 * `identificarLacunasEscala` (zero duplicacao de logica de negocio) e
 * repassa o resultado tal qual (que continua na convencao antiga, sem
 * `estado`/`ok` — tratado como sucesso de dominio, comportamento
 * inalterado para quem ja consumia essa forma).
 */
export async function identificarLacunasEscalaAutorizado({ identidade, pb, precisaCobertura, pacienteId, dataStr }) {
  if (!pacienteId || !dataStr) {
    return { ok: false, estado: 'CRITERIO_AUSENTE', motivo: 'pacienteId e dataStr sao obrigatorios' };
  }
  const identidadeConfirmada = identidade && identidade.status === 'CONFIRMADO';
  if (!identidadeConfirmada) {
    return { ok: false, estado: 'IDENTIDADE_OBRIGATORIA', motivo: 'identidade confirmada obrigatoria para consultar escala de paciente' };
  }
  let paciente;
  try {
    paciente = await pb.collection('pacientes').getOne(pacienteId, { $autoCancel: false });
  } catch (erro) {
    return { ok: false, estado: 'NAO_ENCONTRADO', motivo: 'paciente inexistente ou inacessivel' };
  }
  const autorizacao = autorizarAcessoEscalaPaciente(identidade, paciente);
  if (!autorizacao.permitido) {
    return { ok: false, estado: 'ACESSO_NEGADO', motivo: autorizacao.motivo };
  }
  return identificarLacunasEscala({ pb, precisaCobertura, pacienteId, dataStr });
}

/**
 * Processa um paciente/data por completo: verifica idempotencia (GATE 1,
 * mesmo padrao D-011/Missao 004 do IOPS), analisa (funcoes puras acima), e
 * grava UM registro de auditoria. Nunca chama nada em `atendimentos` além
 * da leitura feita por `carregarContextoPaciente`/`carregarContextoIops`.
 */
export async function processarAnalise({ pb, ce, precisaCobertura, pacienteId, dataStr, correlationId }) {
  const existente = await pb.collection('agent_analises_escala').getFirstListItem(
    `paciente_id="${pacienteId}" && data_referencia="${dataStr}"`,
    { $autoCancel: false }
  ).catch((err) => { if (err && err.status === 404) return null; throw err; });

  if (existente) {
    return { pacienteId, dataStr, duplicado: true, analiseId: existente.id, achados: existente.achados || [] };
  }

  const resultado = await analisarPacienteData({ pb, ce, precisaCobertura, pacienteId, dataStr });

  const registro = await pb.collection('agent_analises_escala').create({
    paciente_id: pacienteId,
    data_referencia: dataStr,
    achados: resultado.achados,
    status: 'analisado_shadow',
    actor_id: ACTOR_ID,
    correlation_id: correlationId,
  });

  // Schema real de timeline_events (confirmado em
  // apps/pocketbase/pb_migrations, mesmo usado por iopsAgent.js):
  // event_type, entity_type, entity_id, actor, payload.
  await pb.collection('timeline_events').create({
    event_type: 'agente_iesc_analise_shadow',
    entity_type: 'pacientes',
    entity_id: pacienteId,
    actor: ACTOR_ID,
    payload: {
      data_referencia: dataStr,
      correlation_id: correlationId,
      analise_id: registro.id,
      achados: resultado.achados.map((a) => ({ turno: a.turno, resultado: a.resultado })),
    },
  });

  return { pacienteId, dataStr, duplicado: false, analiseId: registro.id, achados: resultado.achados };
}
