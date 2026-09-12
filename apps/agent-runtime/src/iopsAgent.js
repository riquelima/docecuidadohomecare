// iopsAgent.js
//
// Nucleo de decisao do piloto IOPS (Missao 004, docs/ai/IOPS-SHADOW-DESIGN.md).
// Fluxo: fila -> le dados -> escalaEngine.precisaCobertura (real) -> se ha
// lacuna, coverageEngine.buscarDisponiveis/calcularRanking/explicar (reais)
// -> grava recomendacao em `agent_decisoes_cobertura` + `timeline_events`.
//
// GATE 3 (isolamento): esta funcao NUNCA chama `.update`/`.create`/`.delete`
// em `atendimentos`, `pacientes`, `cuidadoras`, `profissional_clientes`, ou
// qualquer collection financeira/contratual/de mensageria. As UNICAS
// escritas sao: `agent_fila_analise` (status da propria fila),
// `agent_decisoes_cobertura` (insert) e `timeline_events` (insert). Isto e
// verificado em teste (test/iopsAgent.test.js, "GATE 4 - zero efeito
// colateral") com um cliente PocketBase espiao que falha o teste se
// qualquer metodo de escrita for chamado em uma collection fora dessa
// lista.
import { autorizarAcessoCoberturaPaciente } from './iopsAuthorization.js';

export const ACTOR_ID = 'agente:iops';
export const TURNOS = ['diurno', 'noturno'];

function scoreParaNivel(score) {
  if (score >= 90) return 'excelente';
  if (score >= 75) return 'bom';
  if (score >= 60) return 'adequado';
  if (score >= 40) return 'baixo';
  return 'inadequado';
}

/**
 * Carrega os dados minimos necessarios (mesmo padrao real ja usado por
 * `workflowEngine/workflowExecutor.js::buscarCandidatosCobertura`, apenas
 * reescrito para o cliente tecnico do Agent Runtime em vez do `ctx` do
 * WorkflowEngine).
 */
export async function carregarContexto(pb, { atendimentoId }) {
  const atendimento = await pb.collection('atendimentos').getOne(atendimentoId, { $autoCancel: false });
  const paciente = await pb.collection('pacientes').getOne(atendimento.paciente_id, { $autoCancel: false });
  const dataStr = String(atendimento.data).slice(0, 10);

  const [cuidadorasPage, vinculosPage, atendExistentesPage] = await Promise.all([
    pb.collection('cuidadoras').getList(1, 500, { filter: 'status="ativo"', $autoCancel: false }),
    pb.collection('profissional_clientes').getList(1, 500, {
      filter: `paciente_id="${atendimento.paciente_id}"`, $autoCancel: false,
    }),
    pb.collection('atendimentos').getList(1, 500, {
      filter: `data >= "${dataStr} 00:00:00" && data <= "${dataStr} 23:59:59"`, $autoCancel: false,
    }),
  ]);

  return {
    atendimento,
    paciente,
    dataStr,
    cuidadoras: cuidadorasPage.items,
    vinculos: vinculosPage.items,
    atendExistentes: atendExistentesPage.items,
  };
}

/**
 * Decide, para UM turno, se ha lacuna real e produz a recomendacao usando
 * exclusivamente o coverageEngine real. Nunca escreve nada - apenas
 * calcula e retorna o payload de decisao.
 */
export async function avaliarTurno({ ce, ctx, turno }) {
  const { atendimento, paciente, dataStr, cuidadoras, vinculos, atendExistentes } = ctx;
  const campoCuidadora = turno === 'diurno' ? 'cuidadora_diurno_id' : 'cuidadora_noturno_id';
  if (atendimento[campoCuidadora]) {
    return { resultado: 'sem_lacuna', turno };
  }

  const disp = await ce.buscarDisponiveis({
    paciente, data: dataStr, turno, cuidadoras, vinculos, atendExistentes,
  });
  if (!disp.ok) {
    return { resultado: 'erro_engine', turno, erro: disp.erro || 'buscarDisponiveis falhou' };
  }
  const disponiveis = disp.dados || [];
  if (!disponiveis.length) {
    return { resultado: 'sem_candidato', turno };
  }

  // Missao 007 (Etapa 2, Tool Registry): `await` aqui e OBRIGATORIO mesmo
  // `ce.calcularRanking` sendo sincrono no coverageEngine real - quando `ce`
  // e o wrapper do Tool Registry (`engineTools.js::ceViaToolRegistry`),
  // `calcularRanking(...)` retorna uma Promise (`chamarTool` e sempre
  // assincrono). `await` sobre um valor NAO-Promise resolve para o proprio
  // valor imediatamente (semantica padrao do JS) - entao isto e retrocompativel
  // com o `ce` sincrono direto usado pelos testes existentes (achado desta
  // missao ao construir o primeiro teste de regressao ponta-a-ponta com o
  // wrapper do Tool Registry - ver docs/ai/DECISIONS.md D-02x).
  const rank = await ce.calcularRanking({ candidatas: disponiveis, paciente, data: dataStr, turno });
  if (!rank.ok || !rank.dados || !rank.dados.length) {
    return { resultado: 'sem_candidato', turno };
  }

  const melhor = rank.dados[0];
  const explic = await ce.explicar({
    paciente,
    data: dataStr,
    turno,
    profissional: melhor.cuidadora,
    score: melhor.score,
    // Melhor esforco (explicarDecisao nao valida estes 2 campos - so usa
    // paciente.id - ver docs/ai/IOPS-IMPLEMENTATION.md "Limitacoes
    // conhecidas" para o registro explicito desta aproximacao).
    disponibilidade: true,
    compatibilidade: melhor.score,
    ranking: rank.dados,
    resultado: 'sugerida_shadow',
  });

  return {
    resultado: 'sugerido_shadow',
    turno,
    melhorCandidatoId: melhor.cuidadora?.id || null,
    melhorCandidatoScore: melhor.score,
    melhorCandidatoNivel: scoreParaNivel(melhor.score),
    candidatosRanking: rank.dados,
    explicacao: explic.ok ? (explic.dados?.texto || explic.dados?.cadeia?.join(' | ') || JSON.stringify(explic.dados)) : '',
  };
}

