/**
 * B13 · Fase 3 (Batch 2 — Proposta) — Carta de Apresentação (categoria
 * `proposta`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `l2dbueh1cilxr9d`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'carta-apresentacao';
export const NOME = 'Carta de Apresentação';
export const CATEGORIA = 'proposta';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Destinatário', '{{cartaApresentacao.responsavelNome}}', { obrigatorio: true })
    .Field('Responsável pelo(a) paciente', '{{cartaApresentacao.pacienteNome}}', { obrigatorio: true });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Carta de Apresentação', alinhamento: 'centro' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'É com muito prazer que nos apresentamos. A {{empresa.nome}} é uma empresa especializada em Home Care, dedicada à prestação de serviços de cuidados domiciliares de alta qualidade, com foco na dignidade, conforto e bem-estar do paciente e da família.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Atuamos com uma equipe multidisciplinar de profissionais qualificados — técnicos em enfermagem, profissionais de cuidado, enfermeiros e gestores de caso — todos devidamente registrados e capacitados para atendimento humanizado.' } });

  builder.Section('Nossos Diferenciais', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Profissionais selecionados e treinados com rigoroso processo de contratação',
        'Gestão de escalas e coberturas garantindo continuidade do atendimento 24/7',
        'Coordenação de enfermagem com acompanhamento técnico especializado',
        'Relatórios mensais de evolução do paciente para a família',
        'Suporte permanente à família via WhatsApp e telefone',
        'Plano Assistencial individualizado desenvolvido por enfermeira responsável',
      ],
    },
  });

  builder.Section('Nossa Missão', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Proporcionar ao paciente o melhor cuidado possível no conforto do lar, enquanto oferecemos à família a tranquilidade de saber que seu familiar está sendo atendido com carinho, competência e responsabilidade.' } });

  builder.Section('Próximos Passos', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Estamos à disposição para agendar uma visita de avaliação sem custo, na qual nossa enfermeira responsável conhecerá o paciente, avaliará as necessidades e elaborará um Plano Assistencial personalizado com a melhor proposta de atendimento.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Contamos com a sua confiança e aguardamos o contato.' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: false });
  builder.Signature('{{cartaApresentacao.signatarios}}', { layoutGrupo: 'empilhado' });

  builder.Section('Contato', { nivel: 1, numerada: false });
  builder
    .Field('Telefone', '{{cartaApresentacao.telefoneContato}}', { tipoDado: 'telefone' })
    .Field('E-mail', '{{cartaApresentacao.emailContato}}')
    .Field('Site', '{{cartaApresentacao.siteContato}}');

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
