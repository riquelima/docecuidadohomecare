/**
 * B13 - Fase 4B - mapper do template `recibo-pagamento` (codigo real
 * `recibo-pagamento`, categoria recibo — renomeado nesta rodada, removido o
 * prefixo `piloto-` do codigo/registry_id em produção; ver migration de
 * renomeação e `manifesto.js`). Namespace `reciboPagamento`.
 * Derivavel do dominio: respFinanceiroNome/respFinanceiroCpf (de
 * `responsavel_financeiro`, do contrato), contratoNumero, pacienteNome,
 * pacienteCidade, formaCobranca. Extras (numeracao de emissao e
 * representante da empresa, dado de negocio nao coberto por nenhum
 * dominio generico): numero, dataEmissao, mesAno, representanteEmpresa.
 *
 * FASE 3 (SDP-PO-013, 2026-08-31) — DECISÃO DO PO (aprovação "FASE 0",
 * 2026-08-31, item 2), evolução aplicada agora: `valorMensal` NUNCA MAIS
 * vem de `contrato.valor_mensal` (o modelo emitia assumindo mensalidade
 * paga integralmente, sem checar nenhum recebimento real). Passa a exigir
 * `extras.valorRecebidoConfirmado` — o `total_recebido` do recebimento
 * REAL com `status = "recebido"` da competência escolhida, resolvido e
 * validado pelo Wizard (`GerarDocumentoWizard.jsx`, origem Financeiro)
 * ANTES de chamar este mapper. Se não houver recebimento confirmado, o
 * Wizard bloqueia a geração antes de chegar aqui — este mapper nunca
 * recebe um valor "assumido".
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoReciboPagamento(contextoRaw, extras) {
  exigirExtras(
    extras,
    ['numero', 'dataEmissao', 'mesAno', 'representanteEmpresa', 'valorRecebidoConfirmado'],
    'ReciboPagamento'
  );
  const { paciente = {}, contrato = {}, responsavel_financeiro: respFin = {} } = contextoRaw ?? {};
  return {
    reciboPagamento: {
      numero: extras.numero,
      dataEmissao: extras.dataEmissao,
      respFinanceiroNome: respFin.nome || '',
      respFinanceiroCpf: respFin.cpf || '',
      // DECISÃO DO PO (2026-08-31) — ver nota de cabeçalho: nunca mais
      // contrato.valor_mensal. Vem do recebimento real confirmado.
      valorMensal: extras.valorRecebidoConfirmado,
      pacienteNome: paciente.nome || '',
      contratoNumero: contrato.numero || '',
      mesAno: extras.mesAno,
      formaCobranca: contrato.forma_cobranca || '',
      pacienteCidade: paciente.cidade || '',
      representanteEmpresa: extras.representanteEmpresa,
    },
  };
}
