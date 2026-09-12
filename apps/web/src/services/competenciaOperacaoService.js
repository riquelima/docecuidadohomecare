/**
 * competenciaOperacaoService.js
 * EPIC-COMP-001 — orquestrador único da Operação da Competência.
 *
 * Responsabilidade EXCLUSIVA: ser o ÚNICO ponto de entrada que a interface
 * (CompetenciasPage) conhece. A UI NUNCA importa diretamente
 * competenciaService / competenciaResolverService / competenciaApuracaoService /
 * competenciaSnapshotService / competenciaFechamentoService /
 * competenciaGeracaoFinanceiraService / competenciaConferenciaService — este
 * arquivo importa todos eles e apenas ORQUESTRA, sem jamais reimplementar
 * nenhuma regra de negócio, nenhum cálculo financeiro e nenhuma decisão de
 * máquina de estados (isso continua 100% em `@/lib/competenciaEngine`).
 *
 * Nada neste arquivo recalcula faturamento/pagamento/apuração/snapshot —
 * toda operação delega ao serviço oficial já existente e apenas adiciona:
 *   1. Auditoria (usuário, data, competência, snapshot, versão, resultado,
 *      tempo de execução) — ver `_executarComAuditoria` /
 *      `_registrarEventoNoHistorico`.
 *   2. Agregação de leitura para a tela de listagem (junta Competência +
 *      último Snapshot + existência de lançamentos financeiros — usando
 *      `calcularResumo` já existente em `@/lib/competenciaConferencia`,
 *      nunca uma nova fórmula).
 *   3. Um mapa de "quais ações aparecem em cada estado", filtrado por
 *      `competenciaEngine.acoesDisponiveis()` para as ações que são
 *      transições reais — nunca exibe um botão de transição que a máquina
 *      de estados oficial rejeitaria.
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }
 * — mesmo padrão de todos os serviços de Competência já existentes.
 */

import {
  competencias as competenciasDAL,
  competenciaSnapshots as snapshotsDAL,
  recebimentos as recebimentosDAL,
  pagamentos as pagamentosDAL,
  centrosCusto as centrosCustoDAL,
} from './financeiroService';

import * as competenciaService from './competenciaService';
import {
  gerarSnapshotCompetencia,
  buscarUltimaVersao as buscarUltimoSnapshotDaCompetencia,
  buscarSnapshot as buscarSnapshotPorId,
  validarSnapshot as validarSnapshotPorId,
} from './competenciaSnapshotService';
import { fecharCompetenciaOficial } from './competenciaFechamentoService';
import { gerarLancamentosFinanceiros } from './competenciaGeracaoFinanceiraService';
import { buscarConferencia as buscarConferenciaOficial } from './competenciaConferenciaService';

import {
  acoesDisponiveis as engineAcoesDisponiveis,
  ESTADOS_COMPETENCIA,
  TIPOS_COMPETENCIA,
  ACOES_COMPETENCIA,
} from '@/lib/competenciaEngine';
import { calcularResumo } from '@/lib/competenciaConferencia';

const _erro = (codigo, mensagem) => ({ ok: false, erro: { codigo, mensagem } });
const _ok = (dados) => ({ ok: true, dados });

// ─── Auditoria ────────────────────────────────────────────────────────────────

/**
 * Envolve qualquer chamada de ação com medição de tempo e um registro
 * estruturado de auditoria (usuário, ação, competência, data, resultado,
 * duração). Nunca bloqueia nem altera o resultado da operação em si —
 * apenas anexa `_auditoria` à resposta.
 */
async function _executarComAuditoria({ competenciaId, acao, usuarioId }, fn) {
  const inicio = Date.now();
  let resultado;
  try {
    resultado = await fn();
  } catch (e) {
    resultado = _erro('CO_SVC_EXC', `Falha inesperada ao executar "${acao}": ${e.message}`);
  }
  const duracaoMs = Date.now() - inicio;
  const auditoria = {
    usuarioId: usuarioId || null,
    acao,
    competenciaId,
    data: new Date().toISOString(),
    resultado: resultado.ok ? 'sucesso' : 'falha',
    duracaoMs,
  };
  // Log estruturado — traço leve, não persistido, para toda ação (inclusive
  // leituras). Para ações de escrita, a auditoria DURÁVEL vem do
  // historico_estados (transições) ou de `_registrarEventoNoHistorico`
  // (ações operacionais sem transição, ver abaixo).
  if (resultado.ok) {
    console.info('[competenciaOperacaoService] auditoria:', auditoria);
  } else {
    console.warn('[competenciaOperacaoService] auditoria (falha):', auditoria, resultado.erro);
  }
  return { ...resultado, _auditoria: auditoria };
}

