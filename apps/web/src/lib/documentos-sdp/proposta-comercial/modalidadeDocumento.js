/**
 * SDP-PO-012 (rodada multicenário) — Checkpoint C, item 11: modalidades
 * "Completa" e "Simplificada" da Proposta Comercial.
 *
 * COMPOSIÇÃO APROVADA PELO PO (correção obrigatória, 2026-08-12 — substitui
 * o critério provisório da primeira versão deste arquivo, que removia
 * também "Condições Comerciais"; aquela remoção NÃO foi aprovada):
 *
 *   A Simplificada DEVE manter "Condições Comerciais".
 *   A Simplificada PODE omitir o histórico de revisões.
 *   A Simplificada NÃO ganha seção institucional autônoma — as informações
 *   essenciais da empresa são responsabilidade do cabeçalho, do branding
 *   documental e do rodapé institucional (Checkpoint D), nunca de uma
 *   Section de corpo criada só para igualá-la à Completa.
 *
 * Mapeamento sobre a árvore realmente publicada (títulos reais das
 * Sections em `sdp_templates` — a estrutura funcional pedida pelo PO
 * "Identificação da Proposta / [Cenários Propostos + Comparativo] /
 * Condições Comerciais / Validade, Reajuste e Observações / Aceite e
 * Assinaturas" é coberta pelas seções existentes; validade/reajuste/
 * observações vivem hoje dentro de "Identificação" e "Condições
 * Comerciais" na árvore publicada):
 *
 *   Simplificada mantém:  Identificação (migration 192 — rodada de
 *                          acabamento visual: absorveu os campos de "Dados
 *                          do Cliente" no mesmo painel; a Section separada
 *                          "Dados do Cliente" não existe mais na árvore
 *                          publicada, então não precisa mais constar aqui),
 *                          Comparativo de Cenários (multicenário; no
 *                          cenário único vira a linha implícita),
 *                          Serviço e Precificação, Condições Comerciais,
 *                          Aceite.
 *   Simplificada remove:  Sobre a Prestadora de Serviços (institucional
 *                          autônoma — coberta por cabeçalho/branding/rodapé),
 *                          Histórico de Revisões (metadado de auditoria).
 *
 * Nenhuma seção nova, nenhum node type novo, NENHUMA duplicação de
 * árvore/migration — reusa 100% a MESMA árvore publicada de
 * `proposta-comercial`, só filtra seções por título.
 */
export const MODALIDADE_PROPOSTA = Object.freeze({ COMPLETA: 'completa', SIMPLIFICADA: 'simplificada' });

const SECOES_REMOVIDAS_NA_SIMPLIFICADA = Object.freeze([
  'Sobre a Prestadora de Serviços',
  'Histórico de Revisões',
]);

/**
 * Filtra as Sections de nível 1 de uma árvore de Proposta Comercial de
 * acordo com a modalidade. Pura: não muta a árvore recebida. `completa`
 * (ou qualquer valor não reconhecido) devolve a árvore inalterada — a
 * Completa É a árvore publicada, sempre.
 */
export function filtrarArvorePorModalidade(arvore, modalidade) {
  if (!arvore || !Array.isArray(arvore.filhos)) return arvore;
  if (modalidade !== MODALIDADE_PROPOSTA.SIMPLIFICADA) return arvore;

  return {
    ...arvore,
    filhos: arvore.filhos.filter((no) => {
      const titulo = no?.props?.titulo;
      if (no?.tipo !== 'Section' || !titulo) return true; // nós fora do padrão Section+titulo nunca são removidos
      return !SECOES_REMOVIDAS_NA_SIMPLIFICADA.includes(titulo);
    }),
  };
}
