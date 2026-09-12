/**
 * B13 - Fase 4B - mapper do template `recibo-pagamento-prestador` (recibo).
 * Namespace `reciboPagamentoPrestador`. Derivavel do dominio: pacienteNome,
 * profissionalNome, profissionalCpf, profissionalFuncao (de `profissional`).
 * Extras (calculo do pagamento do mes, dado de negocio nao coberto por
 * nenhum dominio generico): mesAno, periodo, quantidadePlantoes, valor,
 * valorPorExtenso, chavePix, dataPagamento. `signatarios` e derivavel por
 * padrao do proprio profissional, mas pode ser sobrescrito via extras.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoReciboPagamentoPrestador(contextoRaw, extras) {
  exigirExtras(extras, ['mesAno', 'periodo', 'quantidadePlantoes', 'valor', 'valorPorExtenso', 'chavePix', 'dataPagamento'], 'ReciboPagamentoPrestador');
  const { paciente = {}, profissional = {} } = contextoRaw ?? {};
  const signatarios = extras.signatarios || [
    { nome: profissional.nome || '', papel: `Prestador(a) — CPF: ${profissional.cpf || ''}` },
  ];
  return {
    reciboPagamentoPrestador: {
      mesAno: extras.mesAno,
      profissionalFuncao: profissional.profissao || '',
      pacienteNome: paciente.nome || '',
      periodo: extras.periodo,
      quantidadePlantoes: extras.quantidadePlantoes,
      valor: extras.valor,
      valorPorExtenso: extras.valorPorExtenso,
      profissionalNome: profissional.nome || '',
      profissionalCpf: profissional.cpf || '',
      chavePix: extras.chavePix,
      dataPagamento: extras.dataPagamento,
      signatarios,
    },
  };
}
