/**
 * B13 - Fase 3 (Batch 4 - Recibo) - Prestacao de Contas (categoria
 * `recibo`, RE-AUTORIA MANUAL conforme G-10.2 par.6.1). Arvore construida
 * EXCLUSIVAMENTE via `DocumentBuilder` - zero HTML/CSS proprios. Conteudo
 * fielmente re-autorado a partir do template legado real (`legado.js`,
 * banco vivo id `vrruif2647jv0cf`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'prestacao-contas';
export const NOME = 'Prestação de Contas';
export const CATEGORIA = 'recibo';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Competência', '{{prestacaoContas.mesAno}}', { obrigatorio: true })
    .Field('Paciente', '{{prestacaoContas.pacienteNome}}', { tipoDado: 'nomeCompleto' });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Prezado(a) {{prestacaoContas.responsavelNome}}, segue abaixo a prestação de contas referente aos serviços de home care prestados à {{prestacaoContas.pacienteNome}}, contrato n.º {{prestacaoContas.contratoNumero}}.' } });

  builder.Section('Histórico de Pagamentos — Últimos 3 meses', { nivel: 1, numerada: false });
  builder.Table({
    colunas: [
      { chave: 'mes', rotulo: 'Mês' },
      { chave: 'faturado', rotulo: 'Faturado', alinhamento: 'fim' },
      { chave: 'pago', rotulo: 'Pago', alinhamento: 'fim' },
      { chave: 'dataPgto', rotulo: 'Data Pgto' },
      { chave: 'status', rotulo: 'Status' },
    ],
    linhas: '{{prestacaoContas.historicoPagamentos}}',
    variante: 'zebrada',
  });
  builder.Field('Saldo em Aberto', '{{prestacaoContas.saldoEmAberto}}', { tipoDado: 'moeda', obrigatorio: true });

  builder.Section('Observações', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{prestacaoContas.observacoes}}' } });
  builder.Callout('info', 'Em caso de divergências, favor entrar em contato com o financeiro em até 5 dias úteis da emissão deste documento.');
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Emitido em {{prestacaoContas.dataEmissao}} por {{empresa.nome}}.', alinhamento: 'centro' } });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
