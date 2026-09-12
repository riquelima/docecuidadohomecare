/**
 * B13 · Fase 3 (Batch 2 — Proposta) — Orçamento Simplificado (categoria
 * `proposta`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `6vyvjsory7zvbds`).
 *
 * Achado do lote: `EMPRESA.TELEFONE` do legado não tem campo escalar
 * equivalente no namespace `empresa` da SDP (catálogo oficial só expõe
 * `empresa.contatos`, cardinalidade array — 07_BRAND_LAYER.md §2). Como nos
 * demais achados desta fase, mapeado para campo de negócio explícito
 * (`orcamentoSimplificado.telefoneContato`).
 *
 * Sem bloco de assinatura no legado (documento informativo, não requer
 * aceite formal) — omitido fielmente na re-autoria.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'orcamento-simplificado';
export const NOME = 'Orçamento Simplificado';
export const CATEGORIA = 'proposta';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Paciente', '{{orcamentoSimplificado.pacienteNome}}', { obrigatorio: true })
    .Field('Responsável', '{{orcamentoSimplificado.responsavelNome}}', { obrigatorio: true })
    .Field('Válido até', '{{orcamentoSimplificado.validade}}', { tipoDado: 'data', obrigatorio: true });

  builder.Section('Serviço Solicitado', { nivel: 1, numerada: false });
  builder
    .Field('Descrição', 'Cuidados de Home Care')
    .Field('Regime', '{{orcamentoSimplificado.cargaHoraria}}')
    .Field('Qtd/Mês', '{{orcamentoSimplificado.plantoesMes}}')
    .Field('Valor Mensal Total', '{{orcamentoSimplificado.valorMensal}}', { tipoDado: 'moeda', obrigatorio: true });

  builder.Callout('info', [
    'Incluído: gestão de escalas, cobertura em ausências, plano assistencial, relatório mensal e suporte à família.',
    'Feriados: acréscimo por plantão especial (ver valor abaixo).',
  ]);
  builder.Field('Acréscimo por Plantão em Feriado', '{{orcamentoSimplificado.valorDiario}}', { tipoDado: 'moeda' });
  builder.Field('Contato para Dúvidas', '{{orcamentoSimplificado.telefoneContato}}', { tipoDado: 'telefone' });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Orçamento sujeito a confirmação após avaliação inicial. Reajuste anual pelo IPCA.' } });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
