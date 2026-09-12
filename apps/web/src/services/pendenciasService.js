/**
 * pendenciasService.js — Serviço central da Central de Pendências Operacionais.
 *
 * Responsável por toda a lógica de CRUD e workflow da coleção `pendencias_operacionais`.
 * Nenhuma lógica de pendências deve existir nas páginas — tudo centralizado aqui.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * FLUXO:
 *   Saúde do Sistema → gerarPendenciasDeFindings() → pendencias_operacionais
 *   → atualizarStatus() → {em_andamento | resolvida | ignorada}
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * DEDUPLICAÇÃO:
 *   Chave = "{categoria}::{entidade_id}" (ex: "operacional::pacientes_sem_contrato")
 *   Se existir pendência aberta ou em_andamento com a mesma chave, não cria nova.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WORKFLOW DE STATUS:
 *   aberta → em_andamento → resolvida
 *   aberta → ignorada
 *   resolvida / ignorada → aberta   (reabertura)
 *
 * Todo status change é registrado em historico_status (imutável — nunca apagado).
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * USO:
 *   import {
 *     fetchPendencias, gerarPendenciasDeFindings, atualizarStatus,
 *     contarPorSeveridade, criarPendenciaManual,
 *     SEVERIDADE_META, STATUS_META, CATEGORIA_META_PEND,
 *   } from '@/services/pendenciasService';
 */

import pb from '@/lib/pocketbaseClient';

// ── Mapeamento de severidade: systemHealthService → coleção ──────────────────
// systemHealthService usa 'critico'/'alto'/'medio'/'baixo'
// A coleção usa 'critica'/'alta'/'media'/'baixa'
const HEALTH_TO_COLECAO = {
  critico: 'critica',
  alto:    'alta',
  medio:   'media',
  baixo:   'baixa',
};

