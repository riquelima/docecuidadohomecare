/**
 * competenciaSnapshotService.js
 * TASK-FIN-023 — camada de IO do Snapshot da Competência.
 *
 * Responsabilidade: validar que a Competência existe e está em um estado
 * compatível, obter o PRÓXIMO número de versão (nunca reaproveita nem
 * sobrescreve uma versão existente), chamar EXCLUSIVAMENTE
 * `competenciaApuracaoService.apurarCompetenciaPorId()` para obter os dados a
 * congelar (nunca recalcula faturamento/pagamento, nunca busca atendimentos/
 * contratos/configurações por conta própria), delegar a montagem do
 * Snapshot ao engine puro `competenciaSnapshot`, e persistir via `.create()`
 * — nunca `.update()` (imutabilidade reforçada também no banco, ver migration
 * `1782500005_029_created_competencia_snapshots.js`: `updateRule: null`).
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }
 * — mesmo padrão de competenciaService/comercialEngine/financeiroAdapter.
 */

import {
  competenciaSnapshots as snapshotsDAL,
  competencias as competenciasDAL,
  recebimentos as recebimentosDAL,
  pagamentos as pagamentosDAL,
} from './financeiroService';
import { buscar as buscarCompetencia, ESTADOS_COMPETENCIA } from './competenciaService';
import { apurarCompetenciaPorId } from './competenciaApuracaoService';
import {
  gerarSnapshot as engineGerarSnapshot,
  validarSnapshot as engineValidarSnapshot,
  validarIntegridade as engineValidarIntegridade,
} from '@/lib/competenciaSnapshot';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';

const _erro = (codigo, mensagem) => ({ ok: false, erro: { codigo, mensagem } });
const _ok   = (dados) => ({ ok: true, dados });

// Estados em que congelar um Snapshot faz sentido: a Competência está em
// conferência (EM_APURACAO) ou foi reaberta para uma nova rodada de
// conferência (REABERTA) — nunca ABERTA (valor ainda fluido em tempo real,
// regra 3 de EPIC-FIN-001) nem CANCELADA (sem significado financeiro). FECHADA
// não é gatilho aqui: gerar o Snapshot é o que PRECEDE o fechamento
// (responsabilidade de uma tarefa futura, fora deste escopo) — reabrir uma
// Competência fechada (→ REABERTA) é o caminho correto para gerar uma nova
// versão de Snapshot depois.
const ESTADOS_COMPATIVEIS = [ESTADOS_COMPETENCIA.EM_APURACAO, ESTADOS_COMPETENCIA.REABERTA];

/**
 * Gera e persiste um novo Snapshot (nova versão) para uma Competência.
 * Único ponto de entrada de escrita deste domínio — nunca atualiza um
 * Snapshot existente.
 *
 * @param {string} competenciaId
 * @param {{ usuarioId?:string, origem?:string }} [opcoes]
 */
export async function gerarSnapshotCompetencia(competenciaId, opcoes = {}) {
  if (!competenciaId) return _erro('CS_SVC001', 'competenciaId é obrigatório.');

  const competenciaResult = await buscarCompetencia(competenciaId);
  if (!competenciaResult.ok) {
    return _erro('CS_SVC002', `Competência não encontrada: ${competenciaId}.`);
  }
  const competencia = competenciaResult.dados;

  if (!ESTADOS_COMPATIVEIS.includes(competencia.status)) {
    return _erro(
      'CS_SVC003',
      `Competência em estado "${competencia.status}" não é compatível com geração de Snapshot — apenas "${ESTADOS_COMPETENCIA.EM_APURACAO}" ou "${ESTADOS_COMPETENCIA.REABERTA}".`
    );
  }

  let ultimaVersao;
  try {
    ultimaVersao = await snapshotsDAL.buscarUltimaVersao(competenciaId);
  } catch (e) {
    return _erro('CS_SVC004', getPbErrorMessage(e, 'Falha ao consultar versão anterior de Snapshot.'));
  }
  const proximaVersao = (ultimaVersao?.versao || 0) + 1;

  // Único ponto de cálculo consumido neste serviço — TASK-FIN-022, jamais
  // refeito/recalculado aqui.
  let apuracaoResultado;
  try {
    apuracaoResultado = await apurarCompetenciaPorId(competenciaId);
  } catch (e) {
    return _erro('CS_SVC005', getPbErrorMessage(e, 'Falha ao obter apuração da Competência.'));
  }

  const geracao = engineGerarSnapshot(apuracaoResultado, {
    versao: proximaVersao,
    geradoPor: opcoes.usuarioId || null,
    origem: opcoes.origem || 'competenciaSnapshotService',
  });
  if (!geracao.ok) {
    return _erro(geracao.erro.codigo, geracao.erro.mensagem);
  }

  const snapshotMontado = geracao.dados;

  let registroCriado;
  try {
    // .create() apenas — nunca .update() nesta collection (imutabilidade).
    registroCriado = await snapshotsDAL.criar({
      competencia_id: snapshotMontado.competencia_id,
      tipo: snapshotMontado.tipo,
      versao: snapshotMontado.versao,
      periodo_inicio: snapshotMontado.periodo_inicio,
      periodo_fim: snapshotMontado.periodo_fim,
      status_competencia_no_momento: snapshotMontado.status_competencia_no_momento,
      gerado_por: snapshotMontado.gerado_por,
      origem: snapshotMontado.origem,
      dados: snapshotMontado.dados,
      hash: snapshotMontado.hash,
    });
  } catch (e) {
    // Índice único (competencia_id, versao) protege contra corrida de duas
    // gerações simultâneas tentando criar a mesma versão — o banco rejeita a
    // segunda, e ela retorna aqui como erro em vez de sobrescrever.
    return _erro('CS_SVC006', getPbErrorMessage(e, 'Falha ao persistir Snapshot.'));
  }

  return _ok(registroCriado);
}

