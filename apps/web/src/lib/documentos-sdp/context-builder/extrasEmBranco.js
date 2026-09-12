/**
 * extrasEmBranco.js — os `extras` do modo "Em branco", num lugar só.
 * ============================================================================
 * Fase 4 da reestruturação (11/09/2026).
 *
 * O DEFEITO QUE ESTE MÓDULO CORRIGE
 * ---------------------------------
 * O modo "Em branco" montava os `extras` a partir do CATÁLOGO DE PLACEHOLDERS
 * do template — isto é, a partir da SAÍDA. Mas quem consome `extras` é o
 * MAPPER, e o contrato de entrada dele não é o mesmo conjunto: um mapper pode
 * exigir um dado de negócio que não vira placeholder nenhum.
 *
 * Foi exatamente o que aconteceu com `recibo-pagamento`. A decisão do PO de
 * 31/08/2026 tirou o valor do recibo de `contrato.valor_mensal` e passou a
 * exigir o recebimento real confirmado, então o mapper passou a exigir
 * `valorRecebidoConfirmado` — chave que não existe no catálogo do template. Em
 * branco, ela nunca era criada, `exigirExtras` reprovava, e a emissão em branco
 * do recibo quebrou. Dois testes fim a fim apontavam para isso (emissão em
 * branco e exportação .docx), com a mesma causa raiz.
 *
 * POR QUE NÃO BASTAVA ACRESCENTAR A CHAVE NO CATÁLOGO
 * ---------------------------------------------------
 * O catálogo alimenta o formulário genérico e vira placeholder publicado no
 * Registry: pôr um campo de controle ali mudaria a tela e o documento para
 * resolver um problema de contrato interno.
 *
 * E POR QUE NÃO BASTAVA TIRAR A EXIGÊNCIA DO MAPPER
 * -------------------------------------------------
 * A exigência é a decisão do PO, e há teste verde afirmando-a
 * (`mappers/financeiro.test.js`). Afrouxá-la para destravar a emissão em branco
 * seria desfazer a decisão pelo caminho errado.
 *
 * A SOLUÇÃO
 * ---------
 * O modo "Em branco" passa a satisfazer o CONTRATO DE ENTRADA do mapper, não só
 * o catálogo de saída: monta os extras do catálogo, chama o mapper, e se ele
 * reclamar de extras obrigatórios ausentes, acrescenta exatamente os que
 * faltam — vazios — e tenta de novo. A lista não é adivinhada nem duplicada:
 * vem do próprio `exigirExtras`, cujo contrato sempre foi "diz exatamente quais
 * campos faltam" (`ExtrasObrigatoriosAusentesError.faltando`).
 *
 * Isso vale para os 53 pontos de `exigirExtras` do repositório, não só para o
 * recibo — o próximo mapper que ganhar um extra de controle não reabre o
 * defeito.
 *
 * E ESTE MÓDULO EXISTE PORQUE A LÓGICA ESTAVA TRIPLICADA
 * ------------------------------------------------------
 * A mesma construção vivia em três lugares: dentro de `GerarDocumentoWizard`,
 * e copiada byte a byte em `documento-em-branco.test.js` e
 * `documento-word-nativo.test.js`. Os testes reproduziam fielmente o defeito da
 * produção — e é justamente por isso que eles o detectaram. Com a lógica num
 * módulo só, os três passam a exercitar o MESMO código.
 */
import { obterCatalogoPorCodigo } from '../publisher/catalogo-por-codigo.js';
import { obterMapper } from './mappers/index.js';
import { ExtrasObrigatoriosAusentesError } from './mappers/_shared.js';
import { construirSignatariosPadrao } from '../signatariosPadrao.js';

/** Valor vazio do tipo declarado no catálogo. */
const vazioDe = (entrada) => (entrada?.cardinalidade === 'array' ? [] : '');

/**
 * Extras do modo "Em branco" para um template.
 *
 * @param {string} codigo — código SDP do template
 * @param {object} [opcoes]
 * @param {object} [opcoes.contextoRaw] — contexto de domínio, quando houver;
 *   em branco é `{}`, mas o parâmetro existe porque é ele que o mapper recebe
 *   na tentativa de validação.
 * @returns {Promise<object>} extras prontos, com todo campo do catálogo e todo
 *   extra que o mapper exige — os do catálogo tipados pelo catálogo, os de
 *   controle como string vazia.
 */
export async function construirExtrasEmBranco(codigo, { contextoRaw = {} } = {}) {
  const catalogo = await obterCatalogoPorCodigo(codigo);

  const extras = {};
  for (const entrada of catalogo ?? []) {
    // `empresa` nunca é input do usuário: vem da marca (SC-FUND-02).
    if (entrada.namespace === 'empresa') continue;
    extras[entrada.campo] = vazioDe(entrada);
  }

  // Bloco de assinatura: linhas impressas normalmente (para assinar à mão) —
  // nunca um bloco vazio/omitido.
  if ('signatarios' in extras && (!Array.isArray(extras.signatarios) || extras.signatarios.length === 0)) {
    extras.signatarios = construirSignatariosPadrao({});
  }

  // Fecha a diferença entre o catálogo de SAÍDA e o contrato de ENTRADA do
  // mapper. Uma única tentativa basta: `exigirExtras` devolve TODOS os campos
  // faltantes de uma vez, não o primeiro. O laço existe só para não depender
  // dessa garantia silenciosamente — se algum mapper passar a validar em
  // etapas, o teto evita laço infinito e o erro original sobe intacto.
  const mapper = obterMapper(codigo);
  for (let tentativa = 0; tentativa < 5; tentativa += 1) {
    try {
      mapper(contextoRaw, extras);
      return extras;
    } catch (erro) {
      if (!(erro instanceof ExtrasObrigatoriosAusentesError)) throw erro;
      for (const campo of erro.faltando) extras[campo] = '';
    }
  }

  // Chega aqui só se o mapper continuar reprovando depois de receber tudo que
  // pediu — o que é defeito dele, e precisa subir, não ser engolido.
  mapper(contextoRaw, extras);
  return extras;
}
