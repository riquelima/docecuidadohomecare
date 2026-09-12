/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - Registro de Visita
 * Técnica (categoria `plano_assistencial`, RE-AUTORIA MANUAL conforme
 * G-10.2 par.6.1). Árvore construída EXCLUSIVAMENTE via `DocumentBuilder`
 * (`@/lib/sdp`) - zero HTML/CSS próprios. Conteúdo fielmente re-autorado a
 * partir do template legado real (`legado.js`, banco vivo id `ohn1oaezpjxy3zy`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'registro-visita-tecnica';
export const NOME = 'Registro de Visita Técnica';
export const CATEGORIA = 'plano_assistencial';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Visita', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{registroVisita.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Endereço', valor: '{{registroVisita.pacienteEndereco}}', tipoDado: 'endereco' } },
      { tipo: 'Field', props: { rotulo: 'Responsável presente', valor: '{{registroVisita.responsavelPresente}}' } },
      { tipo: 'Field', props: { rotulo: 'Profissional escalado', valor: '{{registroVisita.cuidadorEscalado}}' } },
      { tipo: 'Field', props: { rotulo: 'Enfermeiro(a) visitante', valor: '{{registroVisita.enfermeiroNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Registro COREN', valor: '{{registroVisita.enfermeiroCoren}}' } },
      { tipo: 'Field', props: { rotulo: 'Data / Hora', valor: '{{registroVisita.dataHoraVisita}}' } },
      { tipo: 'Field', props: { rotulo: 'Tipo de visita', valor: '( ) Rotina ( ) Avaliação ( ) Urgência ( ) Supervisão' } },
    ],
  });

  builder.Section('Estado do Paciente', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Sinais Vitais', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'PA', valor: '{{registroVisita.pressaoArterial}}' } },
      { tipo: 'Field', props: { rotulo: 'FC', valor: '{{registroVisita.frequenciaCardiaca}}' } },
      { tipo: 'Field', props: { rotulo: 'FR', valor: '{{registroVisita.frequenciaRespiratoria}}' } },
      { tipo: 'Field', props: { rotulo: 'Temp', valor: '{{registroVisita.temperatura}}' } },
      { tipo: 'Field', props: { rotulo: 'SatO₂', valor: '{{registroVisita.saturacaoO2}}' } },
      { tipo: 'Field', props: { rotulo: 'Glicemia', valor: '{{registroVisita.glicemia}}' } },
      { tipo: 'Field', props: { rotulo: 'Peso', valor: '{{registroVisita.peso}}' } },
      { tipo: 'Field', props: { rotulo: 'Nível consciência', valor: '{{registroVisita.nivelConsciencia}}' } },
    ],
  });

  builder.Section('Avaliação do Ambiente', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'item', rotulo: 'Item' },
      { chave: 'status', rotulo: 'Status' },
      { chave: 'observacoes', rotulo: 'Observações' },
    ],
    linhas: '{{registroVisita.avaliacaoAmbiente}}',
    variante: 'zebrada',
  });

  builder.Section('Avaliação do Profissional em Campo', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [{ chave: 'criterio', rotulo: 'Critério' }, { chave: 'status', rotulo: 'Status' }],
    linhas: '{{registroVisita.avaliacaoCuidador}}',
    variante: 'zebrada',
  });

  builder.Section('Condutas e Orientações', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{registroVisita.condutasOrientacoes}}' } });

  builder.Section('Próxima Visita Programada', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Agendamento', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Data prevista', valor: '{{registroVisita.proximaVisitaData}}', tipoDado: 'data', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Tipo', valor: '( ) Rotina ( ) Retorno ( ) Urgência' } },
    ],
  });

  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{registroVisita.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
