/**
 * competenciaService.js
 * EPIC-FIN-003 (Fase 1) — domínio da entidade Competência.
 *
 * Responsabilidade: orquestrar o ciclo de vida da Competência — persistência
 * (via financeiroService.competencias, evita duplicar acesso a PocketBase),
 * validação de transição (delegada ao competenciaEngine — única
 * implementação da máquina de estados), trilha de auditoria
 * (historico_estados) e publicação de eventos de domínio.
 *
 * Fora de escopo desta Fase: buscar atendimentos, gerar snapshot, calcular
 * faturamento/pagamento, consolidar meses (ver EPIC-FIN-003 Fase 2 —
 * "Apuração da Competência"). Este serviço NUNCA calcula valores.
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }
 * — mesmo padrão já usado em comercialEngine/financeiroAdapter.
 */

import {
  competencias as competenciasDAL,
  recebimentos as recebimentosDAL,
  pagamentos as pagamentosDAL,
  competenciaSnapshots as snapshotsDAL,
} from './financeiroService';
import {
  ESTADOS_COMPETENCIA,
  TIPOS_COMPETENCIA,
  ACOES_COMPETENCIA,
  validarTransicao as engineValidarTransicao,
  validarTipo,
} from '@/lib/competenciaEngine';
import { getPbErrorMessage, isUniqueConstraintViolation } from '@/lib/pbErrorMessage';

// ─── Helpers internos ─────────────────────────────────────────────────────────

const _erro = (codigo, mensagem) => ({ ok: false, erro: { codigo, mensagem } });
const _ok   = (dados) => ({ ok: true, dados });

/**
 * Monta uma entrada de auditoria para historico_estados. Nunca sobrescreve —
 * sempre anexa. `detalhes` (TASK-FIN-024) é um objeto opcional e livre de
 * contexto adicional de auditoria — hoje usado pelo fechamento oficial para
 * registrar qual Snapshot foi utilizado (`{snapshotId, snapshotVersao,
 * origem}`); omitido (chave ausente do objeto) para toda transição que não
 * o informe, preservando o formato exato já usado por criar/abrir/reabrir/
 * cancelar.
 */
function _entradaHistorico({ acao, estadoAnterior, estadoNovo, operadorId, motivo, detalhes }) {
  return {
    data:            new Date().toISOString(),
    usuario:         operadorId || null,
    acao,
    estado_anterior: estadoAnterior,
    estado_novo:     estadoNovo,
    motivo:          motivo || null,
    ...(detalhes ? { detalhes } : {}),
  };
}

/** Publica um evento de domínio sem bloquear a operação (fire-and-forget). */
async function _publicar(factoryFn, payload) {
  try {
    const { eventBus } = await import('@/lib/domainEvents');
    eventBus.publish(factoryFn(payload));
  } catch (e) {
    // Fail-open: falha ao publicar evento nunca invalida a transição já persistida
    console.warn('[competenciaService] Falha ao publicar evento:', e.message);
  }
}

/**
 * Executa uma transição de estado genérica: busca o registro atual, valida
 * via competenciaEngine, persiste (status + append em historico_estados) e
 * publica o evento correspondente. Núcleo compartilhado por
 * abrir/fechar/reabrir/cancelar — evita duplicar essa lógica quatro vezes.
 */
