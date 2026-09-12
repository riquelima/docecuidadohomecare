/**
 * B13 - Fase 4B - mapper do template `nota-debito` (recibo). Namespace
 * `notaDebito`. Derivavel do dominio: responsavelNome, pacienteNome,
 * contratoNumero. Extras (itens do debito e numeracao de emissao, dado de
 * negocio nao coberto por nenhum dominio generico): numero, dataEmissao,
 * mesAno, itens, vencimentoTexto.
 *
 * FASE 3 (SDP-PO-013, 2026-08-31, origem Financeiro) — `totalDebito` deixou
 * de ser extra manual: é somado automaticamente das linhas de
 * `extras.itens[].total` (mesmo padrão/helper `paraNumeroMonetario` já
 * usado por `cobranca.js` para `totalAPagar` — cada linha de itens é uma
 * string BRL já formatada, não reprocessada pelo Formatting Engine). Reduz
 * erro de digitação manual sem inventar nenhum dado — o total é sempre a
 * soma exata do que o usuário editou na lista.
 */
import { exigirExtras, paraNumeroMonetario } from './_shared.js';

export function mapearContextoNotaDebito(contextoRaw, extras) {
  exigirExtras(extras, ['numero', 'dataEmissao', 'mesAno', 'itens', 'vencimentoTexto'], 'NotaDebito');
  const { paciente = {}, responsavel = {}, contrato = {} } = contextoRaw ?? {};
  const itens = Array.isArray(extras.itens) ? extras.itens : [];
  const totalDebito = itens.reduce((soma, item) => soma + paraNumeroMonetario(item.total), 0);
  return {
    notaDebito: {
      numero: extras.numero,
      dataEmissao: extras.dataEmissao,
      responsavelNome: responsavel.nome || '',
      pacienteNome: paciente.nome || '',
      contratoNumero: contrato.numero || '',
      mesAno: extras.mesAno,
      itens,
      totalDebito,
      vencimentoTexto: extras.vencimentoTexto,
    },
  };
}
