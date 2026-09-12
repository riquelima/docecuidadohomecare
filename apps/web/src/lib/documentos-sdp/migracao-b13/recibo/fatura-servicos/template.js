/**
 * B13 - Fase 3 (Batch 4 - Recibo) - Fatura de Servicos (categoria `recibo`,
 * RE-AUTORIA MANUAL conforme G-10.2 par.6.1). Arvore construida
 * EXCLUSIVAMENTE via `DocumentBuilder` - zero HTML/CSS proprios. Conteudo
 * fielmente re-autorado a partir do template legado real (`legado.js`,
 * banco vivo id `ujgwfqh6l2hjxzv`).
 *
 * ACHADO EVITADO: a 1a versao desta re-autoria tentou representar o item
 * faturado como `Table.linhas` LITERAL com placeholders embutidos em cada
 * celula (`{ descricao: 'Servico {{...}}', valor: '{{...}}' }`) - exatamente
 * o antipadrao ja catalogado no Batch 2 (`Table.linhas` literal com
 * placeholder embutido nao e resolvido pelo Placeholder Engine, pois
 * `CAMPO_LISTA` so resolve quando a prop inteira e um unico placeholder).
 * Corrigido antes de rodar os testes: o item faturado (linha unica, sem
 * variacao real de quantidade de itens) foi re-autorado como `Paragraph`
 * (modo composto, aceita multiplos placeholders) + `FieldGroup` com
 * Qtd/Valor como campos escalares independentes - sem usar `Table`.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'fatura-servicos';
export const NOME = 'Fatura de Serviços';
export const CATEGORIA = 'recibo';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Fatura N.º', '{{faturaServicos.numero}}', { obrigatorio: true })
    .Field('Competência', '{{faturaServicos.mesAno}}');

  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Emitente', valor: '{{empresa.razaoSocial}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CNPJ Emitente', valor: '{{empresa.cnpj}}', tipoDado: 'cpfCnpj' } },
      { tipo: 'Field', props: { rotulo: 'Destinatário', valor: '{{faturaServicos.destinatarioNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{faturaServicos.pacienteNome}}', tipoDado: 'nomeCompleto' } },
      { tipo: 'Field', props: { rotulo: 'Contrato', valor: '{{faturaServicos.contratoNumero}}' } },
      { tipo: 'Field', props: { rotulo: 'Emissão', valor: '{{faturaServicos.dataEmissao}}', tipoDado: 'data' } },
      { tipo: 'Field', props: { rotulo: 'Vencimento', valor: '{{faturaServicos.diaVencimento}}' } },
    ],
  });

  builder.Section('Itens Faturados', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Serviços de Home Care — {{faturaServicos.cargaHoraria}}/dia — Competência {{faturaServicos.mesAno}} · {{faturaServicos.plantoesMes}} plantões.' } });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Quantidade', valor: '{{faturaServicos.plantoesMes}}' } },
      { tipo: 'Field', props: { rotulo: 'Valor', valor: '{{faturaServicos.valorMensal}}', tipoDado: 'moeda' } },
    ],
  });
  builder.Field('Total da Fatura', '{{faturaServicos.valorMensal}}', { tipoDado: 'moeda', obrigatorio: true });

  builder.Section('Dados para Pagamento', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'PIX', valor: '{{faturaServicos.chavePix}}' } },
      { tipo: 'Field', props: { rotulo: 'Banco', valor: '{{faturaServicos.banco}}' } },
      { tipo: 'Field', props: { rotulo: 'Agência / Conta', valor: '{{faturaServicos.agenciaConta}}' } },
    ],
  });
  builder.Callout('info', 'Após o pagamento, envie o comprovante pelo WhatsApp para {{faturaServicos.chavePix}}. Atraso gera juros de 1% a.m. e multa de 2%.');

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