/**
 * Anexa um evento operacional (que NÃO é uma transição de estado — ex.:
 * gerar Snapshot, gerar Financeiro) ao MESMO `historico_estados` que
 * `competenciaService` já usa para transições. Nenhum esquema novo: reusa
 * exatamente o array que já existe na Competência, apenas com
 * `estado_anterior === estado_novo` (sinaliza que não houve transição) e
 * `detalhes` carregando o que a auditoria pede (snapshot, versão, resultado,
 * duração). Fail-open: uma falha aqui nunca desfaz a operação principal, que
 * já foi concluída com sucesso.
 */
async function _registrarEventoNoHistorico(competenciaId, { acao, usuarioId, detalhes }) {
  try {
    const atual = await competenciasDAL.buscarPorId(competenciaId);
    const historico = Array.isArray(atual.historico_estados) ? atual.historico_estados : [];
    const entrada = {
      data: new Date().toISOString(),
      usuario: usuarioId || null,
      acao,
      estado_anterior: atual.status,
      estado_novo: atual.status,
      motivo: null,
      detalhes,
    };
    await competenciasDAL.atualizar(competenciaId, { historico_estados: [...historico, entrada] });
  } catch (e) {
    console.warn('[competenciaOperacaoService] Falha ao registrar evento operacional no histórico:', e.message);
  }
}

// ─── Listagem (leitura + agregação, zero cálculo novo) ───────────────────────

/**
 * Lista Competências para a tela, já enriquecidas com o último Snapshot
 * (via `calcularResumo` — engine puro já existente em EPIC-FIN-004) e a
 * informação de se o Financeiro já foi gerado. Todas as buscas auxiliares
 * são feitas em lote (1 consulta por coleção, nunca N+1).
 *
 * @param {{ status?, tipo?, centroCustoId?, origem?, dataInicio?, dataFim? }} [filtros]
 */
export async function listar(filtros = {}) {
  try {
    const { status, tipo, centroCustoId, origem, dataInicio, dataFim } = filtros;
    const clausulas = [];
    if (status)        clausulas.push(`status = "${status}"`);
    if (tipo)          clausulas.push(`tipo = "${tipo}"`);
    if (centroCustoId) clausulas.push(`centro_custo_id = "${centroCustoId}"`);
    if (origem)        clausulas.push(`origem = "${origem}"`);
    if (dataInicio)    clausulas.push(`data_inicio >= "${dataInicio}"`);
    if (dataFim)       clausulas.push(`data_fim <= "${dataFim}"`);
    const filter = clausulas.join(' && ');

    const competenciasList = await competenciasDAL.listar(filter ? { filter } : {});
    if (!competenciasList.length) return _ok([]);

    const ids = competenciasList.map(c => c.id);
    const filtroIds = ids.map(id => `competencia_id = "${id}"`).join(' || ');

    const [snapshotsTodos, recebimentosTodos, pagamentosTodos] = await Promise.all([
      snapshotsDAL.listar({ filter: filtroIds }),
      recebimentosDAL.listar(2000, { filter: filtroIds }),
      pagamentosDAL.listar(2000, { filter: filtroIds }),
    ]);

    const ultimoSnapshotPorCompetencia = new Map();
    for (const s of snapshotsTodos) {
      const atual = ultimoSnapshotPorCompetencia.get(s.competencia_id);
      if (!atual || s.versao > atual.versao) ultimoSnapshotPorCompetencia.set(s.competencia_id, s);
    }
    const temRecebimento = new Set(recebimentosTodos.map(r => r.competencia_id));
    const temPagamento   = new Set(pagamentosTodos.map(p => p.competencia_id));

    const linhas = competenciasList.map(c => {
      const snapshot = ultimoSnapshotPorCompetencia.get(c.id) || null;
      // Reaproveita integralmente o engine puro de EPIC-FIN-004 — nenhuma
      // fórmula de receita/custo/margem é reimplementada aqui.
      const resumo = calcularResumo(snapshot);
      const historico = Array.isArray(c.historico_estados) ? c.historico_estados : [];
      const ultimaEntrada = historico[historico.length - 1];

      return {
        id: c.id,
        tipo: c.tipo,
        label: c.label,
        dataInicio: c.data_inicio,
        dataFim: c.data_fim,
        status: c.status,
        centroCustoId: c.centro_custo_id,
        origem: c.origem,
        criadoPor: c.criado_por,
        resumo,
        snapshot: snapshot ? {
          id: snapshot.id,
          versao: snapshot.versao,
          hash: snapshot.hash,
          created: snapshot.created,
          geradoPor: snapshot.gerado_por,
          origem: snapshot.origem,
        } : null,
        financeiroJaGerado: temRecebimento.has(c.id) || temPagamento.has(c.id),
        // 2026-07-20 (regra de exclusão física): reaproveita EXATAMENTE os
        // mesmos Sets/Map já montados acima para `financeiroJaGerado` — zero
        // consultas extras. Snapshot também conta como vínculo aqui (mesmo
        // critério de `competenciaService.verificarVinculos`, que é quem
        // revalida de verdade no momento da exclusão em si).
        possuiVinculos: temRecebimento.has(c.id) || temPagamento.has(c.id) || !!snapshot,
        ultimaAtualizacao: ultimaEntrada?.data || c.updated || c.created,
        responsavel: ultimaEntrada?.usuario || c.criado_por || null,
      };
    });

    return _ok(linhas);
  } catch (e) {
    return _erro('CO_SVC001', `Falha ao listar Competências: ${e.message}`);
  }
}

