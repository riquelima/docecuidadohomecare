/**
 * prepararComposicao.js — SDP-PO-013 (campanha "pipeline documental canônico
 * em ambiente principal", 13/08/2026).
 *
 * FONTE ÚNICA da preparação de composição da Proposta Comercial.
 *
 * CAUSA RAIZ QUE ESTE MÓDULO ELIMINA (auditoria completa de pipelines,
 * 13/08/2026): a preparação da composição premium (cenários resolvidos com
 * bloqueio multicenário + validação dos ativos de assinatura + composição
 * persistível + hook `processarArvoreResolvida`) vivia como função privada
 * de `PropostaViewModal.jsx`. Resultado: dos 4 caminhos alcançáveis que
 * geravam a Proposta Comercial (`PropostaViewModal`, `GerarDocumentoWizard`,
 * `GerarDocumentoModal`, `workflowExecutor.gerarDocumentoPropostaWF`),
 * SOMENTE o primeiro produzia o documento premium completo — os outros três
 * emitiam uma Proposta estruturalmente diferente (sem Cenários Propostos,
 * sem comparativo, sem rodapé/aceite compostos, sem modalidade), com o
 * MESMO `codigo_template_sdp`, silenciosamente.
 *
 * Agora a preparação é exportada daqui e aplicada AUTOMATICAMENTE pelo
 * consumidor genérico (`geracao-consumidor/index.js`) sempre que
 * `codigoSdp === CODIGO_SDP_PROPOSTA` e existe `propostaId` — nenhum
 * call-site consegue mais gerar a Proposta real sem a composição canônica.
 *
 * Conteúdo movido de `PropostaViewModal.jsx` SEM alteração de lógica
 * (mesmos imports dinâmicos, mesma validação, mesma composição persistível
 * da correção 7 do PO); adicionado apenas `prepararComposicaoPorPropostaId`
 * (carrega a proposta quando o chamador só tem o id — Wizard/workflow).
 */
import { MODALIDADE_PROPOSTA } from './modalidadeDocumento.js';

export const CODIGO_SDP_PROPOSTA = 'proposta-comercial';
export const NOME_TEMPLATE_PROPOSTA = 'Proposta Comercial';

/**
 * Prepara os insumos comuns de geração/Preview (correções do PO):
 * cenários resolvidos com BLOQUEIO em falha multicenário, validação prévia
 * dos ativos de assinatura configurados (falha nunca é silenciosa) e o hook
 * de COMPOSIÇÃO completa (Cenários Propostos + comparativo + rodapé real +
 * modalidade — `comporArvoreDocumentoProposta`, função pura única usada por
 * geração, Preview e reconstrução).
 *
 * @param {object} proposta - registro completo da collection `propostas`
 * @param {string} [modalidade] - MODALIDADE_PROPOSTA.COMPLETA (padrão) ou SIMPLIFICADA
 */
export async function prepararComposicaoDaProposta(proposta, modalidade = MODALIDADE_PROPOSTA.COMPLETA) {
  const { mapearContextoPropostaComercial } = await import('@/lib/documentos-sdp/context-builder/mappers/proposta-comercial.js');
  const { resolverCenariosDaProposta } = await import('@/lib/documentos-sdp/proposta-comercial/resolverCenariosDaProposta.js');
  const { comporArvoreDocumentoProposta } = await import('@/lib/documentos-sdp/proposta-comercial/composicaoDocumentoProposta.js');
  const { obterAssinantesInstitucionais } = await import('@/lib/documentos-sdp/marca-organizacao/index.js');

  const cenariosResolvidos = await resolverCenariosDaProposta(proposta); // lança em falha multicenário

  // Validação prévia dos ativos de assinatura configurados — decisão do PO:
  // ausência/falha de carregamento é comunicada e bloqueia; nunca uma
  // validação institucional silenciosamente incompleta.
  const assinantes = await obterAssinantesInstitucionais();
  for (const a of assinantes) {
    if (!a.assinatura) continue;
    const ok = await fetch(a.assinatura, { method: 'GET' }).then((r) => r.ok).catch(() => false);
    if (!ok) {
      throw new Error(`O ativo de assinatura de ${a.nome || 'assinante institucional'} não pôde ser carregado (${a.assinatura}). `
        + 'Corrija o ativo em Configurações antes de gerar o documento.');
    }
  }

  // Composição persistível (correção 7): o suficiente para reaplicar a
  // MESMA composição na reexportação pela Central de Documentos.
  const composicao = {
    modalidade,
    opcoes: cenariosResolvidos,
    proposta: {
      numero_proposta: proposta.numero_proposta || '',
      versao: proposta.versao || 1,
      data_emissao: proposta.data_emissao || '',
      validade: proposta.validade || '',
      exibir_memoria_calculo: !!proposta.exibir_memoria_calculo,
      // Aceite premium (rodada visual): nome do cliente/responsável para o
      // grupo "Aceite do Cliente" da composição.
      responsavel_financeiro: proposta.responsavel_financeiro || '',
      cliente: proposta.cliente || '',
    },
    // Snapshot dos assinantes institucionais usados NESTA emissão (nome
    // completo, cargo, ativo real e proporção) — a reexportação pela Central
    // reproduz exatamente a mesma validação institucional.
    assinantes,
  };

  const processarArvoreResolvida = (arvoreResolvida, _ctx, marca) => comporArvoreDocumentoProposta(arvoreResolvida, {
    proposta: composicao.proposta,
    opcoes: cenariosResolvidos,
    modalidade,
    marca,
    assinantes,
  });

  return { mapper: mapearContextoPropostaComercial, cenariosResolvidos, composicao, processarArvoreResolvida };
}

/**
 * Variante para chamadores que só têm o `propostaId` (Wizard da Central,
 * geração automática do workflow): carrega o registro completo da proposta
 * e delega para `prepararComposicaoDaProposta`. Falha de carregamento
 * BLOQUEIA a geração — nunca emitir uma Proposta real sem a composição.
 */
export async function prepararComposicaoPorPropostaId(propostaId, modalidade = MODALIDADE_PROPOSTA.COMPLETA) {
  const { default: pb } = await import('@/lib/pocketbaseClient');
  let proposta;
  try {
    proposta = await pb.collection('propostas').getOne(propostaId, { $autoCancel: false });
  } catch (e) {
    throw new Error(`Não foi possível carregar a proposta ${propostaId} para compor o documento: ${e?.message || e}`);
  }
  return prepararComposicaoDaProposta(proposta, modalidade);
}
