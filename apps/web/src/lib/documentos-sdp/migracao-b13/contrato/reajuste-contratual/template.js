/**
 * B13 · Fase 3 (Batch 1 — Contrato) — Reajuste Contratual (categoria
 * `contrato`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `zz61s3bn1kchn6m`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'reajuste-contratual';
export const NOME = 'Reajuste Contratual';
export const CATEGORIA = 'contrato';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Destinatário', '{{reajusteContratual.responsavelNome}}', { obrigatorio: true })
    .Field('Responsável pelo(a) paciente', '{{reajusteContratual.pacienteNome}}', { obrigatorio: true })
    .Field('Contrato n.º', '{{reajusteContratual.numero}}', { obrigatorio: true });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Comunicado de Reajuste Contratual', alinhamento: 'centro' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Prezado(a) {{reajusteContratual.responsavelNome}},' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Conforme previsto na Cláusula V do Contrato de Prestação de Serviços n.º {{reajusteContratual.numero}}, informamos que será aplicado o reajuste anual dos valores contratuais, baseado na variação do IPCA (Índice Nacional de Preços ao Consumidor Amplo) acumulada nos últimos 12 meses.' } });

  builder.Section('Valores Atualizados', { nivel: 1, numerada: false });
  builder.Field('Novo Valor da Mensalidade (após reajuste IPCA)', '{{reajusteContratual.valorMensalNovo}}', { tipoDado: 'moeda', obrigatorio: true });

  builder.Section('Vigência', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O novo valor será cobrado a partir da próxima fatura, com vencimento no dia {{reajusteContratual.diaVencimento}} do mês subsequente ao recebimento deste comunicado.' } });

  builder.Section('Base Legal', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O reajuste está previsto contratualmente e é calculado com base nos índices oficiais divulgados pelo IBGE, não constituindo alteração unilateral das condições contratuais.' } });
  builder.Callout('info', 'Em caso de dúvidas, nossa equipe está à disposição para esclarecimentos antes da próxima fatura.');
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Agradecemos pela confiança depositada na {{empresa.nome}} e nos colocamos à disposição.' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: false });
  builder.Signature('{{reajusteContratual.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
