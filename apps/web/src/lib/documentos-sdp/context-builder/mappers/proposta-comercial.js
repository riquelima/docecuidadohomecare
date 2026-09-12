/**
 * B13 - Fase 4B - mapper do template piloto `proposta-comercial` (codigo
 * real `piloto-proposta-comercial`, categoria proposta). Namespace
 * `propostaComercial`. Quase totalmente derivavel do dominio `proposta`
 * (numero_proposta, data_emissao, validade, inicio_previsto_atendimento,
 * cliente, paciente, responsavel_financeiro/telefone_financeiro/
 * email_financeiro, tipo_atendimento, periodicidade, quantidade_plantoes,
 * valor_mensal, valor_total, observacoes). Extras: representanteEmpresa
 * (Context Builder nunca monta `empresa`, SC-FUND-02).
 *
 * SDP-PO-012 (rodada multicenário) — `cenarios` (array, novo): linhas da
 * tabela "Comparativo de Cenários" do documento. Fonte: `extras.
 * cenariosResolvidos` — OPCIONAL, resolvido pelo CHAMADOR (IO fica fora do
 * mapper, mesmo princípio de `representanteEmpresa`) a partir do motor de
 * projeção comercial JÁ EXISTENTE e maduro (`commercialProjectionEngine.
 * buildNegotiationSnapshot`/`propostas.snapshot_comercial.opcoes[]`) —
 * NENHUM dado ou regra de cenário é reinventado aqui. Quando ausente
 * (proposta sem Estudo Comercial multicenário associado — a maioria das
 * propostas hoje), `montarComparativoCenarios` cai para 1 linha derivada dos
 * próprios campos achatados da proposta — a MESMA proposta "de cenário
 * único" continua gerando o mesmo documento de sempre.
 */
import { exigirExtras } from './_shared.js';
import { formatBRL } from '@/lib/propostasShared';
import { montarComparativoCenarios, rotuloTipoAtendimento } from '../../proposta-comercial/cenariosParaDocumento.js';
import { montarSignatariosProposta } from '../../proposta-comercial/assinaturasParaDocumento.js';

export function mapearContextoPropostaComercial(contextoRaw, extras) {
  exigirExtras(extras, ['representanteEmpresa'], 'PropostaComercial');
  const { proposta = {} } = contextoRaw ?? {};
  return {
    propostaComercial: {
      cenarios: montarComparativoCenarios(extras.cenariosResolvidos, proposta),
      // SDP-PO-012 (Checkpoint D, migration 187) — signatários do
      // SignatureBlock (placeholder de array): cliente/responsável
      // financeiro + assinantes institucionais (`extras.
      // assinantesInstitucionais`, injetados pelo motor de geração a partir
      // de organization_settings — o mapper permanece puro/sem IO).
      signatarios: montarSignatariosProposta(proposta, extras),
      numero: proposta.numero_proposta || '',
      dataEmissao: proposta.data_emissao || '',
      validade: proposta.validade || '',
      inicioPrevisto: proposta.inicio_previsto_atendimento || '',
      cliente: proposta.cliente || '',
      paciente: proposta.paciente || '',
      responsavelFinanceiroNome: proposta.responsavel_financeiro || '',
      responsavelFinanceiroTelefone: proposta.telefone_financeiro || '',
      responsavelFinanceiroEmail: proposta.email_financeiro || '',
      // SDP-PO-012 (Checkpoint E — achado da inspeção visual): a chave crua
      // do catálogo ('24_horas', '12x36_diurno') vazava para o documento do
      // cliente na tabela "Serviço e Precificação". Traduzida para o rótulo
      // oficial da interface (mesma fonte única TIPO_ATENDIMENTO_PROPOSTA).
      tipoAtendimento: rotuloTipoAtendimento(proposta.tipo_atendimento),
      periodicidade: proposta.periodicidade || '',
      quantidadePlantoes: proposta.quantidade_plantoes != null ? String(proposta.quantidade_plantoes) : '',
      // SDP-PO-013: sem valor real não sai "R$ 0,00" fantasma — vazio
      // (campo opcional; a emissão em branco omite/linha de preenchimento).
      valorMensal: proposta.valor_mensal ?? '',
      // SDP-PO-013 (bug real encontrado no 1º teste "depois da escolha" do
      // fluxo real, 13/08/2026): este campo era PRÉ-formatado aqui
      // (formatBRL → "R$ 23.560,00"), mas o catálogo do template o declara
      // `tipo: 'moeda'` — o Placeholder Engine tentava re-formatar, o
      // parser numérico rejeitava a string já formatada e o Callout "Valor
      // Total da Proposta" resolvia para VAZIO, derrubando a renderização
      // inteira com ERR_CONTEUDO_VAZIO (fail-closed correto do renderer).
      // O caso nunca tinha aparecido porque só a Proposta "depois da
      // escolha" mantém a seção com o Callout. Contrato correto: o mapper
      // entrega o NÚMERO CRU e o formatador `moeda` do motor (fonte única
      // de formatação, 10 §3) produz "R$ 23.560,00".
      valorTotal: proposta.valor_total ?? '',
      observacoes: proposta.observacoes || '',
      representanteEmpresa: extras.representanteEmpresa,
      // SDP Publishing (2026-07-17) — data de geração exibida na coluna
      // direita do DocFooter v1.2 (`footerOpcoes.dataGeracao`, SDP
      // Configuration Fase 1). Distinta de `dataEmissao` (data comercial da
      // proposta, vinda do domínio `proposta.data_emissao`) — esta é a data
      // de renderização do documento em si, calculada no momento do mapeamento.
      dataGeracao: new Date().toLocaleDateString('pt-BR'),
    },
  };
}
