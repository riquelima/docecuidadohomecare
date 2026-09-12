/**
 * comercialService.js — TASK-ARCH-002 (Service Boundary Enforcement)
 *
 * Fachada pública única do domínio Comercial (Contrato + Config Faturamento)
 * para consumo por UI (Pages/Components) e Hooks. Reexporta integralmente a
 * API de `comercialEngine` — nenhuma lógica nova, nenhum comportamento
 * alterado. Criado exclusivamente para eliminar o import direto
 * `@/lib/comercialEngine` que existia em `PacienteFormModal.jsx` e
 * `ConfigFinanceiraPage.jsx` (violação de camada UI→Engine documentada em
 * `docs/architecture/MASTER_ARCHITECTURE.md` §6.1).
 *
 * Consumidores devem importar exclusivamente daqui — nunca de
 * `@/lib/comercialEngine` diretamente.
 */
export {
  comercialEngine,
  criarContratoCompleto,
  atualizarContratoCompleto,
  sincronizarContrato,
  buscarContratoAtivo,
  buscarConfigAtivaPorContrato,
  buscarConfiguracaoComercial,
  validarConfiguracaoComercial,
  buscarConfiguracoesComerciais,
  CE_ERROR_CODES,
  CE_MESSAGES,
  STATUS_CONFIG_COMERCIAL,
  mapearTipoCobrancaLegado,
  TIPO_COBRANCA_PARA_FATURAMENTO,
} from '@/lib/comercialEngine';
