/**
 * competenciaGeracaoFinanceiraService.js
 * TASK-FIN-025 — geração oficial de Recebimentos e Pagamentos a partir de
 * uma Competência FECHADA, utilizando EXCLUSIVAMENTE o Snapshot mais
 * recente (TASK-FIN-023).
 *
 * PROIBIDO (e nunca feito aqui): recalcular Competência, Apuração ou
 * Snapshot; chamar `competenciaResolver`, `competenciaApuracaoService`,
 * `faturamentoDiarioPaciente`, `resolverCustoPlantao` ou `financeiroAdapter`.
 * Toda informação financeira vem exclusivamente de
 * `competenciaSnapshotService.buscarUltimaVersao()`/`buscarSnapshot()`.
 *
 * Idempotência (regra mais importante desta tarefa): antes de criar
 * qualquer registro, verifica se já existem Recebimentos/Pagamentos para a
 * combinação exata (competencia_id, snapshot_versao). Se existirem, a
 * geração é interrompida sem criar nada — nunca duplica. Reforçado também no
 * banco por índice único (ver migrations 1782500006/1782500007_030) — nem
 * uma corrida entre duas chamadas simultâneas consegue duplicar.
 *
 * Anti-duplicidade ENTRE COMPETÊNCIAS (GAP-COMP-003, CICLO 16): problema
 * distinto do anterior e não coberto por ele nem pelo índice único, que é
 * escopado a `competencia_id`. Antes de criar, verifica se algum atendimento
 * deste Snapshot já tem lançamento financeiro VIGENTE emitido por outra
 * Competência — ver passo 6.4. Terceira camada de uma defesa em profundidade
 * (Conferência denuncia → fechamento bloqueia → geração recusa), e nenhuma
 * delas presume que a anterior tenha rodado.
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }.
 */

import * as competenciaService from './competenciaService';
import {
  buscarUltimaVersao as buscarUltimoSnapshot,
  validarSnapshot as validarSnapshotPersistido,
  listarAtendimentosComLancamentoVigente,
} from './competenciaSnapshotService';
import { pagamentos as pagamentosDAL, recebimentos as recebimentosDAL, adiantamentos as adiantamentosDAL } from './financeiroService';
import { montarRecebimentos, montarPagamentos } from '@/lib/competenciaGeracaoFinanceira';
import { isUniqueConstraintViolation } from '@/lib/pbErrorMessage';

/**
 * HARDENING-2 (TAREFA 3 — DECISOES_PENDENTES.md item 18): resolve o total de
 * Adiantamentos de cada profissional do Snapshot dentro do período da
 * Competência, para que `montarPagamentos` possa descontar (em vez de
 * ignorar) o que já foi adiantado. Mesma faixa de data usada no resto do
 * Financeiro (`data >= periodo_inicio && data <= periodo_fim`).
 */
async function _resolverAdiantadoPorProfissional(snapshot) {
  const profissionalIds = (snapshot?.dados?.profissionais || [])
    .map((p) => p.profissionalId)
    .filter(Boolean);
  if (profissionalIds.length === 0) return {};

  const inicio = String(snapshot.periodo_inicio).slice(0, 10) + ' 00:00:00';
  const fim = String(snapshot.periodo_fim).slice(0, 10) + ' 23:59:59';
  const filtroIds = profissionalIds.map((id) => `cuidadora_id = "${id}"`).join(' || ');

  const lista = await adiantamentosDAL.listar(2000, {
    filter: `(${filtroIds}) && data >= "${inicio}" && data <= "${fim}"`,
  });

  const mapa = {};
  for (const a of lista) {
    mapa[a.cuidadora_id] = (mapa[a.cuidadora_id] || 0) + (a.valor_adiantamento || 0);
  }
  return mapa;
}

const { ESTADOS_COMPETENCIA } = competenciaService;

const _erro = (codigo, mensagem) => ({ ok: false, erro: { codigo, mensagem } });
const _ok   = (dados) => ({ ok: true, dados });

/**
 * Gera (uma única vez por versão de Snapshot) os Recebimentos e Pagamentos
 * de uma Competência já FECHADA.
 *
 * @param {string} competenciaId
 * @param {{ usuarioId?:string, origem?:string, snapshotId?:string }} [opcoes]
 *   `snapshotId` é opcional — proteção explícita contra gerar com base numa
 *   versão que não é mais a atual (mesmo padrão de
 *   `competenciaFechamentoService.fecharCompetenciaOficial`).
 * @returns {Promise<{ok:true, dados:{
 *   jaGerado:boolean,
 *   snapshotUtilizado:{id:string, versao:number},
 *   quantidadeRecebimentos:number,
 *   quantidadePagamentos:number,
 *   dataGeracao:string, usuarioId:string|null, origem:string,
 * }} | {ok:false, erro:{codigo,mensagem}}>}
 */
