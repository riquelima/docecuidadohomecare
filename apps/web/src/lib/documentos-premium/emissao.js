/**
 * documentos-premium/emissao.js — SDP-PO-014.
 *
 * EMISSÃO PERSISTIDA do documento premium. Substitui a camada de
 * APRESENTAÇÃO e preserva integralmente o contrato de persistência,
 * versionamento, auditoria, evento de domínio e telemetria já aprovado —
 * exatamente a divisão que o comando do PO estabelece (§1: reconstruir o
 * documental, preservar a lógica de negócio).
 *
 * O que é REAPROVEITADO, não reescrito:
 *   · `documentos_gerados`     — mesma collection, mesmo shape, mesmos campos
 *   · Documento Lógico          — `criarDocumentoLogico` / `apontarVersaoAtual`
 *                                 / `localizarUltimaVersaoGerada` (a correção
 *                                 do índice único `(documento_logico_id,
 *                                 versao)` continua valendo, não é recriada)
 *   · `doc_historico`           — mesma entrada de histórico
 *   · evento de domínio         — `documentoGerado` no mesmo barramento
 *   · telemetria                — `document_generated`, um por documento criado
 *
 * C26 (PD-03): a linha "gate operacional — `podeGerarDocumento` (OSE)
 * inalterado" saiu desta lista. O gate foi removido do produto inteiro, aqui
 * e no pipeline SDP — ver `conferirGateOperacional` logo abaixo.
 *
 * O que MUDA: `conteudo_gerado` passa a ser o HTML premium paginado, e
 * `dados_snapshot` passa a guardar o VIEW-MODEL canônico em vez do contexto
 * mapeado mais a árvore. Essa troca é o que torna a reexportação fiel: o
 * snapshot é a entrada exata dos quatro renderizadores, então reexportar não
 * é "tentar reconstruir" — é rodar o mesmo pipeline com a mesma entrada.
 *
 * `render_engine: 'premium'` na telemetria e `motor: 'documentos-premium'`
 * no snapshot são deliberados: tornam possível provar, por consulta, que
 * nenhum documento novo saiu pelo pipeline legado.
 */
import pb from '@/lib/pocketbaseClient';
import { eventBus, documentoGerado } from '@/lib/domainEvents';
import { criarDocumentoLogico, apontarVersaoAtual, localizarUltimaVersaoGerada } from '@/lib/documentoLogicoWritePath.js';
import { logTelemetryEvent } from '@/services/telemetryService.js';
// C26 (PD-03): o import de `podeGerarDocumento` saiu junto com o gate.
import { construirDocumentoPremium, documentoEmBrancoPremium, previewPremium, versoesDoPipeline } from './index.js';
import { MODALIDADE, NOME_TEMPLATE } from './blocos.js';

/** Hash não-criptográfico (djb2) — mesmo algoritmo do pipeline anterior. */
function hashConteudo(str) {
  let hash = 5381;
  const s = str || '';
  for (let i = 0; i < s.length; i += 1) {
    hash = ((hash << 5) + hash) + s.charCodeAt(i);
    hash = hash | 0;
  }
  return (hash >>> 0).toString(16);
}

// [REMOVIDO — CICLO 26, decisão de produto PD-03] `conferirGateOperacional`.
//
// Lia o paciente e chamava `operationalStateEngine.podeGerarDocumento`, que
// decidia por `pacientes.estado_operacional` — campo congelado como legado no
// C23/C25, vazio em todo paciente e portanto sempre resolvido como 'ativo'
// pelo fallback BR-049. O gate permitia sempre: barreira desligada com
// aparência de barreira ligada.
//
// Nada entra no lugar. PD-03 proíbe explicitamente reapontar o gate para
// `pacientes.status`, o que criaria uma regra nova (bloquear documento de
// paciente com alta/óbito) herdada por acidente do catálogo `estados_paciente`.
// As barreiras reais da emissão premium continuam: proposta/contexto
// obrigatórios, marca documental e — a única que um cliente não contorna — as
// API rules de `documentos_gerados`/`doc_historico` no servidor.
//
// Nota medida no C26: aqui o gate já era código morto por um segundo motivo,
// independente do campo congelado. `conferirGateOperacional` saía em
// `if (!pacienteId) return`, e NENHUM dos três chamadores de
// `emitirDocumentoPremium` passa `pacienteId` (PropostaViewModal,
// GerarDocumentoWizard e o handler de proposta do workflowExecutor — todos
// enviam `propostaId`). O gate nunca executou uma linha sequer neste pipeline.

