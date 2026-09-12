/**
 * B13 - Fase 3 (Batch 4 - Outro) - Advertencia (categoria `outro`,
 * CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida via
 * `DocumentBuilder`. Conteudo fielmente re-autorado a partir do template
 * legado real (`legado.js`, banco vivo id `5oh2q3b5zlrysa8`).
 * `EMPRESA.NOME_FANTASIA` mapeado para campo de negocio proprio (achado ja
 * registrado nos lotes anteriores).
 *
 * ACHADO EVITADO: a lista de checkboxes "Base Legal e Contratual" foi
 * inicialmente cogitada como `ListBlock` com `itens: '{{advertencia.
 * baseLegal}}'` (array-placeholder) - mas `node-types.js` exige
 * `Array.isArray(props.itens)` na VALIDACAO ESTRUTURAL (falha antes mesmo
 * do Placeholder Engine rodar: `ListBlock.itens` nunca aceita placeholder,
 * so array literal). Corrigido: as opcoes marcadas variam por advertencia
 * (quais clausulas foram violadas), entao foram re-autoradas como um unico
 * `Field` de texto (string ja resolvida pelo consumidor, com as opcoes
 * marcadas/desmarcadas), nao como `ListBlock`.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'advertencia';
export const NOME = 'Advertência';
export const CATEGORIA = 'outro';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Data', '{{advertencia.dataEmissao}}', { tipoDado: 'data', obrigatorio: true })
    .Field('Para', '{{advertencia.profissionalNome}}', { tipoDado: 'nomeCompleto', obrigatorio: true })
    .Field('Função', '{{advertencia.profissionalFuncao}}');

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'A {{advertencia.empresaNomeFantasia}} vem, por meio desta, formalizar advertência ao(à) profissional {{advertencia.profissionalNome}}, em função dos seguintes fatos ocorridos:' } });

  builder.Section('Motivo da Advertência', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{advertencia.motivo}}' } });

  builder.Section('Data(s) da Ocorrência', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{advertencia.datasOcorrencia}}' } });

  builder.Section('Base Legal e Contratual', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'A conduta acima descrita contraria:' } });
  builder.Field('Cláusulas Contrariadas', '{{advertencia.baseLegal}}');

  builder.Section('Consequências e Expectativas', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'A reincidência de condutas semelhantes poderá acarretar em suspensão ou rescisão do contrato de prestação de serviços, sem prejuízo das responsabilidades civis ou criminais eventualmente cabíveis.' } });
  builder.Callout('atencao', 'O(A) profissional declara ter lido e compreendido o teor desta advertência e reconhece os fatos acima descritos.');

  builder.Signature('{{advertencia.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
