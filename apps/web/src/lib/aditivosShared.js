// Rótulos, cores e helpers do módulo Aditivo Contratual — fonte única.
// TASK-CRM-003 — Fluxo 001, etapa pós-Contrato (docs/documentos/templates/
// clientes/ADITIVO_CONTRATUAL.md). Mesmo padrão de contratosShared.js.
import { ADITIVO_STATUS_COLORS } from '@/lib/statusColors';

export const STATUS_ADITIVO = {
  rascunho: 'Rascunho',
  emitido: 'Emitido',
  assinado: 'Assinado',
  vigente: 'Vigente',
  cancelado: 'Cancelado',
};

export const STATUS_ADITIVO_COLORS = ADITIVO_STATUS_COLORS;

export const MOTIVO_ADITIVO = {
  reajuste_valor: 'Reajuste de Valor',
  mudanca_escopo: 'Mudança de Escopo',
  outro: 'Outro',
};

// Transições manuais permitidas via botão de ação — "vigente" é quando o
// aditivo passa a valer de fato: se `motivo === 'reajuste_valor'`, é o
// gatilho para aplicar `valor_novo` em `contratos.valor_fixo` (ver
// useAditivos.ativarAditivo).
export const PROXIMA_TRANSICAO_ADITIVO = {
  rascunho: { status: 'emitido', label: 'Marcar como Emitido' },
  emitido: { status: 'assinado', label: 'Marcar como Assinado' },
  assinado: { status: 'vigente', label: 'Ativar Aditivo' },
};

// GO-LIVE-BLOCKER-CRM-001 (fechamento de CRM-001/G13) — origem do Aditivo:
// "manual" é o fluxo original (Coordenador/Comercial abre o AditivoFormModal),
// "automatico" é o novo gatilho — criado pelo próprio sistema quando um Plano
// Assistencial VIGENTE é substituído/alterado para um Contrato já Vigente
// (Princípio 8 do ADR-CRM-004). Campo opcional — Aditivos manuais anteriores
// a esta migration ficam com `origem` vazio, tratado como "manual" na UI.
export const ORIGEM_ADITIVO = {
  manual: 'Manual',
  automatico: 'Automático (mudança de Plano Assistencial)',
};

/**
 * GO-LIVE-BLOCKER-CRM-001 (CRM-001/G13) — monta o payload de um Aditivo
 * disparado AUTOMATICAMENTE quando um Plano Assistencial vigente é
 * substituído/alterado para um Contrato já Vigente. Reaproveita o mesmo
 * schema e o mesmo ciclo de vida (`PROXIMA_TRANSICAO_ADITIVO` acima) do
 * Aditivo manual — nasce em "rascunho", exatamente como um Aditivo criado à
 * mão pelo `AditivoFormModal`; cabe ao Comercial/Coordenação revisar e
 * formalizá-lo depois (emitir → assinar → ativar), pelo MESMO fluxo já
 * existente. Não bloqueia a alteração operacional do Plano — garante que ela
 * nunca fique sem o rastro formal correspondente (objetivo do mandato: "não
 * pode substituir silenciosamente... SEM o mecanismo formal", não "não pode
 * substituir").
 *
 * Função pura (zero IO) — reutilizada tanto pelo hook `usePlanoAssistencial`
 * (via `contratosService.aditivos`) quanto pelo handler de workflow
 * `criarAditivoAutomaticoMudancaEscopo` (`workflowExecutor.js`), evitando
 * duas fontes de verdade para o formato deste registro.
 */
export function montarAditivoAutomaticoMudancaEscopo({ contratoId, planoId, numero, dataVigencia }) {
  return {
    contrato_id: contratoId,
    numero,
    motivo: 'mudanca_escopo',
    alteracoes: 'Gerado automaticamente pelo sistema: alteração do Plano Assistencial de um contrato vigente (CRM-001/G13).',
    valor_anterior: null,
    valor_novo: null,
    data_vigencia: dataVigencia,
    status: 'rascunho',
    observacoes: 'Aditivo criado automaticamente ao detectar alteração do Plano Assistencial vigente — requer revisão e formalização (emitir/assinar/ativar) pelo Comercial/Coordenação.',
    origem: 'automatico',
    plano_assistencial_id: planoId,
  };
}

export { formatCurrency as formatBRL } from '@/lib/formatters';
