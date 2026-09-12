/**
 * B13 - Fase 3 (Batch 4 - Recibo) - Nota de Debito (categoria `recibo`,
 * RE-AUTORIA MANUAL conforme G-10.2 par.6.1). Arvore construida
 * EXCLUSIVAMENTE via `DocumentBuilder` - zero HTML/CSS proprios. Conteudo
 * fielmente re-autorado a partir do template legado real (`legado.js`,
 * banco vivo id `cq27bcva35rawia`). Itens da nota via `Table.linhas` de
 * ARRAY UNICO PLACEHOLDER (`{{notaDebito.itens}}`) - lista genuinamente
 * variavel em quantidade de linhas (0..N itens por nota), diferente do
 * caso de item unico de `fatura-servicos`.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'nota-debito';
export const NOME = 'Nota de Débito';
export const CATEGORIA = 'recibo';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Nota de Débito N.º', '{{notaDebito.numero}}', { obrigatorio: true })
    .Field('Emissão', '{{notaDebito.dataEmissao}}', { tipoDado: 'data' });

  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Para', valor: '{{notaDebito.responsavelNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{notaDebito.pacienteNome}}', tipoDado: 'nomeCompleto' } },
      { tipo: 'Field', props: { rotulo: 'Contrato', valor: '{{notaDebito.contratoNumero}}' } },
      { tipo: 'Field', props: { rotulo: 'Competência', valor: '{{notaDebito.mesAno}}' } },
    ],
  });

  builder.Section('Itens da Nota de Débito', { nivel: 1, numerada: false });
  builder.Table({
    colunas: [
      { chave: 'descricao', rotulo: 'Descrição' },
      { chave: 'qtd', rotulo: 'Qtd', alinhamento: 'centro' },
      { chave: 'valorUnit', rotulo: 'Valor Unit.', alinhamento: 'fim' },
      { chave: 'total', rotulo: 'Total', alinhamento: 'fim' },
    ],
    linhas: '{{notaDebito.itens}}',
    variante: 'zebrada',
  });
  builder.Field('Total', '{{notaDebito.totalDebito}}', { tipoDado: 'moeda', obrigatorio: true });

  builder.Section('Vencimento', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{notaDebito.vencimentoTexto}}' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Emitida por {{empresa.nome}} em {{notaDebito.dataEmissao}}.' } });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
