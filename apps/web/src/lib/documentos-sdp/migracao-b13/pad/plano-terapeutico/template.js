/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - Plano Terapêutico
 * (categoria `plano_assistencial`, RE-AUTORIA MANUAL conforme G-10.2
 * par.6.1). Árvore construída EXCLUSIVAMENTE via `DocumentBuilder`
 * (`@/lib/sdp`) - zero HTML/CSS próprios. Conteúdo fielmente re-autorado a
 * partir do template legado real (`legado.js`, banco vivo id `olb140cs8hjg9gl`).
 *
 * "6. Alertas e Contraindicações" usa `Callout` em modo COMPOSTO (múltiplos
 * placeholders numa única string) — diferente de `Field.valor`, que só
 * aceita 1 placeholder puro, `Callout.conteudo`/`Paragraph.conteudo` estão
 * em `CAMPOS_COMPOSTOS` (`engine/placeholder/index.js`) e resolvem QUALQUER
 * quantidade de placeholders embutidos no texto — uso seguro aqui.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'plano-terapeutico';
export const NOME = 'Plano Terapêutico';
export const CATEGORIA = 'plano_assistencial';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Paciente', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{planoTerapeutico.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Idade', valor: '{{planoTerapeutico.pacienteIdade}}' } },
      { tipo: 'Field', props: { rotulo: 'Diagnóstico Principal', valor: '{{planoTerapeutico.diagnosticoPrincipal}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Responsável', valor: '{{planoTerapeutico.responsavelNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Início do Atendimento', valor: '{{planoTerapeutico.dataInicioAtendimento}}', tipoDado: 'data' } },
      { tipo: 'Field', props: { rotulo: 'Elaborado por', valor: '{{planoTerapeutico.enfermeiroNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Registro COREN', valor: '{{planoTerapeutico.enfermeiroCoren}}' } },
    ],
  });

  builder.Section('Diagnósticos e Comorbidades', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'numero', rotulo: '#' },
      { chave: 'condicao', rotulo: 'Diagnóstico / Condição' },
      { chave: 'status', rotulo: 'Status' },
    ],
    linhas: '{{planoTerapeutico.diagnosticosComorbidades}}',
    variante: 'zebrada',
  });

  builder.Section('Metas Terapêuticas', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'meta', rotulo: 'Meta' },
      { chave: 'prazo', rotulo: 'Prazo' },
      { chave: 'indicador', rotulo: 'Indicador' },
    ],
    linhas: '{{planoTerapeutico.metasTerapeuticas}}',
    variante: 'zebrada',
  });

  builder.Section('Intervenções por Área', { nivel: 1, numerada: true });

  builder.Section('Enfermagem', { nivel: 2, numerada: true });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Avaliação clínica periódica (quinzenal ou conforme necessidade)',
        'Supervisão de curativos e cuidados com a pele',
        'Controle e revisão da prescrição medicamentosa',
        'Orientação e capacitação contínua do profissional',
      ],
    },
  });

  builder.Section('Cuidados Diários', { nivel: 2, numerada: true });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Higiene completa diária',
        'Mudança de decúbito a cada 2 horas',
        'Administração de medicamentos conforme prescrição',
        'Registro de sinais vitais e eliminações',
        'Estímulo à comunicação e interação social',
      ],
    },
  });

  builder.Section('Nutrição', { nivel: 2, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Plano Nutricional', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Dieta (prescrição médica/nutricional)', valor: '{{planoTerapeutico.dietaPrescricao}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Via de administração', valor: '( ) Oral ( ) SNE ( ) Gastrostomia' } },
      { tipo: 'Field', props: { rotulo: 'Consistência', valor: '( ) Normal ( ) Pastosa ( ) Líquida ( ) Hipercalórica' } },
      { tipo: 'Field', props: { rotulo: 'Restrições', valor: '{{planoTerapeutico.restricoesAlimentares}}' } },
    ],
  });

  builder.Section('Reabilitação e Estimulação', { nivel: 2, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Terapias Complementares', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Fisioterapia', valor: '{{planoTerapeutico.fisioterapia}}' } },
      { tipo: 'Field', props: { rotulo: 'Fonoaudiologia', valor: '( ) Prescrita ( ) Não indicada' } },
      { tipo: 'Field', props: { rotulo: 'Estimulação cognitiva', valor: '{{planoTerapeutico.estimulacaoCognitiva}}' } },
      { tipo: 'Field', props: { rotulo: 'Terapia ocupacional', valor: '( ) Prescrita ( ) Não indicada' } },
    ],
  });

  builder.Section('Medicamentos Prescritos', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'medicamento', rotulo: 'Medicamento' },
      { chave: 'dose', rotulo: 'Dose' },
      { chave: 'horario', rotulo: 'Horário' },
      { chave: 'via', rotulo: 'Via' },
      { chave: 'prescritor', rotulo: 'Prescritor' },
    ],
    linhas: '{{planoTerapeutico.medicamentosPrescritos}}',
    variante: 'zebrada',
  });

  builder.Section('Alertas e Contraindicações', { nivel: 1, numerada: true });
  builder.Callout('critico', 'Alergias: {{planoTerapeutico.alergias}}. Contraindicações: {{planoTerapeutico.contraindicacoes}}. Sinais de alerta para acionar o SAMU: {{planoTerapeutico.sinaisAlertaSamu}}.');

  builder.Section('Cronograma de Revisão do Plano', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'data', rotulo: 'Data' },
      { chave: 'tipoRevisao', rotulo: 'Tipo de Revisão' },
      { chave: 'responsavel', rotulo: 'Responsável' },
    ],
    linhas: '{{planoTerapeutico.cronogramaRevisao}}',
    variante: 'zebrada',
  });

  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{planoTerapeutico.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
