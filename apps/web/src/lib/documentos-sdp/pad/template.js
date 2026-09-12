/**
 * PAD — Plano de Atendimento Domiciliar v1.0 — sentinela 4/5 da SDP (DDS-1 · B11)
 *
 * MESMA REGRA FUNDAMENTAL do B10/B11 (ver `ata-reuniao/template.js`,
 * `contrato/template.js`, `proposta-comercial/template.js`): árvore
 * semântica construída EXCLUSIVAMENTE via DocumentBuilder (`@/lib/sdp`).
 * Nenhum HTML/CSS/layout/componente próprio.
 *
 * TODOS os dados variáveis usam Placeholders oficiais (`{{pad.*}}`) —
 * nenhum valor de negócio hardcoded. Os itens de `ListBlock` são texto
 * PROCEDIMENTAL FIXO (orientação geral padrão), mesmo padrão normativo já
 * usado pela Ata/Contrato/Proposta — o Placeholder Engine não resolve
 * `ListBlock.itens` por contrato (10 §3 Etapa 1 — fronteira deliberada do
 * B5), então dados clínicos VARIÁVEIS (requisitos assistenciais, modalidades,
 * serviços, recursos) são representados por `Table` (linhas via placeholder
 * de array — mesmo mecanismo de `Table.linhas`/`RevisionHistory.entradas`).
 *
 * ESTRUTURA — documento assistencial com dados clínicos estruturados e
 * tabelas complexas, MULTIPÁGINA (SC-GLD-01/03): Identificação do Paciente e
 * do Plano · Requisitos Assistenciais · Modalidade e Cobertura de
 * Atendimento · Serviços Assistenciais Complementares · Recursos Materiais ·
 * Alertas Clínicos e Cuidados Especiais · Orientações Gerais · Equipe
 * Responsável · Histórico de Revisões · Assinaturas.
 *
 * COBERTURA DA MATRIZ COMPONENTE × SENTINELA (05 §5) exigida para o PAD:
 * DocHeader/DocFooter ● · Section/Paragraph ● · ListBlock ● · Field/
 * FieldGroup ● · Table ● · Badge ● · Callout ● · SignatureBlock ● ·
 * RevisionHistory ● · PageBreak/Divider ○ (não usada nesta versão — o
 * volume natural de seções/tabelas já produz o documento multipágina,
 * sem necessidade de quebra explícita) · Cover — (não se aplica — PAD não é
 * documento comercial com capa).
 */
import { criarBuilder } from '@/lib/sdp';

export const PAD_CODIGO = 'pad';
export const PAD_NOME = 'Plano de Atendimento Domiciliar';
export const PAD_CATEGORIA = 'assistencial';

/**
 * Constrói a árvore semântica do PAD v1.0. Função pura: nenhuma leitura de
 * banco, nenhum conhecimento de empresa (marca só entra via slots da Brand
 * Layer em tempo de render/geração — SC-FUND-02/SC-ARQ-06).
 */
