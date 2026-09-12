/**
 * documentos-premium/resolucao.js — SDP-PO-014.
 *
 * RESOLUÇÃO DO TEMPLATE PREMIUM — o ponto único por onde qualquer fluxo
 * chega ao documento de Proposta (§5). Não existe fallback para o legado:
 * se o template premium da modalidade não estiver publicado e ativo, a
 * emissão FALHA com uma mensagem acionável.
 *
 * Por que o fallback é proibido e não apenas desencorajado: enquanto o
 * caminho antigo continuar alcançável, qualquer erro no caminho novo se
 * manifesta como "o documento saiu, só que com o layout velho" — que é
 * indistinguível de sucesso para quem não está olhando o pixel, e foi
 * exatamente assim que três dos quatro call-sites da Proposta passaram
 * meses emitindo um documento estruturalmente diferente com o mesmo código
 * de template, sem ninguém notar.
 *
 * O template publicado carrega o MANIFESTO da composição (ordem canônica dos
 * blocos, modalidade, versão dos tokens), não HTML e não árvore de
 * componentes. A apresentação vive no código, versionada em diff; o banco
 * guarda o contrato publicado e a rastreabilidade. É a inversão exata do
 * arranjo anterior, em que a árvore só existia no banco e o arquivo-fonte
 * em disco estava morto — estado que exigiu 17 migrations para ajustar
 * frases e ainda assim divergiu entre ambientes.
 */
import { CODIGO_TEMPLATE, NOME_TEMPLATE, MODALIDADE, modalidadeValida } from './blocos.js';

export const CODIGO_LEGADO = 'proposta-comercial';

export class TemplatePremiumIndisponivelError extends Error {
  constructor(codigo, motivo) {
    super(`O template premium "${codigo}" não está disponível para emissão: ${motivo}. `
      + 'Aplique as migrations pendentes e reinicie o PocketBase. '
      + 'O layout legado foi desativado e não é usado como alternativa.');
    this.name = 'TemplatePremiumIndisponivelError';
    this.code = 'ERR_TEMPLATE_PREMIUM_INDISPONIVEL';
    this.codigoTemplate = codigo;
  }
}

const cache = new Map();

/**
 * Resolve o registro publicado do template premium da modalidade.
 * @param {string} modalidade
 * @param {{recarregar?: boolean}} [opcoes]
 */
export async function resolverTemplatePremium(modalidade, opcoes = {}) {
  if (!modalidadeValida(modalidade)) {
    throw new Error(`[documentos-premium/resolucao] modalidade inválida: ${String(modalidade)}`);
  }
  const codigo = CODIGO_TEMPLATE[modalidade];
  if (!opcoes.recarregar && cache.has(codigo)) return cache.get(codigo);

  const { default: pb } = await import('@/lib/pocketbaseClient');
  let registro;
  try {
    // ONDA 2 (2026-08-25): requestKey:null, não $autoCancel:false —
    // getFirstListItem pré-define seu próprio requestKey no SDK do
    // PocketBase, tornando $autoCancel:false inoperante nesse método (ver
    // causa raiz completa em escalasService.js e docs/hardening/pocketbase/).
    registro = await pb.collection('sdp_templates').getFirstListItem(`codigo = "${codigo}"`, { requestKey: null });
  } catch (e) {
    throw new TemplatePremiumIndisponivelError(codigo, e?.status === 404
      ? 'o template não existe na base (migration de publicação não aplicada)'
      : `falha ao consultar (${e?.message || e})`);
  }

  if (registro.estado !== 'publicado') {
    throw new TemplatePremiumIndisponivelError(codigo, `o estado atual é "${registro.estado}"`);
  }

  const resolvido = Object.freeze({
    id: registro.id,
    codigo: registro.codigo,
    nome: registro.nome || NOME_TEMPLATE[modalidade],
    categoria: registro.categoria,
    versao: registro.versao_atual,
    registryId: registro.registry_id,
    manifesto: registro.arvore,
    modalidade,
  });
  cache.set(codigo, resolvido);
  return resolvido;
}

/** Limpa o cache — usado depois de aplicar migrations/publicações. */
export function invalidarCacheDeTemplates() {
  cache.clear();
}

/**
 * Guarda de cutover: confirma que o template legado está desativado.
 * Usada pela auditoria e pelos testes de contrato; não é chamada no caminho
 * de emissão (que nunca consulta o legado).
 */
export async function conferirLegadoDesativado() {
  const { default: pb } = await import('@/lib/pocketbaseClient');
  try {
    // ONDA 2 (2026-08-25): requestKey:null — ver nota acima em resolverTemplate().
    const registro = await pb.collection('sdp_templates').getFirstListItem(`codigo = "${CODIGO_LEGADO}"`, { requestKey: null });
    return { existe: true, estado: registro.estado, desativado: registro.estado !== 'publicado' };
  } catch (e) {
    if (e?.status === 404) return { existe: false, estado: null, desativado: true };
    throw e;
  }
}

export { CODIGO_TEMPLATE, NOME_TEMPLATE, MODALIDADE };