/** Busca um Snapshot específico por id. */
export async function buscarSnapshot(id) {
  if (!id) return _erro('CS_SVC001', 'id é obrigatório.');
  try {
    const dados = await snapshotsDAL.buscarPorId(id);
    return _ok(dados);
  } catch (e) {
    return _erro('CS_SVC007', `Snapshot não encontrado: ${id}.`);
  }
}

/** Busca a versão mais recente de Snapshot de uma Competência (ou null se nenhuma existir ainda). */
export async function buscarUltimaVersao(competenciaId) {
  if (!competenciaId) return _erro('CS_SVC001', 'competenciaId é obrigatório.');
  try {
    const dados = await snapshotsDAL.buscarUltimaVersao(competenciaId);
    return _ok(dados || null);
  } catch (e) {
    return _erro('CS_SVC008', getPbErrorMessage(e, 'Falha ao buscar última versão.'));
  }
}

/**
 * Valida um Snapshot já persistido: consistência estrutural
 * (`competenciaSnapshot.validarSnapshot` — soma dos valores individuais
 * congelados confere com os totais congelados) + integridade do conteúdo
 * gravado (`competenciaSnapshot.validarIntegridade` — recalcula o hash e
 * compara com o persistido). Nunca recalcula faturamento/pagamento a partir
 * de atendimentos/contratos/configurações — apenas audita o que já está
 * congelado.
 */
export async function validarSnapshot(id) {
  const busca = await buscarSnapshot(id);
  if (!busca.ok) return busca;

  const snapshot = busca.dados;
  const estrutural  = engineValidarSnapshot(snapshot);
  const integridade = engineValidarIntegridade(snapshot);

  return _ok({ estrutural, integridade });
}

/**
 * CORREÇÃO 21 (RF-003) — verifica se um atendimento já foi incluído no
 * Snapshot de uma Competência que está FECHADA agora — usado como guarda de
 * integridade em `useAtendimentos.saveAtendimento` antes de permitir a
 * alteração de um campo com impacto financeiro.
 *
 * Deliberadamente NÃO reimplementa a regra de pertencimento
 * (`competenciaResolver`/`competenciaResolverService.validarPertencimento`,
 * TASK-FIN-021 — que depende de centro_custo_id + tipo + período + convenção
 * de `origem`, não de um simples range de data). Em vez disso, faz apenas
 * duas perguntas com resposta já decidida e persistida em outro lugar:
 *
 *   1. Existe alguma Competência com status="fechada" (AO VIVO — nunca o
 *      `status_competencia_no_momento` gravado dentro do próprio Snapshot,
 *      que reflete o status ANTES do fechamento) cujo período cobre a data
 *      do atendimento? (mesmo filtro de candidatas por sobreposição de
 *      período já usado em `competenciaResolverService._buscarContexto`.)
 *   2. Para cada candidata, o `dados.atendimentos[]` da última versão do seu
 *      Snapshot (TASK-FIN-023 — congelado, imutável, `updateRule:null`) já
 *      inclui este `atendimentoId`?
 *
 * Se as duas respostas forem sim, o atendimento já foi consumido por um
 * fechamento financeiro real — a resposta vem inteiramente de dados já
 * congelados, nunca de uma nova decisão de pertencimento.
 *
 * Postura em erro: FAIL-CLOSED (mesmo racional de
 * `pb_hooks/bloqueio-conflito-escala.pb.js`/`seguranca-role-guard.pb.js` —
 * se não é possível determinar com segurança que a edição é segura, nega).
 *
 * @param {string} atendimentoId
 * @param {string|Date} dataAtendimento
 * @returns {Promise<{bloqueado:boolean, competenciaId?:string, erro?:string}>}
 */