// ─── Ações disponíveis por estado (presentational — reusa competenciaEngine) ──

// Mapa das ações de UI que correspondem literalmente a uma transição de
// estado do competenciaEngine — usado só como filtro de segurança abaixo,
// nunca para decidir a transição em si (isso é feito pelos próprios
// serviços oficiais, que revalidam de forma independente a cada chamada).
const ACAO_ENGINE_POR_ACAO_UI = Object.freeze({
  apurar:   ACOES_COMPETENCIA.ABRIR,
  fechar:   ACOES_COMPETENCIA.FECHAR,
  reabrir:  ACOES_COMPETENCIA.REABRIR,
  cancelar: ACOES_COMPETENCIA.CANCELAR,
});

/**
 * Decide quais ações mostrar para uma linha da listagem. As ações de
 * transição (apurar/fechar/reabrir/cancelar) são sempre filtradas por
 * `competenciaEngine.acoesDisponiveis(status)` — nunca aparece um botão que
 * a máquina de estados oficial rejeitaria. As ações puramente operacionais
 * (gerar Snapshot, Conferir, gerar Financeiro, visualizar Snapshot,
 * histórico, exportar) não são transições — são gate-adas apenas pela
 * presença de Snapshot / lançamentos já gerados, mesma pré-condição que os
 * próprios serviços oficiais já verificam (defesa em profundidade: mesmo que
 * este mapa estivesse errado, o serviço real rejeitaria a chamada).
 *
 * "Excluir" (regra de exclusão física, 2026-07-20) é um caso à parte: não é
 * uma transição de estado (não passa pelo filtro `permitidasPeloEngine`
 * abaixo) e por isso aparece em QUALQUER status, desde que `possuiVinculos`
 * seja `false` — na prática, isso só costuma acontecer em ABERTA, antes de
 * qualquer Apuração/Snapshot/Recebimento/Pagamento ter sido gerado, porque
 * a partir daí a Competência sempre passa a ter algum vínculo (ver
 * `competenciaService.verificarVinculos`, que revalida de forma
 * independente no momento da exclusão em si).
 *
 * "Cancelar" × "Excluir" (2026-07-20, refatoração UX): as duas nunca mais
 * aparecem juntas — são mutuamente exclusivas pela mesma condição
 * (`possuiVinculos`). Sem nenhum vínculo, a única saída "de emergência" é
 * Excluir (remoção física, sem rastro a preservar); com qualquer vínculo, a
 * única saída é Cancelar (preserva rastreabilidade). Isso substitui o
 * comportamento anterior, em que Cancelar aparecia sempre e Excluir era
 * apenas somado a ela.
 *
 * `principal` (2026-07-20, refatoração UX): exatamente UM candidato por
 * estado é marcado como a ação-alvo do fluxo operacional
 * (Abertura→Apuração→Snapshot→Fechamento→Geração Financeira, ver subtitle
 * de CompetenciasPage) — é o único botão que a UI deve renderizar sempre
 * visível na coluna Ações; todo o resto (incluindo Cancelar/Excluir) vai
 * para o menu de contexto "⋮". Nunca marca uma ação destrutiva/excepcional
 * como principal, mesmo quando ela é a única ação tecnicamente disponível
 * (ex.: Cancelar continua sempre no menu, nunca vira o botão em destaque).
 *
 * @param {{status:string, snapshot:object|null, financeiroJaGerado:boolean, possuiVinculos:boolean}} linha
 */