/**
 * Missao 018 (IPAD Foundation + primeiro fluxo multiagente) — chamada
 * SOMENTE LEITURA para UM atendimento/turno especifico, reutilizando as
 * MESMAS funcoes puras ja exportadas deste arquivo (`carregarContexto`,
 * `avaliarTurno`) SEM nenhuma escrita (essa funcao nunca chama
 * `processarItemFila`, entao nunca toca `agent_decisoes_cobertura` nem
 * `timeline_events`). Existe para que o fluxo multiagente da Missao 018
 * (`isa/isaPatientScaleFlow.js`: ISA -> IPAD -> IESC -> IOPS ->
 * coverageEngine -> resultado consolidado -> ISA) possa pedir ao IOPS uma
 * analise de cobertura para um atendimento que o IESC identificou como
 * `lacuna_parcial`, com a IDENTIDADE PROPRIA do IOPS (Policy Layer + Tool
 * Registry + auditoria, enunciado secao 6 — "sem bypass"), em vez de
 * depender do reuso de codigo em processo unico que `iescAgent.js` ja usa
 * para seu proprio modo shadow (Missao 006, inalterado).
 *
 * NAO duplica nenhuma regra: `carregarContexto`/`avaliarTurno` sao as
 * MESMAS funcoes, ja exportadas, ja testadas (GATE 4, Missao 004), usadas
 * tanto por esta funcao quanto por `processarItemFila`. Resultado sempre
 * rotulado como analise (nunca uma decisao real gravada) — mesmo racional
 * de `iescAgent.js::analisarPacienteData` ("recomendacaoSimulada").
 */
export async function analisarCoberturaAtendimento({ pb, ce, atendimentoId, turno }) {
  const ctx = await carregarContexto(pb, { atendimentoId });
  const analise = await avaliarTurno({ ce, ctx, turno });
  return { atendimentoId, turno, analise };
}

/**
 * Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 1 — IOPS Authorization):
 * mesmo padrao ja aplicado ao IESC (`iescAgent.js::
 * identificarLacunasEscalaAutorizado`, Missao POS-053-I) — carrega o
 * atendimento (e, a partir dele, o paciente dono do atendimento), aplica
 * a autorizacao de ENTIDADE (`iopsAuthorization.js::
 * autorizarAcessoCoberturaPaciente`), e SO ENTAO delega para
 * `analisarCoberturaAtendimento` (que permanece intacta — ainda usada
 * pelo modo shadow original, Missao 004, que ja roda com identidade
 * tecnica interna do proprio agente, nunca identidade de chamador
 * externo).
 *
 * Nunca lanca por falha de autorizacao/dados — devolve um resultado
 * estruturado (`{ok:false, estado, motivo}`), mesmo formato ja usado por
 * `identificarLacunasEscalaAutorizado` — `isaResultModel.js` ja
 * classifica esse formato corretamente (DOMAIN_STATUS.DENIED via
 * `ESTADOS_DOMINIO_NEGADO`) sem nenhuma mudanca adicional.
 */
