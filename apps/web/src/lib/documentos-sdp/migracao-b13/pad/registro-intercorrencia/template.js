/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - Registro de
 * Intercorrência (categoria `plano_assistencial`, RE-AUTORIA MANUAL
 * conforme G-10.2 par.6.1). Árvore construída EXCLUSIVAMENTE via
 * `DocumentBuilder` (`@/lib/sdp`) - zero HTML/CSS próprios. Conteúdo
 * fielmente re-autorado a partir do template legado real (`legado.js`,
 * banco vivo id `amr3hihhm71zfg4`).
 *
 * "2. Classificação da Intercorrência" no legado é uma tabela de 1 linha/2
 * colunas com duas listas de opções fixas (Clínica/Operacional) — re-autorada
 * como 2 subseções nível 2, cada uma com um `ListBlock` literal (mesmos itens
 * do legado, fielmente preservados).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'registro-intercorrencia';
export const NOME = 'Registro de Intercorrência';
export const CATEGORIA = 'plano_assistencial';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Home Care · {{empresa.nome}}', alinhamento: 'centro' } });

  builder.Section('Identificação da Ocorrência', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Ocorrência', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{registroIntercorrencia.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Profissional presente', valor: '{{registroIntercorrencia.cuidadorPresente}}' } },
      { tipo: 'Field', props: { rotulo: 'Data', valor: '{{registroIntercorrencia.dataOcorrencia}}', tipoDado: 'data', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Horário da ocorrência', valor: '{{registroIntercorrencia.horarioOcorrencia}}' } },
      { tipo: 'Field', props: { rotulo: 'Horário do registro', valor: '{{registroIntercorrencia.horarioRegistro}}' } },
      { tipo: 'Field', props: { rotulo: 'Turno', valor: '( ) Diurno ( ) Noturno' } },
    ],
  });

  builder.Section('Classificação da Intercorrência', { nivel: 1, numerada: true });
  builder.Section('Clínica', { nivel: 2, numerada: true });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        '( ) Queda', '( ) Alteração de nível de consciência', '( ) Dificuldade respiratória',
        '( ) Convulsão', '( ) Dor intensa', '( ) Sangramento', '( ) Alteração de sinais vitais',
        '( ) Reação medicamentosa', '( ) Outra: ___________',
      ],
    },
  });
  builder.Section('Operacional', { nivel: 2, numerada: true });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        '( ) Falta/ausência do profissional', '( ) Conflito com a família', '( ) Falta de material/medicamento',
        '( ) Problema com equipamento', '( ) Solicitação de cobertura emergencial', '( ) Outra: ___________',
      ],
    },
  });

  builder.Section('Descrição Detalhada', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{registroIntercorrencia.descricaoDetalhada}}' } });

  builder.Section('Conduta Imediata', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{registroIntercorrencia.condutaImediata}}' } });

  builder.Section('Encaminhamentos', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'acao', rotulo: 'Ação' },
      { chave: 'realizada', rotulo: 'Realizada?' },
      { chave: 'porQuem', rotulo: 'Por quem' },
    ],
    linhas: '{{registroIntercorrencia.encaminhamentos}}',
    variante: 'zebrada',
  });

  builder.Section('Avaliação do Enfermeiro', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{registroIntercorrencia.avaliacaoEnfermeiro}}' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{registroIntercorrencia.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