// ── Metadados de severidade para exibição ─────────────────────────────────────
export const SEVERIDADE_META = {
  critica: { label: 'Crítica', order: 0, color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5', badgeCls: 'bg-red-100 text-red-800 border-red-200' },
  alta:    { label: 'Alta',    order: 1, color: '#D97706', bg: '#FFFBEB', border: '#FCD34D', badgeCls: 'bg-amber-100 text-amber-800 border-amber-200' },
  media:   { label: 'Média',   order: 2, color: '#2563EB', bg: '#EFF6FF', border: '#93C5FD', badgeCls: 'bg-blue-100 text-blue-800 border-blue-200' },
  baixa:   { label: 'Baixa',   order: 3, color: '#6B7280', bg: '#F9FAFB', border: '#D1D5DB', badgeCls: 'bg-gray-100 text-gray-700 border-gray-200' },
};

// ── Metadados de status para exibição ────────────────────────────────────────
export const STATUS_META = {
  aberta:       { label: 'Aberta',      color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5', badgeCls: 'bg-red-50 text-red-700 border-red-200' },
  em_andamento: { label: 'Em andamento', color: '#D97706', bg: '#FFFBEB', border: '#FCD34D', badgeCls: 'bg-amber-50 text-amber-700 border-amber-200' },
  resolvida:    { label: 'Resolvida',   color: '#059669', bg: '#F0FDF4', border: '#6EE7B7', badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ignorada:     { label: 'Ignorada',    color: '#6B7280', bg: '#F9FAFB', border: '#D1D5DB', badgeCls: 'bg-gray-50 text-gray-500 border-gray-200' },
};

// ── Metadados de categoria para exibição ─────────────────────────────────────
export const CATEGORIA_META_PEND = {
  comercial:   { label: 'Comercial',   color: '#7C3AED', bg: '#F5F3FF' },
  operacional: { label: 'Operacional', color: '#0369A1', bg: '#F0F9FF' },
  financeiro:  { label: 'Financeiro',  color: '#059669', bg: '#F0FDF4' },
  gerencial:   { label: 'Gerencial',   color: '#D97706', bg: '#FFFBEB' },
  sistema:     { label: 'Sistema',     color: '#6B7280', bg: '#F9FAFB' },
};

// ── Transições de status permitidas ──────────────────────────────────────────
export const TRANSICOES_PERMITIDAS = {
  aberta:       ['em_andamento', 'ignorada'],
  em_andamento: ['resolvida', 'aberta'],    // aberta = reabrir
  resolvida:    ['aberta'],                  // aberta = reabrir
  ignorada:     ['aberta'],                  // aberta = reabrir
};

// ── Coleção PocketBase ────────────────────────────────────────────────────────
const COLECAO = 'pendencias_operacionais';

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS INTERNOS
// ─────────────────────────────────────────────────────────────────────────────

/** Monta a entrada de histórico de status. */
const novaEntradaHistorico = (status, observacao = '', autor = '') => ({
  status,
  data: new Date().toISOString(),
  observacao: observacao || '',
  autor: autor || 'Sistema',
});

/** Converte o array historico_status de uma pendência para objeto JS. */
const parseHistorico = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try { return JSON.parse(raw); } catch { return []; }
};

// ─────────────────────────────────────────────────────────────────────────────
// API PÚBLICA
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Busca pendências com filtros e paginação.
 *
 * @param {Object} filtros
 * @param {string}  filtros.status        — 'aberta' | 'em_andamento' | 'resolvida' | 'ignorada' | 'ativos' | 'todos'
 * @param {string}  filtros.categoria     — chave da categoria ou 'todos'
 * @param {string}  filtros.severidade    — chave da severidade ou 'todos'
 * @param {string}  filtros.responsavel   — texto livre
 * @param {string}  filtros.search        — texto livre (busca no título e descrição)
 * @param {number}  filtros.page          — página (1-based)
 * @param {number}  filtros.pageSize      — itens por página (padrão: 20)
 * @param {string}  filtros.sort          — campo de ordenação (padrão: '-created')
 * @returns {Promise<PocketBase.ListResult>}
 */
export const fetchPendencias = async ({
  status = 'ativos',
  categoria = 'todos',
  severidade = 'todos',
  responsavel = '',
  search = '',
  page = 1,
  pageSize = 20,
  sort = '-created',
} = {}) => {
  const partes = [];

  // Status
  if (status === 'ativos') {
    partes.push('(status = "aberta" || status = "em_andamento")');
  } else if (status && status !== 'todos') {
    partes.push(`status = "${status}"`);
  }

  if (categoria && categoria !== 'todos') partes.push(`categoria = "${categoria}"`);
  if (severidade && severidade !== 'todos') partes.push(`severidade = "${severidade}"`);
  if (responsavel) partes.push(`responsavel ~ "${responsavel}"`);
  if (search) partes.push(`(titulo ~ "${search}" || descricao ~ "${search}")`);

  return pb.collection(COLECAO).getList(page, pageSize, {
    filter: partes.join(' && '),
    sort,
    $autoCancel: false,
  });
};

/**
 * Conta pendências agrupadas por severidade (apenas abertas + em_andamento).
 * Usado pelo Dashboard e pelo header da página de Pendências.
 *
 * @returns {Promise<{ critica: number, alta: number, media: number, baixa: number, total: number }>}
 */
export const contarPorSeveridade = async () => {
  try {
    const items = await pb.collection(COLECAO).getFullList({
      filter: '(status = "aberta" || status = "em_andamento")',
      fields: 'id,severidade',
      $autoCancel: false,
    });

    const counts = { critica: 0, alta: 0, media: 0, baixa: 0, total: 0 };
    for (const item of items) {
      if (counts[item.severidade] !== undefined) counts[item.severidade]++;
      counts.total++;
    }
    return counts;
  } catch {
    return { critica: 0, alta: 0, media: 0, baixa: 0, total: 0 };
  }
};

/**
 * Cria pendências a partir dos findings da Saúde do Sistema.
 * Aplica regra de deduplicação: não cria nova se já existe pendência
 * aberta ou em_andamento com a mesma chave_dedup.
 *
 * @param {Finding[]} findings — array retornado por runHealthCheck()
 * @param {string}    autor    — nome de quem está gerando (ex: 'Administrador')
 * @returns {Promise<{ criadas: number, ignoradas: number, erros: number }>}
 */
export const gerarPendenciasDeFindings = async (findings, autor = 'Auditoria Automática') => {
  if (!findings?.length) return { criadas: 0, ignoradas: 0, erros: 0 };

  let criadas = 0;
  let ignoradas = 0;
  let erros = 0;

  for (const finding of findings) {
    try {
      const chave = `${finding.category}::${finding.id}`;

      // Verificar se já existe pendência ativa com essa chave
      const existentes = await pb.collection(COLECAO).getList(1, 1, {
        filter: `chave_dedup = "${chave}" && (status = "aberta" || status = "em_andamento")`,
        fields: 'id,status',
        $autoCancel: false,
      });

      if (existentes.items.length > 0) {
        ignoradas++;
        continue;
      }

      // Mapear severidade: systemHealthService → coleção
      const severidade = HEALTH_TO_COLECAO[finding.severity] || 'media';

      // Montar descrição com itens afetados
      let descricao = finding.description || '';
      if (finding.items?.length > 0) {
        const lista = finding.items.slice(0, 15).map(i => `• ${i.label}: ${i.detail}`).join('\n');
        descricao += `\n\nRegistros afetados (${finding.count}):\n${lista}`;
        if (finding.count > finding.items.length) {
          descricao += `\n... e mais ${finding.count - finding.items.length} registro(s).`;
        }
      }

      const historico = [novaEntradaHistorico('aberta', 'Gerada automaticamente via Saúde do Sistema.', autor)];

      await pb.collection(COLECAO).create({
        titulo:           finding.title,
        descricao:        descricao.trim(),
        categoria:        finding.category,
        severidade,
        origem:           'auditoria',
        entidade_tipo:    finding.category,
        entidade_id:      finding.id,
        rota:             finding.route || '',
        rota_label:       finding.routeLabel || 'Corrigir',
        responsavel:      '',
        status:           'aberta',
        chave_dedup:      chave,
        historico_status: historico,
        count_afetados:   finding.count || 0,
      }, { $autoCancel: false });

      criadas++;
    } catch (e) {
      console.warn('[pendenciasService] Erro ao criar pendência:', finding?.id, e?.message);
      erros++;
    }
  }

  return { criadas, ignoradas, erros };
};

/**
 * Atualiza o status de uma pendência e registra no histórico.
 * Valida que a transição é permitida antes de aplicar.
 *
 * @param {string} id           — ID da pendência no PocketBase
 * @param {string} novoStatus   — 'aberta' | 'em_andamento' | 'resolvida' | 'ignorada'
 * @param {string} observacao   — nota sobre a mudança (opcional)
 * @param {string} autor        — nome de quem fez a mudança
 * @returns {Promise<Record>}
 * @throws {Error} se a transição não for permitida
 */
export const atualizarStatus = async (id, novoStatus, observacao = '', autor = 'Usuário') => {
  // Buscar registro atual
  const pendencia = await pb.collection(COLECAO).getOne(id, { $autoCancel: false });
  const statusAtual = pendencia.status;

  // Validar transição
  const permitidos = TRANSICOES_PERMITIDAS[statusAtual] ?? [];
  if (!permitidos.includes(novoStatus)) {
    throw new Error(`Transição não permitida: "${statusAtual}" → "${novoStatus}". Permitidas: ${permitidos.join(', ')}`);
  }

  // Montar update
  const historicoAtual = parseHistorico(pendencia.historico_status);
  const historicoAtualizado = [...historicoAtual, novaEntradaHistorico(novoStatus, observacao, autor)];

  const isTerminal = novoStatus === 'resolvida' || novoStatus === 'ignorada';
  const updateData = {
    status:           novoStatus,
    historico_status: historicoAtualizado,
    observacoes:      observacao || pendencia.observacoes || '',
  };

  if (isTerminal) {
    updateData.data_resolucao = new Date().toISOString();
  } else if (novoStatus === 'aberta') {
    // Reabertura: limpar data de resolução
    updateData.data_resolucao = '';
  }

  return pb.collection(COLECAO).update(id, updateData, { $autoCancel: false });
};

/**
 * Cria uma pendência manual (não originada de auditoria).
 *
 * @param {Object} data
 * @param {string} data.titulo       — obrigatório
 * @param {string} data.descricao    — opcional
 * @param {string} data.categoria    — enum
 * @param {string} data.severidade   — enum
 * @param {string} data.rota         — opcional
 * @param {string} data.rota_label   — opcional
 * @param {string} data.responsavel  — opcional
 * @param {string} autor             — nome de quem criou
 * @returns {Promise<Record>}
 */
export const criarPendenciaManual = async (data, autor = 'Usuário') => {
  const chave = `manual::${data.titulo?.toLowerCase().replace(/\s+/g, '_').slice(0, 40)}_${Date.now()}`;
  const historico = [novaEntradaHistorico('aberta', 'Criada manualmente.', autor)];

  return pb.collection(COLECAO).create({
    titulo:           data.titulo || 'Pendência sem título',
    descricao:        data.descricao || '',
    categoria:        data.categoria || 'sistema',
    severidade:       data.severidade || 'media',
    origem:           'manual',
    entidade_tipo:    'manual',
    entidade_id:      '',
    rota:             data.rota || '',
    rota_label:       data.rota_label || '',
    responsavel:      data.responsavel || '',
    status:           'aberta',
    chave_dedup:      chave,
    historico_status: historico,
    count_afetados:   0,
  }, { $autoCancel: false });
};

/**
 * Busca uma pendência por ID (com histórico).
 */
export const buscarPendenciaPorId = async (id) =>
  pb.collection(COLECAO).getOne(id, { $autoCancel: false });

/**
 * Atualiza apenas o campo responsavel de uma pendência.
 */
export const atualizarResponsavel = async (id, responsavel) =>
  pb.collection(COLECAO).update(id, { responsavel }, { $autoCancel: false });
