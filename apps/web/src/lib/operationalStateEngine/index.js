/**
 * operationalStateEngine/index.js
 *
 * Ponto de entrada único do Motor de Estado Operacional.
 * Re-exporta toda a API pública e expõe o singleton OperationalStateEngine.
 *
 * Uso recomendado:
 *   import { podeGerarEscala } from '@/lib/operationalStateEngine';
 *   // ou via singleton:
 *   import { OperationalStateEngine } from '@/lib/operationalStateEngine';
 *   const resultado = await OperationalStateEngine.podeGerarEscala(paciente);
 *
 * Sprint M3 — Motor de Estado Operacional
 */

// ── Funções públicas do Validator ─────────────────────────────────────────────
export {
  resolverEstado,
  validarOperacao,
  podeGerarEscala,
  // C26 (PD-03): `podeGerarDocumento` foi removida do motor — ver a nota no
  // lugar dela em `validator.js`. Não há substituto.
  podeFaturar,
  podePagar,
  podeEncerrarContrato,
  // M4: mutação de estado com publicação de evento
  alterarEstadoPaciente,
  // ADR-LIFECYCLE-001: mutação individual de estado de atendimento
  // (cancelamento avulso, encerramento manual) — mesma garantia de
  // alterarEstadoPaciente acima.
} from './validator';

// ── Resolver — cache + listagens ──────────────────────────────────────────────
export {
  ensureLoaded,
  invalidarCacheOSE,
  resolverEstadoPaciente,
  resolverEstadoContrato,
  resolverEstadoPlano,
  resolverEstadoEscala,
  resolverEstadoAtendimento,
  listarEstadosPaciente,
  listarEstadosContrato,
  listarEstadosPlano,
  listarEstadosEscala,
  listarEstadosAtendimento,
} from './resolver';

// ── Rules — utilitários puros ─────────────────────────────────────────────────
export {
  avaliarPermissao,
  isEstadoCritico,
  isEstadoAtivo,
  codigoOSEPorEstado,
  ESTADO_PADRAO,
  ESTADO_PADRAO_CONTRATO,
  ESTADO_PADRAO_PLANO,
  ESTADO_PADRAO_ATENDIMENTO,
} from './rules';

// ── Error Codes ───────────────────────────────────────────────────────────────
export {
  CODIGOS_OSE,
  resultadoPermitido,
  resultadoBloqueado,
  criarAviso,
} from './errorCodes';

// ── Logger ────────────────────────────────────────────────────────────────────
export {
  logOperacao,
  logErro,
  logAviso,
  logInfo,
  logDebug,
} from './logger';

// ADR-LIFECYCLE-001 (ETAPA 14, clean up 07/08/2026): `./events.js` (modelo de
// eventos "TIPOS_EVENTO"/"pacienteEstadoAlterado"/etc. LOCAL ao OSE) era um
// TERCEIRO sistema de eventos paralelo, nunca consumido — nenhum arquivo em
// src/ (fora do próprio módulo/index) importava nada daqui; a mensageria real
// sempre foi `@/lib/domainEvents` (eventFactory.js + eventBus real), inclusive
// para os mesmos conceitos (`pacienteEstadoAlterado` etc. já existem lá, com
// nome idêntico, causando risco de confusão). Confirmado por busca exaustiva
// em todo `src/` antes da remoção — zero import de `'@/lib/operationalStateEngine/events'`
// ou de qualquer export deste arquivo via `'@/lib/operationalStateEngine'`/
// `'@/services/operationalStateService'` (que faz `export *`). Removido por
// completo (arquivo `events.js` excluído) — compatibilidade preservada porque
// não havia nenhum consumidor real.

// ── Singleton — facade para acesso simplificado ───────────────────────────────

import * as _validator from './validator';
import * as _resolver  from './resolver';
import * as _rules     from './rules';
import * as _codes     from './errorCodes';
import * as _logger    from './logger';

/**
 * Facade singleton do Motor de Estado Operacional.
 * Expõe todas as funcionalidades sob um único objeto para
 * uso conveniente onde não se quer importar cada função individualmente.
 *
 * Exemplo:
 *   const { permitido, motivo } = await OperationalStateEngine.podeGerarEscala(paciente);
 */
export const OperationalStateEngine = Object.freeze({
  // Validator
  resolverEstado:        _validator.resolverEstado,
  validarOperacao:       _validator.validarOperacao,
  podeGerarEscala:       _validator.podeGerarEscala,
  podeFaturar:           _validator.podeFaturar,
  podePagar:             _validator.podePagar,
  podeEncerrarContrato:  _validator.podeEncerrarContrato,
  alterarEstadoPaciente: _validator.alterarEstadoPaciente, // M4

  // Resolver
  ensureLoaded:              _resolver.ensureLoaded,
  invalidarCache:            _resolver.invalidarCacheOSE,
  listarEstadosPaciente:     _resolver.listarEstadosPaciente,
  listarEstadosContrato:     _resolver.listarEstadosContrato,
  listarEstadosPlano:        _resolver.listarEstadosPlano,
  listarEstadosEscala:       _resolver.listarEstadosEscala,
  listarEstadosAtendimento:  _resolver.listarEstadosAtendimento,

  // Utilities
  rules:  _rules,
  codes:  _codes,
  logger: _logger,
  // ADR-LIFECYCLE-001 (ETAPA 14): `events` (facade para o `./events.js` morto)
  // removido — ver comentário acima. Mensageria real é `@/lib/domainEvents`.
});
