/**
 * B13 - Fase 4B - mapper do template `declaracao-funcao` (declaracao).
 * Namespace `declaracaoFuncao`. Derivavel do dominio: profissionalNome,
 * profissionalCpf (de `profissional`), dataInicio (de `profissional.data_entrada`
 * - cuidadoras). Extras (finalidade da declaracao e emissao, nao cobertos
 * por nenhum dominio generico): profissionalFuncao (papel exercido, texto
 * livre distinto do `select` de profissao), finalidade, dataEmissao, cidade,
 * signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoDeclaracaoFuncao(contextoRaw, extras) {
  exigirExtras(extras, ['profissionalFuncao', 'finalidade', 'dataEmissao', 'cidade', 'signatarios'], 'DeclaracaoFuncao');
  const { profissional = {} } = contextoRaw ?? {};
  return {
    declaracaoFuncao: {
      profissionalNome: profissional.nome || '',
      profissionalCpf: profissional.cpf || '',
      profissionalFuncao: extras.profissionalFuncao,
      dataInicio: profissional.data_entrada || extras.dataInicio || '',
      finalidade: extras.finalidade,
      dataEmissao: extras.dataEmissao,
      cidade: extras.cidade,
      signatarios: extras.signatarios,
    },
  };
}