/**
 * Gera e PERSISTE o documento premium.
 *
 * @param {object} params
 * @param {string} [params.propostaId]
 * @param {object} [params.proposta]
 * @param {string} [params.modalidade]
 * @param {boolean} [params.emBranco]
 * @param {string} [params.titulo]
 * @param {string} [params.motivo]
 * @param {string} [params.pacienteId]
 * @param {string} [params.contratoId]
 * @param {string} [params.leadId]
 * @param {object} [params.opcoesRenderizacaoTeste]  SDP-PO-014A §7 — SOMENTE
 *   para a suíte real de integração (`documentos-premium/__realintegration__/`),
 *   rodada em `vitest`/Node sem navegador. Repassado tal e qual a
 *   `previewPremium`/`renderizarPremiumHtml` (`{ permitirEstimativa: true }`,
 *   já usado por `render/__tests__/html.test.js` para testar o renderizador
 *   isolado — ver JSDoc de `renderizarPremiumHtml`). Nenhum chamador de
 *   produção (`PropostaViewModal.jsx`, Central de Documentos) passa este
 *   parâmetro — no navegador `document` sempre existe, e a medição
 *   permanece real (`medirUnidades`), nunca estimada. Omitido, o
 *   comportamento é idêntico ao de antes desta mudança.
 * @returns {Promise<object>} registro de `documentos_gerados` + `_premium` transiente
 */
