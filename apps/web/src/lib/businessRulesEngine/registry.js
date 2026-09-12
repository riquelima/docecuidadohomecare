/**
 * businessRulesEngine/registry.js
 *
 * Registro local das regras de negócio do BRE.
 * ZERO imports — leaf node da árvore de dependências.
 *
 * FUNÇÃO DUPLA:
 *   1. Definição das regras com metadados (código, nome, prioridade, categoria)
 *   2. Implementação local de cada regra como função avaliadora pura
 *
 * PRINCÍPIO: Nenhuma string de decisão espalhada no código.
 *            Toda regra tem um código BR-NNN único e documentado aqui.
 *
 * HIERARQUIA:
 *   - O banco PocketBase (coleção `regras_negocio`) é a fonte de verdade para
 *     metadados (nome, descrição, ativo, prioridade).
 *   - Este registry é o FALLBACK local quando o banco não está disponível,
 *     e também o executor das funções de avaliação.
 *
 * Para adicionar uma nova regra:
 *   1. Adicionar entrada em REGRAS_LOCAIS com o código BR-NNN
 *   2. Implementar a função avaliadora (ctx) => { permitido, motivo }
 *   3. Adicionar seed na migration PocketBase
 *   4. Registrar integração no motor responsável
 *
 * Sprint M5 — Business Rules Engine
 */

// ══════════════════════════════════════════════════════════════════════════════
// REGRAS DE NEGÓCIO — CATÁLOGO COMPLETO
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Catálogo de regras locais.
 * Cada regra tem:
 *   - codigo:     identificador único (BR-NNN)
 *   - nome:       nome legível
 *   - descricao:  explicação da decisão
 *   - categoria:  grupo funcional
 *   - prioridade: quanto menor o número, maior a prioridade (1 = máxima)
 *   - ativo:      se false, a regra é ignorada
 *   - versao:     versão do contrato da regra
 *   - avaliar:    função pura (ctx) => { permitido: boolean, motivo: string|null }
 */
