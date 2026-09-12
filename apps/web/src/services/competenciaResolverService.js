/**
 * competenciaResolverService.js
 * TASK-FIN-021 (EPIC-FIN Fase 2) — camada de IO do resolver de pertencimento.
 *
 * Responsabilidade: buscar tudo o que `competenciaResolver` precisa (já
 * resolvido em memória) e delegar a decisão inteira ao módulo puro — nunca
 * reimplementa nenhuma regra de pertencimento aqui. Nenhum cálculo
 * financeiro, nenhuma soma, nenhum snapshot, nenhum fechamento de
 * competência — apenas leitura.
 */

import { competencias as competenciasDAL } from './financeiroService';
import { configFaturamento as cfSvc } from './financeiroService';
import * as atendSvc from './atendimentosService';
import { contratos as contratosSvc } from './contratosService';
import * as cuidadorasSvc from './cuidadorasService';
import {
  resolverAtendimentosElegiveis,
  validarPertencimento as engineValidarPertencimento,
  explicarMotivoExclusao,
} from '@/lib/competenciaResolver';

/**
 * Monta o contexto de dados já buscados que `competenciaResolver` precisa
 * para decidir pertencimento — uma única leitura em lote por tipo de dado,
 * nunca uma consulta por atendimento (evita N+1).
 */
async function _buscarContexto(competencia, atendimentos) {
  const pacienteIds  = [...new Set(atendimentos.map(a => a.paciente_id).filter(Boolean))];
  const cuidadoraIds = [...new Set(
    atendimentos.flatMap(a => [a.cuidadora_diurno_id, a.cuidadora_noturno_id]).filter(Boolean)
  )];

  // CORREÇÃO 03 (BUG-E2E-007, perf — missão §32): a busca de competências
  // candidatas a "irmã fechada" (usada pelo engine, ver competenciaResolver
  // passo 3) era `tipo = X && id != Y` — TODAS as Competências daquele tipo
  // já existentes no sistema inteiro, sem nenhum recorte por período. Como
  // o engine só considera uma competência candidata quando seu período
  // SOBREPÕE o período do atendimento (dentro do período da própria
  // `competencia`), acrescentar esse mesmo recorte na query elimina
  // trazer, sob crescimento futuro (centenas/milhares de clientes),
  // Competências de meses completamente diferentes que o engine descartaria
  // de qualquer forma — reduz linhas trafegadas sem alterar nenhum
  // resultado (a decisão continua 100% no engine puro).
  const _dataInicioComp = String(competencia.data_inicio).slice(0, 10);
  const _dataFimComp = String(competencia.data_fim).slice(0, 10);

  const [contratosTodos, vinculos, cuidadorasEncontradas, competenciasExistentes] = await Promise.all([
    pacienteIds.length
      ? contratosSvc.listar({ filter: pacienteIds.map(id => `paciente_id = "${id}"`).join(' || ') })
      : Promise.resolve([]),
    cuidadoraIds.length
      ? cuidadorasSvc.listarVinculos({ filter: 'ativo = true' })
      : Promise.resolve([]),
    cuidadoraIds.length
      ? Promise.all(cuidadoraIds.map(id => cuidadorasSvc.buscarPorId(id).catch(() => null)))
      : Promise.resolve([]),
    competenciasDAL.listar({
      filter: `tipo = "${competencia.tipo}" && id != "${competencia.id}" && data_inicio <= "${_dataFimComp} 23:59:59" && data_fim >= "${_dataInicioComp} 00:00:00"`,
    }),
  ]);

  const contratosPorPaciente = new Map();
  for (const c of contratosTodos) {
    const lista = contratosPorPaciente.get(c.paciente_id) || [];
    lista.push(c);
    contratosPorPaciente.set(c.paciente_id, lista);
  }

  const contratoIds = contratosTodos.map(c => c.id);
  const configsTodos = contratoIds.length
    ? await cfSvc.listarPorContratos(contratoIds.map(id => `contrato_id = "${id}"`).join(' || '))
    : [];
  const configsFaturamentoPorContrato = new Map();
  for (const cf of configsTodos) {
    const lista = configsFaturamentoPorContrato.get(cf.contrato_id) || [];
    lista.push(cf);
    configsFaturamentoPorContrato.set(cf.contrato_id, lista);
  }

  const cuidadorasPorId = new Map(cuidadorasEncontradas.filter(Boolean).map(c => [c.id, c]));

  return { contratosPorPaciente, configsFaturamentoPorContrato, vinculos, cuidadorasPorId, competenciasExistentes };
}

/**
 * Busca todos os atendimentos elegíveis (e os excluídos, com motivo) para
 * uma Competência. Ponto de entrada principal deste domínio — a lista
 * `elegiveis` é o que a Fase 3 (apuração) deverá consumir, sem refazer
 * nenhuma seleção.
 *
 * @param {string} competenciaId
 * @returns {Promise<{ competencia:object, elegiveis:object[], excluidos:object[] }>}
 */
export async function buscarAtendimentosDaCompetencia(competenciaId) {
  const competencia = await competenciasDAL.buscarPorId(competenciaId);

  // CERT-FIN-001 (achado crítico, corrigido): `competencia.data_inicio`/
  // `data_fim` chegam do PocketBase já como timestamp completo
  // ("2030-03-12 00:00:00.000Z" — campo tipo "date"), não como "YYYY-MM-DD"
  // puro. O código concatenava esse valor diretamente com sufixos de hora
  // (" 00:00:00"/" 23:59:59"), produzindo um filtro malformado
  // ("2030-03-12 00:00:00.000Z 00:00:00"). Com o período-padrão largo usado
  // nos testes (mês inteiro) isso passava despercebido — o próprio
  // `competenciaResolver` (engine puro) já normaliza datas com um simples
  // `String(v).slice(0, 10)` antes de comparar; replicado aqui para o filtro
  // de busca real, eliminando a causa raiz sem alterar nenhuma regra de
  // negócio.
  const dataInicio = String(competencia.data_inicio).slice(0, 10);
  const dataFim = String(competencia.data_fim).slice(0, 10);
  const atendimentos = await atendSvc.listar(5000, {
    filter: `data >= "${dataInicio} 00:00:00" && data <= "${dataFim} 23:59:59"`,
  });

  const contexto = await _buscarContexto(competencia, atendimentos);
  const { elegiveis, excluidos } = resolverAtendimentosElegiveis(competencia, atendimentos, contexto);

  return { competencia, elegiveis, excluidos };
}

/**
 * Valida o pertencimento de UM atendimento específico a uma Competência
 * específica — útil para telas/depuração pontual, sem buscar o período
 * inteiro.
 *
 * @param {string} atendimentoId
 * @param {string} competenciaId
 */
export async function validarPertencimento(atendimentoId, competenciaId) {
  const [atendimento, competencia] = await Promise.all([
    atendSvc.buscarPorId(atendimentoId),
    competenciasDAL.buscarPorId(competenciaId),
  ]);

  const contexto = await _buscarContexto(competencia, [atendimento]);
  return engineValidarPertencimento(atendimento, competencia, contexto);
}

/**
 * Lista, com explicação textual, todos os atendimentos excluídos de uma
 * Competência — não esconde nenhuma exclusão.
 *
 * @param {string} competenciaId
 * @returns {Promise<{atendimentoId:string, motivo:string, detalhe:string, explicacao:string}[]>}
 */
export async function explicarExclusoes(competenciaId) {
  const { excluidos } = await buscarAtendimentosDaCompetencia(competenciaId);
  return excluidos.map(e => ({ ...e, explicacao: explicarMotivoExclusao(e.motivo) }));
}