export function acoesDisponiveis(linha) {
  const { status, snapshot, financeiroJaGerado, possuiVinculos } = linha;
  const temSnapshot = !!snapshot;
  const permitidasPeloEngine = new Set(engineAcoesDisponiveis(status));

  const candidatas = [];

  if (status === ESTADOS_COMPETENCIA.ABERTA) {
    // 2026-07-20 (refinamento pré-homologação): rótulos passam a nomear o
    // passo do fluxo operacional (Abertura→Apuração→Snapshot→Conferência→
    // Fechamento→Financeiro), em vez do nome cru da transição — puramente
    // textual, a ação disparada (`acao: 'apurar'`) e sua condição de
    // exibição não mudam.
    candidatas.push({ acao: 'apurar', label: 'Iniciar Apuração' });
    if (possuiVinculos) candidatas.push({ acao: 'cancelar', label: 'Cancelar', requerMotivo: true, variante: 'destructive' });
  }

  if (status === ESTADOS_COMPETENCIA.EM_APURACAO || status === ESTADOS_COMPETENCIA.REABERTA) {
    if (status === ESTADOS_COMPETENCIA.REABERTA) {
      candidatas.push({ acao: 'apurar', label: 'Continuar Apuração' });
    }
    candidatas.push({ acao: 'gerarSnapshot', label: temSnapshot ? 'Novo Snapshot' : 'Gerar Snapshot', tipo: 'operacional' });
    candidatas.push({ acao: 'conferir', label: 'Conferir Competência', tipo: 'operacional' });
    candidatas.push({
      acao: 'fechar', label: 'Fechar Competência',
      habilitada: temSnapshot,
      motivoDesabilitada: temSnapshot ? undefined : 'Gere um Snapshot antes de fechar.',
    });
    if (possuiVinculos) candidatas.push({ acao: 'cancelar', label: 'Cancelar', requerMotivo: true, variante: 'destructive' });
  }

  if (status === ESTADOS_COMPETENCIA.FECHADA) {
    candidatas.push({
      acao: 'gerarFinanceiro',
      label: financeiroJaGerado ? 'Financeiro já gerado' : 'Gerar Financeiro',
      habilitada: !financeiroJaGerado,
      tipo: 'operacional',
    });
    if (temSnapshot) candidatas.push({ acao: 'visualizarSnapshot', label: 'Ver Snapshot', tipo: 'operacional' });
    candidatas.push({ acao: 'conferir', label: 'Ver Conferência', tipo: 'operacional' });
    candidatas.push({ acao: 'reabrir', label: 'Reabrir', requerMotivo: true, variante: 'outline' });
  }

  // Filtro de segurança: qualquer ação de transição só aparece se
  // competenciaEngine também permitir a partir deste estado.
  const filtradas = candidatas.filter(a => {
    const acaoEngine = ACAO_ENGINE_POR_ACAO_UI[a.acao];
    if (!acaoEngine) return true; // ação puramente operacional, não é transição
    return permitidasPeloEngine.has(acaoEngine);
  });

  filtradas.push({ acao: 'visualizarHistorico', label: 'Histórico', tipo: 'operacional' });
  filtradas.push({ acao: 'exportar', label: 'Exportar', tipo: 'operacional' });

  // "Excluir" (regra de exclusão física) vai por último na lista — mesma
  // posição das demais ações "sempre disponíveis" acima (Histórico/
  // Exportar). Fora do filtro de segurança por engine (não é uma transição
  // de estado), por isso é adicionada depois dele. Mutuamente exclusiva com
  // "Cancelar" (ver nota no cabeçalho da função) pela mesma condição
  // invertida.
  if (!possuiVinculos) {
    filtradas.push({ acao: 'excluir', label: 'Excluir', tipo: 'operacional', variante: 'destructive' });
  }

  // Ação-alvo do fluxo operacional — a única que a UI deve destacar como
  // botão principal da linha; nunca uma ação destrutiva/excepcional (ver
  // nota `principal` acima). `null` quando não há próximo passo natural
  // (ex.: Fechada + Financeiro já gerado — ciclo essencialmente concluído,
  // só restam ações no menu de contexto).
  const acaoPrincipal =
    status === ESTADOS_COMPETENCIA.ABERTA ? 'apurar' :
    (status === ESTADOS_COMPETENCIA.EM_APURACAO || status === ESTADOS_COMPETENCIA.REABERTA) ? (temSnapshot ? 'fechar' : 'gerarSnapshot') :
    (status === ESTADOS_COMPETENCIA.FECHADA && !financeiroJaGerado) ? 'gerarFinanceiro' :
    null;

  return filtradas.map(a => ({
    habilitada: true,
    tipo: 'transicao',
    ...a,
    principal: a.acao === acaoPrincipal && a.habilitada !== false,
  }));
}

