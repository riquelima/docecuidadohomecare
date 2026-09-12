/**
 * B13 - Fase 3 (Batch 4 - Declaracao) - Ata de Reuniao (modelo corporativo
 * legado, categoria `declaracao`, CONVERSAO ASSISTIDA conforme G-10.2
 * par.6.1). Arvore construida via `DocumentBuilder`. Conteudo fielmente
 * re-autorado a partir do template legado real (`legado.js`, banco vivo id
 * `a2ss3w2swicipvj`) - o registro MAIS ELABORADO do lote (12 secoes,
 * formato `doc-section__band-title`, mesma familia de marcacao do piloto de
 * contrato). NAO deve ser confundido com o sentinela `ata-reuniao`
 * (categoria `governanca`, B10) - codigo escolhido para nao colidir:
 * `ata-reuniao-corporativa`.
 *
 * As 6 tabelas operacionais genuinamente repetitivas (Participantes, Pauta,
 * Decisoes Tomadas, Plano de Acao, Pendencias, Riscos Identificados) usam
 * `Table.linhas` como ARRAY-PLACEHOLDER UNICO (mesmo padrao ja estabelecido
 * nos Batches 2/3) - nunca array literal com placeholder embutido em
 * celula. As 2 tabelas "5W2H" (Identificacao da Reuniao, Proxima Reuniao)
 * sao dados de instancia UNICA (nao repetem linhas) e foram re-autoradas
 * como `FieldGroup` de 2 colunas. Assinatura dupla (Facilitador/Secretario)
 * via `Signature('{{...signatarios}}')` (array-placeholder unico).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'ata-reuniao-corporativa';
export const NOME = 'Ata de Reunião';
export const CATEGORIA = 'declaracao';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Field('Título da Reunião', '{{ataReuniaoCorporativa.titulo}}', { obrigatorio: true });

  builder.Section('Identificação da Reunião', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Número', valor: '{{ataReuniaoCorporativa.numero}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Tipo', valor: '{{ataReuniaoCorporativa.tipo}}' } },
      { tipo: 'Field', props: { rotulo: 'Data', valor: '{{ataReuniaoCorporativa.data}}', tipoDado: 'data' } },
      { tipo: 'Field', props: { rotulo: 'Status', valor: '{{ataReuniaoCorporativa.status}}' } },
      { tipo: 'Field', props: { rotulo: 'Hora Início', valor: '{{ataReuniaoCorporativa.horaInicio}}' } },
      { tipo: 'Field', props: { rotulo: 'Hora Término', valor: '{{ataReuniaoCorporativa.horaFim}}' } },
      { tipo: 'Field', props: { rotulo: 'Duração', valor: '{{ataReuniaoCorporativa.duracao}}' } },
      { tipo: 'Field', props: { rotulo: 'Modalidade', valor: '{{ataReuniaoCorporativa.modalidade}}' } },
      { tipo: 'Field', props: { rotulo: 'Local', valor: '{{ataReuniaoCorporativa.local}}' } },
      { tipo: 'Field', props: { rotulo: 'Link (se online)', valor: '{{ataReuniaoCorporativa.link}}' } },
      { tipo: 'Field', props: { rotulo: 'Facilitador', valor: '{{ataReuniaoCorporativa.facilitador}}' } },
      { tipo: 'Field', props: { rotulo: 'Secretário', valor: '{{ataReuniaoCorporativa.secretario}}' } },
      { tipo: 'Field', props: { rotulo: 'Solicitante', valor: '{{ataReuniaoCorporativa.solicitante}}' } },
      { tipo: 'Field', props: { rotulo: 'Departamento', valor: '{{ataReuniaoCorporativa.departamento}}' } },
      { tipo: 'Field', props: { rotulo: 'Projeto Relacionado', valor: '{{ataReuniaoCorporativa.projeto}}' } },
    ],
  });

  builder.Section('Participantes', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'numero', rotulo: '#', alinhamento: 'centro' },
      { chave: 'nome', rotulo: 'Nome' },
      { chave: 'cargo', rotulo: 'Cargo' },
      { chave: 'empresaDepto', rotulo: 'Empresa / Depto.' },
      { chave: 'telefone', rotulo: 'Telefone' },
      { chave: 'email', rotulo: 'E-mail' },
      { chave: 'assinatura', rotulo: 'Assinatura' },
    ],
    linhas: '{{ataReuniaoCorporativa.participantes}}',
    variante: 'zebrada',
  });

  builder.Section('Objetivos da Reunião', { nivel: 1, numerada: true });
  builder.Callout('info', 'Objetivo: {{ataReuniaoCorporativa.objetivo}}');

  builder.Section('Pauta', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'item', rotulo: 'Item', alinhamento: 'centro' },
      { chave: 'descricao', rotulo: 'Descrição' },
      { chave: 'tempoPrevisto', rotulo: 'Tempo Previsto' },
      { chave: 'responsavel', rotulo: 'Responsável' },
      { chave: 'status', rotulo: 'Status' },
    ],
    linhas: '{{ataReuniaoCorporativa.pauta}}',
    variante: 'zebrada',
  });

  builder.Section('Desenvolvimento', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{ataReuniaoCorporativa.desenvolvimento}}' } });

  builder.Section('Decisões Tomadas', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'numero', rotulo: 'N.º' },
      { chave: 'decisao', rotulo: 'Decisão' },
      { chave: 'justificativa', rotulo: 'Justificativa' },
      { chave: 'responsavel', rotulo: 'Responsável' },
    ],
    linhas: '{{ataReuniaoCorporativa.decisoes}}',
    variante: 'zebrada',
  });

  builder.Section('Plano de Ação', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'id', rotulo: 'ID' },
      { chave: 'atividade', rotulo: 'Atividade' },
      { chave: 'responsavel', rotulo: 'Responsável' },
      { chave: 'prioridade', rotulo: 'Prioridade' },
      { chave: 'dataLimite', rotulo: 'Data Limite' },
      { chave: 'status', rotulo: 'Status' },
      { chave: 'observacoes', rotulo: 'Observações' },
    ],
    linhas: '{{ataReuniaoCorporativa.planoAcao}}',
    variante: 'zebrada',
  });

  builder.Section('Pendências', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'pendencia', rotulo: 'Pendência' },
      { chave: 'responsavel', rotulo: 'Responsável' },
      { chave: 'prazo', rotulo: 'Prazo' },
      { chave: 'impacto', rotulo: 'Impacto' },
    ],
    linhas: '{{ataReuniaoCorporativa.pendencias}}',
    variante: 'zebrada',
  });

  builder.Section('Riscos Identificados', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'risco', rotulo: 'Risco' },
      { chave: 'probabilidade', rotulo: 'Probabilidade' },
      { chave: 'impacto', rotulo: 'Impacto' },
      { chave: 'mitigacao', rotulo: 'Mitigação' },
    ],
    linhas: '{{ataReuniaoCorporativa.riscos}}',
    variante: 'zebrada',
  });

  builder.Section('Observações Gerais', { nivel: 1, numerada: true });
  builder.Callout('info', 'Observações: {{ataReuniaoCorporativa.observacoesGerais}}');

  builder.Section('Próxima Reunião', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Data', valor: '{{ataReuniaoCorporativa.proximaReuniaoData}}', tipoDado: 'data' } },
      { tipo: 'Field', props: { rotulo: 'Hora', valor: '{{ataReuniaoCorporativa.proximaReuniaoHora}}' } },
      { tipo: 'Field', props: { rotulo: 'Local', valor: '{{ataReuniaoCorporativa.proximaReuniaoLocal}}' } },
      { tipo: 'Field', props: { rotulo: 'Convocação', valor: '{{ataReuniaoCorporativa.proximaReuniaoResponsavel}}' } },
      { tipo: 'Field', props: { rotulo: 'Objetivo', valor: '{{ataReuniaoCorporativa.proximaReuniaoObjetivo}}' } },
    ],
  });

  builder.Section('Encerramento', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Não havendo outros assuntos a tratar, encerrou-se a presente reunião, sendo esta ata lavrada para registro dos fatos, decisões e encaminhamentos deliberados, passando a produzir seus efeitos administrativos após a ciência dos participantes.' } });
  builder.Signature('{{ataReuniaoCorporativa.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
