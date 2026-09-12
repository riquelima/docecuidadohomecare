/**
 * competenciaApuracaoService.js
 * TASK-FIN-022 (EPIC-FIN Fase 3) — camada de IO da apuração financeira.
 *
 * Responsabilidade: obter a lista de atendimentos elegíveis EXCLUSIVAMENTE
 * via `competenciaResolverService` (TASK-FIN-021 — nunca refaz a seleção),
 * pré-resolver (via financeiroAdapter/comercialEngine para FATURAMENTO, ou
 * vínculos/cuidadoras para PAGAMENTO) tudo que a apuração pura precisa, e
 * delegar o cálculo inteiro a `competenciaApuracao` (engine). Não persiste
 * nada, não gera snapshot, não fecha a Competência.
 */

import { buscarAtendimentosDaCompetencia } from './competenciaResolverService';
import * as pacientesSvc from './pacientesService';
import * as cuidadorasSvc from './cuidadorasService';
import { apurarCompetencia } from '@/lib/competenciaApuracao';
import { TIPOS_COMPETENCIA } from '@/lib/competenciaEngine';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';

/**
 * Pré-resolve, para FATURAMENTO, a configuração comercial de cada paciente
 * envolvido (financeiroAdapter — mesma função já usada por
 * AtendimentoFormModal/Workflow, TASK-FIN-005/006) — "pré-resolver, manter
 * síncrono": a apuração pura nunca chama financeiroAdapter diretamente.
 */
async function _resolverContextoFaturamento(pacienteIds) {
  const pacientesBase = await Promise.all(
    pacienteIds.map(id => pacientesSvc.buscarPorId(id).catch(() => null))
  );
  const pacientesPorId = new Map(pacientesBase.filter(Boolean).map(p => [p.id, p]));

  const { resolverConfiguracaoFinanceira, sobrescreverCamposLegados } = await import('@/lib/financeiroAdapter');

  const pacientesFatPorId = new Map();
  // GL-002-R1 (GL002-FIN-003): captura, por paciente, o contrato e a config
  // comercial resolvidos (fonte de verdade), para que o Recebimento gerado
  // nasça com `contrato_id` e `data_vencimento` — hoje ambos saíam nulos,
  // inviabilizando inadimplência/aging. `resolvido.contrato`/`resolvido.config`
  // vêm do financeiroAdapter; ficam nulos no fallback legado (paciente sem
  // config), o que é aceitável (não havia contrato/config a vincular).
  const configFatPorPaciente = new Map();
  for (const pacienteId of pacienteIds) {
    const pacienteBase = pacientesPorId.get(pacienteId);
    if (!pacienteBase) continue;
    try {
      const resolvido = await resolverConfiguracaoFinanceira(pacienteId, pacienteBase);
      pacientesFatPorId.set(pacienteId, sobrescreverCamposLegados(pacienteBase, resolvido));
      configFatPorPaciente.set(pacienteId, {
        contratoId: resolvido?.contrato?.id || null,
        config: resolvido?.config || null,
      });
    } catch (e) {
      // Fail-open: cai no próprio cadastro do paciente (mesmo padrão de
      // AtendimentoFormModal/Workflow) — nunca bloqueia a apuração.
      pacientesFatPorId.set(pacienteId, pacienteBase);
    }
  }

  return { pacientesFatPorId, pacientesPorId, configFatPorPaciente };
}

/** Pré-resolve, para PAGAMENTO, vínculos ativos + cadastro das cuidadoras envolvidas. */
async function _resolverContextoPagamento(profissionalIds) {
  const [vinculos, cuidadoras] = await Promise.all([
    profissionalIds.length ? cuidadorasSvc.listarVinculos({ filter: 'ativo = true' }) : Promise.resolve([]),
    Promise.all(profissionalIds.map(id => cuidadorasSvc.buscarPorId(id).catch(() => null))),
  ]);
  return {
    vinculos,
    cuidadorasPorId: new Map(cuidadoras.filter(Boolean).map(c => [c.id, c])),
  };
}

