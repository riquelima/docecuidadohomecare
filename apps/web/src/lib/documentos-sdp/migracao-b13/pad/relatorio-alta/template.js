/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - Relatório de Alta
 * (categoria `plano_assistencial`, RE-AUTORIA MANUAL conforme G-10.2
 * par.6.1). Árvore construída EXCLUSIVAMENTE via `DocumentBuilder`
 * (`@/lib/sdp`) - zero HTML/CSS próprios. Conteúdo fielmente re-autorado a
 * partir do template legado real (`legado.js`, banco vivo id `z3kpbholw37ap90`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'relatorio-alta';
export const NOME = 'Relatório de Alta';
export const CATEGORIA = 'plano_assistencial';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Identificação do Paciente', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Paciente', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{relatorioAlta.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Diagnóstico', valor: '{{relatorioAlta.pacienteDiagnostico}}' } },
      { tipo: 'Field', props: { rotulo: 'Responsável', valor: '{{relatorioAlta.responsavelNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Início do Atendimento', valor: '{{relatorioAlta.dataInicioAtendimento}}', tipoDado: 'data' } },
      { tipo: 'Field', props: { rotulo: 'Data da Alta', valor: '{{relatorioAlta.dataAlta}}', tipoDado: 'data', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Duração do Atendimento', valor: '{{relatorioAlta.duracaoAtendimento}}' } },
    ],
  });

  builder.Section('Motivo da Alta', { nivel: 1, numerada: true });
  builder.Field('Motivo', '{{relatorioAlta.motivoAlta}}', { obrigatorio: true });

  builder.Section('Resumo do Atendimento', { nivel: 1, numerada: true });
  builder.Section('Estado na admissão', { nivel: 2, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{relatorioAlta.estadoAdmissao}}' } });
  builder.Section('Evolução clínica durante o atendimento', { nivel: 2, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{relatorioAlta.evolucaoClinica}}' } });
  builder.Section('Principais intercorrências', { nivel: 2, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{relatorioAlta.principaisIntercorrencias}}' } });
  builder.Section('Estado na alta', { nivel: 2, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{relatorioAlta.estadoAlta}}' } });

  builder.Section('Conduta na Alta', { nivel: 1, numerada: true });
  builder.Section('Orientações ao responsável', { nivel: 2, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{relatorioAlta.orientacoesResponsavel}}' } });
  builder.Section('Medicamentos prescritos na alta', { nivel: 2, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'medicamento', rotulo: 'Medicamento' },
      { chave: 'dose', rotulo: 'Dose' },
      { chave: 'horario', rotulo: 'Horário' },
      { chave: 'via', rotulo: 'Via' },
    ],
    linhas: '{{relatorioAlta.medicamentosAlta}}',
    variante: 'zebrada',
  });
  builder.Section('Encaminhamentos', { nivel: 2, numerada: true });
  // NOTA (achado ja registrado nos lotes anteriores, engine/placeholder/index.js):
  // ListBlock.itens e "lista livre" fora do escopo do Resolver (placeholder
  // embutido em item NAO e resolvido). Por isso os 2 encaminhamentos com dado
  // variavel (especialidade/exames) sao Fields dedicados, e o ListBlock abaixo
  // fica só com os 2 itens 100% fixos do legado.
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Fisioterapia / fonoaudiologia / outros',
        'Retorno ao home care se necessário',
      ],
    },
  });
  builder.Field('Consulta médica — Especialidade', '{{relatorioAlta.encaminhamentoEspecialidade}}');
  builder.Field('Exames de controle', '{{relatorioAlta.encaminhamentoExames}}');

  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{relatorioAlta.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
