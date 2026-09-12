/**
 * estudoComercialEngine/index.js
 * EPIC-CORE-001 — Consolidação da Jornada Comercial (Core do Salutis Care OS).
 *
 * "Estudo Comercial" é o núcleo comercial único: Lead (referência) + Responsável +
 * Avaliação Inicial + Plano Assistencial (estudo/hipótese) + Simulações + Cenários +
 * Pricing + Memória de Cálculo + Observações + Documentos + Versões + Histórico +
 * Status + Origem + Timeline. Ver docs/crm/anexos/ESTUDO_COMERCIAL.md.
 *
 * REGRA DE OURO (explícita na EPIC): este módulo NUNCA reimplementa a
 * precificação. Todo cálculo de valor é delegado a
 * `pricingEngine.calcularPrecificacao` — aqui apenas orquestramos versionamento,
 * timeline e a decisão de qual versão fica "vigente". Nenhum outro módulo do
 * sistema (Proposta, Paciente, Assistente de Implantação, Dashboard) deve tomar
 * decisão de precificação — todos apenas CONSOMEM o resultado já calculado e
 * persistido aqui (ver estudoComercialService.js).
 *
 * Módulo PURO — zero IO, zero PocketBase, zero React. Mesmo contrato de pureza
 * de `pricingEngine`, `comercialEngine`, `competenciaEngine`, `financialEngine`.
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }.
 */

import { calcularPrecificacao } from '../pricingEngine/index.js';
import { resultadoSucesso, resultadoErro, EC_ERROR_CODES, toNum } from './errorCodes.js';
// EPIC-CRM-001 ("Melhoria obrigatória #2" — Timeline reutilizável): a
// construção de entradas de timeline deixou de ser implementada localmente
// aqui e passou a vir de `timelineShared`, a mesma fonte usada por
// `leadEngine` — nunca duplicar esta função em um novo Engine.
import { criarEntradaTimeline } from '../timelineShared/index.js';

/**
 * Único ponto de cálculo de precificação dentro do fluxo comercial. Repassa
 * a entrada tal qual ao pricingEngine — nunca ajusta, nunca reinterpreta.
 * Qualquer módulo que precise de um valor (Proposta, Simulação, Dashboard)
 * deve chamar esta função (via estudoComercialService) e persistir o
 * resultado no Estudo Comercial — nunca recalcular localmente.
 *
 * @param {object} entradaPricing — mesmo formato de `pricingEngine.calcularPrecificacao`.
 * @returns {{ok:true, dados:object}|{ok:false, erro:object}}
 */
export function calcularPrecificacaoEstudo(entradaPricing = {}) {
  if (!entradaPricing || typeof entradaPricing !== 'object') {
    return resultadoErro(EC_ERROR_CODES.EC004);
  }
  // Delegação direta — o Estudo Comercial nunca duplica a fórmula do Pricing Engine.
  return calcularPrecificacao(entradaPricing);
}

/**
 * Gera o próximo número de sequência de versão para um `numero_estudo` já
 * existente. Mirror do padrão comprovado em `planos_assistenciais`
 * (usePlanoAssistencial.proximaVersao) — puro, recebe a última versão
 * conhecida (resolvida pelo Service via IO) e devolve a próxima.
 */
export function proximaVersaoEstudo(ultimaVersaoConhecida) {
  const n = toNum(ultimaVersaoConhecida);
  return n > 0 ? n + 1 : 1;
}

/**
 * Decide quais outras versões do mesmo `numero_estudo` devem deixar de ser
 * "vigente" quando uma nova versão é ativada — mesma invariante de
 * `garantirUmaVigente()` em `usePlanoAssistencial.js`: apenas UMA versão
 * vigente por Estudo Comercial. Função pura — o Service executa os updates.
 *
 * @param {{id:string, vigente:boolean}[]} versoesExistentes
 * @param {string} versaoAtivadaId
 * @returns {string[]} ids que devem receber vigente=false
 */
