/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - Avaliação de Enfermagem
 * (categoria `plano_assistencial`, RE-AUTORIA MANUAL conforme G-10.2
 * par.6.1). Árvore construída EXCLUSIVAMENTE via `DocumentBuilder`
 * (`@/lib/sdp`) - zero HTML/CSS próprios. Conteúdo fielmente re-autorado a
 * partir do template legado real (`legado.js`, banco vivo id `36ywztnzmfw742r`).
 *
 * "2. Avaliação Clínica" tem 4 subseções nível 2 (mesmo padrão de aninhamento
 * já usado no piloto para "Intervenções Planejadas"), cada uma com uma
 * tabela de checklist clínico — todas re-autoradas como `Table.linhas` via
 * placeholder de array único (achado 1 do lote).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'avaliacao-enfermagem';
export const NOME = 'Avaliação de Enfermagem';
export const CATEGORIA = 'plano_assistencial';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Paciente', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{avaliacaoEnfermagem.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Diagnóstico', valor: '{{avaliacaoEnfermagem.pacienteDiagnostico}}' } },
      { tipo: 'Field', props: { rotulo: 'Data da Avaliação', valor: '{{avaliacaoEnfermagem.dataAvaliacao}}', tipoDado: 'data', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Enfermeiro(a) Avaliador', valor: '{{avaliacaoEnfermagem.enfermeiroNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Registro COREN', valor: '{{avaliacaoEnfermagem.enfermeiroCoren}}' } },
      { tipo: 'Field', props: { rotulo: 'Profissional Responsável', valor: '{{avaliacaoEnfermagem.cuidadorNome}}' } },
    ],
  });

  builder.Section('Avaliação Clínica', { nivel: 1, numerada: true });

  builder.Section('Sinais Vitais', { nivel: 2, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'parametro', rotulo: 'Parâmetro' },
      { chave: 'valor', rotulo: 'Valor' },
      { chave: 'referencia', rotulo: 'Referência' },
      { chave: 'status', rotulo: 'Status' },
    ],
    linhas: '{{avaliacaoEnfermagem.sinaisVitais}}',
    variante: 'zebrada',
  });

  builder.Section('Estado Geral', { nivel: 2, numerada: true });
  builder.Table({
    colunas: [{ chave: 'item', rotulo: 'Item' }, { chave: 'avaliacao', rotulo: 'Avaliação' }],
    linhas: '{{avaliacaoEnfermagem.estadoGeral}}',
    variante: 'zebrada',
  });

  builder.Section('Integridade da Pele', { nivel: 2, numerada: true });
  builder.Table({
    colunas: [{ chave: 'item', rotulo: 'Item' }, { chave: 'avaliacao', rotulo: 'Avaliação' }],
    linhas: '{{avaliacaoEnfermagem.integridadePele}}',
    variante: 'zebrada',
  });

  builder.Section('Nutrição e Hidratação', { nivel: 2, numerada: true });
  builder.Table({
    colunas: [{ chave: 'item', rotulo: 'Item' }, { chave: 'avaliacao', rotulo: 'Avaliação' }],
    linhas: '{{avaliacaoEnfermagem.nutricaoHidratacao}}',
    variante: 'zebrada',
  });

  builder.Section('Medicamentos em Uso', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'medicamento', rotulo: 'Medicamento' },
      { chave: 'dose', rotulo: 'Dose' },
      { chave: 'horario', rotulo: 'Horário' },
      { chave: 'via', rotulo: 'Via' },
      { chave: 'observacoes', rotulo: 'Observações' },
    ],
    linhas: '{{avaliacaoEnfermagem.medicamentos}}',
    variante: 'zebrada',
  });

  builder.Section('Intercorrências desde a Última Avaliação', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{avaliacaoEnfermagem.intercorrencias}}' } });

  builder.Section('Conduta e Orientações', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{avaliacaoEnfermagem.condutaOrientacoes}}' } });

  builder.Section('Próxima Avaliação', { nivel: 1, numerada: true });
  builder.Field('Data prevista para próxima avaliação de enfermagem', '{{avaliacaoEnfermagem.proximaAvaliacaoData}}', { tipoDado: 'data', obrigatorio: true });

  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{avaliacaoEnfermagem.signatarios}}', { layoutGrupo: 'empilhado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
