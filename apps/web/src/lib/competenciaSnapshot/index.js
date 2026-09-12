/**
 * competenciaSnapshot
 * TASK-FIN-023 — Snapshot imutável e versionado da Competência.
 *
 * Responsabilidade EXCLUSIVA: congelar, em uma estrutura autocontida e
 * verificável, o resultado JÁ PRODUZIDO por `competenciaApuracaoService`
 * (TASK-FIN-022). É PROIBIDO, e este módulo nunca faz: recalcular
 * faturamento, recalcular pagamento, buscar atendimentos novamente, consultar
 * contratos novamente, consultar configurações novamente. A "lista completa
 * de atendimentos" exigida pelo Snapshot é extraída dos `detalhes` que
 * `competenciaApuracao` já produziu por paciente/profissional (TASK-FIN-022)
 * — apenas achatada (flatten) em um único array, nunca recalculada.
 *
 * Pureza: sem IO, sem PocketBase, sem React, sem Workflow, sem gravação —
 * mesmo contrato de pureza de competenciaEngine/competenciaResolver/
 * competenciaApuracao. Quem persiste é `competenciaSnapshotService.js`.
 */

import { TIPOS_COMPETENCIA } from '@/lib/competenciaEngine';

export const CODIGOS_CS = Object.freeze({
  CS001: 'CS001', // resultado de apuração ausente/inválido
  CS002: 'CS002', // versão ausente ou inválida
});

const VERSAO_FORMATO_HASH = 'djb2';

// ─── Hash determinístico (checksum de integridade — não criptográfico) ──────
//
// Objetivo: detectar alteração/corrupção acidental do conteúdo persistido
// (`validarIntegridade`) — é o "checksum (ou hash) do conteúdo, se considerar
// adequado" pedido pela tarefa. NÃO é uma garantia criptográfica; não requer
// dependência externa (crypto.subtle é assíncrono, quebraria a pureza deste
// módulo) — djb2 é determinístico e suficiente para o propósito de detecção
// de drift/corrupção, não de prova de autenticidade.

/** Serializa um valor com chaves ordenadas — hash não depende da ordem de
 * inserção das chaves em memória (JSON.stringify não garante isso sozinho). */
function _canonicalStringify(valor) {
  if (Array.isArray(valor)) {
    return '[' + valor.map(_canonicalStringify).join(',') + ']';
  }
  if (valor && typeof valor === 'object') {
    const chaves = Object.keys(valor).sort();
    return '{' + chaves.map(k => JSON.stringify(k) + ':' + _canonicalStringify(valor[k])).join(',') + '}';
  }
  return JSON.stringify(valor);
}

function _hash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  }
  return `${VERSAO_FORMATO_HASH}:${h.toString(16)}`;
}

function _hashDados(dados) {
  return _hash(_canonicalStringify(dados));
}

// ─── Extração dos dados congelados (nunca recalcula, só achata) ────────────

function _extrairAtendimentosFaturamento(pacientes = []) {
  const linhas = [];
  for (const p of pacientes) {
    for (const d of (p.detalhes || [])) {
      linhas.push({
        atendimentoId: d.atendimentoId,
        data: d.data,
        pacienteId: p.pacienteId,
        valor: d.valor,
        origem: d.origem,
      });
    }
  }
  return linhas;
}

function _extrairAtendimentosPagamento(profissionais = []) {
  const linhas = [];
  for (const pr of profissionais) {
    for (const d of (pr.detalhes || [])) {
      linhas.push({
        atendimentoId: d.atendimentoId,
        data: d.data,
        profissionalId: pr.profissionalId,
        turno: d.turno,
        valor: d.valor,
        origem: d.origem,
      });
    }
  }
  return linhas;
}

// ─── API pública ────────────────────────────────────────────────────────────

/**
 * Congela o resultado de uma apuração (retorno EXATO de
 * `competenciaApuracaoService.apurarCompetenciaPorId`) em um Snapshot
 * imutável. Pura — não persiste (responsabilidade de
 * `competenciaSnapshotService`).
 *
 * @param {{competencia:object, faturamento:object|null, pagamento:object|null,
 *          indicadores:object, excluidos:object[]}} apuracaoResultado
 * @param {{ versao:number, geradoPor?:string|null, origem?:string|null }} meta
 * @returns {{ok:true, dados:object} | {ok:false, erro:{codigo,mensagem}}}
 */
