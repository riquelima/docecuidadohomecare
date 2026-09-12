/**
 * B13 · Fase 3 (Batch 2 — Proposta) — Escopo de Atendimento (categoria
 * `proposta`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `qlltu5dopw69fqc`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'escopo-atendimento';
export const NOME = 'Escopo de Atendimento';
export const CATEGORIA = 'proposta';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('1. Identificação', { nivel: 1, numerada: false });
  builder
    .Field('Paciente', '{{escopoAtendimento.pacienteNome}}', { obrigatorio: true })
    .Field('Diagnóstico Principal', '{{escopoAtendimento.pacienteDiagnostico}}')
    .Field('Responsável', '{{escopoAtendimento.responsavelNome}}', { obrigatorio: true })
    .Field('Regime de Atendimento', '{{escopoAtendimento.cargaHoraria}}')
    .Field('Início do Atendimento', '{{escopoAtendimento.dataInicio}}', { tipoDado: 'data' })
    .Field('Responsável Técnico', '{{escopoAtendimento.enfermeiroNome}}', { obrigatorio: true });

  builder.Section('2. Atividades de Cuidado Básico', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Higiene corporal completa: banho, higiene oral, higiene íntima',
        'Troca de fraldas e controle de eliminações',
        'Posicionamento e mudança de decúbito (conforme prescrição)',
        'Auxílio na alimentação e hidratação',
        'Mobilização passiva e ativa assistida',
        'Curativo simples e prevenção de lesões por pressão',
        'Controle de sinais vitais (PA, FC, FR, Temp, SatO2)',
        'Administração de medicamentos prescritos (via oral / tópica)',
      ],
    },
  });

  builder.Section('3. Atividades de Apoio', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Preparação de refeições e dietas orientadas',
        'Organização e limpeza do quarto do paciente',
        'Controle de estoque de materiais e medicamentos',
        'Registro de intercorrências e evoluções',
        'Acompanhamento em consultas e exames (quando incluso no contrato)',
        'Comunicação contínua com a família sobre o estado do paciente',
      ],
    },
  });

  builder.Section('4. O que NÃO está incluso neste escopo', { nivel: 1, numerada: false });
  builder.Callout('atencao', [
    'Procedimentos exclusivos de médicos (prescrições, sutura, etc.)',
    'Fisioterapia, fonoaudiologia, terapia ocupacional',
    'Transporte do paciente para consultas (salvo se acordado em contrato)',
    'Compra de medicamentos e materiais com recursos próprios',
    'Serviços domésticos gerais não relacionados ao paciente',
  ]);

  builder.Section('5. Responsabilidades da Família', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Disponibilizar local seguro e adequado para o atendimento',
        'Fornecer materiais e medicamentos prescritos',
        'Manter comunicação ativa com a equipe coordenadora',
        'Informar imediatamente qualquer intercorrência ou alteração no estado do paciente',
        'Realizar os pagamentos na data acordada',
      ],
    },
  });

  builder.Section('6. Vigência do Escopo', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Este escopo é válido a partir de {{escopoAtendimento.dataInicio}} e poderá ser revisado a qualquer momento mediante solicitação de qualquer das partes, preferencialmente após avaliação de enfermagem.' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: false });
  builder.Signature('{{escopoAtendimento.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