export function decidirVersoesParaDesativar(versoesExistentes = [], versaoAtivadaId) {
  return (versoesExistentes || [])
    .filter(v => v.id !== versaoAtivadaId && v.vigente)
    .map(v => v.id);
}

// `criarEntradaTimeline` é re-exportada (não redefinida) para manter
// compatibilidade com `estudoComercialService.js`, que já a importava
// daqui — ver `timelineShared/index.js` para a implementação única.
export { criarEntradaTimeline };

/**
 * Valida se um Estudo Comercial está pronto para ser "publicado" como
 * Proposta — precisa ter uma precificação (`pricing_atual`) já calculada.
 * Regra explícita da EPIC: "A Proposta ... referencia uma versão, nunca
 * armazena seu próprio cálculo" — logo o cálculo precisa existir ANTES.
 */
export function validarPublicacaoComoProposta(estudo) {
  if (!estudo?.pricing_atual || Object.keys(estudo.pricing_atual || {}).length === 0) {
    return resultadoErro(EC_ERROR_CODES.EC005);
  }
  return resultadoSucesso(true);
}

/**
 * Valida os campos mínimos de identificação de um Estudo Comercial antes da
 * criação (numero_estudo + versão) — mesma responsabilidade de
 * `validator.js` do pricingEngine, mas para o envelope do Estudo, não para o
 * cálculo em si (que continua sendo validado pelo próprio pricingEngine).
 */
export function validarIdentificacaoEstudo({ numero_estudo, versao }) {
  if (!numero_estudo) return resultadoErro(EC_ERROR_CODES.EC001);
  const v = toNum(versao);
  if (!versao || v < 1 || !Number.isInteger(v)) return resultadoErro(EC_ERROR_CODES.EC002);
  return resultadoSucesso(true);
}


// ─── EPIC-CRM-002 — Expansão do EC como centro da jornada ────────────────────

/**
 * Valida os dados mínimos do paciente dentro do Estudo Comercial.
 * O EC concentra dados do paciente (nome, endereço, clínico, necessidade).
 * Para criação inicial, apenas `paciente_nome` é obrigatório — os demais
 * são preenchidos progressivamente durante a avaliação.
 *
 * @param {{ paciente_nome?: string }} dados
 */
export function validarDadosPacienteEstudo(dados = {}) {
  if (!dados.paciente_nome || !String(dados.paciente_nome).trim()) {
    return resultadoErro(EC_ERROR_CODES.EC007);
  }
  return resultadoSucesso(true);
}

/**
 * Valida que a criação do EC a partir de um Lead tem rastreabilidade.
 * lead_id é obrigatório nesse caminho.
 *
 * @param {{ lead_id?: string }} dados
 */
export function validarCriacaoDeLeadData(dados = {}) {
  if (!dados.lead_id) {
    return resultadoErro(EC_ERROR_CODES.EC008);
  }
  return resultadoSucesso(true);
}

/**
 * Monta o payload de criação do Estudo Comercial a partir dos dados de um Lead.
 * Tradução pura — zero lógica de negócio, zero IO.
 * TASK-CRM-004: expandido para copiar TODOS os dados do pré-cadastro do Lead
 * (responsável, endereço, paciente, clínico, necessidade) → zero redigitação.
 *
 * @param {{ id, codigo, nome, telefone, whatsapp, email, cidade, estado, bairro, origem,
 *           responsavel_nome, responsavel_cpf, responsavel_parentesco, responsavel_telefone,
 *           responsavel_whatsapp, responsavel_email, endereco_cep, endereco_logradouro,
 *           endereco_numero, endereco_complemento, endereco_referencia,
 *           paciente_nome, paciente_data_nascimento, paciente_sexo,
 *           diagnostico_principal, condicoes_clinicas, observacoes_clinicas,
 *           tipo_atendimento, previsao_inicio, urgencia, objetivo_atendimento }} lead
 * @param {string} operadorId
 * @returns {object} payload parcial para estudoComercialService.criarEstudo
 */