async function _transicionar(id, acao, { operadorId, motivo, detalhes } = {}, factoryFn) {
  if (!id) return _erro('CE_SVC001', 'competencia.id é obrigatório.');

  let atual;
  try {
    atual = await competenciasDAL.buscarPorId(id);
  } catch (e) {
    return _erro('CE_SVC002', `Competência não encontrada: ${id}.`);
  }

  const resultado = engineValidarTransicao(atual.status, acao, { motivo });
  if (!resultado.permitido) {
    return _erro(resultado.codigo, resultado.mensagem);
  }

  const historicoAtual = Array.isArray(atual.historico_estados) ? atual.historico_estados : [];
  const novaEntrada = _entradaHistorico({
    acao,
    estadoAnterior: atual.status,
    estadoNovo:     resultado.novoEstado,
    operadorId,
    motivo,
    detalhes,
  });

  // CONCURRENCY-HARDENING-IMPLEMENTATION-001 (CONC-003): lock otimista real
  // via índice único idx_ctl_competencia_versao_unique (migration 179,
  // coleção técnica `competencia_transicao_locks`) sobre
  // (competencia_id, versao_travada=`updated` da Competência no momento da
  // leitura). Duas transições concorrentes lidas a partir do MESMO `atual`
  // tentam reivindicar a MESMA versão — só uma consegue inserir a linha de
  // lock; a outra recebe uma violação de unicidade real (SQLite, atômica).
  //
  // Uma primeira versão desta correção usava apenas releitura+comparação em
  // memória (sem tabela nova) imediatamente antes de escrever. Teste real
  // (2 chamadas genuinamente concorrentes via Promise.allSettled) confirmou
  // que essa técnica NÃO fecha a janela de corrida: como nenhuma das duas
  // escreve antes da outra terminar de checar, as duas passam na
  // revalidação e as duas escrevem (lost update reproduzido mesmo com a
  // checagem) — o SDK do PocketBase não expõe update condicional por
  // filtro (`WHERE updated = ?`). Esta versão corrige isso com um mecanismo
  // atômico de verdade, reusando o mesmo padrão de índice único já validado
  // para Escala/Substituição (migration 177) e Reajuste (migration 178).
  try {
    const pb = (await import('@/lib/pocketbaseClient')).default;
    await pb.collection('competencia_transicao_locks').create({
      competencia_id: id,
      versao_travada: atual.updated,
      acao,
    }, { $autoCancel: false });
  } catch (eLock) {
    if (isUniqueConstraintViolation(eLock)) {
      return _erro(
        'CE_SVC004',
        'Conflito de concorrência: a Competência foi alterada por outra operação entre a leitura e a gravação. Releia o estado atual e tente novamente.'
      );
    }
    return _erro('CE_SVC005', `Falha ao registrar lock de transição: ${eLock.message}`);
  }

  let atualizado;
  try {
    atualizado = await competenciasDAL.atualizar(id, {
      status:           resultado.novoEstado,
      historico_estados: [...historicoAtual, novaEntrada],
    });
  } catch (e) {
    return _erro('CE_SVC003', getPbErrorMessage(e, 'Falha ao persistir transição.'));
  }

  await _publicar(factoryFn, {
    competenciaId:  id,
    estadoAnterior: atual.status,
    estadoNovo:     resultado.novoEstado,
    motivo:         motivo || null,
    operadorId:     operadorId || null,
    ...(detalhes ? { detalhes } : {}),
  });

  return _ok(atualizado);
}

// ─── API pública ──────────────────────────────────────────────────────────────

/**
 * Cria uma nova Competência (estado inicial: ABERTA).
 * Identidade própria = id gerado pelo PocketBase — MM/YYYY nunca é chave;
 * `label` é apenas informação auxiliar de exibição, opcional.
 *
 * @param {{ tipo:string, dataInicio:string, dataFim:string, label?:string,
 *           centroCustoId?:string, origem?:string, operadorId?:string,
 *           observacoes?:string }} dados
 */
export async function criar(dados = {}) {
  const { tipo, dataInicio, dataFim, label, centroCustoId, origem, operadorId, observacoes } = dados;

  if (!dataInicio || !dataFim) {
    return _erro('CE_SVC004', 'data_inicio e data_fim são obrigatórios.');
  }

  const tipoCheck = validarTipo(tipo);
  if (!tipoCheck.permitido) {
    return _erro(tipoCheck.codigo, tipoCheck.mensagem);
  }

  const entradaInicial = _entradaHistorico({
    acao:           ACOES_COMPETENCIA.CRIAR,
    estadoAnterior: null,
    estadoNovo:     ESTADOS_COMPETENCIA.ABERTA,
    operadorId,
    motivo: null,
  });

  const payload = {
    tipo,
    data_inicio: dataInicio,
    data_fim:    dataFim,
    status:      ESTADOS_COMPETENCIA.ABERTA,
    label:       label || null,
    centro_custo_id: centroCustoId || null,
    origem:      origem || null,
    criado_por:  operadorId || null,
    observacoes: observacoes || null,
    historico_estados: [entradaInicial],
  };

  let criada;
  try {
    criada = await competenciasDAL.criar(payload);
  } catch (e) {
    return _erro('CE_SVC005', getPbErrorMessage(e, 'Falha ao criar competência.'));
  }

  const { competenciaCriada } = await import('@/lib/domainEvents');
  await _publicar(competenciaCriada, {
    competenciaId: criada.id,
    tipo,
    dataInicio,
    dataFim,
    operadorId: operadorId || null,
  });

  return _ok(criada);
}

/** Move a Competência para EM_APURACAO (ABERTA→EM_APURACAO ou REABERTA→EM_APURACAO). */
export async function abrir(id, contexto = {}) {
  const { competenciaAberta } = await import('@/lib/domainEvents');
  return _transicionar(id, ACOES_COMPETENCIA.ABRIR, contexto, competenciaAberta);
}

/** Fecha a Competência (EM_APURACAO→FECHADA ou REABERTA→FECHADA). */
export async function fechar(id, contexto = {}) {
  const { competenciaFechada } = await import('@/lib/domainEvents');
  return _transicionar(id, ACOES_COMPETENCIA.FECHAR, contexto, competenciaFechada);
}

/** Reabre excepcionalmente uma Competência FECHADA. Exige `motivo`. */
export async function reabrir(id, contexto = {}) {
  const { competenciaReaberta } = await import('@/lib/domainEvents');
  return _transicionar(id, ACOES_COMPETENCIA.REABRIR, contexto, competenciaReaberta);
}

