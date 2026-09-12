/**
 * B13 · Fase 3 (Batch 1 — Contrato) — Suspensão de Atendimento (categoria
 * `contrato`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `eo7xaz54vu0t4hb`).
 *
 * Nota de mapeamento (achado do lote): as referências a "{{DATA.HOJE}}" no
 * CORPO do legado (fora de Header/Footer/RevisionHistory) não têm um
 * placeholder de data corrente resolúvel pelo Engine (10_PLACEHOLDER_ENGINE
 * não injeta `data.hoje`/`sistema.usuarioAtual` como namespace global — só
 * Header/Footer/RevisionHistory os materializam via slots da Component
 * Library). Re-autorados como campo de negócio explícito
 * (`suspensaoAtendimento.dataSuspensao`), a ser preenchido pelo consumidor
 * no momento da geração — mesmo tratamento dado a qualquer dado variável.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'suspensao-atendimento';
export const NOME = 'Suspensão de Atendimento';
export const CATEGORIA = 'contrato';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Partes', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Prestadora', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Razão Social', valor: '{{empresa.razaoSocial}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CNPJ', valor: '{{empresa.cnpj}}', tipoDado: 'cpfCnpj', obrigatorio: true } },
    ],
  });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Contratante', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Nome', valor: '{{suspensaoAtendimento.responsavelNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CPF', valor: '{{suspensaoAtendimento.responsavelCpf}}', tipoDado: 'cpfCnpj', obrigatorio: true } },
    ],
  });
  builder.Field('Paciente', '{{suspensaoAtendimento.pacienteNome}}', { obrigatorio: true });
  builder.Field('Contrato n.º', '{{suspensaoAtendimento.numero}}', { obrigatorio: true });

  builder.Section('I. Da Suspensão', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Fica acordado entre as partes a suspensão temporária dos serviços contratados sob o contrato n.º {{suspensaoAtendimento.numero}}.' } });
  builder.Field('Suspensão a partir de', '{{suspensaoAtendimento.dataSuspensao}}', { tipoDado: 'data', obrigatorio: true });

  builder.Section('II. Do Motivo', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'A suspensão se dá por solicitação do CONTRATANTE, pelo seguinte motivo:' } });
  builder.Field('Motivo', '{{suspensaoAtendimento.motivo}}', { obrigatorio: true });

  builder.Section('III. Do Período', { nivel: 1, numerada: false });
  builder
    .Field('Duração prevista', '{{suspensaoAtendimento.duracaoPrevista}}', { obrigatorio: true })
    .Field('Retorno estimado para', '{{suspensaoAtendimento.dataRetornoEstimada}}', { tipoDado: 'data', obrigatorio: true });

  builder.Section('IV. Das Condições Durante a Suspensão', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'O contrato permanece vigente durante o período de suspensão.',
        'Não haverá cobrança de mensalidade pelos dias efetivamente suspensos.',
        'A PRESTADORA manterá reserva da equipe para retorno imediato quando solicitado.',
        'O CONTRATANTE deverá comunicar o retorno com mínimo de 48 horas de antecedência.',
        'Em caso de suspensão superior a 30 dias, as partes deverão renegociar os termos do contrato.',
      ],
    },
  });
  builder.Callout('atencao', 'A suspensão não desobriga o pagamento de mensalidades caso já faturadas, mas suspende a geração de novas faturas pelo período acordado.');

  builder.Section('Assinaturas', { nivel: 1, numerada: false });
  builder.Signature('{{suspensaoAtendimento.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
