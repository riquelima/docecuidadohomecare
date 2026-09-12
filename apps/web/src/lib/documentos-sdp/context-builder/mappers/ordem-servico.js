/**
 * B13 - Fase 4B - mapper do template piloto `ordem-servico` (codigo real
 * `piloto-ordem-servico`, categoria outro). Como no piloto da Declaracao,
 * o conversor assistido preserva namespaces JA EXISTENTES do legado
 * (`profissional.*`, `paciente.*`, `contrato.*`, `responsavel.*`,
 * `ordemServico.*`) - o mapper retorna MULTIPLOS namespaces. Quase
 * totalmente derivavel do dominio (nomes/funcao/telefone do profissional;
 * endereco/cidade/diagnostico do paciente; carga horaria/inicio do
 * contrato; nome/telefone do responsavel). `bairro` nao existe como campo
 * proprio em `pacientes` (endereco e campo unico) - extra opcional.
 * `telefoneCoordenacao` (telefone institucional, nao de negocio do
 * paciente/contrato) e extra obrigatorio.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoOrdemServico(contextoRaw, extras) {
  exigirExtras(extras, ['telefoneCoordenacao'], 'OrdemServico');
  const { profissional = {}, paciente = {}, contrato = {}, responsavel = {} } = contextoRaw ?? {};
  return {
    profissional: {
      nome: profissional.nome || '',
      funcao: profissional.profissao || extras.profissionalFuncao || '',
      telefone: profissional.telefone || '',
    },
    paciente: {
      nome: paciente.nome || '',
      endereco: paciente.endereco || '',
      bairro: extras.bairro || '',
      cidade: paciente.cidade || '',
      diagnostico: paciente.diagnostico || '',
    },
    contrato: {
      cargaHoraria: contrato.carga_horaria || '',
      dataInicio: contrato.vigencia_inicio || '',
    },
    responsavel: {
      nome: responsavel.nome || '',
      telefone: responsavel.telefone || '',
    },
    ordemServico: {
      telefoneCoordenacao: extras.telefoneCoordenacao,
    },
  };
}
