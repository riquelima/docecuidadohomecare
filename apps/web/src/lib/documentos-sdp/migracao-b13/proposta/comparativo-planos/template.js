/**
 * B13 · Fase 3 (Batch 2 — Proposta) — Comparativo de Planos (categoria
 * `proposta`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `udagt97rsi24tbu`).
 *
 * Único template do lote que usa `Table` com `linhas` LITERAL (array fixo,
 * sem placeholder): seguro aqui porque nenhuma célula contém dado variável
 * por instância — é conteúdo comparativo/institucional fixo (mesmo texto em
 * toda geração), diferente do achado do lote em `estudo-comercial`/
 * `simulacao-financeira` (onde células dinâmicas exigiriam `linhas` como
 * placeholder de array — ver B13_FASE3_BATCH2.md §1).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'comparativo-planos';
export const NOME = 'Comparativo de Planos';
export const CATEGORIA = 'proposta';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Paciente', '{{comparativoPlanos.pacienteNome}}', { obrigatorio: true })
    .Field('Responsável', '{{comparativoPlanos.responsavelNome}}', { obrigatorio: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Elaboramos este comparativo de planos considerando as diferentes necessidades e orçamentos disponíveis.' } });

  builder.Section('1. Comparativo de Modalidades', { nivel: 1, numerada: false });
  builder.Table({
    colunas: [
      { chave: 'criterio', rotulo: 'Modalidade' },
      { chave: 'basico', rotulo: 'Básico (12h Diurno)', alinhamento: 'centro' },
      { chave: 'intermediario', rotulo: 'Intermediário (12h + Pernoite)', alinhamento: 'centro' },
      { chave: 'integral', rotulo: 'Integral (24h/dia)', alinhamento: 'centro' },
    ],
    linhas: [
      { criterio: 'Cobertura', basico: '7h às 19h', intermediario: '7h às 19h + Pernoite', integral: '24 horas' },
      { criterio: 'Profissional em campo', basico: '1 profissional', intermediario: '1 diurno + 1 noturno', integral: 'Rodízio 12/12h' },
      { criterio: 'Gestão de escalas', basico: '✓', intermediario: '✓', integral: '✓' },
      { criterio: 'Cobertura em ausências', basico: '✓', intermediario: '✓', integral: '✓' },
      { criterio: 'Relatório mensal', basico: '✓', intermediario: '✓', integral: '✓' },
      { criterio: 'Supervisão de enfermagem', basico: 'Quinzenal', intermediario: 'Quinzenal', integral: 'Semanal' },
      { criterio: 'Plano Assistencial', basico: '✓', intermediario: '✓', integral: '✓' },
      { criterio: 'Investimento Mensal', basico: 'Consultar', intermediario: 'Consultar', integral: 'Consultar' },
    ],
    variante: 'padrao',
  });

  builder.Section('2. Diferenciais Inclusos em Todos os Planos', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Seleção criteriosa dos profissionais de cuidado',
        'Treinamento e capacitação contínua da equipe',
        'Coordenação operacional e gestão de coberturas',
        'Canal de comunicação direto com a família',
        'Documentação clínica e registro de evoluções',
      ],
    },
  });

  builder.Section('3. Serviços Complementares', { nivel: 1, numerada: false });
  builder.Table({
    colunas: [{ chave: 'servico', rotulo: 'Serviço' }, { chave: 'disponibilidade', rotulo: 'Disponibilidade' }],
    linhas: [
      { servico: 'Plantão extra / feriado', disponibilidade: 'Sob demanda · valor adicional por plantão' },
      { servico: 'Acompanhamento em consultas', disponibilidade: 'Sob demanda · hora adicional' },
      { servico: 'Supervisão adicional de enfermagem', disponibilidade: 'Sob demanda' },
      { servico: 'Fisioterapia / fonoaudiologia (parceiros)', disponibilidade: 'Sob demanda · orçamento separado' },
    ],
    variante: 'padrao',
  });

  builder.Callout('info', 'Recomendação: após avaliação presencial, nossa enfermeira irá indicar o plano mais adequado às necessidades clínicas e operacionais do(a) paciente {{comparativoPlanos.pacienteNome}}.');

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
