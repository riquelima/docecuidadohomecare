/**
 * B13 · Fase 3 (Batch 2 — Proposta) — Simulação Financeira (categoria
 * `proposta`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `3tqdqynvmawnott`).
 *
 * Achado do lote (ver relatório): a Cláusula "3. Projeção por Período" do
 * legado tem 3 das 4 linhas com valor "—" (não preenchido) — apenas a linha
 * "Mensal" tem dado real (idêntico ao Investimento Mensal Estimado da
 * cláusula 2). Re-autorada como parágrafo informativo em vez de tabela
 * vazia, preservando a nota de rodapé sobre reajuste IPCA.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'simulacao-financeira';
export const NOME = 'Simulação Financeira';
export const CATEGORIA = 'proposta';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Callout('info', 'Este documento é uma simulação estimada. Os valores apresentados podem variar conforme necessidades identificadas na avaliação, escala de cuidados contratada e eventuais ajustes de serviço.');

  builder.Section('1. Dados do Paciente e Responsável', { nivel: 1, numerada: false });
  builder
    .Field('Paciente', '{{simulacaoFinanceira.pacienteNome}}', { obrigatorio: true })
    .Field('Responsável Financeiro', '{{simulacaoFinanceira.responsavelNome}}', { obrigatorio: true })
    .Field('Regime de Cuidados', '{{simulacaoFinanceira.cargaHoraria}}')
    .Field('Plantões / Mês', '{{simulacaoFinanceira.plantoesMes}}');

  builder.Section('2. Investimento Mensal Estimado', { nivel: 1, numerada: false });
  builder
    .Field('Serviço', 'Cuidado domiciliar')
    .Field('Valor Mensal Total', '{{simulacaoFinanceira.valorMensal}}', { tipoDado: 'moeda', obrigatorio: true });

  builder.Section('3. Projeção por Período', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O investimento mensal estimado é de {{simulacaoFinanceira.valorMensal}}. Projeções trimestral/semestral/anual serão formalizadas junto ao Contrato de Prestação de Serviços, sujeitas a reajuste anual pelo IPCA.' } });

  builder.Section('4. Plantões Especiais', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Feriados e datas especiais (24/12 noturno, 25/12, 31/12 noturno, 01/01) possuem acréscimo sobre o valor base estipulado.' } });
  builder.Field('Acréscimo por Plantão Especial', '{{simulacaoFinanceira.valorDiario}}', { tipoDado: 'moeda' });

  builder.Section('5. Formas de Pagamento', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'ListBlock',
    props: { ordenada: false, itens: ['PIX / Transferência bancária', 'Boleto bancário', 'Cartão de crédito (consultar disponibilidade)'] },
  });
  builder.Field('Vencimento', '{{simulacaoFinanceira.diaVencimento}}');

  builder.Section('6. O que está incluso', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Intermediação e gestão de profissionais de home care qualificados',
        'Coordenação das escalas e coberturas',
        'Acompanhamento operacional 24h',
        'Suporte à família e orientações',
        'Relatórios mensais de acompanhamento',
      ],
    },
  });
  builder.Callout('atencao', 'Esta simulação não constitui contrato. Os valores serão formalizados no Contrato de Prestação de Serviços após avaliação presencial e definição do escopo final.');

  builder.Section('Assinaturas', { nivel: 1, numerada: false });
  builder.Signature('{{simulacaoFinanceira.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
