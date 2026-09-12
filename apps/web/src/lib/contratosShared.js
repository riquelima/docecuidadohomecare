// Rótulos, cores e helpers do módulo Contratos — fonte única.
import { CONTRATO_STATUS_COLORS } from '@/lib/statusColors';
// TASK-HML-007+ — Automação de Contrato (pendência #26), migration 056.
//
// Ciclo de vida jurídico completo (ADR-D031/D032, decisão do usuário
// 2026-07-07): Rascunho → Enviado → Assinado → Vigente → Suspenso/Encerrado.
// "Ativo" deixou de existir (substituído por "Vigente" — termo jurídico mais
// preciso; contratos antigos foram migrados na migration 056).

export const STATUS_CONTRATO = {
  rascunho: 'Rascunho',
  enviado: 'Enviado',
  assinado: 'Assinado',
  vigente: 'Vigente',
  suspenso: 'Suspenso',
  encerrado: 'Encerrado',
};

// Sprint "Padronização Global de Cores" (2026-07-09): fonte real agora é
// @/lib/statusColors.js — mantido o nome `STATUS_CONTRATO_COLORS` para não
// quebrar os consumidores existentes.
export const STATUS_CONTRATO_COLORS = CONTRATO_STATUS_COLORS;

// Transições manuais permitidas via botão de ação na tela de Contratos.
// "vigente" nunca é uma transição manual simples — sempre passa pelo
// workflow ATIVACAO_CONTRATO (cria Cliente+Paciente+Plano+congela o Lead).
export const PROXIMA_TRANSICAO_MANUAL = {
  rascunho: { status: 'enviado', label: 'Marcar como Enviado' },
  enviado: { status: 'assinado', label: 'Marcar como Assinado' },
};

export { formatCurrency as formatBRL } from '@/lib/formatters';

// ─── Auditoria de Envio/Assinatura (Consolidação Comercial — achado C3) ──────
// Espelho, para Contratos (migration 094), da mesma regra pura criada em
// `propostasShared.montarAuditoriaTransicaoProposta` (migration 093).
// Aplicada exclusivamente por `useContratos.avancarStatus` — o único caminho
// de transição manual rascunho→enviado→assinado.
//
// Vocabulários espelham EXATAMENTE os selects da migration 094.
export const CANAIS_ENVIO_CONTRATO = {
  whatsapp: 'WhatsApp', email: 'E-mail', telefone: 'Telefone',
  presencial: 'Presencial', outro: 'Outro',
};
export const FORMAS_ASSINATURA_CONTRATO = {
  assinatura_digital: 'Assinatura digital', presencial: 'Presencial',
  whatsapp: 'WhatsApp', email: 'E-mail', outro: 'Outro',
};

/**
 * Monta o carimbo de auditoria de uma transição de status do Contrato.
 * PURA — zero IO. Idempotente: nunca sobrescreve envio/assinatura já
 * registrados. `extras` (canal_envio/forma_assinatura/assinado_por) vem do
 * diálogo de transição; na ausência, o carimbo mínimo (data/quem/origem) é
 * gravado mesmo assim. `origem` preparado para a ISA (manual|sistema|isa).
 *
 * @returns {object} patch a mesclar no update de status (ou {} se nada a carimbar)
 */
export function montarAuditoriaTransicaoContrato(contratoAtual, novoStatus, operadorId, extras = {}, origem = 'manual') {
  const patch = {};
  const statusAnterior = contratoAtual?.status || '';
  const agoraISO = new Date().toISOString();

  if (novoStatus === 'enviado' && statusAnterior !== 'enviado' && !contratoAtual?.data_envio) {
    patch.data_envio = agoraISO;
    patch.enviado_por = extras.enviado_por || operadorId || 'sistema';
    if (extras.canal_envio) patch.canal_envio = extras.canal_envio;
    patch.origem_execucao = extras.origem_execucao || origem;
  }

  if (novoStatus === 'assinado' && statusAnterior !== 'assinado' && !contratoAtual?.data_assinatura) {
    patch.data_assinatura = agoraISO;
    patch.assinado_por = extras.assinado_por || operadorId || 'sistema';
    if (extras.forma_assinatura) patch.forma_assinatura = extras.forma_assinatura;
    patch.origem_execucao = extras.origem_execucao || origem;
  }

  return patch;
}
