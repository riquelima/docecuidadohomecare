/**
 * coverageEngine/errorCodes.js
 *
 * Catálogo centralizado de códigos de erro e aviso do CoverageEngine.
 * ZERO imports — leaf node da árvore de dependências.
 *
 * Convenção:
 *   CVE001–CVE099 → erros críticos (operação bloqueada)
 *   CVW001–CVW099 → avisos (operação permitida com ressalvas)
 *
 * Sprint F2 — Coverage Engine
 */

// ── Erros ─────────────────────────────────────────────────────────────────────

export const COVERAGE_ERRORS = Object.freeze({

  // Entrada inválida
  CVE001: { codigo: 'CVE001', titulo: 'Parâmetro inválido',        descricao: 'Um ou mais parâmetros obrigatórios estão ausentes ou inválidos.' },
  CVE002: { codigo: 'CVE002', titulo: 'Paciente inválido',         descricao: 'Registro de paciente ausente ou malformado.' },
  CVE003: { codigo: 'CVE003', titulo: 'Profissional inválido',     descricao: 'Registro de cuidadora ausente ou malformado.' },
  CVE004: { codigo: 'CVE004', titulo: 'Período inválido',          descricao: 'Data de início posterior à data de fim.' },

  // Disponibilidade
  CVE010: { codigo: 'CVE010', titulo: 'Profissional indisponível', descricao: 'A cuidadora está marcada como indisponível no cadastro.' },
  CVE011: { codigo: 'CVE011', titulo: 'Profissional inativa',      descricao: 'A cuidadora não está com status ativo.' },
  CVE012: { codigo: 'CVE012', titulo: 'Conflito de alocação',      descricao: 'A cuidadora já está alocada para outro paciente nesta data/turno.' },
  CVE013: { codigo: 'CVE013', titulo: 'Carga horária excedida',    descricao: 'A cuidadora ultrapassaria o limite de carga horária no período.' },
  CVE014: { codigo: 'CVE014', titulo: 'Sobreposição de horários',  descricao: 'Os horários dos turnos se sobrepõem.' },

  // Compatibilidade
  CVE020: { codigo: 'CVE020', titulo: 'Sem vínculo ativo',         descricao: 'Não existe vínculo ativo entre esta cuidadora e este paciente.' },
  CVE021: { codigo: 'CVE021', titulo: 'Tipo incompatível',         descricao: 'O tipo de atendimento requerido não corresponde ao do vínculo.' },

  // Estado operacional
  CVE030: { codigo: 'CVE030', titulo: 'Paciente bloqueado pelo OSE', descricao: 'O estado operacional do paciente não permite cobertura.' },

  // Motor
  CVE090: { codigo: 'CVE090', titulo: 'Catálogo indisponível',     descricao: 'CoverageEngine não carregou — usando regras de fallback.' },
  CVE099: { codigo: 'CVE099', titulo: 'Erro interno',              descricao: 'Erro inesperado no CoverageEngine.' },
});

// ── Avisos ────────────────────────────────────────────────────────────────────

export const COVERAGE_WARNINGS = Object.freeze({
  CVW001: { codigo: 'CVW001', titulo: 'Disponibilidade parcial',   descricao: 'Cuidadora marcada como parcialmente disponível.' },
  CVW002: { codigo: 'CVW002', titulo: 'Sem vínculo — usando cadastro', descricao: 'Não há vínculo profissional_clientes; custo calculado pelo cadastro da cuidadora.' },
  // BUGFIX-001 (CLEAN-002, achado #6): `codigo` estava 'CVW004' (colidindo
  // com o código real do aviso CVW004, "Férias não configuradas"), fazendo
  // `ranking.js` emitir 'CVW004' em vez de 'CVW003' sempre que a lista de
  // candidatas rankeadas ficava vazia — corrigido para o código correto.
  CVW003: { codigo: 'CVW003', titulo: 'Nenhuma candidata rankeada', descricao: 'Nenhuma cuidadora passou todos os critérios — lista de candidatas vazia.' },
  CVW004: { codigo: 'CVW004', titulo: 'Férias não configuradas',    descricao: 'Enum FERIAS_CUIDADORA definido mas coleção de férias não encontrada — ignorando.' },
  CVW005: { codigo: 'CVW005', titulo: 'Afastamento não configurado', descricao: 'Enum AFASTAMENTO definido mas coleção de afastamentos não encontrada — ignorando.' },
  CVW006: { codigo: 'CVW006', titulo: 'Score baixo',               descricao: 'A melhor candidata tem score abaixo do limiar recomendado (60).' },
});

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Cria um resultado de sucesso padronizado.
 * @param {*} dados
 * @param {string[]} [avisos]
 * @returns {{ ok: true, dados: *, avisos: string[] }}
 */
export function resultadoSucesso(dados, avisos = []) {
  return { ok: true, dados, avisos };
}

/**
 * Cria um resultado de erro padronizado.
 * @param {string} codigoCVE — chave de COVERAGE_ERRORS
 * @param {string} [detalhe] — contexto adicional
 * @param {*} [dados]
 * @returns {{ ok: false, erro: object, dados: * }}
 */
export function resultadoErro(codigoCVE, detalhe = '', dados = null) {
  const entry = COVERAGE_ERRORS[codigoCVE] || COVERAGE_ERRORS.CVE099;
  return {
    ok:    false,
    erro:  { ...entry, detalhe },
    dados,
  };
}

/**
 * Converte um erro para string legível (para exibição na UI).
 * @param {{ ok: boolean, erro?: object }} resultado
 * @returns {string}
 */
export function erroParaString(resultado) {
  if (resultado?.ok !== false) return '';
  const e = resultado.erro;
  return e ? `[${e.codigo}] ${e.titulo}${e.detalhe ? ` — ${e.detalhe}` : ''}` : 'Erro desconhecido';
}
