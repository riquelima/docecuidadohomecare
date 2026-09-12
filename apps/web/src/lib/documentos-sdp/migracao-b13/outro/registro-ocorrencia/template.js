/**
 * B13 - Fase 3 (Batch 4 - Outro) - Registro de Ocorrencia (categoria
 * `outro`, CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida
 * via `DocumentBuilder`. Conteudo fielmente re-autorado a partir do
 * template legado real (`legado.js`, banco vivo id `lgskv3xm7poyro8`).
 * Testemunhas (lista genuinamente variavel, 0..N) via `Table.linhas` de
 * ARRAY-PLACEHOLDER UNICO.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'registro-ocorrencia';
export const NOME = 'Registro de Ocorrência';
export const CATEGORIA = 'outro';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Field('RO N.º', '{{registroOcorrencia.numero}}', { obrigatorio: true });

  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Data/Hora', valor: '{{registroOcorrencia.dataHora}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{registroOcorrencia.pacienteNome}}', tipoDado: 'nomeCompleto' } },
      { tipo: 'Field', props: { rotulo: 'Profissional Envolvido', valor: '{{registroOcorrencia.profissionalNome}}', tipoDado: 'nomeCompleto' } },
      { tipo: 'Field', props: { rotulo: 'Familiar Presente', valor: '{{registroOcorrencia.responsavelNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Registrado por', valor: '{{registroOcorrencia.registradoPor}}' } },
    ],
  });

  builder.Section('Tipo de Ocorrência', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{registroOcorrencia.tipoOcorrencia}}' } });

  builder.Section('Descrição da Ocorrência', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{registroOcorrencia.descricao}}' } });

  builder.Section('Testemunhas', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'nome', rotulo: 'Nome' },
      { chave: 'vinculo', rotulo: 'Vínculo' },
      { chave: 'contato', rotulo: 'Contato' },
    ],
    linhas: '{{registroOcorrencia.testemunhas}}',
    variante: 'zebrada',
  });

  builder.Section('Providências Imediatas', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{registroOcorrencia.providencias}}' } });

  builder.Section('Encaminhamento', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{registroOcorrencia.encaminhamento}}' } });

  builder.Signature('{{registroOcorrencia.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