export const REGRAS_LOCAIS = Object.freeze({

  // ── Escala — Turno ────────────────────────────────────────────────────────

  'BR-002': {
    codigo:     'BR-002',
    nome:       'Duração de turno: 0 a 24 horas',
    descricao:  'A duração de um turno deve estar entre 0 e 24 horas.',
    categoria:  'escala.turno',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const h = Number(ctx.duracao_horas);
      if (isNaN(h) || h < 0 || h > 24) {
        return { permitido: false, motivo: `Duração ${h}h inválida — deve estar entre 0 e 24 horas.` };
      }
      return { permitido: true, motivo: null };
    },
  },

  'BR-004': {
    codigo:     'BR-004',
    nome:       'Tipos de repetição aceitos',
    descricao:  'O tipo de repetição de escala deve ser um dos valores suportados.',
    categoria:  'escala.tipo',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const aceitos = new Set(['rotativo', 'fixo', '24x24', '24x48', '5x2', '6x1', 'personalizado']);
      if (ctx.repeticao && !aceitos.has(ctx.repeticao)) {
        return { permitido: false, motivo: `Tipo de repetição '${ctx.repeticao}' não suportado. Aceitos: ${[...aceitos].join(', ')}.` };
      }
      return { permitido: true, motivo: null };
    },
  },

  'BR-006': {
    codigo:     'BR-006',
    nome:       'Período máximo de geração: 366 dias',
    descricao:  'O período de geração de escala não deve exceder 366 dias.',
    categoria:  'escala.geracao',
    prioridade: 5,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const MAX = ctx.max_dias_geracao ?? 366;
      const diffDias = ctx.diff_dias ?? 0;
      if (diffDias > MAX) {
        return { permitido: false, motivo: `Período de ${diffDias} dias excede o limite de ${MAX} dias. Gere em partes menores.` };
      }
      return { permitido: true, motivo: null };
    },
  },

  'BR-007': {
    codigo:     'BR-007',
    nome:       'Modos diurno aceitos',
    descricao:  'O modo diurno da escala deve ser rotativo, fixo ou 24x24.',
    categoria:  'escala.modo',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const aceitos = new Set(['rotativo', 'fixo', '24x24']);
      if (ctx.diurno_modo && !aceitos.has(ctx.diurno_modo)) {
        return { permitido: false, motivo: `Modo diurno '${ctx.diurno_modo}' inválido. Aceitos: ${[...aceitos].join(', ')}.` };
      }
      return { permitido: true, motivo: null };
    },
  },

  'BR-008': {
    codigo:     'BR-008',
    nome:       'Modos noturno aceitos',
    descricao:  'O modo noturno da escala deve ser rotativo ou fixo.',
    categoria:  'escala.modo',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const aceitos = new Set(['rotativo', 'fixo']);
      if (ctx.noturno_modo && !aceitos.has(ctx.noturno_modo)) {
        return { permitido: false, motivo: `Modo noturno '${ctx.noturno_modo}' inválido. Aceitos: ${[...aceitos].join(', ')}.` };
      }
      return { permitido: true, motivo: null };
    },
  },

  'BR-009': {
    codigo:     'BR-009',
    nome:       'Rotativo exige lista de cuidadoras',
    descricao:  'Modo rotativo requer pelo menos 1 cuidadora na lista de rodízio.',
    categoria:  'escala.rotativo',
    prioridade: 8,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.modo === 'rotativo') {
        const lista = Array.isArray(ctx.cuidadoras) ? ctx.cuidadoras : [];
        if (lista.length === 0) {
          return { permitido: false, motivo: `Modo rotativo no turno ${ctx.turno || '?'} exige pelo menos 1 cuidadora cadastrada.` };
        }
      }
      return { permitido: true, motivo: null };
    },
  },

  // ── Escala — Paciente ─────────────────────────────────────────────────────

  'BR-011': {
    codigo:     'BR-011',
    nome:       'Exceções suspensivas de paciente',
    descricao:  'Hospitalização, rescisão de contrato e suspensão temporária bloqueiam a geração de escala.',
    categoria:  'paciente.excecao',
    prioridade: 1,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const suspensivos = new Set(['hospitalizacao', 'rescisao_contrato', 'suspensao_temporaria']);
      if (ctx.excecao_ativa && suspensivos.has(ctx.excecao_tipo)) {
        return { permitido: false, motivo: `Paciente com exceção ativa: ${ctx.excecao_motivo || ctx.excecao_tipo}. Geração de escala bloqueada.` };
      }
      return { permitido: true, motivo: null };
    },
  },

  'BR-012': {
    codigo:     'BR-012',
    nome:       'Status inativo bloqueia geração',
    descricao:  'Paciente com status diferente de "ativo" não pode ter escala gerada.',
    categoria:  'paciente.status',
    prioridade: 2,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.status && ctx.status !== 'ativo') {
        return { permitido: false, motivo: `Paciente com status "${ctx.status}" não permite geração de escala.` };
      }
      return { permitido: true, motivo: null };
    },
  },

  // ── Escala — 24x24 ────────────────────────────────────────────────────────

  'BR-014': {
    codigo:     'BR-014',
    nome:       'Tipos 24x24: cobertura integral (1 slot)',
    descricao:  'Tipos de atendimento 24h representam cobertura diurna+noturna em um único slot.',
    categoria:  'escala.24x24',
    prioridade: 5,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      // TASK-OPS-001A: único código oficial 24h no catálogo de tipo_atendimento
      const tipos24 = new Set(['24_horas']);
      const is24 = tipos24.has(ctx.tipo_atendimento);
      return {
        permitido: true,
        motivo: is24 ? `Tipo ${ctx.tipo_atendimento} é 24x24: cobertura integral em slot único.` : null,
        is24x24: is24,
      };
    },
  },

  'BR-019': {
    codigo:     'BR-019',
    nome:       'Turno integral mapeia para slot diurno',
    descricao:  'Tipo de turno "integral" (24h) ocupa o slot diurno para não duplicar registros.',
    categoria:  'escala.turno',
    prioridade: 5,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.tipo_turno === 'integral') {
        return { permitido: true, motivo: 'Turno integral → slot diurno.', turnoResolvido: 'diurno' };
      }
      return { permitido: true, motivo: null, turnoResolvido: ctx.tipo_turno };
    },
  },

  // ── Cobrança ──────────────────────────────────────────────────────────────

  'BR-024': {
    codigo:     'BR-024',
    nome:       'Fórmula de custo: base + encargos',
    descricao:  'Custo = valor_base × (1 + percentual_encargos / 100)',
    categoria:  'financeiro.custo',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const base = Number(ctx.valor_base ?? 0);
      const enc  = Number(ctx.percentual_encargos ?? 0);
      if (base < 0) return { permitido: false, motivo: 'Valor base não pode ser negativo.' };
      if (enc < 0 || enc > 100) return { permitido: false, motivo: `Percentual de encargos ${enc}% inválido (0–100%).` };
      return { permitido: true, motivo: null, custo: Math.round(base * (1 + enc / 100) * 100) / 100 };
    },
  },

  'BR-026': {
    codigo:     'BR-026',
    nome:       'Cobrança mensal: valor / dias do mês',
    descricao:  'Tipo de cobrança "mensal": faturamento diário = valor_contrato_mensal / dias_no_mes.',
    categoria:  'financeiro.cobranca',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.tipo_cobranca !== 'mensal') return { permitido: true, motivo: null, aplicavel: false };
      if (!ctx.valor_contrato_mensal) return { permitido: false, motivo: 'Cobrança mensal sem valor_contrato_mensal definido.' };
      const fat = (ctx.valor_contrato_mensal / (ctx.dias_no_mes || 30));
      return { permitido: true, motivo: null, aplicavel: true, faturamento_diario: Math.round(fat * 100) / 100 };
    },
  },

  'BR-027': {
    codigo:     'BR-027',
    nome:       'Cobrança quinzenal: (valor × 2) / dias do mês',
    descricao:  'Tipo de cobrança "quinzenal": faturamento diário = (valor_quinzenal × 2) / dias_no_mes.',
    categoria:  'financeiro.cobranca',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.tipo_cobranca !== 'quinzenal') return { permitido: true, motivo: null, aplicavel: false };
      if (!ctx.valor_quinzenal) return { permitido: false, motivo: 'Cobrança quinzenal sem valor_quinzenal definido.' };
      const fat = (ctx.valor_quinzenal * 2) / (ctx.dias_no_mes || 30);
      return { permitido: true, motivo: null, aplicavel: true, faturamento_diario: Math.round(fat * 100) / 100 };
    },
  },

  'BR-028': {
    codigo:     'BR-028',
    nome:       'Cobrança semanal: valor / 7',
    descricao:  'Tipo de cobrança "semanal": faturamento diário = valor_semanal / 7.',
    categoria:  'financeiro.cobranca',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.tipo_cobranca !== 'semanal') return { permitido: true, motivo: null, aplicavel: false };
      if (!ctx.valor_semanal) return { permitido: false, motivo: 'Cobrança semanal sem valor_semanal definido.' };
      const fat = ctx.valor_semanal / 7;
      return { permitido: true, motivo: null, aplicavel: true, faturamento_diario: Math.round(fat * 100) / 100 };
    },
  },

  'BR-029': {
    codigo:     'BR-029',
    nome:       'Cobrança por plantão (incluindo 24x24)',
    descricao:  'Tipo "por_plantao": se is24x24, soma diurno+noturno; senão, soma apenas os turnos presentes.',
    categoria:  'financeiro.cobranca',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.tipo_cobranca !== 'por_plantao') return { permitido: true, motivo: null, aplicavel: false };
      let fat = 0;
      if (ctx.is24x24) {
        fat = (ctx.valor_plantao_diurno || 0) + (ctx.valor_plantao_noturno || 0);
      } else {
        if (ctx.tem_diurno) fat += ctx.valor_plantao_diurno || 0;
        if (ctx.tem_noturno) fat += ctx.valor_plantao_noturno || 0;
      }
      return { permitido: true, motivo: null, aplicavel: true, faturamento_diario: Math.round(fat * 100) / 100 };
    },
  },

  'BR-030': {
    codigo:     'BR-030',
    nome:       'Cobrança por hora: valor_hora × horas_contratadas',
    descricao:  'Tipo "por_hora": faturamento = valor_hora × horas_contratadas.',
    categoria:  'financeiro.cobranca',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.tipo_cobranca !== 'por_hora') return { permitido: true, motivo: null, aplicavel: false };
      if (!ctx.valor_hora) return { permitido: false, motivo: 'Cobrança por hora sem valor_hora definido.' };
      const fat = (ctx.valor_hora || 0) * (ctx.horas_contratadas || 0);
      return { permitido: true, motivo: null, aplicavel: true, faturamento_diario: Math.round(fat * 100) / 100 };
    },
  },

  'BR-033': {
    codigo:     'BR-033',
    nome:       'Duração padrão Home Care: 12 horas por turno',
    descricao:  'Cada turno de cuidado (diurno ou noturno) tem duração padrão de 12 horas no modelo Home Care.',
    categoria:  'escala.turno',
    prioridade: 20,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const horas = ctx.horas_por_turno ?? 12;
      return { permitido: true, motivo: null, horas_por_turno: horas };
    },
  },

  'BR-034': {
    codigo:     'BR-034',
    nome:       'Cobertura completa = cobertos == esperados',
    descricao:  'Um atendimento tem cobertura completa quando todos os turnos esperados têm cuidadora atribuída.',
    categoria:  'cobertura',
    prioridade: 5,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const esperados = Number(ctx.esperados ?? 0);
      const cobertos  = Number(ctx.cobertos  ?? 0);
      let status;
      if (esperados === 0)                status = 'completa';
      else if (cobertos === esperados)    status = 'completa';
      else if (cobertos === 0)            status = 'sem_cobertura';
      else                                status = 'parcial';
      return { permitido: true, motivo: null, status_cobertura: status };
    },
  },

  // ── Plano Assistencial — Frequências ──────────────────────────────────────

  'BR-036': {
    codigo:     'BR-036',
    nome:       'Modalidade fim_de_semana: sáb e dom',
    descricao:  'Itens de plano com modalidade "fim_de_semana" se aplicam apenas a sáb e dom.',
    categoria:  'plano.modalidade',
    prioridade: 5,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.modalidade !== 'fim_de_semana') return { permitido: true, motivo: null, aplicavel: false };
      const diasFds = new Set(['sab', 'dom']);
      const aplica = diasFds.has(ctx.dia_semana);
      return { permitido: true, motivo: null, aplicavel: aplica, aplica_hoje: aplica };
    },
  },

  'BR-037': {
    codigo:     'BR-037',
    nome:       'Modalidade cobertura/avulso: frequência personalizada',
    descricao:  'Itens de plano com modalidade "cobertura" ou "avulso" usam frequência personalizada.',
    categoria:  'plano.modalidade',
    prioridade: 5,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.modalidade !== 'cobertura' && ctx.modalidade !== 'avulso') {
        return { permitido: true, motivo: null, aplicavel: false };
      }
      const dias = Array.isArray(ctx.dias) ? ctx.dias : [];
      const aplica = ctx.frequencia === 'personalizada' && dias.includes(ctx.dia_semana);
      return { permitido: true, motivo: null, aplicavel: aplica, aplica_hoje: aplica };
    },
  },

  'BR-039': {
    codigo:     'BR-039',
    nome:       'Frequência diária: atende todos os dias',
    descricao:  'Itens com frequência "diaria" se aplicam a qualquer dia da semana.',
    categoria:  'plano.frequencia',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const aplica = ctx.frequencia === 'diaria';
      return { permitido: true, motivo: null, aplicavel: aplica, aplica_hoje: aplica };
    },
  },

  'BR-041': {
    codigo:     'BR-041',
    nome:       'Frequência semanal: mesmo dia da semana da vigência',
    descricao:  'Itens com frequência "semanal" se aplicam no mesmo dia da semana da data de vigência.',
    categoria:  'plano.frequencia',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.frequencia !== 'semanal') return { permitido: true, motivo: null, aplicavel: false };
      const dias = Array.isArray(ctx.dias) ? ctx.dias : [];
      const aplica = dias.length
        ? dias.includes(ctx.dia_semana)
        : (ctx.dia_semana_vigencia === ctx.dia_semana);
      return { permitido: true, motivo: null, aplicavel: aplica, aplica_hoje: aplica };
    },
  },

  'BR-042': {
    codigo:     'BR-042',
    nome:       'Frequência quinzenal: a cada 14 dias da vigência',
    descricao:  'Itens com frequência "quinzenal" se aplicam a cada 14 dias a partir da data de vigência.',
    categoria:  'plano.frequencia',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.frequencia !== 'quinzenal') return { permitido: true, motivo: null, aplicavel: false };
      const d = Number(ctx.dias_desde_vigencia ?? 0);
      const aplica = d >= 0 && d % 14 === 0;
      return { permitido: true, motivo: null, aplicavel: aplica, aplica_hoje: aplica };
    },
  },

  'BR-043': {
    codigo:     'BR-043',
    nome:       'Frequência mensal: mesmo dia do mês',
    descricao:  'Itens com frequência "mensal" se aplicam no mesmo dia do mês da data de vigência.',
    categoria:  'plano.frequencia',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.frequencia !== 'mensal') return { permitido: true, motivo: null, aplicavel: false };
      const aplica = ctx.dia_do_mes === ctx.dia_do_mes_vigencia;
      return { permitido: true, motivo: null, aplicavel: aplica, aplica_hoje: aplica };
    },
  },

  'BR-044': {
    codigo:     'BR-044',
    nome:       'Frequência a_cada_x_dias',
    descricao:  'Itens com frequência "a_cada_x_dias" se aplicam a cada N dias a partir da data de vigência.',
    categoria:  'plano.frequencia',
    prioridade: 10,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.frequencia !== 'a_cada_x_dias') return { permitido: true, motivo: null, aplicavel: false };
      const n = Number(ctx.intervalo_dias ?? 0);
      const d = Number(ctx.dias_desde_vigencia ?? 0);
      const aplica = n > 0 && d >= 0 && d % n === 0;
      return { permitido: true, motivo: null, aplicavel: aplica, aplica_hoje: aplica };
    },
  },

  'BR-045': {
    codigo:     'BR-045',
    nome:       'Plano Assistencial: exige status vigente',
    descricao:  'Somente planos com status "vigente" são usados na geração de escala por plano.',
    categoria:  'plano.status',
    prioridade: 3,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      if (ctx.status !== 'vigente') {
        return { permitido: false, motivo: `Plano Assistencial com status "${ctx.status}" não pode gerar escala (requer "vigente").` };
      }
      return { permitido: true, motivo: null };
    },
  },

  // ── Estado Operacional ────────────────────────────────────────────────────

  'BR-049': {
    codigo:     'BR-049',
    nome:       'Fallback de estado operacional do paciente: "ativo"',
    descricao:  'Quando o campo estado_operacional está vazio, o sistema assume "ativo" como fallback seguro.',
    categoria:  'estado.paciente',
    prioridade: 1,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const estado = ctx.estado_operacional || 'ativo';
      return { permitido: true, motivo: null, estado_resolvido: estado };
    },
  },

  'BR-053': {
    codigo:     'BR-053',
    nome:       'Estado crítico bloqueia todas as operações',
    descricao:  'Um estado é considerado crítico quando bloqueia escala, documentos, faturamento e pagamentos simultaneamente.',
    categoria:  'estado.critico',
    prioridade: 1,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const critico = (
        ctx.permite_gerar_escala === false &&
        ctx.permite_documentos   === false &&
        ctx.permite_faturamento  === false &&
        ctx.permite_pagamentos   === false
      );
      return {
        permitido: true,
        motivo: critico ? `Estado ${ctx.codigo || '?'} é crítico — todas as operações bloqueadas.` : null,
        estado_critico: critico,
      };
    },
  },

  // ── Workflow Documental ───────────────────────────────────────────────────

  'BR-055': {
    codigo:     'BR-055',
    nome:       'Transições de workflow documental',
    descricao:  'Verifica se uma transição de estado do documento é permitida pelo workflow.',
    categoria:  'documento.workflow',
    prioridade: 5,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const TRANSICOES = {
        rascunho:   ['gerado', 'cancelado'],
        gerado:     ['em_revisao', 'aprovado', 'cancelado'],
        em_revisao: ['gerado', 'aprovado', 'cancelado'],
        aprovado:   ['pdf_gerado', 'arquivado', 'cancelado'],
        pdf_gerado: ['assinado', 'arquivado', 'cancelado'],
        assinado:   ['arquivado'],
        arquivado:  [],
        cancelado:  [],
      };
      const permitidos = TRANSICOES[ctx.estado_atual] || [];
      if (!ctx.novo_estado || !permitidos.includes(ctx.novo_estado)) {
        const permitidosStr = permitidos.join(', ') || 'nenhuma';
        return {
          permitido: false,
          motivo: `Transição '${ctx.estado_atual}' → '${ctx.novo_estado}' inválida. Transições permitidas: [${permitidosStr}].`,
        };
      }
      return { permitido: true, motivo: null };
    },
  },

  'BR-058': {
    codigo:     'BR-058',
    nome:       'Estados terminais do documento',
    descricao:  'Documentos arquivados ou cancelados não podem ter novas transições de estado.',
    categoria:  'documento.workflow',
    prioridade: 1,
    ativo:      true,
    versao:     1,
    avaliar: (ctx) => {
      const terminais = new Set(['arquivado', 'cancelado']);
      if (terminais.has(ctx.estado_atual)) {
        return { permitido: false, motivo: `Documento no estado terminal "${ctx.estado_atual}" não permite transições.` };
      }
      return { permitido: true, motivo: null };
    },
  },

  'BR-059': {
    codigo:     'BR-059',
    nome:       'Status inicial de documento: "gerado"',
    descricao:  'Todo documento criado pelo DocumentEngine inicia no estado "gerado".',
    categoria:  'documento.criacao',
    prioridade: 5,
    ativo:      true,
    versao:     1,
    avaliar: (_ctx) => {
      return { permitido: true, motivo: null, status_inicial: 'gerado' };
    },
  },
});

