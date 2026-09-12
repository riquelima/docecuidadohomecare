/**
 * B13 - Fase 3 (Batch 4 - Outro) - Contrato do Prestador (categoria
 * `outro` no banco vivo - NAO `contrato` -, CONVERSAO ASSISTIDA conforme
 * G-10.2 par.6.1). Arvore construida via `DocumentBuilder`. Conteudo
 * fielmente re-autorado a partir do template legado real (`legado.js`,
 * banco vivo id `7z12m5etdj9wuho`). Lista de obrigacoes via `ListBlock`
 * LITERAL (conteudo 100% institucional fixo, sem placeholder embutido -
 * uso seguro, ao contrario do achado da Advertencia neste mesmo lote).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'contrato-prestador';
export const NOME = 'Contrato do Prestador';
export const CATEGORIA = 'outro';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'CONTRATANTE: {{empresa.razaoSocial}}, CNPJ n.º {{empresa.cnpj}}, doravante denominada CONTRATANTE.' } });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Contratado(a)', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Prestador(a)', valor: '{{contratoPrestador.profissionalNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CPF', valor: '{{contratoPrestador.profissionalCpf}}', tipoDado: 'cpfCnpj' } },
      { tipo: 'Field', props: { rotulo: 'Função', valor: '{{contratoPrestador.profissionalFuncao}}', obrigatorio: true } },
    ],
  });

  builder.Section('I. Do Objeto', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O(A) PRESTADOR(A) compromete-se a prestar serviços de {{contratoPrestador.profissionalFuncao}} de forma autônoma, nas residências dos pacientes indicados pela {{empresa.nome}}, conforme escalas programadas.' } });

  builder.Section('II. Da Natureza da Relação', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Fica expressamente estabelecido que a relação entre as partes é de natureza civil, sem qualquer vínculo empregatício, subordinação hierárquica permanente ou exclusividade. O(A) PRESTADOR(A) é profissional autônomo(a) e poderá prestar serviços para outros clientes, desde que não haja conflito de interesse ou quebra de confidencialidade.' } });

  builder.Section('III. Das Obrigações do Prestador', { nivel: 1, numerada: false });
  // ListBlock.itens EXIGE array literal (node-types.js: Array.isArray(props.itens)) - nunca placeholder
  // (mesmo achado do template Advertencia, neste lote). Conteudo aqui e 100% institucional
  // fixo (mesma lista de obrigacoes em todo contrato de prestador), entao o array LITERAL e
  // seguro e correto - nao e o antipadrao (nao ha dado variavel por instancia aqui).
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: true,
      itens: [
        'Comparecer nos locais e horários determinados nas ordens de serviço',
        'Portar seus documentos pessoais e comprovante de habilitação profissional',
        'Seguir rigorosamente o Plano Assistencial de cada paciente',
        'Comunicar imediatamente qualquer intercorrência à coordenação',
        'Manter sigilo absoluto sobre informações dos pacientes e famílias',
        'Comunicar com antecedência mínima de 24h qualquer impossibilidade de cumprimento da escala',
        'Manter postura ética, profissional e respeitosa com pacientes e familiares',
      ],
    },
  });

  builder.Section('IV. Da Remuneração', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O valor de cada plantão será informado na ordem de serviço correspondente. O pagamento será realizado conforme calendário de pagamentos da {{empresa.nome}}, mediante registro de ponto e comprovação de cumprimento.' } });

  builder.Section('V. Da Vigência', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O presente contrato é firmado por prazo indeterminado, podendo ser encerrado por qualquer das partes mediante comunicação prévia de 15 (quinze) dias.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Ribeirão Preto/SP, {{contratoPrestador.dataEmissao}}.', alinhamento: 'centro' } });

  builder.Signature('{{contratoPrestador.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
