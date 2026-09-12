/**
 * B13 - Fase 3 (Batch 4 - Outro) - Suspensao de Prestador (categoria
 * `outro`, CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida
 * via `DocumentBuilder`. Conteudo fielmente re-autorado a partir do
 * template legado real (`legado.js`, banco vivo id `rgw8qgabjiq1jf5`). Lista
 * "Condicoes da Suspensao" tem 1 item dinamico ("retorno condicionado a:
 * ___") - re-autorada como `Paragraph` (nao `ListBlock`, que exige array
 * literal e nao resolveria o placeholder embutido).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'suspensao-prestador';
export const NOME = 'Suspensão de Prestador';
export const CATEGORIA = 'outro';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Data', '{{suspensaoPrestador.dataEmissao}}', { tipoDado: 'data', obrigatorio: true })
    .Field('Para', '{{suspensaoPrestador.profissionalNome}}', { tipoDado: 'nomeCompleto', obrigatorio: true })
    .Field('Função', '{{suspensaoPrestador.profissionalFuncao}}');

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'A coordenação da {{suspensaoPrestador.empresaNomeFantasia}} comunica formalmente a suspensão temporária das escalas do(a) profissional acima identificado(a), pelo período de {{suspensaoPrestador.periodoDias}} dias, a contar de {{suspensaoPrestador.dataEmissao}}.' } });

  builder.Section('Motivo', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{suspensaoPrestador.motivo}}' } });

  builder.Section('Condições da Suspensão', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'ListBlock', props: { ordenada: false, itens: ['Não haverá prestação de serviços e, consequentemente, não haverá pagamento durante o período', 'Esta suspensão é registrada no histórico do profissional na empresa'] } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O retorno às escalas está condicionado a: {{suspensaoPrestador.condicaoRetorno}}.' } });
  builder.Callout('atencao', 'A reincidência de situações que motivaram esta suspensão poderá resultar no encerramento definitivo do contrato de prestação de serviços.');

  builder.Signature('{{suspensaoPrestador.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
