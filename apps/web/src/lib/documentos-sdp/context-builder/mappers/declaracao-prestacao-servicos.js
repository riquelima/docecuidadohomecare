/**
 * B13 - Fase 4B - mapper do template piloto `declaracao-prestacao-servicos`
 * (categoria declaracao). Diferente dos demais mappers, este template
 * (conversor assistido, Batch 0) preserva os namespaces JA EXISTENTES do
 * legado (`paciente.*`, `contrato.*`, `documento.*`,
 * `declaracaoPrestacaoServicos.*`) em vez de um namespace unico - o mapper
 * retorna MULTIPLOS namespaces (ver contexto.js do piloto). Derivavel do
 * dominio quase por completo (nomes/cpf/endereco do paciente; numero/
 * vigencia/valor/tipo de servico do contrato - traduzindo snake_case do
 * PocketBase para o camelCase esperado pelo template). Extras (nao
 * derivaveis): dataEmissaoExtenso (data por extenso, formatacao de
 * apresentacao), representanteEmpresa.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoDeclaracaoPrestacaoServicos(contextoRaw, extras) {
  exigirExtras(extras, ['dataEmissaoExtenso', 'representanteEmpresa'], 'DeclaracaoPrestacaoServicos');
  const { paciente = {}, contrato = {} } = contextoRaw ?? {};
  return {
    paciente: {
      nome: paciente.nome || '',
      cpf: paciente.cpf || '',
      endereco: paciente.endereco || '',
      cidade: paciente.cidade || '',
    },
    contrato: {
      tipoServico: contrato.tipo_servico || '',
      cargaHoraria: contrato.carga_horaria || '',
      numero: contrato.numero || '',
      dataInicio: contrato.vigencia_inicio || '',
      dataFim: contrato.vigencia_fim || '',
      valorMensal: contrato.valor_mensal ?? 0,
    },
    documento: {
      dataEmissaoExtenso: extras.dataEmissaoExtenso,
    },
    declaracaoPrestacaoServicos: {
      representanteEmpresa: extras.representanteEmpresa,
    },
  };
}