export async function verificarBloqueioPorFechamento(atendimentoId, dataAtendimento) {
  if (!atendimentoId || !dataAtendimento) return { bloqueado: false };

  const dataStr = String(dataAtendimento).slice(0, 10);
  if (!dataStr) return { bloqueado: false };

  let candidatas;
  try {
    candidatas = await competenciasDAL.listar({
      filter: `status = "${ESTADOS_COMPETENCIA.FECHADA}" && data_inicio <= "${dataStr} 23:59:59" && data_fim >= "${dataStr} 00:00:00"`,
    });
  } catch (e) {
    return { bloqueado: true, erro: getPbErrorMessage(e, 'Falha ao verificar Competências fechadas para este atendimento.') };
  }

  for (const competencia of (candidatas || [])) {
    let snapshot;
    try {
      snapshot = await snapshotsDAL.buscarUltimaVersao(competencia.id);
    } catch (e) {
      return { bloqueado: true, competenciaId: competencia.id, erro: getPbErrorMessage(e, 'Falha ao ler Snapshot da Competência fechada.') };
    }
    const atendimentosCongelados = snapshot?.dados?.atendimentos || [];
    const incluido = atendimentosCongelados.some((a) => a && a.atendimentoId === atendimentoId);
    if (incluido) {
      return { bloqueado: true, competenciaId: competencia.id };
    }
  }

  return { bloqueado: false };
}

/**
 * GAP-COMP-001 (CICLO 15) — versão EM LOTE da pergunta acima, para uma
 * Competência inteira: quais dos seus atendimentos já foram consumidos pelo
 * fechamento de OUTRA Competência?
 *
 * Faz exatamente as duas mesmas perguntas de `verificarBloqueioPorFechamento`
 * — nenhuma regra nova de pertencimento, nenhuma decisão sobre datas — só as
 * agrupa numa passagem em vez de N chamadas. A resposta continua vindo
 * inteiramente de dados já congelados: o `dados.atendimentos[]` da última
 * versão do Snapshot de cada Competência FECHADA.
 *
 * DUAS DIFERENÇAS DELIBERADAS em relação à função individual:
 *
 *   1. **Filtra por `tipo`.** A função individual é tipo-agnóstica de
 *      propósito: editar um atendimento afeta tanto o faturamento quanto o
 *      pagamento, então qualquer fechamento que o consumiu deve travar a
 *      edição. Aqui a pergunta é outra — "isto viraria receita duas vezes?" —
 *      e uma Competência de PAGAMENTO fechada com o mesmo atendimento não
 *      duplica faturamento nenhum. Sem este filtro, todo fechamento de
 *      pagamento passaria a bloquear o faturamento do mesmo mês.
 *
 *   2. **Não pergunta pelo escopo de contrato.** `competenciaResolver` decide
 *      "irmandade" pela convenção `origem = "ativacao_contrato:<id>"`
 *      (GL-003 COMP-FECHA-001), e é por isso que uma Competência criada à mão
 *      (`origem: "manual"`) é invisível àquela proteção nos dois sentidos.
 *      Esta função não precisa inferir contrato: ela compara `atendimentoId`
 *      contra `atendimentoId`. Se o MESMO atendimento está congelado nos dois
 *      snapshots, a duplicidade é um fato, não uma hipótese sobre convenções.
 *
 * Postura em erro: FAIL-CLOSED, igual à individual — quem não consegue provar
 * que é seguro devolve o risco, nunca o silêncio.
 *
 * @param {string} competenciaId — a Competência sendo conferida (excluída da busca)
 * @param {{tipo:string, dataInicio:string, dataFim:string}} periodo
 * @returns {Promise<{ok:boolean, porAtendimento:Map<string,{competenciaId:string,label:string}>, erro?:string}>}
 */
export async function listarAtendimentosJaFaturados(competenciaId, { tipo, dataInicio, dataFim } = {}) {
  const porAtendimento = new Map();
  if (!competenciaId || !tipo || !dataInicio || !dataFim) return { ok: true, porAtendimento };

  const ini = String(dataInicio).slice(0, 10);
  const fim = String(dataFim).slice(0, 10);

  let candidatas;
  try {
    // Mesmo filtro de sobreposição de período já usado por
    // `verificarBloqueioPorFechamento` e `competenciaResolverService`.
    candidatas = await competenciasDAL.listar({
      filter: `status = "${ESTADOS_COMPETENCIA.FECHADA}" && tipo = "${tipo}"`
        + ` && data_inicio <= "${fim} 23:59:59" && data_fim >= "${ini} 00:00:00"`,
    });
  } catch (e) {
    return { ok: false, porAtendimento, erro: getPbErrorMessage(e, 'Falha ao consultar Competências fechadas do mesmo tipo.') };
  }

  for (const c of (candidatas || [])) {
    if (c.id === competenciaId) continue;
    let snapshot;
    try {
      snapshot = await snapshotsDAL.buscarUltimaVersao(c.id);
    } catch (e) {
      return { ok: false, porAtendimento, erro: getPbErrorMessage(e, `Falha ao ler Snapshot da Competência fechada ${c.id}.`) };
    }
    for (const a of (snapshot?.dados?.atendimentos || [])) {
      if (a?.atendimentoId && !porAtendimento.has(a.atendimentoId)) {
        porAtendimento.set(a.atendimentoId, { competenciaId: c.id, label: c.label || c.id, snapshotId: snapshot.id });
      }
    }
  }

  return { ok: true, porAtendimento };
}

