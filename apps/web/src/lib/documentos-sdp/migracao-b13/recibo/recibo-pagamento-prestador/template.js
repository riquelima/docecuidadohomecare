/**
 * B13 - Fase 3 (Batch 4 - Recibo) - Recibo de Pagamento ao Prestador
 * (categoria `recibo`, RE-AUTORIA MANUAL conforme G-10.2 par.6.1). Arvore
 * construida EXCLUSIVAMENTE via `DocumentBuilder` - zero HTML/CSS proprios.
 * Conteudo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `54b7ksp300l36gn`), documento em prosa
 * corrida (sem secoes tituladas no corpo) - mesma familia do piloto
 * `piloto-recibo-pagamento`. Assinatura via `Signature('{{...signatarios}}')`
 * (array-placeholder unico) - mesmo padrao corrigido em relacao ao piloto
 * (achado critico ja registrado nos Batches 2/3, tambem presente no piloto
 * deste template, ver relatorio do lote).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'recibo-pagamento-prestador';
export const NOME = 'Recibo de Pagamento ao Prestador';
export const CATEGORIA = 'recibo';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Field('Competência', '{{reciboPagamentoPrestador.mesAno}}', { obrigatorio: true });

  builder.Section('Declaração de Recebimento', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Recebemos de {{empresa.razaoSocial}} (CNPJ: {{empresa.cnpj}}), referente a honorários pelos serviços de {{reciboPagamentoPrestador.profissionalFuncao}} prestados no mês de {{reciboPagamentoPrestador.mesAno}}, para atendimento do(a) paciente {{reciboPagamentoPrestador.pacienteNome}}.' } });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Período', valor: '{{reciboPagamentoPrestador.periodo}}' } },
      { tipo: 'Field', props: { rotulo: 'Quantidade de Plantões', valor: '{{reciboPagamentoPrestador.quantidadePlantoes}}' } },
    ],
  });
  builder.Callout('info', 'Valor recebido: {{reciboPagamentoPrestador.valor}}. Valor por extenso: {{reciboPagamentoPrestador.valorPorExtenso}}.');

  builder.Section('Detalhamento', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Detalhamento', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Prestador(a)', valor: '{{reciboPagamentoPrestador.profissionalNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CPF', valor: '{{reciboPagamentoPrestador.profissionalCpf}}', tipoDado: 'cpfCnpj' } },
      { tipo: 'Field', props: { rotulo: 'Valor', valor: '{{reciboPagamentoPrestador.valor}}', tipoDado: 'moeda', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Chave PIX / Dados Bancários', valor: '{{reciboPagamentoPrestador.chavePix}}' } },
      { tipo: 'Field', props: { rotulo: 'Data do Pagamento', valor: '{{reciboPagamentoPrestador.dataPagamento}}', tipoDado: 'data' } },
    ],
  });

  builder.Section('Assinatura', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Declaro, para todos os fins de direito, que recebi o valor acima discriminado, dando plena quitação pelo período especificado. Por ser verdade, firmo o presente recibo.' } });
  builder.Signature('{{reciboPagamentoPrestador.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
