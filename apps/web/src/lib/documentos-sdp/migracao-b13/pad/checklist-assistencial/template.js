/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - Checklist Assistencial
 * (categoria `plano_assistencial`, RE-AUTORIA MANUAL conforme G-10.2
 * par.6.1). Árvore construída EXCLUSIVAMENTE via `DocumentBuilder`
 * (`@/lib/sdp`) - zero HTML/CSS próprios. Conteúdo fielmente re-autorado a
 * partir do template legado real (`legado.js`, banco vivo id `m0hnjjjj3yj7mjq`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'checklist-assistencial';
export const NOME = 'Checklist Assistencial';
export const CATEGORIA = 'plano_assistencial';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Turno', colunas: 3 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{checklistAssistencial.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Profissional', valor: '{{checklistAssistencial.profissionalNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Turno', valor: '( ) Diurno (7h–19h) ( ) Noturno (19h–7h)' } },
      { tipo: 'Field', props: { rotulo: 'Horário de entrada', valor: '{{checklistAssistencial.horarioEntrada}}' } },
      { tipo: 'Field', props: { rotulo: 'Horário de saída', valor: '{{checklistAssistencial.horarioSaida}}' } },
    ],
  });

  builder.Section('Higiene e Conforto', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'atividade', rotulo: 'Atividade' },
      { chave: 'realizado', rotulo: 'Realizado', alinhamento: 'centro' },
      { chave: 'horario', rotulo: 'Horário' },
      { chave: 'observacoes', rotulo: 'Obs.' },
    ],
    linhas: '{{checklistAssistencial.higieneConforto}}',
    variante: 'zebrada',
  });

  builder.Section('Alimentação e Medicação', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'item', rotulo: 'Item' },
      { chave: 'horario1', rotulo: 'Horário 1' },
      { chave: 'horario2', rotulo: 'Horário 2' },
      { chave: 'horario3', rotulo: 'Horário 3' },
      { chave: 'observacoes', rotulo: 'Obs.' },
    ],
    linhas: '{{checklistAssistencial.alimentacaoMedicacao}}',
    variante: 'zebrada',
  });

  builder.Section('Mobilização e Posicionamento', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'atividade', rotulo: 'Atividade' },
      { chave: 'realizado', rotulo: 'Realizado', alinhamento: 'centro' },
      { chave: 'horario', rotulo: 'Horário' },
    ],
    linhas: '{{checklistAssistencial.mobilizacaoPosicionamento}}',
    variante: 'zebrada',
  });

  builder.Section('Sinais Vitais', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'parametro', rotulo: 'Parâmetro' },
      { chave: 'manha', rotulo: 'Manhã' },
      { chave: 'tarde', rotulo: 'Tarde' },
      { chave: 'noite', rotulo: 'Noite' },
    ],
    linhas: '{{checklistAssistencial.sinaisVitais}}',
    variante: 'zebrada',
  });

  builder.Section('Eliminações', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Eliminações do Turno', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Diurese', valor: '( ) Presente ( ) Ausente' } },
      { tipo: 'Field', props: { rotulo: 'Evacuação', valor: '( ) Presente ( ) Ausente' } },
      { tipo: 'Field', props: { rotulo: 'Consistência', valor: '( ) Normal ( ) Pastosa ( ) Líquida' } },
    ],
  });

  builder.Section('Ocorrências e Observações do Turno', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{checklistAssistencial.ocorrenciasObservacoes}}' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{checklistAssistencial.signatarios}}', { layoutGrupo: 'empilhado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
