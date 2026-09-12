/**
 * B13 - Fase 3 (Batch 4 - Outro) - Avaliacao do Profissional (categoria
 * `outro`, CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida
 * via `DocumentBuilder`. Conteudo fielmente re-autorado a partir do
 * template legado real (`legado.js`, banco vivo id `mbmapyjraj5fsqw`).
 * Criterios de avaliacao via `Table.linhas` de ARRAY-PLACEHOLDER UNICO
 * (checklist de estrutura fixa, N linhas resolvidas pelo consumidor).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'avaliacao-profissional';
export const NOME = 'Avaliação do Profissional';
export const CATEGORIA = 'outro';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Field('Data', '{{avaliacaoProfissional.dataEmissao}}', { tipoDado: 'data', obrigatorio: true });

  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Profissional', valor: '{{avaliacaoProfissional.profissionalNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Função', valor: '{{avaliacaoProfissional.profissionalFuncao}}' } },
      { tipo: 'Field', props: { rotulo: 'Paciente Atendido', valor: '{{avaliacaoProfissional.pacienteNome}}', tipoDado: 'nomeCompleto' } },
      { tipo: 'Field', props: { rotulo: 'Período Avaliado', valor: '{{avaliacaoProfissional.periodoAvaliado}}' } },
      { tipo: 'Field', props: { rotulo: 'Avaliado por', valor: '{{avaliacaoProfissional.avaliadoPor}}' } },
      { tipo: 'Field', props: { rotulo: 'Cargo do Avaliador', valor: '{{avaliacaoProfissional.cargoAvaliador}}' } },
    ],
  });

  builder.Section('Critérios de Avaliação', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Pontuação: 1 = Insatisfatório · 2 = Regular · 3 = Bom · 4 = Muito Bom · 5 = Excelente' } });
  builder.Table({
    colunas: [
      { chave: 'criterio', rotulo: 'Critério' },
      { chave: 'nota', rotulo: 'Nota', alinhamento: 'centro' },
      { chave: 'observacoes', rotulo: 'Observações' },
    ],
    linhas: '{{avaliacaoProfissional.criterios}}',
    variante: 'zebrada',
  });
  builder.Field('Média Geral', '{{avaliacaoProfissional.mediaGeral}}', { obrigatorio: true });

  builder.Section('Pontos Fortes', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{avaliacaoProfissional.pontosFortes}}' } });

  builder.Section('Pontos de Melhoria', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{avaliacaoProfissional.pontosMelhoria}}' } });

  builder.Section('Recomendação', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{avaliacaoProfissional.recomendacao}}' } });

  builder.Signature('{{avaliacaoProfissional.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
