/**
 * B13 · Piloto — Plano Assistencial de Home Care (categoria
 * `plano_assistencial`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore
 * construída EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero
 * HTML/CSS próprios. Conteúdo das 8 seções fielmente re-autorado a partir
 * do template legado real (`legado.js`, banco vivo id `mxtxxlc22gmelee`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'plano-assistencial'; // renomeado nesta rodada — removido o prefixo `piloto-` (nome interno do piloto B13); ver migration de renomeação e manifesto.js
export const NOME = 'Plano Assistencial de Home Care';
export const CATEGORIA = 'plano_assistencial';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Elaboração', { nivel: 1, numerada: false });
  builder
    .Field('Enfermeiro(a) Responsável', '{{planoAssistencial.enfermeiroNome}}', { obrigatorio: true })
    .Field('COREN', '{{planoAssistencial.enfermeiroCoren}}', { obrigatorio: true });

  // 1. Identificação do Paciente
  builder.Section('Identificação do Paciente', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Paciente', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{planoAssistencial.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Data de Nascimento', valor: '{{planoAssistencial.pacienteDataNascimento}}', tipoDado: 'data' } },
      { tipo: 'Field', props: { rotulo: 'Idade', valor: '{{planoAssistencial.pacienteIdade}}' } },
      { tipo: 'Field', props: { rotulo: 'Sexo', valor: '{{planoAssistencial.pacienteSexo}}' } },
      { tipo: 'Field', props: { rotulo: 'CPF', valor: '{{planoAssistencial.pacienteCpf}}', tipoDado: 'cpfCnpj' } },
      { tipo: 'Field', props: { rotulo: 'Endereço de Atendimento', valor: '{{planoAssistencial.pacienteEndereco}}', tipoDado: 'endereco' } },
      { tipo: 'Field', props: { rotulo: 'Responsável', valor: '{{planoAssistencial.responsavelNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Telefone do Responsável', valor: '{{planoAssistencial.responsavelTelefone}}', tipoDado: 'telefone' } },
    ],
  });

  // 2. Diagnóstico e Condição Clínica
  builder.Section('Diagnóstico e Condição Clínica', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Condição Clínica', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Diagnóstico Principal', valor: '{{planoAssistencial.diagnosticoPrincipal}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Diagnósticos Secundários', valor: '{{planoAssistencial.diagnosticosSecundarios}}' } },
      { tipo: 'Field', props: { rotulo: 'Estado Geral', valor: '{{planoAssistencial.estadoGeral}}' } },
      { tipo: 'Field', props: { rotulo: 'Grau de Dependência', valor: '{{planoAssistencial.grauDependencia}}' } },
      { tipo: 'Field', props: { rotulo: 'Médico Responsável', valor: '{{planoAssistencial.medicoResponsavel}}' } },
      { tipo: 'Field', props: { rotulo: 'Contato Médico', valor: '{{planoAssistencial.contatoMedico}}', tipoDado: 'telefone' } },
    ],
  });

  // 3. Equipe de Cuidados
  builder.Section('Equipe de Cuidados', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Equipe', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Enfermeiro(a) Responsável', valor: '{{planoAssistencial.enfermeiroNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Profissional Titular', valor: '{{planoAssistencial.cuidadorTitular}}' } },
      { tipo: 'Field', props: { rotulo: 'Modalidade de Atendimento', valor: '{{planoAssistencial.modalidadeAtendimento}}' } },
      { tipo: 'Field', props: { rotulo: 'Carga Horária', valor: '{{planoAssistencial.cargaHoraria}}' } },
    ],
  });

  // 4. Necessidades Identificadas
  builder.Section('Necessidades Identificadas', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'Table',
    props: {
      colunas: [
        { chave: 'area', rotulo: 'Área' },
        { chave: 'necessidade', rotulo: 'Necessidade' },
        { chave: 'prioridade', rotulo: 'Prioridade' },
      ],
      linhas: '{{planoAssistencial.necessidades}}',
      variante: 'zebrada',
    },
  });

  // 5. Intervenções Planejadas (com 4 subseções nível 2)
  builder.Section('Intervenções Planejadas', { nivel: 1, numerada: true });
  builder.Section('Cuidados de Higiene e Conforto', { nivel: 2, numerada: true });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Banho de leito ou assistido conforme capacidade do paciente',
        'Higiene oral após refeições',
        'Troca de fraldas e cuidados perineais quando necessário',
        'Prevenção de lesões por pressão com mudança de decúbito a cada 2h',
        'Hidratação e cuidados com a pele',
      ],
    },
  });
  builder.Section('Alimentação e Hidratação', { nivel: 2, numerada: true });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Auxílio ou supervisão das refeições conforme orientação nutricional',
        'Controle de ingesta hídrica conforme prescrição',
        'Atenção à textura dos alimentos conforme necessidade',
      ],
    },
  });
  builder.Section('Mobilidade e Prevenção de Quedas', { nivel: 2, numerada: true });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Exercícios de mudança de decúbito e mobilização passiva',
        'Auxílio para deambulação e transferências',
        'Garantir ambiente seguro e sem obstáculos',
      ],
    },
  });
  builder.Section('Controle e Monitoramento', { nivel: 2, numerada: true });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Aferição de sinais vitais conforme prescrição',
        'Supervisão e registro da administração de medicamentos',
        'Observação e registro de alterações clínicas',
      ],
    },
  });

  // 6. Sinais de Alerta
  builder.Section('Sinais de Alerta — Comunicar Imediatamente', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'Callout',
    props: {
      tipo: 'critico',
      conteudo: 'Febre acima de 38°C · Queda ou trauma · Alteração de nível de consciência · Dificuldade respiratória · Dor intensa ou súbita · Sangramento não habitual · Recusa alimentar por mais de 24h · Lesão de pele nova ou piora de lesão existente',
    },
  });

  // 7. Comunicação com a Família
  builder.Section('Comunicação com a Família', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Relatório mensal de evolução enviado até o dia 05 de cada mês. Contato de urgência disponível pelo telefone: {{empresa.contatos}}.' } });

  // 8. Assinaturas
  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature(
    [
      { nome: '{{planoAssistencial.enfermeiroNome}}', papel: 'Enfermeiro(a) Responsável' },
      { nome: '{{planoAssistencial.responsavelNome}}', papel: 'Responsável pelo Paciente' },
    ],
    { layoutGrupo: 'lado-a-lado' },
  );

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
