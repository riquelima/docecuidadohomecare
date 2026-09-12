/**
 * B13 - Fase 3 (Batch 4 - Recibo) - Demonstrativo Financeiro (categoria
 * `recibo`, RE-AUTORIA MANUAL conforme G-10.2 par.6.1). Arvore construida
 * EXCLUSIVAMENTE via `DocumentBuilder` - zero HTML/CSS proprios. Conteudo
 * fielmente re-autorado a partir do template legado real (`legado.js`,
 * banco vivo id `j8xx03uyvgg67sb`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'demonstrativo-financeiro';
export const NOME = 'Demonstrativo Financeiro';
export const CATEGORIA = 'recibo';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{demonstrativoFinanceiro.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Responsável', valor: '{{demonstrativoFinanceiro.responsavelNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Contrato', valor: '{{demonstrativoFinanceiro.contratoNumero}}' } },
      { tipo: 'Field', props: { rotulo: 'Competência', valor: '{{demonstrativoFinanceiro.mesAno}}' } },
    ],
  });

  builder.Section('Serviços Prestados', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'servico', rotulo: 'Serviço' },
      { chave: 'qtd', rotulo: 'Qtd', alinhamento: 'centro' },
      { chave: 'valorUnit', rotulo: 'Valor Unit.', alinhamento: 'fim' },
      { chave: 'total', rotulo: 'Total', alinhamento: 'fim' },
    ],
    linhas: '{{demonstrativoFinanceiro.servicos}}',
    variante: 'zebrada',
  });
  builder.Field('Total do Mês', '{{demonstrativoFinanceiro.totalDoMes}}', { tipoDado: 'moeda', obrigatorio: true });

  builder.Section('Situação do Pagamento', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Valor Faturado', valor: '{{demonstrativoFinanceiro.valorFaturado}}', tipoDado: 'moeda' } },
      { tipo: 'Field', props: { rotulo: 'Valor Pago', valor: '{{demonstrativoFinanceiro.valorPago}}', tipoDado: 'moeda' } },
      { tipo: 'Field', props: { rotulo: 'Saldo', valor: '{{demonstrativoFinanceiro.saldo}}', tipoDado: 'moeda' } },
      { tipo: 'Field', props: { rotulo: 'Situação', valor: '{{demonstrativoFinanceiro.situacao}}' } },
      { tipo: 'Field', props: { rotulo: 'Data do Pagamento', valor: '{{demonstrativoFinanceiro.dataPagamento}}', tipoDado: 'data' } },
    ],
  });

  builder.Section('Observações', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{demonstrativoFinanceiro.observacoes}}' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{demonstrativoFinanceiro.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
