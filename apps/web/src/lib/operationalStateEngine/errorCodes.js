/**
 * operationalStateEngine/errorCodes.js
 *
 * Catálogo centralizado de códigos do Motor de Estado Operacional.
 * ZERO imports — leaf node da árvore de dependências.
 *
 * Padrão de retorno de todas as funções do OSE:
 *   { permitido: boolean, codigo: string|null, motivo: string|null, avisos: [] }
 *
 * Sprint M3 — Motor de Estado Operacional
 */

// ── Catálogo de códigos ───────────────────────────────────────────────────────

export const CODIGOS_OSE = Object.freeze({
  // Erros bloqueantes — operação não permitida
  OSE001: {
    codigo: 'OSE001',
    titulo: 'Operação não permitida',
    descricao: 'O estado operacional atual não permite esta operação.',
    severidade: 'erro',
    sugestao: 'Verifique o estado do paciente/contrato e regularize antes de prosseguir.',
  },
  OSE002: {
    codigo: 'OSE002',
    titulo: 'Paciente hospitalizado',
    descricao: 'Paciente em internação hospitalar — geração de escala suspensa.',
    severidade: 'erro',
    sugestao: 'Atualize o estado para Ativo quando o paciente receber alta e retornar ao domicílio.',
  },
  OSE003: {
    codigo: 'OSE003',
    titulo: 'Paciente com atendimento suspenso',
    descricao: 'O estado atual do paciente impede a geração de escala ou atendimentos.',
    severidade: 'erro',
    sugestao: 'Reative o atendimento (estado → Ativo) antes de gerar escala.',
  },
  OSE004: {
    codigo: 'OSE004',
    titulo: 'Paciente encerrado ou com óbito registrado',
    descricao: 'Todas as operações críticas estão bloqueadas para este paciente.',
    severidade: 'erro',
    sugestao: 'Registro mantido apenas para consulta histórica e auditoria.',
  },
  OSE005: {
    codigo: 'OSE005',
    titulo: 'Contrato suspenso',
    descricao: 'Contrato suspenso — faturamento e novos atendimentos bloqueados.',
    severidade: 'erro',
    sugestao: 'Regularize a situação contratual antes de faturar.',
  },
  OSE006: {
    codigo: 'OSE006',
    titulo: 'Contrato encerrado ou cancelado',
    descricao: 'Contrato finalizado — operações de escrita bloqueadas.',
    severidade: 'erro',
    sugestao: 'Crie um novo contrato se o atendimento deve continuar.',
  },
  OSE007: {
    codigo: 'OSE007',
    titulo: 'Plano Assistencial expirado',
    descricao: 'Plano Assistencial fora da vigência — geração automática de escala bloqueada.',
    severidade: 'erro',
    sugestao: 'Crie ou renove o Plano Assistencial para liberar a geração.',
  },
  OSE008: {
    codigo: 'OSE008',
    titulo: 'Plano Assistencial suspenso ou em revisão',
    descricao: 'Plano aguardando aprovação — geração automática bloqueada.',
    severidade: 'erro',
    sugestao: 'Aguarde a aprovação do Plano Assistencial.',
  },
  OSE009: {
    codigo: 'OSE009',
    titulo: 'Estado operacional não encontrado no catálogo',
    descricao: 'O código de estado informado não existe nos catálogos parametrizados.',
    severidade: 'erro',
    sugestao: 'Verifique os catálogos em Configurações → Estado Operacional.',
  },
  OSE010: {
    codigo: 'OSE010',
    titulo: 'Faturamento bloqueado pelo estado operacional',
    descricao: 'O estado atual não permite a emissão de cobrança ou faturamento.',
    severidade: 'erro',
    sugestao: 'Regularize o estado do paciente ou contrato antes de faturar.',
  },
  OSE011: {
    codigo: 'OSE011',
    titulo: 'Geração de documento bloqueada',
    descricao: 'O estado operacional atual não permite a geração de documentos para este paciente.',
    severidade: 'erro',
    sugestao: 'Verifique o estado do paciente antes de gerar documentos.',
  },
  OSE012: {
    codigo: 'OSE012',
    titulo: 'Paciente em viagem',
    descricao: 'Paciente temporariamente fora da cidade — escala e faturamento suspensos.',
    severidade: 'erro',
    sugestao: 'Atualize o estado para Ativo ao retorno do paciente.',
  },
  OSE013: {
    codigo: 'OSE013',
    titulo: 'Paciente em alta temporária',
    descricao: 'Alta temporária registrada — escala suspensa até o retorno.',
    severidade: 'erro',
    sugestao: 'Confirme o retorno do paciente e reative para gerar escala.',
  },
  OSE014: {
    codigo: 'OSE014',
    titulo: 'Família assumiu o cuidado',
    descricao: 'Família assumiu temporariamente — sem cuidadora externa programada.',
    severidade: 'erro',
    sugestao: 'Reative quando a família indicar necessidade de retorno da cuidadora.',
  },

  // Avisos — operação permitida com ressalvas
  OAW001: {
    codigo: 'OAW001',
    titulo: 'Estado com restrições ativas',
    descricao: 'A operação é permitida, mas o estado atual possui restrições configuradas.',
    severidade: 'aviso',
    sugestao: 'Revise os demais avisos antes de prosseguir.',
  },
  OAW002: {
    codigo: 'OAW002',
    titulo: 'Estado padrão aplicado automaticamente',
    descricao: 'Entidade sem estado operacional definido — estado Ativo aplicado como padrão.',
    severidade: 'aviso',
    sugestao: 'Defina o estado operacional explicitamente na ficha do paciente.',
  },
});

// ── Helpers de criação de resultado ──────────────────────────────────────────

/**
 * Resultado de operação PERMITIDA.
 * @param {Array} avisos — lista de avisos não-bloqueantes
 * @returns {{ permitido: true, codigo: null, motivo: null, avisos: [] }}
 */
export function resultadoPermitido(avisos = []) {
  return Object.freeze({ permitido: true, codigo: null, motivo: null, avisos });
}

/**
 * Resultado de operação BLOQUEADA.
 * @param {string} codigoChave — chave de CODIGOS_OSE (ex: 'OSE002')
 * @param {string} [motivoCustom] — motivo legível, sobrescreve o padrão do catálogo
 * @param {Array}  [avisos]
 * @returns {{ permitido: false, codigo: string, motivo: string, avisos: [] }}
 */
export function resultadoBloqueado(codigoChave, motivoCustom, avisos = []) {
  const def = CODIGOS_OSE[codigoChave] ?? CODIGOS_OSE.OSE001;
  const motivo = motivoCustom?.trim()
    ? motivoCustom
    : `${def.titulo} — ${def.descricao}`;
  return Object.freeze({ permitido: false, codigo: codigoChave, motivo, avisos });
}

/**
 * Cria um aviso padronizado para incluir no array `avisos`.
 * @param {string} codigoChave — chave de CODIGOS_OSE
 * @param {string} [mensagemCustom]
 * @returns {{ codigo: string, mensagem: string }}
 */
export function criarAviso(codigoChave, mensagemCustom) {
  const def = CODIGOS_OSE[codigoChave] ?? CODIGOS_OSE.OAW001;
  return { codigo: codigoChave, mensagem: mensagemCustom || def.descricao };
}
