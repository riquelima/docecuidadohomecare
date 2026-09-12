/**
 * B13 · Fase 3 (Batch 1 — Contrato) — Retorno Contratual (categoria
 * `contrato`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `sx2c3d8kqni56hg`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'retorno-contratual';
export const NOME = 'Retorno Contratual';
export const CATEGORIA = 'contrato';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Destinatário', '{{retornoContratual.responsavelNome}}', { obrigatorio: true })
    .Field('Responsável pelo(a) paciente', '{{retornoContratual.pacienteNome}}', { obrigatorio: true });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Comunicado de Retorno dos Serviços', alinhamento: 'centro' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Prezado(a) Sr(a). {{retornoContratual.responsavelNome}},' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Conforme acordado entre as partes, comunicamos formalmente o retorno dos serviços de home care para o(a) paciente {{retornoContratual.pacienteNome}}, anteriormente suspensos temporariamente.' } });

  builder.Section('Condições de Retorno', { nivel: 1, numerada: false });
  builder
    .Field('Data de Retorno dos Serviços', '{{retornoContratual.dataRetorno}}', { tipoDado: 'data', obrigatorio: true })
    .Field('Contrato de Referência', '{{retornoContratual.numero}}', { obrigatorio: true })
    .Field('Valor Mensal Retomado', '{{retornoContratual.valorMensal}}', { tipoDado: 'moeda', obrigatorio: true })
    .Field('Dia de Vencimento', '{{retornoContratual.diaVencimento}}');

  builder.Section('Confirmações', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'A equipe de profissionais está confirmada para o retorno.',
        'O Plano Assistencial será revisado pela enfermagem antes do retorno.',
        'Todos os materiais e equipamentos necessários estão providenciados.',
        'A fatura será retomada a partir da data de retorno acima indicada.',
      ],
    },
  });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Estamos felizes em retomar o atendimento e contamos com sua parceria. Qualquer dúvida, estamos à disposição.' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: false });
  builder.Signature('{{retornoContratual.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
