/**
 * B13 - Fase 4B - indice publico dos 56 mappers de contexto por template.
 * Chave = `codigo` do template no Registry (mesmo valor de `CODIGO` em cada
 * `template.js` - ver os diretorios migracao-b13 e piloto-b13, arquivo template.js de cada template).
 * Cada mapper tem assinatura `(contextoRaw, extras) => { <namespace(s)>: {...} }`,
 * onde `contextoRaw` e a saida crua de `montarContextoDocumental` (Context
 * Builder oficial, index.js) e `extras` e o dado de negocio especifico do
 * template que nao existe em nenhum dominio generico (ver cada mapper para
 * a lista exata de extras obrigatorios).
 */
import { mapearContextoAditivoContratual } from './aditivo-contratual.js';
import { mapearContextoAdvertencia } from './advertencia.js';
import { mapearContextoAtaReuniaoCorporativa } from './ata-reuniao-corporativa.js';
import { mapearContextoAvaliacaoEnfermagem } from './avaliacao-enfermagem.js';
import { mapearContextoAvaliacaoInicialEnfermagem } from './avaliacao-inicial-enfermagem.js';
import { mapearContextoAvaliacaoProfissional } from './avaliacao-profissional.js';
import { mapearContextoCartaApresentacao } from './carta-apresentacao.js';
import { mapearContextoCartaNegociacao } from './carta-negociacao.js';
import { mapearContextoChecklistAssistencial } from './checklist-assistencial.js';
import { mapearContextoChecklistImplantacao } from './checklist-implantacao.js';
import { mapearContextoCobranca } from './cobranca.js';
import { mapearContextoComparativoPlanos } from './comparativo-planos.js';
import { mapearContextoComunicacaoCliente } from './comunicacao-cliente.js';
import { mapearContextoComunicacaoInterna } from './comunicacao-interna.js';
import { mapearContextoComunicacaoProfissional } from './comunicacao-profissional.js';
import { mapearContextoComunicadoReinternacao } from './comunicado-reinternacao.js';
import { mapearContextoContratoParticularServicos } from './contrato-particular-servicos.js';
import { mapearContextoContratoPrestador } from './contrato-prestador.js';
import { mapearContextoDeclaracaoFuncao } from './declaracao-funcao.js';
import { mapearContextoDemonstrativoFinanceiro } from './demonstrativo-financeiro.js';
import { mapearContextoDistratoContratual } from './distrato-contratual.js';
import { mapearContextoEscopoAtendimento } from './escopo-atendimento.js';
import { mapearContextoEstudoComercial } from './estudo-comercial.js';
import { mapearContextoEvolucaoEnfermagem } from './evolucao-enfermagem.js';
import { mapearContextoFaturaServicos } from './fatura-servicos.js';
import { mapearContextoMemorando } from './memorando.js';
import { mapearContextoNotaDebito } from './nota-debito.js';
import { mapearContextoOficio } from './oficio.js';
import { mapearContextoOrcamentoSimplificado } from './orcamento-simplificado.js';
import { mapearContextoDeclaracaoPrestacaoServicos } from './declaracao-prestacao-servicos.js';
import { mapearContextoOrdemServico } from './ordem-servico.js';
import { mapearContextoPlanoAssistencial } from './plano-assistencial.js';
import { mapearContextoPropostaComercial } from './proposta-comercial.js';
import { mapearContextoReciboPagamento } from './piloto-recibo-pagamento.js';
import { mapearContextoPlanoTerapeutico } from './plano-terapeutico.js';
import { mapearContextoPrestacaoContas } from './prestacao-contas.js';
import { mapearContextoProcuracao } from './procuracao.js';
import { mapearContextoReajusteContratual } from './reajuste-contratual.js';
import { mapearContextoReciboPagamentoPrestador } from './recibo-pagamento-prestador.js';
import { mapearContextoReembolso } from './reembolso.js';
import { mapearContextoRegistroIntercorrencia } from './registro-intercorrencia.js';
import { mapearContextoRegistroOcorrencia } from './registro-ocorrencia.js';
import { mapearContextoRegistroVisitaDomiciliar } from './registro-visita-domiciliar.js';
import { mapearContextoRegistroVisitaTecnica } from './registro-visita-tecnica.js';
import { mapearContextoRelatorioAlta } from './relatorio-alta.js';
import { mapearContextoRelatorioMensalAcompanhamento } from './relatorio-mensal-acompanhamento.js';
import { mapearContextoRenovacaoContratual } from './renovacao-contratual.js';
import { mapearContextoRetornoContratual } from './retorno-contratual.js';
import { mapearContextoSimulacaoFinanceira } from './simulacao-financeira.js';
import { mapearContextoSolicitacaoCobertura } from './solicitacao-cobertura.js';
import { mapearContextoSuspensaoAtendimento } from './suspensao-atendimento.js';
import { mapearContextoSuspensaoPrestador } from './suspensao-prestador.js';
import { mapearContextoTermoConfidencialidade } from './termo-confidencialidade.js';
import { mapearContextoTermoLgpd } from './termo-lgpd.js';
import { mapearContextoTermoResponsabilidade } from './termo-responsabilidade.js';

