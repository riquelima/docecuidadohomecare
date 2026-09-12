/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - Comunicado de
 * Reinternação (categoria `plano_assistencial`, RE-AUTORIA MANUAL conforme
 * G-10.2 par.6.1). Árvore construída EXCLUSIVAMENTE via `DocumentBuilder`
 * (`@/lib/sdp`) - zero HTML/CSS próprios. Conteúdo fielmente re-autorado a
 * partir do template legado real (`legado.js`, banco vivo id `he4tfyzcze1gwwg`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'comunicado-reinternacao';
export const NOME = 'Comunicado de Reinternação';
export const CATEGORIA = 'plano_assistencial';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Ocorrência', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{comunicadoReinternacao.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Responsável', valor: '{{comunicadoReinternacao.responsavelNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Data da Ocorrência', valor: '{{comunicadoReinternacao.dataOcorrencia}}', tipoDado: 'data', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Horário', valor: '{{comunicadoReinternacao.horarioOcorrencia}}' } },
      { tipo: 'Field', props: { rotulo: 'Profissional presente', valor: '{{comunicadoReinternacao.cuidadorPresente}}' } },
      { tipo: 'Field', props: { rotulo: 'Notificado por', valor: '{{comunicadoReinternacao.notificadoPor}}' } },
    ],
  });

  builder.Section('Motivo da Reinternação', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{comunicadoReinternacao.motivoReinternacao}}' } });

  builder.Section('Sinais e Sintomas Observados', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{comunicadoReinternacao.sinaisSintomas}}' } });

  builder.Section('Providências Tomadas', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'acao', rotulo: 'Ação' },
      { chave: 'responsavel', rotulo: 'Responsável' },
      { chave: 'horario', rotulo: 'Horário' },
    ],
    linhas: '{{comunicadoReinternacao.providencias}}',
    variante: 'zebrada',
  });

  builder.Section('Hospital de Destino', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Hospital', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Hospital', valor: '{{comunicadoReinternacao.hospitalNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Endereço', valor: '{{comunicadoReinternacao.hospitalEndereco}}', tipoDado: 'endereco' } },
      { tipo: 'Field', props: { rotulo: 'Contato', valor: '{{comunicadoReinternacao.hospitalContato}}', tipoDado: 'telefone' } },
      { tipo: 'Field', props: { rotulo: 'Médico responsável', valor: '{{comunicadoReinternacao.hospitalMedicoResponsavel}}' } },
    ],
  });

  builder.Section('Status do Contrato durante a Internação', { nivel: 1, numerada: true });
  builder.Callout('info', 'O contrato de home care fica suspenso durante o período de internação hospitalar. A escala de profissionais será mantida em reserva para retorno imediato após a alta hospitalar.');

  builder.Section('Observações Adicionais', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{comunicadoReinternacao.observacoesAdicionais}}' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{comunicadoReinternacao.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