// ── Helpers de consulta ───────────────────────────────────────────────────────

/**
 * Retorna todas as regras ativas ordenadas por prioridade (menor = maior prioridade).
 * @returns {object[]}
 */
export function listarRegrasAtivas() {
  return Object.values(REGRAS_LOCAIS)
    .filter(r => r.ativo)
    .sort((a, b) => (a.prioridade ?? 99) - (b.prioridade ?? 99));
}

/**
 * Retorna regras de uma categoria específica.
 * @param {string} categoria — ex: 'escala.turno', 'financeiro.cobranca'
 * @returns {object[]}
 */
export function listarRegrasPorCategoria(categoria) {
  return Object.values(REGRAS_LOCAIS)
    .filter(r => r.ativo && r.categoria === categoria)
    .sort((a, b) => (a.prioridade ?? 99) - (b.prioridade ?? 99));
}

/**
 * Busca uma regra pelo código.
 * @param {string} codigo — ex: 'BR-006'
 * @returns {object|null}
 */
export function buscarRegra(codigo) {
  return REGRAS_LOCAIS[codigo] ?? null;
}

/**
 * Total de regras no registry local.
 * @returns {{ total: number, ativas: number, inativas: number }}
 */
export function resumoRegistry() {
  const total   = Object.keys(REGRAS_LOCAIS).length;
  const ativas  = Object.values(REGRAS_LOCAIS).filter(r => r.ativo).length;
  return { total, ativas, inativas: total - ativas };
}