export const MAPPERS = Object.freeze({
  'aditivo-contratual': mapearContextoAditivoContratual,
  'advertencia': mapearContextoAdvertencia,
  'ata-reuniao-corporativa': mapearContextoAtaReuniaoCorporativa,
  'avaliacao-enfermagem': mapearContextoAvaliacaoEnfermagem,
  'avaliacao-inicial-enfermagem': mapearContextoAvaliacaoInicialEnfermagem,
  'avaliacao-profissional': mapearContextoAvaliacaoProfissional,
  'carta-apresentacao': mapearContextoCartaApresentacao,
  'carta-negociacao': mapearContextoCartaNegociacao,
  'checklist-assistencial': mapearContextoChecklistAssistencial,
  'checklist-implantacao': mapearContextoChecklistImplantacao,
  'cobranca': mapearContextoCobranca,
  'comparativo-planos': mapearContextoComparativoPlanos,
  'comunicacao-cliente': mapearContextoComunicacaoCliente,
  'comunicacao-interna': mapearContextoComunicacaoInterna,
  'comunicacao-profissional': mapearContextoComunicacaoProfissional,
  'comunicado-reinternacao': mapearContextoComunicadoReinternacao,
  'contrato-particular-servicos': mapearContextoContratoParticularServicos,
  'contrato-prestador': mapearContextoContratoPrestador,
  'declaracao-funcao': mapearContextoDeclaracaoFuncao,
  'demonstrativo-financeiro': mapearContextoDemonstrativoFinanceiro,
  'distrato-contratual': mapearContextoDistratoContratual,
  'escopo-atendimento': mapearContextoEscopoAtendimento,
  'estudo-comercial': mapearContextoEstudoComercial,
  'evolucao-enfermagem': mapearContextoEvolucaoEnfermagem,
  'fatura-servicos': mapearContextoFaturaServicos,
  'memorando': mapearContextoMemorando,
  'nota-debito': mapearContextoNotaDebito,
  'oficio': mapearContextoOficio,
  'orcamento-simplificado': mapearContextoOrcamentoSimplificado,
  'declaracao-prestacao-servicos': mapearContextoDeclaracaoPrestacaoServicos,
  'ordem-servico': mapearContextoOrdemServico,
  'plano-assistencial': mapearContextoPlanoAssistencial,
  'proposta-comercial': mapearContextoPropostaComercial,
  'recibo-pagamento': mapearContextoReciboPagamento,
  'plano-terapeutico': mapearContextoPlanoTerapeutico,
  'prestacao-contas': mapearContextoPrestacaoContas,
  'procuracao': mapearContextoProcuracao,
  'reajuste-contratual': mapearContextoReajusteContratual,
  'recibo-pagamento-prestador': mapearContextoReciboPagamentoPrestador,
  'reembolso': mapearContextoReembolso,
  'registro-intercorrencia': mapearContextoRegistroIntercorrencia,
  'registro-ocorrencia': mapearContextoRegistroOcorrencia,
  'registro-visita-domiciliar': mapearContextoRegistroVisitaDomiciliar,
  'registro-visita-tecnica': mapearContextoRegistroVisitaTecnica,
  'relatorio-alta': mapearContextoRelatorioAlta,
  'relatorio-mensal-acompanhamento': mapearContextoRelatorioMensalAcompanhamento,
  'renovacao-contratual': mapearContextoRenovacaoContratual,
  'retorno-contratual': mapearContextoRetornoContratual,
  'simulacao-financeira': mapearContextoSimulacaoFinanceira,
  'solicitacao-cobertura': mapearContextoSolicitacaoCobertura,
  'suspensao-atendimento': mapearContextoSuspensaoAtendimento,
  'suspensao-prestador': mapearContextoSuspensaoPrestador,
  'termo-confidencialidade': mapearContextoTermoConfidencialidade,
  'termo-lgpd': mapearContextoTermoLgpd,
  'termo-responsabilidade': mapearContextoTermoResponsabilidade,
});

/** Retorna o mapper de um template pelo `codigo`, ou lanca erro claro se nao existir. */
export function obterMapper(codigo) {
  const mapper = MAPPERS[codigo];
  if (!mapper) throw new Error(`obterMapper: nenhum mapper registrado para o codigo "${codigo}"`);
  return mapper;
}