export function montarEstudoDeLeadData(lead = {}, operadorId) {
  // Após migration 049, Lead e EC compartilham o mesmo catálogo de 12 valores oficiais.
  // Passagem direta — sem mapeamento.

  return {
    lead_id: lead.id || '',
    // Dados de contato copiados do Lead → campo lead_referencia (json, mantém compatibilidade)
    leadReferencia: {
      leadId: lead.id || '',
      codigo: lead.codigo || '',
      telefone: lead.telefone || '',
      whatsapp: lead.whatsapp || '',
      email: lead.email || '',
      nome: lead.nome || '',
    },
    // Responsável → campo responsavel_referencia do EC (json)
    responsavelReferencia: {
      nome: lead.responsavel_nome || '',
      cpf: lead.responsavel_cpf || '',
      parentesco: lead.responsavel_parentesco || '',
      telefone: lead.responsavel_telefone || '',
      whatsapp: lead.responsavel_whatsapp || '',
      email: lead.responsavel_email || '',
    },
    // Paciente — campos diretos do EC
    pacienteNomeReferencia: lead.paciente_nome || lead.nome || '',
    paciente_nome: lead.paciente_nome || '',
    paciente_data_nascimento: lead.paciente_data_nascimento || null,
    paciente_sexo: lead.paciente_sexo || '',
    // Endereço do paciente
    paciente_endereco: lead.endereco_logradouro ? `${lead.endereco_logradouro}${lead.endereco_numero ? ', ' + lead.endereco_numero : ''}` : '',
    paciente_cidade: lead.cidade || '',
    paciente_estado: lead.estado || '',
    paciente_cep: lead.endereco_cep || '',
    paciente_bairro: lead.bairro || '',
    paciente_complemento: lead.endereco_complemento || '',
    paciente_ponto_referencia: lead.endereco_referencia || '',
    // Avaliação clínica
    hipotese_diagnostica: lead.diagnostico_principal || '',
    condicoes: Array.isArray(lead.condicoes_clinicas) ? lead.condicoes_clinicas : [],
    observacoes_clinicas: lead.observacoes_clinicas || '',
    // Necessidade
    tipo_atendimento: lead.tipo_atendimento || null,
    data_prevista_inicio: lead.previsao_inicio || null,
    urgencia: lead.urgencia || '',
    preferencias_familiares: lead.objetivo_atendimento || '',
    // Meta
    cidade: lead.cidade || '',
    origem: lead.origem || 'manual',
    responsavelAtual: operadorId || '',
    criadoPor: operadorId || '',
    observacoes: lead.observacoes || '',
  };
}

/**
 * Valida se um cenário pode gerar Proposta — precisa existir ao menos um
 * cenário com status 'aprovado' no Estudo Comercial (via collection de
 * simulações). Função pura — recebe a lista de simulações já buscada.
 *
 * @param {{ status: string }[]} simulacoes — registros da collection estudos_comerciais_simulacoes
 * @returns {{ ok:true, dados: object }|{ ok:false, erro: object }}
 */
export function validarExisteCenarioAprovado(simulacoes = []) {
  const aprovado = (simulacoes || []).find(s => s.status === 'aprovado');
  if (!aprovado) {
    return resultadoErro(EC_ERROR_CODES.EC010);
  }
  return resultadoSucesso(aprovado);
}

/**
 * Status válidos do Estudo Comercial — conforme DOMAIN_MODEL_CRM.md §6.3.
 */
export const STATUS_ESTUDO_COMERCIAL = Object.freeze({
  EM_ANDAMENTO: 'em_andamento',
  SIMULACAO: 'simulacao',
  PRECIFICADO: 'precificado',
  PUBLICADO: 'publicado',
  CONVERTIDO: 'convertido',
  ARQUIVADO: 'arquivado',
});