/**
 * GAP-COMP-003 (CICLO 16) — quais atendimentos JÁ FORAM EFETIVAMENTE
 * FATURADOS, com dinheiro lançado.
 *
 * ─── Por que não reutilizar `listarAtendimentosJaFaturados` ────────────────
 *
 * As duas funções parecem responder a mesma coisa e NÃO respondem. A do
 * CICLO 15 pergunta "isto VIRARIA faturamento duplicado?" e se baseia em
 * Competências FECHADAS — postura conservadora, correta para uma Conferência
 * que avisa ANTES do fechamento.
 *
 * Aqui a pergunta é outra: "isto JÁ VIROU faturamento?". E fechada não é
 * prova de faturada: uma Competência pode ser fechada e nunca gerar
 * lançamento. Bloquear a geração por "existe outra fechada" produziria falso
 * positivo — recusaria emitir dinheiro por causa de uma Competência que nunca
 * emitiu nada.
 *
 * A prova de que um atendimento virou receita é o LANÇAMENTO VIGENTE:
 *   • `recebimentos_clientes` (faturamento) / `pagamentos_cuidadoras` (pagamento);
 *   • com `vigente = true` — o campo que a supersessão de versão (GL-003 Onda 8)
 *     usa para marcar qual título conta agora; um lançamento superseded não
 *     representa mais nada;
 *   • cujo `snapshot_id` aponta para o Snapshot congelado que lista, em
 *     `dados.atendimentos[]`, exatamente quais atendimentos ele cobrou.
 *
 * Duas perguntas encadeadas, ambas sobre registros já persistidos — nenhuma
 * decisão nova de pertencimento, nenhuma inferência sobre datas ou contrato.
 *
 * O `tipo` separa os dois lados: um Pagamento vigente que cobre o mesmo
 * atendimento não duplica receita nenhuma, e vice-versa.
 *
 * Postura em erro: FAIL-CLOSED — mesma do RF-003. Quem não consegue provar
 * que é seguro devolve o risco.
 *
 * @param {string} competenciaId — a Competência que quer gerar (excluída da busca)
 * @param {{tipo:string}} opcoes
 * @returns {Promise<{ok:boolean, porAtendimento:Map<string,{competenciaId:string,lancamentoId:string,snapshotId:string}>, erro?:string}>}
 */
export async function listarAtendimentosComLancamentoVigente(competenciaId, { tipo } = {}) {
  const porAtendimento = new Map();
  if (!competenciaId || !tipo) return { ok: true, porAtendimento };

  const ehFaturamento = tipo === 'faturamento';
  const dal = ehFaturamento ? recebimentosDAL : pagamentosDAL;

  let lancamentos;
  try {
    lancamentos = await dal.listar(2000, { filter: 'vigente = true' });
  } catch (e) {
    return { ok: false, porAtendimento, erro: getPbErrorMessage(e, 'Falha ao consultar lançamentos financeiros vigentes.') };
  }

  // Um Snapshot pode fundamentar vários lançamentos (um por paciente/
  // profissional) — lido uma única vez.
  const snapshotsLidos = new Map();

  for (const l of (lancamentos || [])) {
    if (!l?.snapshot_id || l.competencia_id === competenciaId) continue;

    if (!snapshotsLidos.has(l.snapshot_id)) {
      try {
        snapshotsLidos.set(l.snapshot_id, await snapshotsDAL.buscarPorId(l.snapshot_id));
      } catch (e) {
        return { ok: false, porAtendimento, erro: getPbErrorMessage(e, `Falha ao ler o Snapshot ${l.snapshot_id} que fundamenta um lançamento vigente.`) };
      }
    }

    const snap = snapshotsLidos.get(l.snapshot_id);
    for (const a of (snap?.dados?.atendimentos || [])) {
      if (a?.atendimentoId && !porAtendimento.has(a.atendimentoId)) {
        porAtendimento.set(a.atendimentoId, {
          competenciaId: l.competencia_id,
          lancamentoId: l.id,
          snapshotId: l.snapshot_id,
        });
      }
    }
  }

  return { ok: true, porAtendimento };
}
