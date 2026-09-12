/**
 * escalaEngine/index.js
 *
 * Ponto de entrada do Motor de Escalas Configurável.
 *
 * Exporta o singleton `escalaEngine` com a estrutura:
 *   escalaEngine.resolver   → lookup de catálogos do banco + catálogo estático de referência
 *   escalaEngine.validator  → validação de configs antes de persistir
 *   escalaEngine.generator  → geração de grade semanal e por período
 *   escalaEngine.simulator  → simulação de mudanças sem afetar o banco
 *
 * Também re-exporta funções individuais para uso direto (tree-shaking amigável).
 *
 * Uso básico:
 * ```js
 * import { escalaEngine } from '@/lib/escalaEngine';
 * const { grade } = await escalaEngine.generator.gerarGradeSemanal(paciente);
 * ```
 *
 * Ou com imports individuais:
 * ```js
 * import { gerarGradeSemanal } from '@/lib/escalaEngine';
 * const { grade } = await gerarGradeSemanal(paciente);
 * ```
 *
 * Sprint M1 — Motor de Escalas Configurável
 */

// ── Resolver ──────────────────────────────────────────────────────────────────
export {
  ensureLoaded,
  invalidarCache,
  resolverTipoAtendimento,
  resolverTipoEscala,
  resolverTurno,
  resolverRegras,
  listarTiposAtendimento,
  listarTurnos,
  listarTiposEscala,
} from './resolver';

// ── Validator ─────────────────────────────────────────────────────────────────
export {
  TIPOS_EXCECAO,
  validarTipoAtendimento,
  validarTurno,
  validarTipoEscala,
  validarRegraEscala,
  // M2: novas funções de validação
  validarPacienteParaGeracao,
  validarEscalaPadrao,
  validarPeriodoGeracao,
  verificarExcecaoPaciente,
} from './validator';

// ── Error Codes ───────────────────────────────────────────────────────────────
export {
  CODIGOS_ERRO,
  criarErro,
  criarAviso,
  formatarMensagemErro,
  primeiroErroMensagem,
} from './errorCodes';

// ── Logger ────────────────────────────────────────────────────────────────────
export {
  logErro,
  logAviso,
  logInfo,
  logDebug,
  logValidacao,
} from './logger';

// ── Generator ─────────────────────────────────────────────────────────────────
export {
  gerarGradeSemanal,
  gerarGradePeriodo,
  precisaCobertura,
  // W1.1: geração de payloads de atendimento por Escala Padrão (sem I/O)
  gerarPayloadsAtendimento,
  // W1.2: geração de payloads por Alocações e por Plano Assistencial (sem I/O)
  gerarPayloadsAtendimentoPorAlocacoes,
  gerarPayloadsAtendimentoPorPlano,
} from './generator';

// ── Simulator ─────────────────────────────────────────────────────────────────
export {
  simularMudancaTipoAtendimento,
  simularPeriodo,
  estimarPlantoesPeriodo,
} from './simulator';

// ── Utils ────────────────────────────────────────────────────────────────────
export {
  sugerirEquipePorGrade,
  resumirGrade,
  turnosIguais,
  contarPlantoesPorGrade,
} from './utils';

// ── Singleton facade ──────────────────────────────────────────────────────────
// Importado de cada sub-módulo diretamente para evitar import circular.
import * as _resolver   from './resolver';
import * as _validator  from './validator';
import * as _errorCodes from './errorCodes';
import * as _logger     from './logger';
import * as _generator  from './generator';
import * as _simulator  from './simulator';
import * as _utils      from './utils';

export const escalaEngine = {
  resolver:   _resolver,
  validator:  _validator,
  generator:  _generator,
  simulator:  _simulator,
  utils:      _utils,
  errorCodes: _errorCodes,
  logger:     _logger,

  /**
   * Pré-aquece o cache do Resolver (chamada opcional no boot do app).
   * Sem esta chamada, o cache é populado na primeira resolução real.
   */
  preload: () => _resolver.ensureLoaded(),

  /**
   * Invalida o cache de catálogos (chamar após salvar qualquer catálogo).
   * Sem esta chamada, alterações no banco não refletem até próximo reload.
   */
  invalidarCache: () => _resolver.invalidarCache(),
};