export async function emitirDocumentoPremium(params = {}) {
  const modalidade = params.modalidade || MODALIDADE.COMPLETA;
  const emBranco = params.emBranco === true;

  const vm = emBranco
    ? await documentoEmBrancoPremium(modalidade)
    : await construirDocumentoPremium({
      propostaId: params.propostaId,
      proposta: params.proposta,
      modalidade,
    });

  // O conteúdo persistido é o Preview — o mesmo HTML que a impressão e o PDF
  // consomem, só com a moldura de tela. É o que faz a Central de Documentos
  // exibir exatamente o documento que será exportado.
  const { html, paginas, diagnostico } = await previewPremium(vm, params.opcoesRenderizacaoTeste || {});

  const agora = new Date();
  const dataGeracao = agora.toISOString();
  const hashDocumento = hashConteudo(html);
  const autor = pb.authStore.model?.name || pb.authStore.model?.email || pb.authStore.model?.id || 'desconhecido';
  const nomeTemplate = NOME_TEMPLATE[modalidade];
  const codigoTemplate = vm.template?.codigo;

  const tituloFinal = params.titulo?.trim()
    || (emBranco
      ? `${nomeTemplate} (em branco) — ${agora.toLocaleDateString('pt-BR')}`
      : `Proposta Comercial — ${vm.documento.numero || params.propostaId || agora.toLocaleDateString('pt-BR')}`);

  const snapshot = {
    _meta: {
      motor: 'documentos-premium',
      codigo_sdp: codigoTemplate,
      versao_template_sdp: vm.template?.versao ?? 1,
      proposta_id: params.propostaId || null,
      data_geracao: dataGeracao,
      hash_documento: hashDocumento,
      autor,
      modalidade,
      paginas,
      versoes: versoesDoPipeline(),
      diagnostico_paginacao: diagnostico,
      ...(emBranco ? { em_branco: true } : {}),
    },
    // O VIEW-MODEL INTEIRO. É a entrada canônica dos quatro renderizadores —
    // guardá-lo é o que torna a reexportação idêntica à emissão original,
    // inclusive se a proposta ou o branding mudarem depois.
    viewModel: vm,
  };

  const ultima = await localizarUltimaVersaoGerada({
    propostaId: params.propostaId || null,
    contratoId: params.contratoId || null,
    codigoSdp: codigoTemplate,
  });

  let documentoLogicoId;
  let novaVersao;
  if (ultima?.documento_logico_id) {
    documentoLogicoId = ultima.documento_logico_id;
    novaVersao = (ultima.versao || 1) + 1;
  } else {
    const logico = await criarDocumentoLogico(tituloFinal);
    documentoLogicoId = logico.id;
    novaVersao = 1;
  }

  const doc = await pb.collection('documentos_gerados').create({
    titulo: tituloFinal,
    conteudo_gerado: html,
    dados_snapshot: JSON.stringify(snapshot),
    status: 'gerado',
    paciente_id: params.pacienteId || null,
    profissional_id: null,
    contrato_id: params.contratoId || null,
    // PASTA DE DOCUMENTOS (24/08/2026, migration 213): coluna estrutural —
    // ver mesma nota em documentos-sdp/geracao-consumidor/index.js.
    proposta_id: params.propostaId || null,
    versao: novaVersao,
    documento_logico_id: documentoLogicoId,
    versao_template: vm.template?.versao ?? 1,
    data_versao_template: dataGeracao,
    template_nome_snapshot: nomeTemplate,
    template_content_snapshot: html,
    categoria_documento: 'proposta',
    codigo_template_sdp: codigoTemplate,
    gerado_por: autor || 'desconhecido',
  }, { $autoCancel: false });

  await apontarVersaoAtual(documentoLogicoId, doc.id);

  await pb.collection('doc_historico').create({
    documento_id: doc.id,
    acao: 'gerado',
    descricao: `Documento gerado a partir do modelo "${nomeTemplate}" por ${autor} `
      + `(${paginas} página(s), hash ${hashDocumento})${params.motivo ? ` — ${params.motivo}` : ''}`,
  }, { $autoCancel: false });

  eventBus.publish(documentoGerado({
    documentoId: doc.id,
    pacienteId: params.pacienteId || null,
    contratoId: params.contratoId || null,
    templateId: codigoTemplate,
    titulo: tituloFinal,
    versaoTemplate: vm.template?.versao ?? 1,
  }));

  logTelemetryEvent({
    eventName: 'document_generated',
    module: 'geracao_documento',
    categoria: 'proposta',
    origem: 'premium',
    entityType: 'documento_gerado',
    entityId: doc.id,
    actorId: pb.authStore.model?.id,
    payload: {
      categoria: 'proposta',
      origem: 'premium',
      codigo_template_sdp: codigoTemplate,
      versao_template: vm.template?.versao ?? 1,
      render_engine: 'premium',
      modalidade,
      paginas,
    },
  });

  // View-model transiente: as exportações imediatas (PDF/DOCX) desta emissão
  // reaproveitam o MESMO objeto, sem reconstruir — dois destinos da mesma
  // emissão jamais podem ver estados diferentes do domínio.
  return Object.assign({}, doc, { _premium: { viewModel: vm, html, paginas } });
}

/**
 * Reconstrói o view-model de um documento JÁ EMITIDO, a partir do snapshot.
 * É o caminho da reexportação pela Central de Documentos (§15).
 *
 * Não reconsulta o domínio. Um documento emitido é uma fotografia: reexportá-lo
 * precisa devolver aquela fotografia, não uma nova foto do estado de hoje.
 */
export function reconstruirViewModelDeDocumento(documento) {
  const bruto = documento?.dados_snapshot;
  if (!bruto) throw new Error('Documento sem snapshot — reexportação indisponível.');
  const snapshot = typeof bruto === 'string' ? JSON.parse(bruto) : bruto;

  if (snapshot?._meta?.motor !== 'documentos-premium' || !snapshot.viewModel) {
    const erro = new Error('Este documento foi emitido pelo pipeline legado, que foi desativado. '
      + 'Gere uma nova versão da proposta para obter o documento no layout premium — '
      + 'o documento histórico continua disponível para consulta.');
    erro.code = 'ERR_DOCUMENTO_LEGADO';
    throw erro;
  }
  return snapshot.viewModel;
}