export function gerarSnapshot(apuracaoResultado, meta = {}) {
  if (!apuracaoResultado || !apuracaoResultado.competencia) {
    return {
      ok: false,
      erro: {
        codigo: CODIGOS_CS.CS001,
        mensagem: 'Resultado de apuração ausente ou inválido — o Snapshot só pode ser gerado a partir do retorno de competenciaApuracaoService.apurarCompetenciaPorId.',
      },
    };
  }

  const { versao, geradoPor = null, origem = null } = meta;
  if (!Number.isInteger(versao) || versao < 1) {
    return {
      ok: false,
      erro: { codigo: CODIGOS_CS.CS002, mensagem: 'versao é obrigatória e deve ser um inteiro >= 1.' },
    };
  }

  const { competencia, faturamento, pagamento, indicadores, excluidos } = apuracaoResultado;

  // Lista completa de atendimentos — achatada dos `detalhes` que a apuração
  // (TASK-FIN-022) já produziu; nunca recalculada, nunca buscada de novo.
  let atendimentos = [];
  if (competencia.tipo === TIPOS_COMPETENCIA.FATURAMENTO) {
    atendimentos = _extrairAtendimentosFaturamento(faturamento?.pacientes);
  } else if (competencia.tipo === TIPOS_COMPETENCIA.PAGAMENTO) {
    atendimentos = _extrairAtendimentosPagamento(pagamento?.profissionais);
  }

  const pacientes = (faturamento?.pacientes || []).map(p => ({
    pacienteId: p.pacienteId,
    nome: p.nome,
    quantidadeAtendimentos: p.quantidadeAtendimentos,
    totalBruto: p.totalBruto,
    // GL-002-R1 (GL002-FIN-003): contrato + vencimento congelados p/ montarRecebimentos.
    contratoId: p.contratoId || null,
    dataVencimento: p.dataVencimento || null,
  }));

  const profissionais = (pagamento?.profissionais || []).map(p => ({
    profissionalId: p.profissionalId,
    nome: p.nome,
    quantidadeTurnos: p.quantidadeTurnos,
    total: p.total,
  }));

  const dados = {
    atendimentos,
    pacientes,
    profissionais,
    faturamento: faturamento ? { totalBruto: faturamento.totalBruto, totalLiquido: faturamento.totalLiquido } : null,
    pagamento: pagamento ? { total: pagamento.total } : null,
    indicadores: indicadores || null,
    excluidos: excluidos || [],
  };

  const snapshot = {
    competencia_id: competencia.id,
    tipo: competencia.tipo,
    periodo_inicio: competencia.data_inicio,
    periodo_fim: competencia.data_fim,
    status_competencia_no_momento: competencia.status || null,
    versao,
    gerado_por: geradoPor,
    origem,
    dados,
    hash: _hashDados(dados),
  };

  return { ok: true, dados: snapshot };
}

/**
 * Valida a CONSISTÊNCIA ESTRUTURAL de um Snapshot já montado. Nunca recalcula
 * a partir de atendimentos/contratos/configurações — confere apenas se a
 * soma dos valores individuais já congelados bate com os totais já
 * congelados (aritmética interna do próprio Snapshot, não uma nova apuração).
 */