/** Cancela a Competência (a partir de ABERTA/EM_APURACAO/REABERTA). Exige `motivo`. */
export async function cancelar(id, contexto = {}) {
  const { competenciaCancelada } = await import('@/lib/domainEvents');
  return _transicionar(id, ACOES_COMPETENCIA.CANCELAR, contexto, competenciaCancelada);
}

/**
 * Verifica se a Competência tem algum vínculo financeiro — usado tanto pela
 * UI (decidir se mostra o botão "Excluir") quanto por `excluir()` abaixo
 * (revalidação server-side, defesa em profundidade — mesmo padrão já usado
 * em `competenciaOperacaoService.acoesDisponiveis`, que também revalida via
 * `competenciaEngine` mesmo depois da UI já ter filtrado).
 *
 * Vínculo = qualquer registro que aponte `competencia_id` para esta
 * Competência: Recebimentos ("faturamentos"), Pagamentos, ou Snapshot já
 * gerado ("documentos" — um Snapshot é um artefato oficial imutável, ver
 * nota em financeiroService.competenciaSnapshots). Não existe hoje, nesta
 * base, uma coleção própria de "lotes" vinculada a Competência — se uma for
 * criada no futuro, deve ser adicionada aqui também.
 *
 * @param {string} id
 * @returns {Promise<{ok:true, dados:{possuiVinculos:boolean, recebimentos:number, pagamentos:number, snapshots:number}} | {ok:false, erro}>}
 */
export async function verificarVinculos(id) {
  if (!id) return _erro('CE_SVC001', 'competencia.id é obrigatório.');
  try {
    const [recebimentosCount, pagamentosCount, snapshotsCount] = await Promise.all([
      recebimentosDAL.contarPorCompetencia(id),
      pagamentosDAL.contarPorCompetencia(id),
      snapshotsDAL.contarPorCompetencia(id),
    ]);
    return _ok({
      possuiVinculos: recebimentosCount > 0 || pagamentosCount > 0 || snapshotsCount > 0,
      recebimentos:   recebimentosCount,
      pagamentos:     pagamentosCount,
      snapshots:      snapshotsCount,
    });
  } catch (e) {
    return _erro('CE_SVC008', getPbErrorMessage(e, 'Falha ao verificar vínculos da competência.'));
  }
}

/**
 * Exclui fisicamente a Competência — só permitido quando `verificarVinculos`
 * não encontra nenhum recebimento, pagamento ou Snapshot vinculado. Ao
 * contrário de `cancelar` (que é uma transição de estado, preserva o
 * registro e exige motivo), esta é uma remoção definitiva do registro,
 * pensada para o caso de uma Competência criada por engano e sem nenhum
 * dado gerado ainda — por isso não passa pelo competenciaEngine (não é uma
 * transição) e não exige motivo.
 *
 * @param {string} id
 * @param {{ operadorId?: string }} [contexto]
 */
export async function excluir(id, contexto = {}) {
  const { operadorId } = contexto;
  if (!id) return _erro('CE_SVC001', 'competencia.id é obrigatório.');

  let atual;
  try {
    atual = await competenciasDAL.buscarPorId(id);
  } catch (e) {
    return _erro('CE_SVC002', `Competência não encontrada: ${id}.`);
  }

  const vinculos = await verificarVinculos(id);
  if (!vinculos.ok) return vinculos;
  if (vinculos.dados.possuiVinculos) {
    return _erro(
      'CE_SVC006',
      'Esta Competência já possui recebimentos, pagamentos e/ou Snapshot vinculados e não pode ser excluída — use "Cancelar" para preservar a rastreabilidade financeira.'
    );
  }

  try {
    await competenciasDAL.deletar(id);
  } catch (e) {
    return _erro('CE_SVC007', getPbErrorMessage(e, 'Falha ao excluir competência.'));
  }

  const { competenciaExcluida } = await import('@/lib/domainEvents');
  await _publicar(competenciaExcluida, {
    competenciaId:  id,
    estadoAnterior: atual.status,
    tipo:           atual.tipo,
    operadorId:     operadorId || null,
  });

  return _ok({ id });
}

/** Busca uma Competência por id. */
export async function buscar(id) {
  if (!id) return _erro('CE_SVC001', 'competencia.id é obrigatório.');
  try {
    const dados = await competenciasDAL.buscarPorId(id);
    return _ok(dados);
  } catch (e) {
    return _erro('CE_SVC002', `Competência não encontrada: ${id}.`);
  }
}

/**
 * Valida (sem persistir) se uma transição seria permitida. Delegado ao
 * competenciaEngine — única implementação da máquina de estados; esta
 * função é apenas uma conveniência para quem já está no domínio de serviço.
 */
export function validarTransicaoCompetencia(estadoAtual, acao, contexto = {}) {
  return engineValidarTransicao(estadoAtual, acao, contexto);
}

export { ESTADOS_COMPETENCIA, TIPOS_COMPETENCIA, ACOES_COMPETENCIA };
