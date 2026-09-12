/**
 * signatariosPadrao.js — EPIC-021, expansão do Wizard "Gerar Documento" para
 * os 9 modelos da categoria "contrato" (2026-07-24).
 *
 * Extraído de dentro de `ContratoViewModal.jsx` (`gerarDocumentoDoContrato`),
 * onde a lista de `signatarios` de `contrato-particular-servicos` vivia
 * hardcoded e não exportada — exatamente o TODO já documentado no cabeçalho
 * de `GerarDocumentoWizard.jsx` ("extrair um `construirExtras`/helper
 * compartilhado, reaproveitável por ambos os pontos de chamada — decisão de
 * arquitetura própria, não tomada unilateralmente aqui"). Essa decisão foi
 * tomada agora, com aprovação explícita do usuário, ao expandir o Wizard
 * para os outros 8 modelos de "contrato" — todos eles têm `signatarios`
 * como extra obrigatório (`exigirExtras`) e nenhum define uma convenção de
 * papéis diferente da já usada em `contrato-particular-servicos` (cada
 * mapper só repassa `extras.signatarios` adiante, sem reinterpretar).
 *
 * Convenção de 4 papéis (igual à de antes, agora nomeada e reaproveitável):
 *   1. Contratante  — nome vem do `responsavel_financeiro` já resolvido
 *      pelo Context Builder oficial (DEC-009) — nunca uma busca paralela.
 *   2. empresa       — slot especial, resolvido pelo SignatureBlock a partir
 *      do CompanyTheme em tempo de render (não depende de extras).
 *   3. Testemunha 1  — sem nome fixo (linha em branco no documento).
 *   4. Testemunha 2  — nome configurável; mantém o valor padrão histórico
 *      ("William Galeno Mansur") quando o chamador não informar outro.
 *
 * `nomeContratante` pode vir vazio (vira `''` no documento, mesmo
 * comportamento de antes) — este helper nunca lança erro, só monta a lista.
 */

export const NOME_TESTEMUNHA_2_PADRAO = 'William Galeno Mansur';

/**
 * @param {Object} [params]
 * @param {string} [params.nomeContratante] — nome do Contratante (tipicamente
 *   `contextoRaw?.responsavel_financeiro?.nome`).
 * @param {string} [params.nomeTestemunha2] — nome da 2ª testemunha; usa o
 *   padrão histórico quando omitido/vazio.
 * @returns {Array<{nome?: string, papel: string}>}
 */
export function construirSignatariosPadrao({ nomeContratante = '', nomeTestemunha2 = '' } = {}) {
  return [
    { nome: nomeContratante || '', papel: 'Contratante' },
    { papel: 'empresa' },
    { papel: 'Testemunha 1' },
    { nome: nomeTestemunha2 || NOME_TESTEMUNHA_2_PADRAO, papel: 'Testemunha 2' },
  ];
}