// ─── Ações — transições de estado (delegadas 100% a competenciaService) ──────

/** ABERTA→EM_APURACAO ou REABERTA→EM_APURACAO ("Apurar" / "Nova Apuração"). */
export async function apurar(competenciaId, { usuarioId } = {}) {
  return _executarComAuditoria({ competenciaId, acao: 'apurar', usuarioId }, () =>
    competenciaService.abrir(competenciaId, { operadorId: usuarioId })
  );
}

/** Cancela a Competência — exige motivo (validado pelo competenciaEngine). */
export async function cancelar(competenciaId, { usuarioId, motivo } = {}) {
  return _executarComAuditoria({ competenciaId, acao: 'cancelar', usuarioId }, () =>
    competenciaService.cancelar(competenciaId, { operadorId: usuarioId, motivo })
  );
}

/** Reabre uma Competência FECHADA — exige motivo. */
export async function reabrir(competenciaId, { usuarioId, motivo } = {}) {
  return _executarComAuditoria({ competenciaId, acao: 'reabrir', usuarioId }, () =>
    competenciaService.reabrir(competenciaId, { operadorId: usuarioId, motivo })
  );
}

/**
 * Exclui fisicamente a Competência — delega 100% a
 * `competenciaService.excluir`, que revalida a ausência de vínculos de
 * forma independente antes de apagar (defesa em profundidade: mesmo que
 * `possuiVinculos` estivesse errado na listagem, o serviço real rejeitaria a
 * chamada). Não é uma transição de estado — por isso, ao contrário de
 * apurar/cancelar/reabrir/fechar, não passa por `_transicionar` nem grava em
 * `historico_estados` (o registro deixa de existir).
 */
export async function excluir(competenciaId, { usuarioId } = {}) {
  return _executarComAuditoria({ competenciaId, acao: 'excluir', usuarioId }, () =>
    competenciaService.excluir(competenciaId, { operadorId: usuarioId })
  );
}

/**
 * Fecha oficialmente a Competência — delega 100% a
 * `competenciaFechamentoService.fecharCompetenciaOficial` (que já exige
 * Snapshot válido e íntegro; a auditoria de qual Snapshot fundamentou o
 * fechamento já é persistida por aquele serviço em `historico_estados`).
 */
export async function fechar(competenciaId, { usuarioId, motivo, origem } = {}) {
  return _executarComAuditoria({ competenciaId, acao: 'fechar', usuarioId }, () =>
    fecharCompetenciaOficial(competenciaId, { usuarioId, motivo, origem: origem || 'competenciaOperacaoService' })
  );
}

// ─── Ações — operacionais (não são transições de estado) ────────────────────

