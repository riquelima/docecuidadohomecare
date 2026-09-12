/**
 * B13 - Fase 3 (Batch 4 - Recibo) - Cobranca (categoria `recibo`,
 * RE-AUTORIA MANUAL conforme G-10.2 par.6.1). Arvore construida
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) - zero HTML/CSS
 * proprios. Conteudo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `8wo0mbjfe7qqnwz`). Formato "comunicado"
 * (Field/Paragraph na raiz, antes da primeira Section) - mesmo uso valido da
 * API ja confirmado nos Batches 1/2.
 *
 * Os campos originalmente em branco no legado ("___________", preenchimento
 * manual em papel) foram modernizados como campos de negocio reais
 * (placeholders resolvidos pelo consumidor na geracao) - nao como texto
 * literal - pois representam dados que a plataforma agora capta
 * estruturadamente (valores em aberto, telefone de contato), e nao opcoes
 * fixas de checkbox (essas, quando existentes noutros templates do lote,
 * permanecem literais).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'cobranca';
export const NOME = 'Cobrança';
export const CATEGORIA = 'recibo';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Responsável', '{{cobranca.responsavelNome}}', { obrigatorio: true })
    .Field('Paciente', '{{cobranca.pacienteNome}}')
    .Field('Contrato', '{{cobranca.contratoNumero}}')
    .Field('Data', '{{cobranca.dataEmissao}}', { tipoDado: 'data' });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Prezado(a) Sr(a). {{cobranca.responsavelNome}},' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Verificamos que existe(m) valor(es) em aberto referente(s) ao contrato n.º {{cobranca.contratoNumero}} de prestação de serviços de home care para o(a) paciente {{cobranca.pacienteNome}}.' } });

  builder.Section('Valores em Aberto', { nivel: 1, numerada: false });
  builder.Table({
    colunas: [
      { chave: 'referencia', rotulo: 'Referência' },
      { chave: 'vencimento', rotulo: 'Vencimento' },
      { chave: 'valorOriginal', rotulo: 'Valor Original', alinhamento: 'fim' },
      { chave: 'correcaoJuros', rotulo: 'Correção/Juros', alinhamento: 'fim' },
      { chave: 'totalAtualizado', rotulo: 'Total Atualizado', alinhamento: 'fim' },
    ],
    linhas: '{{cobranca.valoresEmAberto}}',
    variante: 'zebrada',
  });
  builder.Field('Total a Pagar', '{{cobranca.totalAPagar}}', { tipoDado: 'moeda', obrigatorio: true });
  builder.Callout('atencao', 'Sobre valores em atraso incidem juros de 1% ao mês e multa de 2%, conforme cláusula V do contrato. O não pagamento poderá resultar na suspensão dos serviços.');

  builder.Section('Como Regularizar', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Entre em contato conosco pelo telefone {{cobranca.telefoneContato}} para negociar um parcelamento ou obter os dados bancários para pagamento.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Caso já tenha efetuado o pagamento, desconsidere esta mensagem e nos envie o comprovante.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Atenciosamente,' } });

  builder.Signature('{{cobranca.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