/**
 * GL-002-R1 (GL002-FIN-003) — data de vencimento do Recebimento a partir do
 * período da Competência e da config de faturamento. Regras suportadas:
 *   • `mesmo_ciclo`      → vencimento no mês do fim do período;
 *   • `mes_subsequente`  → mês seguinte (PADRÃO quando ausente/desconhecida —
 *     e base segura para `offset_dias`/`data_fixa`, ainda não modeladas aqui).
 * O dia é `config.dia_vencimento`, limitado ao último dia do mês-alvo (evita
 * "31/02"). Retorna "YYYY-MM-DD" ou null (sem config/dia válido → sem
 * vencimento, e o Recebimento nasce sem alerta falso — ver GL002-ALT-002).
 */
export function _calcularDataVencimento(competencia, config) {
  if (!config) return null;
  const dia = Number(config.dia_vencimento);
  if (!Number.isFinite(dia) || dia < 1 || dia > 31) return null;
  const partes = String(competencia?.data_fim || '').slice(0, 10).split('-').map(Number);
  if (partes.length !== 3 || partes.some((n) => !Number.isFinite(n) || n <= 0)) return null;
  let [ano, mes] = partes; // mes 1..12
  const regra = config.competencia_vencimento || 'mes_subsequente';
  if (regra !== 'mesmo_ciclo') {
    mes += 1;
    if (mes > 12) { mes = 1; ano += 1; }
  }
  const ultimoDiaDoMes = new Date(ano, mes, 0).getDate();
  const diaFinal = Math.min(dia, ultimoDiaDoMes);
  return `${ano}-${String(mes).padStart(2, '0')}-${String(diaFinal).padStart(2, '0')}`;
}

/**
 * Apura financeiramente uma Competência pelo seu id. Ponto de entrada
 * oficial deste domínio — não persiste, não fecha, não gera snapshot.
 *
 * @param {string} competenciaId
 * @returns {Promise<ReturnType<typeof apurarCompetencia> & {excluidos: object[]}>}
 */
export async function apurarCompetenciaPorId(competenciaId) {
  // TASK-FIN-021: única fonte de seleção — a apuração NUNCA repete a lógica
  // de elegibilidade, apenas consome `elegiveis`.
  const { competencia, elegiveis, excluidos } = await buscarAtendimentosDaCompetencia(competenciaId);

  let contexto = {};

  if (competencia.tipo === TIPOS_COMPETENCIA.FATURAMENTO) {
    const pacienteIds = [...new Set(elegiveis.map(a => a.paciente_id).filter(Boolean))];
    contexto = await _resolverContextoFaturamento(pacienteIds);
    // GL-002-R1 (GL002-FIN-003): congela, por paciente, contrato_id + a
    // data de vencimento derivada do período da Competência e da config
    // (dia_vencimento/competencia_vencimento). O valor entra no snapshot e é
    // apenas copiado por `competenciaGeracaoFinanceira.montarRecebimentos`
    // (que permanece puro, sem novas consultas).
    const dadosContratuaisPorPaciente = new Map();
    for (const [pacId, info] of (contexto.configFatPorPaciente || new Map())) {
      dadosContratuaisPorPaciente.set(pacId, {
        contratoId: info.contratoId || null,
        dataVencimento: _calcularDataVencimento(competencia, info.config),
      });
    }
    contexto = { ...contexto, dadosContratuaisPorPaciente };
  } else if (competencia.tipo === TIPOS_COMPETENCIA.PAGAMENTO) {
    const profissionalIds = [...new Set(
      elegiveis.flatMap(a => [a.cuidadora_diurno_id, a.cuidadora_noturno_id]).filter(Boolean)
    )];
    contexto = await _resolverContextoPagamento(profissionalIds);
  }

  const resultado = apurarCompetencia(competencia, elegiveis, contexto);

  // Transparência: quem consumir a apuração também sabe o que ficou de fora
  // e por quê (vindo do resolver, sem reprocessar nada aqui).
  return { ...resultado, excluidos };
}
