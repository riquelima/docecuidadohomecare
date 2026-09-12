/**
 * B13 - Fase 3 (Batch 4 - Declaracao) - Declaracao de Funcao (categoria
 * `declaracao`, CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore
 * construida via `DocumentBuilder`. Conteudo fielmente re-autorado a partir
 * do template legado real (`legado.js`, banco vivo id `k57ckzduk3fizro`),
 * documento em prosa corrida (sem secoes `<h2>`). Assinatura via
 * `Signature('{{...signatarios}}')` (array-placeholder unico).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'declaracao-funcao';
export const NOME = 'Declaração de Função';
export const CATEGORIA = 'declaracao';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{empresa.razaoSocial}}, inscrita no CNPJ sob o n.º {{empresa.cnpj}}, por meio de sua representante legal, DECLARA para os devidos fins que:', alinhamento: 'centro' } });

  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Profissional', valor: '{{declaracaoFuncao.profissionalNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CPF', valor: '{{declaracaoFuncao.profissionalCpf}}', tipoDado: 'cpfCnpj' } },
      { tipo: 'Field', props: { rotulo: 'Função', valor: '{{declaracaoFuncao.profissionalFuncao}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Data de Início', valor: '{{declaracaoFuncao.dataInicio}}', tipoDado: 'data' } },
    ],
  });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Os serviços são prestados de forma autônoma, sem vínculo empregatício, conforme contrato de prestação de serviços firmado entre as partes.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'A presente declaração é fornecida a pedido do(a) interessado(a), para fins de {{declaracaoFuncao.finalidade}}, e não implica reconhecimento de qualquer relação trabalhista.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{declaracaoFuncao.cidade}}, {{declaracaoFuncao.dataEmissao}}.', alinhamento: 'centro' } });

  builder.Signature('{{declaracaoFuncao.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
