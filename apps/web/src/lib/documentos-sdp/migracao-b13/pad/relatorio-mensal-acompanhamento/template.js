/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - Relatório Mensal de
 * Acompanhamento (categoria `plano_assistencial`, RE-AUTORIA MANUAL
 * conforme G-10.2 par.6.1). Árvore construída EXCLUSIVAMENTE via
 * `DocumentBuilder` (`@/lib/sdp`) - zero HTML/CSS próprios. Conteúdo
 * fielmente re-autorado a partir do template legado real (`legado.js`,
 * banco vivo id `66yhvt060dmjn2x`).
 *
 * "Controle de Sinais Vitais — Médias do Período" e "Aderência ao Plano
 * Assistencial" são checklists/tabelas de estrutura repetida — re-autoradas
 * como `Table.linhas` via placeholder de array único (mesmo padrão do
 * achado 1 deste lote).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'relatorio-mensal-acompanhamento';
export const NOME = 'Relatório Mensal de Acompanhamento';
export const CATEGORIA = 'plano_assistencial';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Referência', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{relatorioMensal.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Período', valor: '{{relatorioMensal.periodo}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Modalidade', valor: '{{relatorioMensal.modalidadeAtendimento}}' } },
      { tipo: 'Field', props: { rotulo: 'Responsável', valor: '{{relatorioMensal.responsavelNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Enfermeiro(a)', valor: '{{relatorioMensal.enfermeiroNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Registro COREN', valor: '{{relatorioMensal.enfermeiroCoren}}' } },
      { tipo: 'Field', props: { rotulo: 'Profissional', valor: '{{relatorioMensal.cuidadorNome}}' } },
    ],
  });

  builder.Section('Evolução Clínica no Período', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{relatorioMensal.evolucaoClinica}}' } });

  builder.Section('Intercorrências', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{relatorioMensal.intercorrencias}}' } });

  builder.Section('Controle de Sinais Vitais — Médias do Período', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'parametro', rotulo: 'Parâmetro' },
      { chave: 'media', rotulo: 'Média' },
      { chave: 'minimo', rotulo: 'Mínimo' },
      { chave: 'maximo', rotulo: 'Máximo' },
      { chave: 'observacoes', rotulo: 'Observações' },
    ],
    linhas: '{{relatorioMensal.sinaisVitaisMedias}}',
    variante: 'zebrada',
  });

  builder.Section('Aderência ao Plano Assistencial', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'item', rotulo: 'Item' },
      { chave: 'aderencia', rotulo: 'Aderência' },
      { chave: 'observacao', rotulo: 'Observação' },
    ],
    linhas: '{{relatorioMensal.aderenciaPlano}}',
    variante: 'zebrada',
  });

  builder.Section('Avaliação de Enfermagem', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{relatorioMensal.avaliacaoEnfermagem}}' } });

  builder.Section('Recomendações para o Próximo Período', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{relatorioMensal.recomendacoes}}' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{relatorioMensal.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
