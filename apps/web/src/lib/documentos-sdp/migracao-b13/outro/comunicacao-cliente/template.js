/**
 * B13 - Fase 3 (Batch 4 - Outro) - Comunicacao ao Cliente (categoria
 * `outro`, CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida
 * via `DocumentBuilder`. Conteudo fielmente re-autorado a partir do
 * template legado real (`legado.js`, banco vivo id `tq1bvdjn20qxoik`).
 * `EMPRESA.TELEFONE` mapeado para campo de negocio proprio (achado ja
 * registrado nos lotes anteriores).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'comunicacao-cliente';
export const NOME = 'Comunicação ao Cliente';
export const CATEGORIA = 'outro';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Data', '{{comunicacaoCliente.dataEmissao}}', { tipoDado: 'data', obrigatorio: true })
    .Field('Responsável', '{{comunicacaoCliente.responsavelNome}}', { obrigatorio: true })
    .Field('Paciente', '{{comunicacaoCliente.pacienteNome}}', { tipoDado: 'nomeCompleto' });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Prezado(a) Sr(a). {{comunicacaoCliente.responsavelNome}},' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'A equipe da {{empresa.nome}} entra em contato para comunicar a seguinte informação operacional referente ao atendimento do(a) paciente {{comunicacaoCliente.pacienteNome}}:' } });
  builder.Callout('info', 'Assunto: {{comunicacaoCliente.assunto}}. {{comunicacaoCliente.conteudo}}');

  builder.Section('Ações Necessárias da Família', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{comunicacaoCliente.acoesFamilia}}' } });

  builder.Section('Prazo', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Solicitamos sua resposta ou ação até: {{comunicacaoCliente.prazoResposta}}.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Para esclarecimentos, entre em contato pelo telefone {{comunicacaoCliente.telefoneContato}} ou WhatsApp.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Atenciosamente,' } });

  builder.Signature('{{comunicacaoCliente.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