export async function gerarLancamentosFinanceiros(competenciaId, opcoes = {}) {
  if (!competenciaId) return _erro('CG_SVC001', 'competenciaId é obrigatório.');

  const { usuarioId, origem, snapshotId } = opcoes;

  // 1. Competência existe.
  const competenciaResult = await competenciaService.buscar(competenciaId);
  if (!competenciaResult.ok) {
    return _erro('CG_SVC002', `Competência não encontrada: ${competenciaId}.`);
  }
  const competencia = competenciaResult.dados;

  // 2. Competência obrigatoriamente FECHADA — nenhum outro estado gera
  // lançamento financeiro nesta tarefa.
  if (competencia.status !== ESTADOS_COMPETENCIA.FECHADA) {
    return _erro(
      'CG_SVC003',
      `Competência em estado "${competencia.status}" não permite geração de lançamentos — exige "${ESTADOS_COMPETENCIA.FECHADA}".`
    );
  }

  // 3. Snapshot obrigatório (versão mais recente).
  const ultimaResult = await buscarUltimoSnapshot(competenciaId);
  if (!ultimaResult.ok) {
    return _erro('CG_SVC004', `Falha ao consultar Snapshot da Competência: ${ultimaResult.erro.mensagem}`);
  }
  const snapshot = ultimaResult.dados;
  if (!snapshot) {
    return _erro('CG_SVC005', 'Nenhum Snapshot encontrado para esta Competência — a geração de lançamentos exige um Snapshot já gerado.');
  }

  if (snapshot.competencia_id !== competenciaId) {
    return _erro('CG_SVC006', 'Inconsistência: o Snapshot retornado pertence a outra Competência.');
  }

  // 4. Se um snapshotId específico foi informado, precisa ser o mais recente.
  if (snapshotId && snapshotId !== snapshot.id) {
    return _erro(
      'CG_SVC007',
      `O Snapshot informado (${snapshotId}) não é a versão mais recente desta Competência (versão atual: ${snapshot.versao}, id: ${snapshot.id}).`
    );
  }

  // 5. Snapshot válido (estrutural) e íntegro (hash).
  const validacaoResult = await validarSnapshotPersistido(snapshot.id);
  if (!validacaoResult.ok) {
    return _erro('CG_SVC008', `Falha ao validar Snapshot: ${validacaoResult.erro.mensagem}`);
  }
  const { estrutural, integridade } = validacaoResult.dados;
  if (!estrutural.valido) {
    return _erro('CG_SVC009', `Snapshot estruturalmente inválido: ${estrutural.problemas.join('; ')}`);
  }
  if (!integridade.integro) {
    return _erro('CG_SVC010', `Snapshot não íntegro: ${integridade.motivo}`);
  }

  // 6. Idempotência — a regra mais importante desta tarefa. Verifica ANTES
  // de montar/criar qualquer coisa se esta versão já gerou lançamentos.
  let jaExisteRecebimentos, jaExistePagamentos;
  try {
    [jaExisteRecebimentos, jaExistePagamentos] = await Promise.all([
      recebimentosDAL.contarPorCompetenciaVersao(competenciaId, snapshot.versao),
      pagamentosDAL.contarPorCompetenciaVersao(competenciaId, snapshot.versao),
    ]);
  } catch (e) {
    return _erro('CG_SVC011', `Falha ao verificar idempotência: ${e.message}`);
  }

  if (jaExisteRecebimentos > 0 || jaExistePagamentos > 0) {
    // Não é um erro: é o resultado correto e esperado de uma chamada
    // repetida para a mesma versão — a geração já ocorreu, nada é duplicado.
    return _ok({
      jaGerado: true,
      snapshotUtilizado: { id: snapshot.id, versao: snapshot.versao },
      quantidadeRecebimentos: jaExisteRecebimentos,
      quantidadePagamentos: jaExistePagamentos,
      dataGeracao: null,
      usuarioId: usuarioId || null,
      origem: origem || 'competenciaGeracaoFinanceiraService',
    });
  }

  // 6.4. GAP-COMP-003 (CICLO 16) — DEFESA EM PROFUNDIDADE contra faturar o
  // mesmo atendimento duas vezes por competências diferentes.
  //
  // A checagem 6 acima é IDEMPOTÊNCIA: protege a MESMA operação repetida
  // (mesma competência, mesma versão). Ela nunca olhou para fora, e o índice
  // único do banco também não — ele cobre
  // `(competencia_id, snapshot_versao, paciente_id)`, então duas competências
  // distintas passam sem colisão. São problemas diferentes; os dois precisam
  // de resposta.
  //
  // A Conferência já denuncia e o fechamento já bloqueia (CICLO 15). Esta
  // camada não presume que nenhum dos dois tenha rodado: uma Competência pode
  // ter sido fechada antes daquela barreira existir — é literalmente o caso da
  // massa de teste — ou por um caminho futuro que não passe por lá.
  //
  // A pergunta aqui é a mais estrita da cadeia: não "existe outra fechada?",
  // e sim "já existe dinheiro lançado por este atendimento?". A prova é o
  // lançamento vigente, não o estado da competência.
  let jaFaturados;
  try {
    jaFaturados = await listarAtendimentosComLancamentoVigente(competenciaId, { tipo: competencia.tipo });
  } catch (e) {
    return _erro('CG_SVC016', `Falha ao verificar duplicidade de faturamento: ${e.message}`);
  }
  if (!jaFaturados.ok) {
    return _erro('CG_SVC016', `Falha ao verificar duplicidade de faturamento: ${jaFaturados.erro}`);
  }
  if (jaFaturados.porAtendimento.size > 0) {
    const doSnapshot = (snapshot?.dados?.atendimentos || [])
      .filter((a) => a?.atendimentoId && jaFaturados.porAtendimento.has(a.atendimentoId));
    if (doSnapshot.length > 0) {
      const outras = [...new Set(doSnapshot.map((a) => jaFaturados.porAtendimento.get(a.atendimentoId).competenciaId))];
      const exemplo = doSnapshot[0];
      return _erro(
        'CG_SVC017',
        `Geração bloqueada: ${doSnapshot.length} atendimento(s) deste Snapshot já foram faturados por `
        + `${outras.length > 1 ? 'outras Competências' : 'outra Competência'} (${outras.join(', ')}), com lançamento financeiro vigente. `
        + `Exemplo: atendimento ${exemplo.atendimentoId}${exemplo.data ? ` de ${String(exemplo.data).slice(0, 10)}` : ''}. `
        + 'Gerar aqui cobraria o mesmo serviço uma segunda vez. Ajuste o período desta Competência para não recobrir o que já foi faturado, ou cancele-a.'
      );
    }
  }

  // 6.5. GL-003 Onda 8 (correção da reabertura de Competência) —
  // supersessão de versão anterior. Só entra em jogo quando esta é a 2ª+
  // versão do Snapshot (`snapshot.versao > 1`) E o passo 6 acima determinou
  // que esta versão específica AINDA NÃO gerou lançamentos. Se a Competência
  // já tinha Recebimentos/Pagamentos `vigente:true` de uma versão ANTERIOR
  // (ex.: reabertura → reapuração → novo Snapshot → novo fechamento — achado
  // real do GL-003 Onda 7), eles são marcados `vigente:false` ANTES de criar
  // os novos, para que nunca existam duas versões simultaneamente vigentes
  // do mesmo título financeiro. O histórico não é apagado nem o `status`
  // sobrescrito — apenas o novo campo `vigente` muda.
  //
  // Trava de segurança: se algum desses registros já teve movimentação real
  // de dinheiro (`status != "pendente"`), a supersessão é BLOQUEADA — nunca
  // sobrescreve silenciosamente um título que já tem dinheiro real associado.
  // Exige reconciliação manual (fora do escopo automatizável desta correção).
  if (snapshot.versao > 1) {
    let recebimentosAnteriores, pagamentosAnteriores;
    try {
      [recebimentosAnteriores, pagamentosAnteriores] = await Promise.all([
        recebimentosDAL.listarVigentesVersaoAnterior(competenciaId, snapshot.versao),
        pagamentosDAL.listarVigentesVersaoAnterior(competenciaId, snapshot.versao),
      ]);
    } catch (e) {
      return _erro('CG_SVC014', `Falha ao verificar versões anteriores para supersessão: ${e.message}`);
    }

    const recebimentosComMovimentacao = recebimentosAnteriores.filter((r) => r.status !== 'pendente');
    const pagamentosComMovimentacao = pagamentosAnteriores.filter((p) => p.status !== 'pendente');
    if (recebimentosComMovimentacao.length > 0 || pagamentosComMovimentacao.length > 0) {
      return _erro(
        'CG_SVC015',
        `Não é possível gerar a versão ${snapshot.versao}: existem ${recebimentosComMovimentacao.length} recebimento(s) e ${pagamentosComMovimentacao.length} pagamento(s) de uma versão anterior com movimentação financeira real (status diferente de "pendente") — supersessão automática bloqueada para não sobrescrever dinheiro já recebido/pago. Reconcilie manualmente antes de prosseguir.`
      );
    }

    try {
      for (const r of recebimentosAnteriores) {
        await recebimentosDAL.atualizar(r.id, { vigente: false });
      }
      for (const p of pagamentosAnteriores) {
        await pagamentosDAL.atualizar(p.id, { vigente: false });
      }
    } catch (e) {
      return _erro('CG_SVC016', `Falha ao superseder lançamentos de versão anterior: ${e.message}`);
    }
  }

  // 7. Nenhum cálculo aqui — apenas transforma o Snapshot já congelado em
  // payloads prontos (competenciaGeracaoFinanceira, engine puro). Único I/O
  // extra: resolver Adiantamentos do período (HARDENING-2 / item 18) antes
  // de chamar o engine puro, que só recebe o mapa já calculado.
  const auditoria = { usuarioId, origem };
  let adiantadoPorProfissional = {};
  try {
    adiantadoPorProfissional = await _resolverAdiantadoPorProfissional(snapshot);
  } catch (e) {
    return _erro('CG_SVC013', `Falha ao resolver Adiantamentos do período: ${e.message}`);
  }
  const recebimentosPayloads = montarRecebimentos(snapshot, auditoria);
  const pagamentosPayloads   = montarPagamentos(snapshot, auditoria, adiantadoPorProfissional);

  // 8. Persistência em lote. Sem suporte a transação multi-registro nesta
  // camada (limitação do PocketBase JS SDK) — em caso de falha no meio do
  // lote, interrompe imediatamente e reporta quantos já foram criados, para
  // nunca esconder um estado parcial. O índice único do banco impede que uma
  // nova tentativa duplique os que já foram criados com sucesso.
  let criadosRecebimentos = 0;
  let criadosPagamentos = 0;
  try {
    for (const payload of recebimentosPayloads) {
      await recebimentosDAL.criar(payload);
      criadosRecebimentos++;
    }
    for (const payload of pagamentosPayloads) {
      await pagamentosDAL.criar(payload);
      criadosPagamentos++;
    }
  } catch (e) {
    // CONCURRENCY-HARDENING-IMPLEMENTATION-001 (CONC-005): a checagem de
    // idempotência acima (passo 6) tem uma janela de corrida (TOCTOU) —
    // duas chamadas concorrentes para a MESMA versão de Snapshot podem
    // passar pela checagem antes de qualquer uma delas criar o primeiro
    // registro. A defesa REAL contra duplicidade é o índice único do banco
    // (`idx_pag_comp_snap_versao_cuidadora`/`idx_rec_comp_snap_versao_paciente`,
    // migration 030) — mantido intacto, não alterado por este hardening.
    // Antes desta correção, uma violação desse índice caía no catch
    // genérico e era reportada como falha técnica (CG_SVC012), mesmo sendo
    // o resultado ESPERADO de uma corrida entre duas gerações legítimas.
    // Agora: se o erro for exatamente essa violação de unicidade, tratamos
    // como o mesmo caminho de "já gerado" do passo 6 — não é uma falha do
    // usuário nem duplica lançamento (o índice já impediu a duplicação);
    // apenas relemos a contagem real e devolvemos o resultado correto.
    if (isUniqueConstraintViolation(e)) {
      let recontagemRecebimentos, recontagemPagamentos;
      try {
        [recontagemRecebimentos, recontagemPagamentos] = await Promise.all([
          recebimentosDAL.contarPorCompetenciaVersao(competenciaId, snapshot.versao),
          pagamentosDAL.contarPorCompetenciaVersao(competenciaId, snapshot.versao),
        ]);
      } catch (e2) {
        return _erro('CG_SVC011', `Falha ao verificar idempotência após conflito de concorrência: ${e2.message}`);
      }
      return _ok({
        jaGerado: true,
        conflitoConcorrencia: true,
        snapshotUtilizado: { id: snapshot.id, versao: snapshot.versao },
        quantidadeRecebimentos: recontagemRecebimentos,
        quantidadePagamentos: recontagemPagamentos,
        dataGeracao: null,
        usuarioId: usuarioId || null,
        origem: origem || 'competenciaGeracaoFinanceiraService',
      });
    }
    return _erro(
      'CG_SVC012',
      `Falha ao persistir lançamentos (parcial: ${criadosRecebimentos}/${recebimentosPayloads.length} recebimentos, ${criadosPagamentos}/${pagamentosPayloads.length} pagamentos criados antes da falha): ${e.message}`
    );
  }

  return _ok({
    jaGerado: false,
    snapshotUtilizado: { id: snapshot.id, versao: snapshot.versao },
    quantidadeRecebimentos: criadosRecebimentos,
    quantidadePagamentos: criadosPagamentos,
    dataGeracao: new Date().toISOString(),
    usuarioId: usuarioId || null,
    origem: origem || 'competenciaGeracaoFinanceiraService',
  });
}
