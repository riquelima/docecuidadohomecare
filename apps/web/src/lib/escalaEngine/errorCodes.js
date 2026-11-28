/**
 * escalaEngine/errorCodes.js
 *
 * Catálogo centralizado de códigos de erro e aviso do EscalaEngine.
 *
 * Cada código possui:
 *   codigo      — identificador único (ESCxxx / AWxxx)
 *   titulo      — título curto para exibição em UI
 *   descricao   — descrição completa do problema
 *   severidade  — 'critico' | 'erro' | 'aviso'
 *   sugestao    — ação sugerida para resolver
 *
 * Uso:
 *   import { CODIGOS_ERRO, criarErro, criarAviso } from './errorCodes';
 *   return criarErro('ESC001', { turno: 'diurno_12h' });
 *
 * ZERO imports — leaf node na árvore de dependências do escalaEngine.
 *
 * Sprint M2 — EscalaValidator
 */

// ── Definições dos códigos ────────────────────────────────────────────────────

export const CODIGOS_ERRO = {

  // ── Turnos ──────────────────────────────────────────────────────────────────
  ESC001: {
    codigo:    'ESC001',
    titulo:    'Turno inválido',
    descricao: 'O turno informado não existe no catálogo de turnos.',
    severidade: 'erro',
    sugestao:  'Verifique o código do turno em Configurações → Motor de Escalas → Turnos.',
  },
  ESC002: {
    codigo:    'ESC002',
    titulo:    'Turno sobreposto',
    descricao: 'Os horários de dois turnos se sobrepõem para o mesmo paciente no mesmo dia.',
    severidade: 'erro',
    sugestao:  'Ajuste os horários dos turnos para que não se sobreponham.',
  },
  ESC003: {
    codigo:    'ESC003',
    titulo:    'Hora de início obrigatória',
    descricao: 'O campo hora_inicio é obrigatório para turnos não-personalizados.',
    severidade: 'erro',
    sugestao:  'Informe a hora de início do turno no formato HH:MM.',
  },
  ESC004: {
    codigo:    'ESC004',
    titulo:    'Hora de fim obrigatória',
    descricao: 'O campo hora_fim é obrigatório para turnos não-personalizados.',
    severidade: 'erro',
    sugestao:  'Informe a hora de fim do turno no formato HH:MM.',
  },
  ESC005: {
    codigo:    'ESC005',
    titulo:    'Duração incompatível',
    descricao: 'A duração informada não corresponde à diferença calculada entre hora_inicio e hora_fim.',
    severidade: 'aviso',
    sugestao:  'Ajuste a duração para corresponder ao intervalo entre os horários, ou corrija os horários.',
  },
  ESC006: {
    codigo:    'ESC006',
    titulo:    'Turno inativo em uso',
    descricao: 'Um turno marcado como inativo está sendo utilizado nesta configuração.',
    severidade: 'aviso',
    sugestao:  'Reative o turno em Configurações → Motor de Escalas → Turnos ou substitua-o por um turno ativo.',
  },
  ESC007: {
    codigo:    'ESC007',
    titulo:    'Turno duplicado',
    descricao: 'Já existe um turno com este código no catálogo.',
    severidade: 'erro',
    sugestao:  'Use um código único para cada turno.',
  },

  // ── Tipos de Atendimento ────────────────────────────────────────────────────
  ESC008: {
    codigo:    'ESC008',
    titulo:    'Tipo de Atendimento inexistente',
    descricao: 'O tipo de atendimento configurado para este paciente não existe no banco de dados.',
    severidade: 'erro',
    sugestao:  'Reconfigure o tipo de atendimento na ficha do paciente (aba Geral).',
  },
  ESC009: {
    codigo:    'ESC009',
    titulo:    'Tipo de Atendimento sem turnos',
    descricao: 'O tipo de atendimento não possui turnos associados, impedindo a geração de escala.',
    severidade: 'erro',
    sugestao:  'Adicione pelo menos um turno ao tipo de atendimento em Configurações → Motor de Escalas.',
  },
  ESC010: {
    codigo:    'ESC010',
    titulo:    'Tipo de Atendimento inativo',
    descricao: 'O tipo de atendimento está marcado como inativo no catálogo.',
    severidade: 'aviso',
    sugestao:  'Reative o tipo de atendimento ou selecione um tipo ativo para o paciente.',
  },
  ESC011: {
    codigo:    'ESC011',
    titulo:    'Sem regra de escala',
    descricao: 'Não existe regra de escala vinculando este tipo de atendimento a um tipo de escala.',
    severidade: 'aviso',
    sugestao:  'Crie uma regra em Configurações → Motor de Escalas → Regras.',
  },

  // ── Tipos de Escala ─────────────────────────────────────────────────────────
  ESC012: {
    codigo:    'ESC012',
    titulo:    'Escala inexistente',
    descricao: 'O tipo de escala referenciado não existe no catálogo.',
    severidade: 'erro',
    sugestao:  'Cadastre o tipo de escala em Configurações → Motor de Escalas → Tipos de Escala.',
  },
  ESC013: {
    codigo:    'ESC013',
    titulo:    'Escala inativa',
    descricao: 'O tipo de escala está marcado como inativo.',
    severidade: 'aviso',
    sugestao:  'Reative o tipo de escala ou substitua pela versão atual.',
  },
  ESC014: {
    codigo:    'ESC014',
    titulo:    'Vigência inválida',
    descricao: 'A data de início de vigência é posterior à data de fim.',
    severidade: 'erro',
    sugestao:  'Corrija as datas de vigência para que início ≤ fim.',
  },
  ESC015: {
    codigo:    'ESC015',
    titulo:    'Repetição não reconhecida',
    descricao: 'O tipo de repetição informado não é um dos valores válidos do sistema.',
    severidade: 'erro',
    sugestao:  'Use um dos tipos: rotativo, fixo, 24x24, 24x48, 5x2, 6x1, personalizado.',
  },

  // ── Regras ──────────────────────────────────────────────────────────────────
  ESC016: {
    codigo:    'ESC016',
    titulo:    'Regra duplicada',
    descricao: 'Já existe uma regra ativa para esta combinação de tipo de atendimento e tipo de escala.',
    severidade: 'erro',
    sugestao:  'Desative a regra existente antes de criar uma nova para a mesma combinação.',
  },
  ESC017: {
    codigo:    'ESC017',
    titulo:    'Conflito de regras',
    descricao: 'Duas regras ativas têm a mesma prioridade para o mesmo tipo de atendimento.',
    severidade: 'aviso',
    sugestao:  'Ajuste a prioridade das regras para definir qual deve ser aplicada primeiro.',
  },
  ESC018: {
    codigo:    'ESC018',
    titulo:    'Mínimo maior que máximo',
    descricao: 'O número mínimo de profissionais é maior que o máximo permitido.',
    severidade: 'erro',
    sugestao:  'Corrija os valores de min/max profissionais na regra.',
  },

  // ── Paciente ────────────────────────────────────────────────────────────────
  ESC019: {
    codigo:    'ESC019',
    titulo:    'Paciente sem configuração de escala',
    descricao: 'O paciente não possui Tipo de Atendimento nem escala personalizada configurada.',
    severidade: 'erro',
    sugestao:  'Configure o Tipo de Atendimento na ficha do paciente (aba Geral).',
  },
  ESC020: {
    codigo:    'ESC020',
    titulo:    'Escala Padrão não encontrada',
    descricao: 'O paciente não possui Escala Padrão configurada.',
    severidade: 'erro',
    sugestao:  'Configure a Escala Padrão do paciente antes de gerar atendimentos.',
  },
  ESC021: {
    codigo:    'ESC021',
    titulo:    'Profissional inativo na Escala Padrão',
    descricao: 'A Escala Padrão referencia um profissional que não existe mais ou está inativo.',
    severidade: 'erro',
    sugestao:  'Reconfigure a Escala Padrão substituindo os profissionais inativos.',
  },
  ESC022: {
    codigo:    'ESC022',
    titulo:    'Escala Padrão sem profissionais',
    descricao: 'O modo de escala é "rotativo" mas nenhum profissional foi adicionado.',
    severidade: 'erro',
    sugestao:  'Adicione pelo menos um profissional à Escala Padrão ou mude para o modo "fixo".',
  },
  ESC023: {
    codigo:    'ESC023',
    titulo:    'Paciente suspenso',
    descricao: 'A escala do paciente está suspensa por exceção registrada.',
    severidade: 'erro',
    sugestao:  'Verifique o motivo da suspensão antes de gerar atendimentos.',
  },

  // BUG-E2E-011 (CORREÇÃO 12, 18/08/2026): distinto de ESC022 (rotativo SEM
  // NENHUM profissional — bloqueante, erro). Este é apenas um AVISO — modo
  // "Rotativo 12x36" com exatamente 1 profissional continua uma configuração
  // 100% PERMITIDA e salvável (BR-009, businessRulesEngine/registry.js, exige
  // só "pelo menos 1"; esta correção não altera nem contradiz essa regra).
  // Mas "Rotativo 12x36" (EscalaPadraoForm.jsx) descreve por definição uma
  // ALTERNÂNCIA entre profissionais a cada dia — com 1 só, não há alternância
  // real, o que tipicamente sinaliza configuração incompleta do operador
  // (existe um modo mais claro pra "1 profissional só": "Fixo"). Confirmado
  // sistemicamente na campanha E2E de 20 clientes: o sistema aceitava esse
  // caso "sem aviso" nenhum. Numerado fora de sequência (ESC023-025 já
  // ocupados por outros tópicos) — grupo temático continua "Escala Padrão"
  // (ver ESC021/ESC022 acima).
  ESC026: {
    codigo:    'ESC026',
    titulo:    'Rotativo com apenas 1 profissional',
    descricao: 'O modo de escala é "Rotativo 12x36" mas há apenas 1 profissional na lista de rodízio — não há alternância real entre profissionais.',
    severidade: 'aviso',
    sugestao:  'Considere adicionar mais um profissional ao rodízio para viabilizar a alternância do modo "Rotativo 12x36", ou mude para o modo "Fixo" se a intenção é mesmo ter só 1 profissional neste turno.',
  },
  ESC027: {
    codigo:    'ESC027',
    titulo:    'Sobrecarga 24h contínua com 1 profissional',
    descricao: 'A escala está configurada com apenas 1 profissional cobrindo plantões de 24 horas seguidas todos os dias, sem alternância.',
    severidade: 'aviso',
    sugestao:  'Adicione ao menos mais uma cuidadora para alternar o regime 24x24 e evitar sobrecarga.',
  },

  // ── Período de Geração ──────────────────────────────────────────────────────
  ESC024: {
    codigo:    'ESC024',
    titulo:    'Período inválido',
    descricao: 'A data de início é posterior à data de fim do período solicitado.',
    severidade: 'erro',
    sugestao:  'Selecione um período em que a data inicial seja anterior ou igual à final.',
  },
  ESC025: {
    codigo:    'ESC025',
    titulo:    'Período excessivo',
    descricao: 'O período solicitado excede 366 dias.',
    severidade: 'aviso',
    sugestao:  'Considere gerar em períodos menores para evitar timeout e sobrecarga.',
  },

  // ── Avisos operacionais (AW = aviso) ────────────────────────────────────────
  AW001: {
    codigo:    'AW001',
    titulo:    'Usando catálogo estático de referência',
    descricao: 'A configuração foi resolvida via catálogo estático (banco ainda não possui este código oficial).',
    severidade: 'aviso',
    sugestao:  'Aplique a migration 024 para (re)popular o catálogo oficial no banco de dados.',
  },
  AW002: {
    codigo:    'AW002',
    titulo:    'Regra com vigência futura',
    descricao: 'Existe uma versão futura desta regra que ainda não entrou em vigência.',
    severidade: 'aviso',
    sugestao:  'A regra nova será aplicada automaticamente na data de vigência.',
  },
  AW003: {
    codigo:    'AW003',
    titulo:    'Turno com duração incomum',
    descricao: 'A duração do turno está fora do intervalo típico (1–24h).',
    severidade: 'aviso',
    sugestao:  'Verifique se a duração está correta ou se os horários foram configurados adequadamente.',
  },
  AW004: {
    codigo:    'AW004',
    titulo:    'Configuração sem dias da semana',
    descricao: 'O tipo de atendimento não possui dias da semana definidos.',
    severidade: 'aviso',
    sugestao:  'Configure os dias de atendimento para que a geração de escala funcione corretamente.',
  },
  AW005: {
    codigo:    'AW005',
    titulo:    'Regra substituível em breve',
    descricao: 'Esta regra será substituída por outra com maior prioridade em breve.',
    severidade: 'aviso',
    sugestao:  'Verifique as regras de escala para entender qual será aplicada no futuro.',
  },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Cria um objeto de erro estruturado a partir de um código.
 *
 * @param {string} codigoChave - Ex: 'ESC001'
 * @param {object} [extra={}]  - Campos extras a mesclar (ex: { campo: 'hora_inicio' })
 * @returns {object} Erro estruturado
 */
export function criarErro(codigoChave, extra = {}) {
  const base = CODIGOS_ERRO[codigoChave];
  if (!base) {
    return {
      codigo:    codigoChave,
      titulo:    'Erro desconhecido',
      descricao: `Código de erro não registrado: ${codigoChave}`,
      severidade: 'erro',
      sugestao:  'Contate o suporte técnico.',
      ...extra,
    };
  }
  return { ...base, ...extra };
}

/**
 * Cria um objeto de aviso estruturado a partir de um código.
 *
 * @param {string} codigoChave - Ex: 'AW001'
 * @param {object} [extra={}]
 * @returns {object} Aviso estruturado
 */
export function criarAviso(codigoChave, extra = {}) {
  return criarErro(codigoChave, extra);
}

/**
 * Formata um erro estruturado para exibição simples (string).
 * Útil para compatibilidade com código legado que espera string.
 *
 * @param {object|string} erro
 * @returns {string}
 */
export function formatarMensagemErro(erro) {
  if (typeof erro === 'string') return erro;
  if (!erro) return 'Erro desconhecido.';
  const partes = [`[${erro.codigo}] ${erro.titulo}`];
  if (erro.descricao) partes.push(erro.descricao);
  if (erro.sugestao)  partes.push(`→ ${erro.sugestao}`);
  return partes.join(' — ');
}

/**
 * Retorna o primeiro erro como string (para compatibilidade com return { erro: '...' }).
 *
 * @param {object[]} erros - Array de erros estruturados
 * @returns {string|null}
 */
export function primeiroErroMensagem(erros) {
  if (!erros || erros.length === 0) return null;
  return formatarMensagemErro(erros[0]);
}