export function validarSnapshot(snapshot) {
  const problemas = [];

  if (!snapshot || typeof snapshot !== 'object') {
    return { valido: false, problemas: ['Snapshot ausente ou não é um objeto.'] };
  }

  for (const campo of ['competencia_id', 'tipo', 'versao', 'periodo_inicio', 'periodo_fim', 'dados']) {
    if (snapshot[campo] === undefined || snapshot[campo] === null) {
      problemas.push(`Campo obrigatório ausente: ${campo}.`);
    }
  }

  if (snapshot.tipo && !Object.values(TIPOS_COMPETENCIA).includes(snapshot.tipo)) {
    problemas.push(`tipo desconhecido: "${snapshot.tipo}".`);
  }

  if (snapshot.versao !== undefined && (!Number.isInteger(snapshot.versao) || snapshot.versao < 1)) {
    problemas.push(`versao inválida: "${snapshot.versao}".`);
  }

  const dados = snapshot.dados || {};

  if (dados.faturamento) {
    const somaIndividual = Math.round(
      (dados.atendimentos || [])
        .filter(a => a.pacienteId != null)
        .reduce((soma, a) => soma + (Number(a.valor) || 0), 0) * 100
    ) / 100;
    const diferenca = Math.round((somaIndividual - dados.faturamento.totalBruto) * 100) / 100;
    if (Math.abs(diferenca) > 0.01) {
      problemas.push(`Soma dos valores individuais de faturamento (${somaIndividual}) não confere com totalBruto congelado (${dados.faturamento.totalBruto}).`);
    }
  }

  if (dados.pagamento) {
    const somaIndividual = Math.round(
      (dados.atendimentos || [])
        .filter(a => a.profissionalId != null)
        .reduce((soma, a) => soma + (Number(a.valor) || 0), 0) * 100
    ) / 100;
    const diferenca = Math.round((somaIndividual - dados.pagamento.total) * 100) / 100;
    if (Math.abs(diferenca) > 0.01) {
      problemas.push(`Soma dos valores individuais de pagamento (${somaIndividual}) não confere com total congelado (${dados.pagamento.total}).`);
    }
  }

  return { valido: problemas.length === 0, problemas };
}

/**
 * Recalcula o hash a partir de `snapshot.dados` e compara com `snapshot.hash`
 * já persistido — detecta alteração/corrupção do conteúdo gravado após a
 * geração. Distinto de `validarSnapshot` (que valida consistência de regra,
 * não integridade de armazenamento).
 */
export function validarIntegridade(snapshot) {
  if (!snapshot || !snapshot.dados) {
    return { integro: false, motivo: 'Snapshot ou snapshot.dados ausente.' };
  }
  const hashAtual = _hashDados(snapshot.dados);
  if (hashAtual !== snapshot.hash) {
    return {
      integro: false,
      motivo: `Hash não confere — esperado "${snapshot.hash}", calculado "${hashAtual}". O conteúdo pode ter sido alterado após a geração.`,
    };
  }
  return { integro: true, motivo: null };
}

/**
 * Compara duas versões de Snapshot da MESMA Competência (ex.: antes/depois de
 * uma reabertura) e reporta o que mudou — puramente informativo, não decide
 * qual versão é "correta" (isso é decisão de negócio, fora deste engine).
 */
export function compararSnapshots(snapshotA, snapshotB) {
  if (!snapshotA || !snapshotB) {
    return { comparavel: false, motivo: 'Ambos os snapshots são obrigatórios para comparação.' };
  }
  if (snapshotA.competencia_id !== snapshotB.competencia_id) {
    return { comparavel: false, motivo: 'Snapshots pertencem a Competências diferentes.' };
  }

  const diferencas = [];
  const dadosA = snapshotA.dados || {};
  const dadosB = snapshotB.dados || {};

  const compararCampo = (label, valorA, valorB) => {
    if (JSON.stringify(valorA) !== JSON.stringify(valorB)) {
      diferencas.push({ campo: label, versaoAnterior: valorA, versaoNova: valorB });
    }
  };

  compararCampo('faturamento.totalBruto', dadosA.faturamento?.totalBruto ?? null, dadosB.faturamento?.totalBruto ?? null);
  compararCampo('faturamento.totalLiquido', dadosA.faturamento?.totalLiquido ?? null, dadosB.faturamento?.totalLiquido ?? null);
  compararCampo('pagamento.total', dadosA.pagamento?.total ?? null, dadosB.pagamento?.total ?? null);
  compararCampo('indicadores.quantidadeAtendimentos', dadosA.indicadores?.quantidadeAtendimentos ?? null, dadosB.indicadores?.quantidadeAtendimentos ?? null);
  compararCampo('indicadores.quantidadePacientes', dadosA.indicadores?.quantidadePacientes ?? null, dadosB.indicadores?.quantidadePacientes ?? null);
  compararCampo('indicadores.quantidadeProfissionais', dadosA.indicadores?.quantidadeProfissionais ?? null, dadosB.indicadores?.quantidadeProfissionais ?? null);
  compararCampo('quantidadeAtendimentosCongelados', (dadosA.atendimentos || []).length, (dadosB.atendimentos || []).length);

  return {
    comparavel: true,
    versaoAnterior: snapshotA.versao,
    versaoNova: snapshotB.versao,
    mudou: diferencas.length > 0,
    diferencas,
  };
}
