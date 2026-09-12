/**
 * B13 · Fase 3 (Batch 1 — Contrato) — Procuração (categoria `contrato`,
 * RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída EXCLUSIVAMENTE
 * via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS próprios. Conteúdo
 * fielmente re-autorado a partir do template legado real (`legado.js`,
 * banco vivo id `b33gsegp0mpuumm`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'procuracao';
export const NOME = 'Procuração';
export const CATEGORIA = 'contrato';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Partes', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Outorgante', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Nome', valor: '{{procuracao.outorganteNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'RG', valor: '{{procuracao.outorganteRg}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CPF', valor: '{{procuracao.outorganteCpf}}', tipoDado: 'cpfCnpj', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Endereço', valor: '{{procuracao.outorganteEndereco}}', tipoDado: 'endereco' } },
    ],
  });
  builder
    .Field('Paciente (responsável pelo)', '{{procuracao.pacienteNome}}', { obrigatorio: true })
    .Field('Outorgada', '{{empresa.nome}}', { obrigatorio: true });

  builder.Section('Poderes Conferidos', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Pelo presente instrumento, o OUTORGANTE confere à OUTORGADA os seguintes poderes, em relação ao atendimento domiciliar do(a) paciente {{procuracao.pacienteNome}}:' } });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: true,
      itens: [
        'Gestão de escalas: organizar, substituir e alterar a escala de profissionais de cuidado conforme necessidade operacional e clínica;',
        'Comunicações médicas: manter comunicação com a equipe médica que assiste o paciente para fins de coordenação do cuidado;',
        'Contratação de profissionais: selecionar e alocar profissionais habilitados para o atendimento;',
        'Tomada de decisões emergenciais: na impossibilidade de contato com o OUTORGANTE, tomar decisões relacionadas ao acionamento de socorro e primeiros cuidados;',
        'Acesso às dependências: permitir o acesso controlado dos profissionais escalados ao local de atendimento do paciente.',
      ],
    },
  });

  builder.Section('Vedações Expressas', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Esta procuração não outorga à OUTORGADA poderes para:' } });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Representar o OUTORGANTE perante órgãos públicos, cartórios ou instituições financeiras;',
        'Tomar decisões médicas que requeiram autorização familiar;',
        'Movimentar bens, valores ou patrimônio do OUTORGANTE ou do paciente;',
        'Firmar contratos em nome do OUTORGANTE.',
      ],
    },
  });

  builder.Section('Vigência', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'A presente procuração tem validade pelo prazo de vigência do contrato de prestação de serviços firmado entre as partes, podendo ser revogada a qualquer tempo por instrumento escrito.' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: false });
  builder.Signature('{{procuracao.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