/**
 * Gera uma nova versão de Snapshot — delega 100% a
 * `competenciaSnapshotService.gerarSnapshotCompetencia`. Registra o evento no
 * histórico da Competência (não é uma transição, por isso não passa por
 * `competenciaService`).
 */
export async function gerarSnapshot(competenciaId, { usuarioId, origem } = {}) {
  const resultado = await _executarComAuditoria({ competenciaId, acao: 'gerarSnapshot', usuarioId }, () =>
    gerarSnapshotCompetencia(competenciaId, { usuarioId, origem: origem || 'competenciaOperacaoService' })
  );
  if (resultado.ok) {
    await _registrarEventoNoHistorico(competenciaId, {
      acao: 'gerar_snapshot',
      usuarioId,
      detalhes: {
        snapshotId: resultado.dados.id,
        snapshotVersao: resultado.dados.versao,
        duracaoMs: resultado._auditoria.duracaoMs,
      },
    });
  }
  return resultado;
}

/**
 * Gera Recebimentos/Pagamentos oficiais — delega 100% a
 * `competenciaGeracaoFinanceiraService.gerarLancamentosFinanceiros`
 * (idempotente por versão de Snapshot). Registra o evento no histórico da
 * Competência com as quantidades geradas.
 */
export async function gerarFinanceiro(competenciaId, { usuarioId, origem } = {}) {
  const resultado = await _executarComAuditoria({ competenciaId, acao: 'gerarFinanceiro', usuarioId }, () =>
    gerarLancamentosFinanceiros(competenciaId, { usuarioId, origem: origem || 'competenciaOperacaoService' })
  );
  if (resultado.ok) {
    await _registrarEventoNoHistorico(competenciaId, {
      acao: 'gerar_financeiro',
      usuarioId,
      detalhes: {
        snapshotId: resultado.dados.snapshotUtilizado.id,
        snapshotVersao: resultado.dados.snapshotUtilizado.versao,
        jaGerado: resultado.dados.jaGerado,
        quantidadeRecebimentos: resultado.dados.quantidadeRecebimentos,
        quantidadePagamentos: resultado.dados.quantidadePagamentos,
        duracaoMs: resultado._auditoria.duracaoMs,
      },
    });
  }
  return resultado;
}

// ─── Leituras (somente leitura — sem auditoria persistida, log leve apenas) ──

/** Conferência Financeira completa — reaproveita 100% `competenciaConferenciaService`. */
export async function conferir(competenciaId) {
  return buscarConferenciaOficial(competenciaId);
}

/** Último Snapshot da Competência (ou null). */
export async function buscarUltimoSnapshot(competenciaId) {
  return buscarUltimoSnapshotDaCompetencia(competenciaId);
}

/** Todas as versões de Snapshot já geradas para a Competência, mais recente primeiro. */
export async function listarVersoesSnapshot(competenciaId) {
  try {
    const dados = await snapshotsDAL.listar({ filter: `competencia_id = "${competenciaId}"` });
    return _ok(dados);
  } catch (e) {
    return _erro('CO_SVC002', `Falha ao listar versões de Snapshot: ${e.message}`);
  }
}

/** Um Snapshot específico por id — nunca editável (imutabilidade preservada). */
export async function buscarSnapshot(snapshotId) {
  return buscarSnapshotPorId(snapshotId);
}

/** Validação estrutural + integridade de um Snapshot já persistido. */
export async function validarSnapshot(snapshotId) {
  return validarSnapshotPorId(snapshotId);
}

/** Timeline completa (historico_estados), em ordem cronológica. */
export async function buscarHistorico(competenciaId) {
  const busca = await competenciaService.buscar(competenciaId);
  if (!busca.ok) return busca;
  const historico = Array.isArray(busca.dados.historico_estados) ? busca.dados.historico_estados : [];
  return _ok([...historico].sort((a, b) => new Date(a.data) - new Date(b.data)));
}

/** Centros de custo, para o filtro da listagem. */
export async function listarCentrosCusto() {
  try {
    const dados = await centrosCustoDAL.listar();
    return _ok(dados);
  } catch (e) {
    return _erro('CO_SVC003', `Falha ao listar centros de custo: ${e.message}`);
  }
}

export { ESTADOS_COMPETENCIA, TIPOS_COMPETENCIA, ACOES_COMPETENCIA };
