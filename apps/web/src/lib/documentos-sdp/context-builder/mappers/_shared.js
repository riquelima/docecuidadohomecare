/**
 * B13 - Fase 4B - helper compartilhado pelos 56 mappers de contexto por
 * template. Vive fora de `lib/sdp/` (mesma fronteira SC-ARQ-02 . CT-04 de
 * todo o Context Builder) - nao importa nada alem de JS puro.
 *
 * Cada mapper de template recebe (contextoRaw, extras):
 *   - contextoRaw: saida crua do Context Builder oficial (index.js) - namespaces
 *     `paciente`/`responsavel`/`profissional`/`contrato`/`responsavel_financeiro`/
 *     `lead`/`proposta`/`financeiro`/`usuario`, campos crus (nunca formatados).
 *   - extras: dados especificos do template que NAO existem em nenhum dominio
 *     generico do Context Builder (listas de itens, historico de pagamentos,
 *     observacoes de negocio, campos de "situacao"/checkbox etc.) - o mesmo
 *     principio ja estabelecido no mapper de referencia `cobranca.js` (B13
 *     Fase 4A): dado que nao pode ser inferido e responsabilidade explicita
 *     do chamador, nunca inventado aqui.
 *
 * `exigirExtras` mantem o mapper fail-closed (mesmo principio #3 do Context
 * Builder oficial: nunca falhar silenciosamente) - lista exatamente quais
 * campos de `extras` estao faltando em vez de deixar o Placeholder Engine
 * falhar mais tarde com um erro generico (`ERR_PLACEHOLDER_TIPO`/
 * `ERR_PLACEHOLDER_NAO_ARRAY`) sem contexto de qual dado de negocio falta.
 */
/**
 * Erro tipado de `exigirExtras`, com a lista de campos faltantes em `faltando`.
 *
 * A MENSAGEM e o comportamento de producao continuam identicos: fail-closed,
 * dizendo exatamente o que falta. O que muda e que a lista passa a ser
 * legivel por codigo — e e disso que o modo "Em branco" precisa para fechar a
 * diferenca entre o catalogo de SAIDA do template e o contrato de ENTRADA do
 * mapper, sem duplicar a lista em lugar nenhum. Ver
 * `context-builder/extrasEmBranco.js`.
 */
export class ExtrasObrigatoriosAusentesError extends Error {
  constructor(nomeTemplate, faltando) {
    super(`mapearContexto${nomeTemplate}: extras obrigatorios ausentes: ${faltando.join(', ')}`);
    this.name = 'ExtrasObrigatoriosAusentesError';
    this.nomeTemplate = nomeTemplate;
    this.faltando = faltando;
  }
}

export function exigirExtras(extras, campos, nomeTemplate) {
  const faltando = campos.filter((c) => extras == null || extras[c] === undefined || extras[c] === null);
  if (faltando.length > 0) {
    throw new ExtrasObrigatoriosAusentesError(nomeTemplate, faltando);
  }
}

/**
 * Converte um valor monetario para numero puro, aceitando tanto numero cru
 * quanto string ja formatada em BRL (ex.: "R$ 4.284,00", como aparece nas
 * celulas de tabela dos 56 templates - ver nota de arquitetura em cada
 * mapper: linhas de tabela sao strings de exibicao ja formatadas, nao
 * reprocessadas pelo Formatting Engine). Usado quando um mapper precisa
 * SOMAR valores vindos de uma lista de itens em `extras` para produzir um
 * campo escalar `tipoDado: 'moeda'` (que ai sim exige numero puro).
 */
export function paraNumeroMonetario(valor) {
  if (typeof valor === 'number') return valor;
  if (typeof valor !== 'string') return 0;
  const limpo = valor.replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3},)/g, '').replace(',', '.');
  const numero = Number(limpo);
  return Number.isFinite(numero) ? numero : 0;
}
