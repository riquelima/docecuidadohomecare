/**
 * competenciaFonteOficialService.js
 * CORREÇÃO 03 (BUG-E2E-021) — camada de IO para
 * `lib/competenciaFonteOficial`. Busca (nunca calcula) a Competência de
 * FATURAMENTO oficial de um contrato/período e, se já FECHADA, o total
 * realmente gerado em `recebimentos_clientes` para o paciente — a mesma
 * fonte que `competenciaGeracaoFinanceiraService` (TASK-FIN-025) já usa
 * como saída oficial do pipeline. Nenhuma regra financeira é recalculada
 * aqui — apenas leitura.
 */

import { competencias as competenciasDAL, recebimentos as recebimentosDAL } from './financeiroService';
import { contratos as contratosSvc } from './contratosService';

const ORIGEM_CONTRATO_PREFIXO = 'ativacao_contrato:';

/**
 * Resolve o contrato vigente (ou mais recente) de um paciente — reaproveita
 * a listagem já existente de `contratosService`, sem duplicar regra de
 * vigência (mesmo padrão documentado em TASK-FIN-021 para o resolver: aqui
 * o objetivo é só encontrar "de qual contrato este paciente é titular",
 * não decidir elegibilidade financeira de um atendimento específico).
 */
async function _buscarContratoDoPaciente(pacienteId) {
  if (!pacienteId) return null;
  const contratosDoPaciente = await contratosSvc.listar({
    filter: `paciente_id = "${pacienteId}"`,
    sort: '-created',
  }).catch(() => []);
  if (!contratosDoPaciente?.length) return null;
  return contratosDoPaciente.find(c => c.status === 'vigente') || contratosDoPaciente[0];
}

/**
 * Busca a Competência oficial de FATURAMENTO (via convenção
 * `origem = "ativacao_contrato:<contratoId>"`, a mesma já usada pelo motor
 * de apuração — ver `competenciaResolver`) cujo período cobre `dataRef`, e
 * — apenas se já FECHADA — o total oficial já gerado em
 * `recebimentos_clientes` para este paciente.
 *
 * @param {string} pacienteId
 * @param {string} dataRef — "YYYY-MM-DD", tipicamente o mês exibido na UI.
 * @returns {Promise<{competenciaOficial: object|null, totalOficial: number}>}
 */
export async function buscarFonteOficialDoPeriodo(pacienteId, dataRef) {
  const contrato = await _buscarContratoDoPaciente(pacienteId);
  if (!contrato) return { competenciaOficial: null, totalOficial: 0 };

  const ref = String(dataRef).slice(0, 10);
  const origem = `${ORIGEM_CONTRATO_PREFIXO}${contrato.id}`;

  const competencias = await competenciasDAL.listar({
    filter: `tipo = "faturamento" && origem = "${origem}" && data_inicio <= "${ref} 23:59:59" && data_fim >= "${ref} 00:00:00"`,
    sort: '-data_inicio',
  }).catch(() => []);

  const competenciaOficial = competencias?.[0] || null;
  if (!competenciaOficial) return { competenciaOficial: null, totalOficial: 0 };

  if (competenciaOficial.status !== 'fechada') {
    return { competenciaOficial, totalOficial: 0 };
  }

  // GL-003 Onda 8: `&& vigente = true` — sem isso, uma Competência
  // reaberta e refechada (nova versão de Snapshot) tinha seu total oficial
  // somado em dobro (versão antiga + versão nova), achado real do GL-003
  // Onda 7 (ver GL003_ONDA7_FECHAMENTO_2026-08-22.md §8).
  const recs = await recebimentosDAL.listar(200, {
    filter: `competencia_id = "${competenciaOficial.id}" && paciente_id = "${pacienteId}" && vigente = true`,
  }).catch(() => []);

  const totalOficial = recs.reduce((soma, r) => soma + (Number(r.valor_receber) || 0), 0);
  return { competenciaOficial, totalOficial };
}