export async function analisarCoberturaAtendimentoAutorizado({ identidade, pb, ce, atendimentoId, turno }) {
  if (!atendimentoId || !turno) {
    return { ok: false, estado: 'CRITERIO_AUSENTE', motivo: 'atendimentoId e turno sao obrigatorios' };
  }
  const identidadeConfirmada = identidade && identidade.status === 'CONFIRMADO';
  if (!identidadeConfirmada) {
    return { ok: false, estado: 'IDENTIDADE_OBRIGATORIA', motivo: 'identidade confirmada obrigatoria para consultar analise de cobertura' };
  }
  let atendimento;
  try {
    atendimento = await pb.collection('atendimentos').getOne(atendimentoId, { $autoCancel: false });
  } catch (erro) {
    return { ok: false, estado: 'NAO_ENCONTRADO', motivo: 'atendimento inexistente ou inacessivel' };
  }
  let paciente = null;
  if (atendimento.paciente_id) {
    try {
      paciente = await pb.collection('pacientes').getOne(atendimento.paciente_id, { $autoCancel: false });
    } catch (erro) {
      paciente = null; // tratado como "paciente nao encontrado" pela autorizacao abaixo — nunca lanca aqui.
    }
  }
  const autorizacao = autorizarAcessoCoberturaPaciente(identidade, paciente);
  if (!autorizacao.permitido) {
    return { ok: false, estado: 'ACESSO_NEGADO', motivo: autorizacao.motivo };
  }
  return analisarCoberturaAtendimento({ pb, ce, atendimentoId, turno });
}

/**
 * Processa um item da fila por completo: carrega contexto, avalia os
 * turnos aplicaveis (via `precisaCobertura` real do escalaEngine), grava
 * uma decisao por turno com lacuna real em `agent_decisoes_cobertura` +
 * `timeline_events`, e retorna um resumo (usado pelo runner para metricas
 * e para decidir status final da fila).
 */
export async function processarItemFila({ pb, ce, precisaCobertura, filaItem, correlationId }) {
  const { atendimentoId } = filaItem.payload || {};
  if (!atendimentoId) {
    throw new Error('payload invalido: atendimentoId ausente');
  }

  const ctx = await carregarContexto(pb, { atendimentoId });
  const necessidade = await precisaCobertura(ctx.paciente, ctx.dataStr);

  const turnosAAvaliar = TURNOS.filter((t) => necessidade[t]);
  const decisoes = [];
  const duplicados = [];

  for (const turno of turnosAAvaliar) {
    // GATE 1 (idempotencia/duplicidade) - lado do consumidor: mesmo que o
    // hook produtor (`agent-watcher-cobertura.pb.js`) reenfileire o mesmo
    // atendimento (ex.: duas mutacoes proximas), ou que o mesmo item de
    // fila seja processado mais de uma vez (retry apos falha parcial), NAO
    // criamos uma segunda decisao para o mesmo atendimento+turno+data - a
    // busca abaixo e feita ANTES de qualquer chamada ao coverageEngine, e
    // usa uma collection cuja UNICA escrita permitida aqui e `create`
    // (GATE 3/4 nao sao violados - e apenas leitura extra). Complementa (nao
    // substitui) o indice UNIQUE de `event_id` em `agent_fila_analise`
    // (migration 219), que impede duplicidade na PRODUCAO do evento.
    const existente = await pb.collection('agent_decisoes_cobertura').getFirstListItem(
      `atendimento_id="${atendimentoId}" && turno="${turno}" && data_referencia="${ctx.dataStr}"`,
      { $autoCancel: false }
    ).catch((err) => { if (err && err.status === 404) return null; throw err; });
    if (existente) {
      duplicados.push(turno);
      decisoes.push(existente);
      continue;
    }

    const resultado = await avaliarTurno({ ce, ctx, turno });
    if (resultado.resultado === 'sem_lacuna') continue; // nada a registrar - turno ja coberto

    const decisao = {
      atendimento_id: atendimentoId,
      turno,
      data_referencia: ctx.dataStr,
      resultado: resultado.resultado,
      melhor_candidato_id: resultado.melhorCandidatoId || '',
      melhor_candidato_score: resultado.melhorCandidatoScore ?? null,
      melhor_candidato_nivel: resultado.melhorCandidatoNivel || '',
      candidatos_ranking: resultado.candidatosRanking || [],
      explicacao: resultado.explicacao || '',
      status: 'sugerido_shadow',
      actor_id: ACTOR_ID,
      correlation_id: correlationId,
    };

    const saved = await pb.collection('agent_decisoes_cobertura').create(decisao);
    // Schema real confirmado em apps/pocketbase/pb_migrations (collection
    // timeline_events): actor, entity_id, entity_type, event_type, payload.
    await pb.collection('timeline_events').create({
      event_type: 'agente_iops_decisao_shadow',
      entity_type: 'atendimentos',
      entity_id: atendimentoId,
      actor: ACTOR_ID,
      payload: { turno, resultado: resultado.resultado, correlation_id: correlationId, decisao_id: saved.id },
    });
    decisoes.push(saved);
  }

  return { turnosAvaliados: turnosAAvaliar, decisoes, duplicados };
}