export function construirArvorePad() {
  const builder = criarBuilder({ template: PAD_CODIGO, categoria: PAD_CATEGORIA });

  builder.Header({ variante: 'padrao' });

  // 1 — Identificação do Paciente e do Plano
  builder.Section('Identificação do Paciente e do Plano', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Paciente', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Nome do Paciente', valor: '{{pad.pacienteNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Data de Nascimento', valor: '{{pad.pacienteDataNascimento}}', tipoDado: 'data', obrigatorio: false } },
    ],
  });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Plano', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Versão', valor: '{{pad.versao}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Origem', valor: '{{pad.origem}}', obrigatorio: false } },
      { tipo: 'Field', props: { rotulo: 'Vigência — Início', valor: '{{pad.vigenciaInicio}}', tipoDado: 'data', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Vigência — Fim', valor: '{{pad.vigenciaFim}}', tipoDado: 'data', obrigatorio: false } },
      { tipo: 'Field', props: { rotulo: 'Grau de Complexidade', valor: '{{pad.grauComplexidade}}', obrigatorio: false } },
      { tipo: 'Field', props: { rotulo: 'Criticidade', valor: '{{pad.criticidade}}', obrigatorio: false } },
      { tipo: 'Field', props: { rotulo: 'Prioridade', valor: '{{pad.prioridade}}', obrigatorio: false } },
    ],
  });
  builder.anexar({ tipo: 'Badge', props: { texto: '{{pad.status}}', tom: 'info' } });

  // 2 — Requisitos Assistenciais (dados clínicos estruturados via Table — ListBlock não resolve placeholder de array, 10 §3 Etapa 1)
  builder.Section('Requisitos Assistenciais', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [{ chave: 'requisito', rotulo: 'Requisito Assistencial' }],
    linhas: '{{pad.requisitosAssistenciais}}',
  });

  // 3 — Modalidade e Cobertura de Atendimento
  builder.Section('Modalidade e Cobertura de Atendimento', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'modalidade', rotulo: 'Modalidade' },
      { chave: 'turno', rotulo: 'Turno' },
      { chave: 'diasSemana', rotulo: 'Dias da Semana' },
      { chave: 'cargaHoraria', rotulo: 'Carga Horária' },
      { chave: 'quantidadeProfissionais', rotulo: 'Qtd. Profissionais', alinhamento: 'centro' },
    ],
    linhas: '{{pad.modalidades}}',
    variante: 'zebrada',
  });

  // 4 — Serviços Assistenciais Complementares
  builder.Section('Serviços Assistenciais Complementares', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'servico', rotulo: 'Serviço' },
      { chave: 'frequencia', rotulo: 'Frequência' },
      { chave: 'perfilProfissional', rotulo: 'Perfil Profissional Requerido' },
      { chave: 'observacoes', rotulo: 'Observações' },
    ],
    linhas: '{{pad.servicosComplementares}}',
  });

  // 5 — Recursos Materiais (Equipamentos e Insumos)
  builder.Section('Recursos Materiais', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'recurso', rotulo: 'Recurso' },
      { chave: 'descricao', rotulo: 'Descrição' },
      { chave: 'quantidade', rotulo: 'Quantidade', alinhamento: 'centro' },
    ],
    linhas: '{{pad.recursosMateriais}}',
  });

  // 6 — Alertas Clínicos e Cuidados Especiais
  builder.Section('Alertas Clínicos e Cuidados Especiais', { nivel: 1, numerada: true, quebra: 'evitar-interna' });
  builder
    .Callout('critico', '{{pad.alertaClinico}}')
    .Callout('atencao', '{{pad.cuidadosEspeciais}}');

  // 7 — Orientações Gerais
  builder.Section('Orientações Gerais', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{pad.orientacoesGerais}}' } });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Seguir rigorosamente a prescrição médica e os horários de medicação registrados.',
        'Registrar intercorrências no prontuário de acompanhamento a cada plantão.',
        'Comunicar imediatamente a coordenação assistencial em caso de alteração relevante do quadro clínico.',
        'Respeitar as orientações de biossegurança e higienização vigentes.',
      ],
    },
  });

  // 8 — Equipe Responsável
  builder.Section('Equipe Responsável', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Equipe', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Enfermeiro(a) Responsável', valor: '{{pad.enfermeiroResponsavel}}', obrigatorio: false } },
      { tipo: 'Field', props: { rotulo: 'Coordenador(a) Assistencial', valor: '{{pad.coordenadorAssistencial}}', obrigatorio: false } },
    ],
  });

  // 9 — Histórico de Revisões
  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory('{{pad.historicoRevisoes}}', { titulo: 'Histórico de Revisões' });

  // 10 — Assinaturas
  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{pad.signatarios}}', { layoutGrupo: 'empilhado' });

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });

  return builder.build();
}
