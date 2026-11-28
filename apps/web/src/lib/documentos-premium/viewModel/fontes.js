/**
 * documentos-premium/viewModel/fontes.js — SDP-PO-014.
 *
 * ÚNICO PONTO COM IO da camada documental premium. Reúne os insumos do
 * view-model a partir dos serviços de domínio JÁ APROVADOS — e só deles.
 *
 * REAPROVEITAMENTO DELIBERADO (§1 do comando do PO: preservar toda a lógica
 * de negócio aprovada, reaproveitar apenas dados e serviços confiáveis):
 *
 *   · cenários            → `resolverCenariosDaProposta` (hierarquia snapshot
 *                           congelado > cenários vivos > cenário único, com
 *                           bloqueio fail-closed em multicenário irresolúvel)
 *   · projeção comercial  → `commercialProjectionEngine`, via o resolvedor
 *                           acima; nada é recalculado aqui
 *   · marca documental    → `resolverMarcaDocumental` (fail-closed do logo
 *                           documental, migration 186/188/189)
 *   · assinantes          → `obterAssinantesInstitucionais`
 *   · proposta e itens    → collections `propostas` / `proposta_itens`
 *
 * Nenhuma dessas regras é reimplementada. O que a camada premium substitui é
 * a APRESENTAÇÃO — e é exatamente por isso que este arquivo é fino.
 *
 * A validação prévia dos ativos de assinatura é mantida como estava
 * (decisão do PO): ativo configurado que não carrega BLOQUEIA a emissão, em
 * vez de produzir uma validação institucional silenciosamente incompleta.
 */
import { MODALIDADE } from '../blocos.js';

export class AtivoDeAssinaturaIndisponivelError extends Error {
  constructor(nome, referencia) {
    super(`O ativo de assinatura de ${nome || 'assinante institucional'} não pôde ser carregado (${referencia}). `
      + 'Corrija o ativo em Configurações antes de gerar o documento.');
    this.name = 'AtivoDeAssinaturaIndisponivelError';
    this.code = 'ERR_ATIVO_ASSINATURA_INDISPONIVEL';
  }
}

async function carregarProposta(propostaId) {
  const { default: pb } = await import('@/lib/pocketbaseClient');
  try {
    return await pb.collection('propostas').getOne(propostaId, { $autoCancel: false });
  } catch (e) {
    throw new Error(`Não foi possível carregar a proposta ${propostaId}: ${e?.message || e}`);
  }
}

async function carregarItens(propostaId) {
  if (!propostaId) return [];
  const { default: pb } = await import('@/lib/pocketbaseClient');
  try {
    return await pb.collection('proposta_itens').getFullList({
      filter: `proposta_id = "${propostaId}"`,
      sort: 'created',
      $autoCancel: false,
    });
  } catch (e) {
    // Itens são complementares: a proposta continua emissível sem eles, e o
    // catálogo de blocos já omite Serviços/Equipe/Memória quando vazios.
    console.warn('[documentos-premium/fontes] itens da proposta indisponíveis (não-fatal):', e?.message);
    return [];
  }
}

async function validarAtivosDeAssinatura(assinantes) {
  for (const a of assinantes) {
    if (!a?.assinatura) continue;
    let ok = false;
    try {
      const resposta = await fetch(a.assinatura, { method: 'GET' });
      ok = resposta.ok;
    } catch {
      ok = false;
    }
    if (!ok) throw new AtivoDeAssinaturaIndisponivelError(a.nome, a.assinatura);
  }
}

/**
 * Reúne todos os insumos do view-model.
 *
 * @param {object} params
 * @param {string} [params.propostaId]
 * @param {object} [params.proposta]   registro já carregado (evita nova consulta)
 * @param {string} params.modalidade
 * @param {boolean} [params.emBranco]
 * @param {Date} [params.agora]
 */
export async function reunirInsumos({ propostaId, proposta: propostaEntrada, modalidade, emBranco = false, agora = new Date() }) {
  const [{ resolverMarcaDocumental, obterAssinantesInstitucionais }] = await Promise.all([
    import('@/lib/documentos-sdp/marca-organizacao/index.js'),
  ]);

  // Marca documental primeiro: se o logo documental não estiver configurado,
  // nada mais precisa ser consultado — a emissão está bloqueada de qualquer
  // forma, e falhar cedo dá ao usuário a mensagem certa em vez de um erro
  // de renderização mais adiante.
  const marca = await resolverMarcaDocumental();

  const assinantes = await obterAssinantesInstitucionais();
  await validarAtivosDeAssinatura(assinantes);

  if (emBranco) {
    return { modalidade, emBranco: true, proposta: null, itens: [], cenarios: null, marca, assinantes, revisoes: [], agora };
  }

  const proposta = propostaEntrada || (propostaId ? await carregarProposta(propostaId) : null);
  if (!proposta) {
    throw new Error('[documentos-premium] emissão real exige a proposta; informe propostaId ou proposta.');
  }

  const { resolverCenariosDaProposta } = await import('@/lib/documentos-sdp/proposta-comercial/resolverCenariosDaProposta.js');
  const cenarios = await resolverCenariosDaProposta(proposta); // lança em multicenário irresolúvel

  const itens = await carregarItens(proposta.id);

  return { modalidade, emBranco: false, proposta, itens, cenarios, marca, assinantes, revisoes: revisoesDaProposta(proposta), agora };
}

/**
 * Histórico de revisões derivado do próprio versionamento da proposta.
 * Sem histórico registrado a lista sai vazia e o bloco é omitido — nunca
 * uma tabela com uma linha inventada.
 */
function revisoesDaProposta(proposta) {
  const historico = proposta?.historico_versoes;
  if (!Array.isArray(historico)) return [];
  return historico
    .filter((h) => h && (h.versao != null || h.data))
    .map((h) => ({ versao: h.versao, data: h.data || h.created, motivo: h.motivo || h.descricao || '' }));
}

export { MODALIDADE };
