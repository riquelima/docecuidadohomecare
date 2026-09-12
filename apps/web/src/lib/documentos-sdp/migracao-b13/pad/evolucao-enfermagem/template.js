/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - Evolução de Enfermagem
 * (categoria `plano_assistencial`, RE-AUTORIA MANUAL conforme G-10.2
 * par.6.1). Árvore construída EXCLUSIVAMENTE via `DocumentBuilder`
 * (`@/lib/sdp`) - zero HTML/CSS próprios. Conteúdo fielmente re-autorado a
 * partir do template legado real (`legado.js`, banco vivo id `0n16m6lz2kes0ta`).
 *
 * Sinais Vitais: no legado é uma UNICA leitura pontual (uma linha de 6
 * colunas), nao um checklist repetido — re-autorada como FieldGroup de 6
 * Fields (nao Table), coerente com a natureza de instancia unica do dado.
 * Cuidados Realizados: lista fixa de itens marcaveis (mesmo rotulo em toda
 * geracao) — re-autorada como ListBlock literal, fielmente preservando os
 * 8 itens do legado.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'evolucao-enfermagem';
export const NOME = 'Evolução de Enfermagem';
export const CATEGORIA = 'plano_assistencial';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Paciente e Profissional', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{evolucaoEnfermagem.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Diagnóstico', valor: '{{evolucaoEnfermagem.pacienteDiagnostico}}' } },
      { tipo: 'Field', props: { rotulo: 'Profissional', valor: '{{evolucaoEnfermagem.profissionalNome}}', obrigatorio: true } },
    ],
  });

  builder.Section('Sinais Vitais', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Leitura Atual', colunas: 3 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'PA', valor: '{{evolucaoEnfermagem.pressaoArterial}}' } },
      { tipo: 'Field', props: { rotulo: 'FC', valor: '{{evolucaoEnfermagem.frequenciaCardiaca}}' } },
      { tipo: 'Field', props: { rotulo: 'FR', valor: '{{evolucaoEnfermagem.frequenciaRespiratoria}}' } },
      { tipo: 'Field', props: { rotulo: 'Temp.', valor: '{{evolucaoEnfermagem.temperatura}}' } },
      { tipo: 'Field', props: { rotulo: 'Sat. O₂', valor: '{{evolucaoEnfermagem.saturacaoO2}}' } },
      { tipo: 'Field', props: { rotulo: 'Glicemia', valor: '{{evolucaoEnfermagem.glicemia}}' } },
    ],
  });

  builder.Section('Evolução Clínica', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Registro do Período', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Estado Geral', valor: '{{evolucaoEnfermagem.estadoGeral}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Intercorrências', valor: '{{evolucaoEnfermagem.intercorrencias}}' } },
      { tipo: 'Field', props: { rotulo: 'Alimentação e Hidratação', valor: '{{evolucaoEnfermagem.alimentacaoHidratacao}}' } },
      { tipo: 'Field', props: { rotulo: 'Eliminações', valor: '{{evolucaoEnfermagem.eliminacoes}}' } },
      { tipo: 'Field', props: { rotulo: 'Mobilidade e Posicionamento', valor: '{{evolucaoEnfermagem.mobilidadePosicionamento}}' } },
      { tipo: 'Field', props: { rotulo: 'Medicação', valor: '{{evolucaoEnfermagem.medicacao}}' } },
    ],
  });

  builder.Section('Cuidados Realizados', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        '( ) Higiene corporal completa',
        '( ) Higiene oral',
        '( ) Curativo(s)',
        '( ) Mudança de decúbito',
        '( ) Exercícios passivos',
        '( ) Administração de medicamentos',
        '( ) Aferição de sinais vitais',
        '( ) Outros: ___________',
      ],
    },
  });

  builder.Section('Orientações à Família', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{evolucaoEnfermagem.orientacoesFamilia}}' } });

  builder.Section('Plano para o Próximo Período', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{evolucaoEnfermagem.planoProximoPeriodo}}' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{evolucaoEnfermagem.signatarios}}', { layoutGrupo: 'empilhado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
