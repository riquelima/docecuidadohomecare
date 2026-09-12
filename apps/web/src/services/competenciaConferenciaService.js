/**
 * competenciaConferenciaService.js
 * EPIC-FIN-004 — camada de IO da tela de Conferência Financeira da Competência.
 *
 * Responsabilidade: buscar EXCLUSIVAMENTE Competência, Snapshot, Recebimentos,
 * Pagamentos e — desde o CICLO 15 (GAP-COMP-001) — os Snapshots de
 * Competências FECHADAS do mesmo tipo cujo período recobre este, para saber
 * quais atendimentos já viraram receita. Delega toda a análise ao engine puro
 * `competenciaConferencia`. Nunca consulta `atendimentos`, `contratos`,
 * `profissional_clientes`(vínculos) ou `financeiroAdapter` — e nunca
 * recalcula faturamento/pagamento/apuração/snapshot. A leitura nova mantém
 * essa disciplina: lê Snapshots congelados, não a origem dos dados.
 *
 * Tela SOMENTE LEITURA: este arquivo não expõe nenhuma função de escrita.
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }.
 */

import { buscar as buscarCompetencia } from './competenciaService';
import {
  buscarUltimaVersao as buscarUltimoSnapshot,
  validarSnapshot as validarSnapshotPersistido,
  listarAtendimentosJaFaturados,
} from './competenciaSnapshotService';
import { competencias as competenciasDAL, recebimentos as recebimentosDAL, pagamentos as pagamentosDAL } from './financeiroService';
import { analisarConferencia } from '@/lib/competenciaConferencia';

const _erro = (codigo, mensagem) => ({ ok: false, erro: { codigo, mensagem } });
const _ok   = (dados) => ({ ok: true, dados });

/** Lista Competências para o seletor da tela — leitura simples, sem análise. */
export async function listarCompetenciasParaConferencia() {
  try {
    const dados = await competenciasDAL.listar({ sort: '-data_inicio' });
    return _ok(dados);
  } catch (e) {
    return _erro('CC_SVC001', `Falha ao listar Competências: ${e.message}`);
  }
}

/**
 * Monta a Conferência Financeira completa de uma Competência.
 *
 * @param {string} competenciaId
 * @returns {Promise<{ok:true, dados:ReturnType<typeof analisarConferencia>} | {ok:false, erro:{codigo,mensagem}}>}
 */
export async function buscarConferencia(competenciaId) {
  if (!competenciaId) return _erro('CC_SVC002', 'competenciaId é obrigatório.');

  const competenciaResult = await buscarCompetencia(competenciaId);
  if (!competenciaResult.ok) {
    return _erro('CC_SVC003', `Competência não encontrada: ${competenciaId}.`);
  }
  const competencia = competenciaResult.dados;

  // Snapshot: null é um resultado LEGÍTIMO (a própria tela deve mostrar essa
  // inconsistência) — só um erro de infraestrutura vira `erro` aqui.
  const snapshotResult = await buscarUltimoSnapshot(competenciaId);
  if (!snapshotResult.ok) {
    return _erro('CC_SVC004', `Falha ao consultar Snapshot: ${snapshotResult.erro.mensagem}`);
  }
  const snapshot = snapshotResult.dados;

  // Validação do Snapshot (estrutural + integridade) — reaproveita
  // integralmente `competenciaSnapshotService.validarSnapshot` (já usada
  // pelo Fechamento, TASK-FIN-024); nunca recalculada aqui.
  let validacaoSnapshot = null;
  if (snapshot) {
    const validacaoResult = await validarSnapshotPersistido(snapshot.id);
    if (validacaoResult.ok) {
      validacaoSnapshot = validacaoResult.dados;
    }
    // Fail-open deliberado: se a própria validação falhar tecnicamente
    // (ex.: erro de rede), a tela ainda mostra o restante da conferência —
    // a ausência de `validacaoSnapshot` simplesmente não adiciona a checagem
    // de integridade à lista de inconsistências.
  }

  // Recebimentos/Pagamentos desta Competência (todas as versões presentes —
  // o engine filtra pela versão do Snapshot atual ao checar ausência/duplicidade).
  let recebimentos = [];
  let pagamentos = [];
  try {
    [recebimentos, pagamentos] = await Promise.all([
      recebimentosDAL.listar(1000, { filter: `competencia_id = "${competenciaId}"` }),
      pagamentosDAL.listar(1000, { filter: `competencia_id = "${competenciaId}"` }),
    ]);
  } catch (e) {
    return _erro('CC_SVC005', `Falha ao consultar Recebimentos/Pagamentos: ${e.message}`);
  }

  // GAP-COMP-001 (CICLO 15): quais dos atendimentos congelados aqui já foram
  // consumidos pelo fechamento de OUTRA Competência do mesmo tipo. Continua
  // valendo a regra da casa — este arquivo busca, o engine puro decide.
  // Nenhuma consulta a `atendimentos`, `contratos` ou vínculos: a resposta sai
  // de Snapshots já congelados, pela mesma função que o RF-003 usa para travar
  // a edição de um atendimento já fechado.
  //
  // FAIL-CLOSED: se a consulta falhar, o erro sobe. Seguir em frente devolveria
  // uma Conferência "limpa" que não olhou para a duplicidade — e é ela que o
  // fechamento consulta antes de uma operação irreversível.
  let atendimentosJaFaturados = null;
  if (snapshot) {
    const jaFaturados = await listarAtendimentosJaFaturados(competenciaId, {
      tipo: competencia.tipo,
      dataInicio: competencia.data_inicio,
      dataFim: competencia.data_fim,
    });
    if (!jaFaturados.ok) {
      return _erro('CC_SVC006', `Falha ao verificar duplicidade de faturamento: ${jaFaturados.erro}`);
    }
    atendimentosJaFaturados = jaFaturados.porAtendimento;
  }

  const resultado = analisarConferencia({
    competencia, snapshot, recebimentos, pagamentos, validacaoSnapshot, atendimentosJaFaturados,
  });
  return _ok(resultado);
}
