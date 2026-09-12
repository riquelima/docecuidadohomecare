/**
 * contratoDocumentoService.js — EPIC-CTR-001 (Sistema de Gestão Contratual), Bloco C.2
 *
 * Fachada do "documento vivo" do Contrato (`contratos_documento` +
 * `contratos_documento_versoes`).
 *
 * SDP CUTOVER FINAL (2026-07-22) — MATERIALIZAÇÃO MIGRADA para a SDP.
 * Investigação registrada em
 * docs/document-platform/adrs/ADR-020-documento-vivo-excecao-arquitetural.md
 * antes desta mudança:
 * o Documento Vivo é um EDITOR de rascunho legítimo (versionamento em
 * `contratos_documento_versoes`, checklist/revisão, Workflow Jurídico de 8
 * estados — tudo isso é uma exceção arquitetural real, permanece intacto e
 * nunca vira um `documentos_gerados`/Documento Lógico da SDP). A
 * dependência do `DocumentEngine` (removida nesta migração) era só de
 * RENDERIZAÇÃO — `buildContexto()`/`render()`/`_aplicarLayout()` — e foi
 * trocada pelos equivalentes render-only da SDP (`montarContextoDocumental`
 * + mapper + `SDP.generate`/`SDP.preview`, o mesmo padrão do preview do
 * `GerarContratoModal.jsx`). A collection `contratos_documento` tinha uma
 * trava estrutural além do código — `template_id` nasceu como relation
 * OBRIGATÓRIA só para a collection legada `templates` (migration 099); a
 * migration 152 tornou esse campo opcional e adicionou `sdp_template_id`,
 * relation REAL para `sdp_templates` (a mesma collection que já é a fonte
 * de verdade do Template Registry para todo o resto da SDP — Opção A,
 * preferida sobre um código solto em texto: nenhum mecanismo de identidade
 * paralelo). `templates` deixa de ser a origem da verdade para qualquer
 * documento vivo criado a partir desta versão; documentos anteriores mantêm
 * `template_id` intacto, nunca migrados retroativamente.
 */
import pb from '@/lib/pocketbaseClient';
import { listaLimitada, primeiro } from '@/lib/pbClient';
import { criarRegistryPersistente } from '@/lib/documentos-sdp/registry-persistencia/index.js';
import { SDP } from '@/lib/sdp';
import { montarContextoDocumental } from '@/lib/documentos-sdp/context-builder/index.js';
import { resolverMarcaOrganizacao } from '@/lib/documentos-sdp/marca-organizacao/index.js';
import { logTelemetryEvent } from './telemetryService.js';

const COL = 'contratos_documento';
const COL_VERSOES = 'contratos_documento_versoes';

/**
 * Hash simples (djb2) do conteúdo final — só para DETECÇÃO DE DRIFT (nunca
 * segurança): permite confirmar depois se o HTML materializado corresponde
 * à versão do template SDP registrada no manifesto, sem comparar strings
 * inteiras. Cópia local do mesmo algoritmo usado em `lib/documentEngine`
 * (zero dependência nova) — o motor legado está sendo eliminado, então essa
 * pequena função utilitária vem para cá em vez de continuar importada dele.
 */
function hashConteudo(str) {
  let hash = 5381;
  const s = str || '';
  for (let i = 0; i < s.length; i++) {
    hash = ((hash << 5) + hash) + s.charCodeAt(i); // djb2: hash*33 + c
    hash = hash | 0;
  }
  return (hash >>> 0).toString(16);
}

/** Busca o documento vivo de um Contrato (ou null, se ainda não foi gerado). */
export async function buscarPorContrato(contratoId) {
  return primeiro(COL, { filter: `contrato_id = "${contratoId}"`, $autoCancel: false });
}

/** Busca por ID. */
export async function buscarPorId(id) {
  return pb.collection(COL).getOne(id, { $autoCancel: false });
}

/**
 * Gera o documento vivo inicial de um Contrato — Nível 3 da arquitetura:
 * escolhe o Modelo Jurídico (SDP Registry), resolve os placeholders, aplica
 * a marca/Theme oficial e materializa uma cópia independente (Versão 1).
 *
 * SDP CUTOVER FINAL (2026-07-22) — sem DocumentEngine, sem collection
 * `templates`: o Registry da SDP é a ÚNICA origem de Modelo Jurídico para
 * documentos vivos criados a partir de agora (ver cabeçalho do arquivo).
 *
 * Validação de duplicidade acontece aqui (mensagem amigável) e de novo no
 * índice único do banco (`idx_ctrdoc_contrato_unico`, migration 099) — defesa
 * em profundidade preservada.
 *
 * @param {Object} params
 * @param {string}   params.codigoSdp — código do template no Registry da SDP
 * @param {Function} params.mapper    — mapper de contexto do template selecionado
 * @param {string}   params.contratoId
 * @param {string}  [params.pacienteId]
 * @param {string}  [params.leadId]
 * @param {string}  [params.propostaId]
 * @param {Object|Function} [params.extras] — extras exigidos pelo mapper (objeto ou função de contextoRaw)
 * @param {string}  [params.motivo]
 * @param {string}  [params.operadorId]
 */
export async function gerarInicial({ codigoSdp, mapper, contratoId, pacienteId, leadId, propostaId, extras, motivo, operadorId }) {
  if (!codigoSdp) throw new Error('codigoSdp é obrigatório para materializar o Contrato.');
  if (!mapper) throw new Error('mapper é obrigatório para materializar o Contrato.');
  if (!contratoId) throw new Error('contratoId é obrigatório para materializar o Contrato.');

  const existente = await buscarPorContrato(contratoId);
  if (existente) {
    throw new Error('Este Contrato já possui um documento vivo — abra a edição em vez de gerar novamente.');
  }

  // 1. Registry SDP — hidrata e resolve o template pelo código publicado.
  const registry = criarRegistryPersistente({ pb });
  await registry.hidratar();
  // Fase 6 (Hardening) — mesma correcao de geracao-consumidor/index.js:
  // lookup por codigo agora exige estado==='publicado' (o comentario logo
  // acima ja dizia "resolve o template pelo codigo publicado").
  const templateRegistry = registry.listar({}).find((t) => t.codigo === codigoSdp && t.estado === 'publicado');
  if (!templateRegistry) {
    // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: mensagem alcança o usuário
    // final via `toast.error(e.message)` (`ContratoViewModal.jsx:198`) —
    // "Template SDP"/"Registry" trocados por "Modelo Jurídico"/"catálogo de
    // modelos" (mesmo vocabulário já usado no resto da tela de Contrato).
    // Nenhuma mudança de comportamento/condição de erro, só o texto.
    throw new Error(`Modelo Jurídico "${codigoSdp}" não encontrado ou não publicado no catálogo de modelos.`);
  }

  // 1.1. O `id` do Registry em memória é um identificador LÓGICO — não a
  // linha real da collection `sdp_templates` (o wiring de persistência,
  // `registry-persistencia/index.js`, guarda esse mapeamento só
  // internamente, sem expô-lo). Para a relation real exigida pela migration
  // 152 (Opção A — nunca um código solto em texto), resolve a linha oficial
  // direto pela mesma chave estável (`codigo`) já usada em todo o resto do
  // sistema — não é um mecanismo de identidade paralelo, é a MESMA chave.
  // ONDA 2 (2026-08-25): requestKey:null, não $autoCancel:false —
  // getFirstListItem pré-define seu próprio requestKey no SDK do PocketBase,
  // tornando $autoCancel:false inoperante nesse método (ver causa raiz
  // completa em escalasService.js e docs/hardening/pocketbase/).
  const linhaSdpTemplate = await pb.collection('sdp_templates').getFirstListItem(
    `codigo = "${codigoSdp}"`, { requestKey: null }
  );

  // 2. Contexto oficial — MESMO Context Builder de qualquer outro consumidor
  // da SDP (nunca uma segunda implementação); Paciente pode estar ausente
  // (Rascunho ainda sem Ativação) — o Context Builder já pula o namespace
  // graciosamente.
  const contextoRaw = await montarContextoDocumental(pb, { pacienteId, contratoId, leadId, propostaId });
  const extrasResolvidos = typeof extras === 'function' ? extras(contextoRaw) : (extras || {});
  const contextoMapeado = mapper(contextoRaw, extrasResolvidos);

  // 3. Renderiza — mesma fachada pública da SDP usada em qualquer
  // preview/geração (SDP.generate/SDP.preview), render-only, sem persistir
  // em `documentos_gerados` (o Documento Vivo tem sua própria persistência).
  const marca = await resolverMarcaOrganizacao();
  const gerado = SDP.generate(templateRegistry.id, contextoMapeado, { registry, marca });
  const { html: conteudoFinal } = SDP.preview(gerado.arvore, { marca, destino: 'html' });

  const agora = new Date().toISOString();
  const autor = operadorId || pb.authStore.model?.name || pb.authStore.model?.email || pb.authStore.model?.id || 'desconhecido';

  // Manifesto do Documento — mesma forma amigável já exibida pela aba
  // "Manifesto" do Editor Contratual (ContratoDocumentoEditorModal.jsx),
  // só trocando a origem do template (SDP em vez de `templates`/legado).
  const manifesto = {
    template: {
      codigo: templateRegistry.codigo,
      nome: templateRegistry.nome,
      categoria: templateRegistry.categoria || null,
      versao: templateRegistry.versaoAtual || 1,
      hash: hashConteudo(conteudoFinal),
    },
    // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: `layout_nome`/`motivo` são
    // exibidos ao usuário via `CampoInfo` em `ContratoDocumentoEditorModal.jsx`
    // — "SDP"/"Master Layout"/"via SDP" removidos do texto visível; nenhuma
    // chave estruturada do manifesto mudou de nome.
    theme: {
      layout_nome: 'Layout Institucional Padrão',
      atualizado_em: agora,
    },
    documento: {
      versao: 1,
      gerado_em: agora,
      motivo: motivo || 'Materialização inicial do documento vivo do Contrato',
    },
    workflow: {
      workflow_id: null,
      origem_execucao: 'manual',
    },
    usuario: {
      executado_por: autor,
    },
    placeholders_resolvidos: contextoMapeado,
  };

  // 4. Persistir a cópia independente — SEM `template_id` (opcional desde a
  // migration 152, preservado só para documentos vivos pré-existentes); a
  // origem do Modelo Jurídico passa a ser `sdp_template_id`, relation real
  // para `sdp_templates` (nunca um código solto em texto).
  const contratoDocumento = await pb.collection(COL).create({
    contrato_id: contratoId,
    sdp_template_id: linhaSdpTemplate.id,
    categoria_modelo: templateRegistry.categoria || null,
    subcategoria_modelo: null,
    tags_modelo: [],
    conteudo_html: conteudoFinal,
    versao_atual: 1,
    clausulas_ids: [],
    status: 'rascunho',
    manifesto_documento: manifesto,
    workflow_id: null,
    origem_execucao: 'manual',
    executado_por: autor,
    executado_em: agora,
  }, { $autoCancel: false });

  // 5. Versão 1 — representa exatamente o documento recém-materializado
  // (mesmo padrão do Bloco C.2, `salvarNovaVersao` abaixo).
  await pb.collection(COL_VERSOES).create({
    contrato_documento_id: contratoDocumento.id,
    versao: 1,
    conteudo_html: conteudoFinal,
    resumo_alteracao: 'Documento gerado automaticamente a partir do Modelo Jurídico (SDP)',
    clausulas_ids: [],
    autor,
    workflow_id: null,
    origem_execucao: 'manual',
    executado_por: autor,
    executado_em: agora,
  }, { $autoCancel: false });

  // 6. Telemetria de uso (EPIC-ARCH-002 / EPIC-021 Fase 0, Etapa 2.1) —
  // fire-and-forget, nunca pode afetar o resultado da materialização (por
  // isso sem `await`). `gerarInicial` só chega até aqui uma única vez por
  // Contrato — a própria função bloqueia uma segunda chamada logo no
  // início (`existente` acima) e o índice único `idx_ctrdoc_contrato_unico`
  // (migration 099) garante isso também no banco — logo, no máximo um
  // evento `document_generated` por Contrato para este caminho. Edições
  // subsequentes (`salvarNovaVersao`) são versionamento do MESMO Documento
  // Vivo, não uma nova geração — não instrumentadas (fora do escopo da
  // Etapa 2.1). `origem` é sempre "sdp" — este módulo não tem caminho
  // legado (ver cabeçalho do arquivo).
  logTelemetryEvent({
    eventName:  'document_generated',
    module:     'geracao_documento',
    categoria:  templateRegistry.categoria,
    origem:     'sdp',
    entityType: 'documento_vivo',
    entityId:   contratoDocumento.id,
    actorId:    operadorId || pb.authStore.model?.id,
    payload: {
      categoria: templateRegistry.categoria,
      origem: 'sdp',
      codigo_template_sdp: codigoSdp,
      versao_template: templateRegistry.versaoAtual || 1,
      render_engine: 'sdp',
    },
  });

  return contratoDocumento;
}

/** Lista as versões de um documento vivo, mais recente primeiro. */
export async function buscarVersoes(contratoDocumentoId) {
  return listaLimitada(COL_VERSOES, 200, {
    filter: `contrato_documento_id = "${contratoDocumentoId}"`,
    sort: '-versao',
    $autoCancel: false,
  });
}

/** Busca uma versão específica (para revisar ou, futuramente, comparar). */
export async function buscarVersao(contratoDocumentoId, versao) {
  return primeiro(COL_VERSOES, {
    filter: `contrato_documento_id = "${contratoDocumentoId}" && versao = ${Number(versao)}`,
    $autoCancel: false,
  });
}

/**
 * Salva uma edição do Editor Contratual (Bloco D) como nova versão — nunca
 * sobrescreve a versão anterior. Bloqueado se o documento já estiver
 * congelado (pós-"Enviar para Assinatura"): a partir daí, só Aditivo.
 *
 * `resumoAlteracao` é obrigatório (defesa em profundidade — o Editor já
 * exige na UI, mas o Service nunca confia só na tela).
 *
 * Também evolui `manifesto_documento` a cada versão (pedido do usuário,
 * Bloco D): versão/data/usuário do documento sempre atualizados — sem
 * sobrescrever o que já existia no manifesto (template/theme originais).
 */
export async function salvarNovaVersao(contratoDocumentoId, { conteudoHtml, clausulasIds, resumoAlteracao, operadorId }) {
  const atual = await buscarPorId(contratoDocumentoId);
  if (atual.status === 'congelado') {
    throw new Error('Documento congelado — não é possível editar. Use um Aditivo Contratual.');
  }
  if (!resumoAlteracao || !resumoAlteracao.trim()) {
    throw new Error('Informe um resumo da alteração antes de salvar (ex.: "Alterado valor", "Cláusula removida").');
  }

  const proximaVersao = (atual.versao_atual || 1) + 1;
  const agora = new Date().toISOString();

  await pb.collection(COL_VERSOES).create({
    contrato_documento_id: contratoDocumentoId,
    versao: proximaVersao,
    conteudo_html: conteudoHtml,
    resumo_alteracao: resumoAlteracao.trim(),
    clausulas_ids: clausulasIds || atual.clausulas_ids || [],
    autor: operadorId,
    workflow_id: null,
    origem_execucao: 'manual',
    executado_por: operadorId,
    executado_em: agora,
  }, { $autoCancel: false });

  const manifestoAnterior = atual.manifesto_documento || {};
  const manifestoAtualizado = {
    ...manifestoAnterior,
    documento: {
      ...(manifestoAnterior.documento || {}),
      versao: proximaVersao,
      atualizado_em: agora,
      ultimo_resumo: resumoAlteracao.trim(),
    },
    usuario: {
      ...(manifestoAnterior.usuario || {}),
      executado_por: operadorId,
    },
    workflow: {
      ...(manifestoAnterior.workflow || {}),
      origem_execucao: 'manual',
    },
  };

  return pb.collection(COL).update(contratoDocumentoId, {
    conteudo_html: conteudoHtml,
    versao_atual: proximaVersao,
    clausulas_ids: clausulasIds || atual.clausulas_ids || [],
    manifesto_documento: manifestoAtualizado,
    executado_por: operadorId,
    executado_em: agora,
  }, { $autoCancel: false });
}

/**
 * Restaura uma versão anterior — NUNCA sobrescreve o histórico. Cria uma
 * nova versão cujo conteúdo é uma cópia da versão-alvo (ex.: hoje é Versão
 * 4, restaurar a Versão 2 cria a Versão 5 "Restaurada versão 2"). Toda a
 * auditoria (1 a 4) permanece intacta.
 */
export async function restaurarVersao(contratoDocumentoId, versaoAlvo, operadorId) {
  const versao = await buscarVersao(contratoDocumentoId, versaoAlvo);
  if (!versao) {
    throw new Error(`Versão ${versaoAlvo} não encontrada.`);
  }
  return salvarNovaVersao(contratoDocumentoId, {
    conteudoHtml: versao.conteudo_html,
    clausulasIds: versao.clausulas_ids,
    resumoAlteracao: `Restaurada versão ${versaoAlvo}`,
    operadorId,
  });
}

/**
 * Congela o documento vivo — chamado quando o Contrato vai para "Enviado
 * para Assinatura". A partir daqui, `salvarNovaVersao` bloqueia edição;
 * qualquer mudança futura precisa de Aditivo Contratual (Bloco E).
 */
export async function congelar(contratoDocumentoId, operadorId) {
  return pb.collection(COL).update(contratoDocumentoId, {
    status: 'congelado',
    data_congelamento: new Date().toISOString(),
    congelado_por: operadorId,
  }, { $autoCancel: false });
}

// ── Revisão e Colaboração (Bloco D.6) ─────────────────────────────────────────
// DECISÃO DE ARQUITETURA (2026-07-12): comentários/sugestões/marcadores e o
// checklist de revisão são METADADOS DE REVISÃO, não conteúdo do contrato —
// nunca criam uma nova versão em `contratos_documento_versoes` (mesmo
// espírito de um comentário no Google Docs: não é uma "edição" do texto).
// O usuário pediu explicitamente "nenhuma migration" para este bloco; como
// `manifesto_documento` já é um campo JSON livre (Bloco C.2, "estruturar
// para crescimento futuro"), a revisão vive em `manifesto_documento.revisao`
// em vez de uma collection nova. Se este uso crescer (ex.: comentários com
// replies, menções), migrar para uma collection própria é o próximo passo
// natural — registrado, não necessário agora.

export const CHECKLIST_REVISAO_PADRAO = {
  dados_cliente: 'Dados do cliente conferidos',
  valores: 'Valores conferidos',
  datas: 'Datas conferidas',
  clausulas: 'Cláusulas revisadas',
  responsavel_financeiro: 'Responsável financeiro validado',
  documentacao: 'Documentação conferida',
};

export const MARCADORES_PADRAO = ['Revisar Jurídico', 'Confirmar Cliente', 'Conferir Valor', 'Conferir Datas'];

/** Estado de revisão de um documento vivo (nunca `null` — sempre com defaults). */
export function obterRevisao(documento) {
  const r = documento?.manifesto_documento?.revisao || {};
  return {
    comentarios: Array.isArray(r.comentarios) ? r.comentarios : [],
    checklist: { ...Object.fromEntries(Object.keys(CHECKLIST_REVISAO_PADRAO).map((k) => [k, false])), ...(r.checklist || {}) },
  };
}

/** `true` quando os 6 itens do checklist de revisão estão marcados. */
export function checklistCompleto(documento) {
  const { checklist } = obterRevisao(documento);
  return Object.keys(CHECKLIST_REVISAO_PADRAO).every((k) => checklist[k] === true);
}

/**
 * Faz merge parcial em `manifesto_documento.revisao` — usado tanto para
 * adicionar/atualizar/remover uma anotação (comentário/sugestão/marcador)
 * quanto para marcar um item do checklist. NUNCA cria versão nova.
 */
export async function atualizarRevisao(contratoDocumentoId, revisaoParcial) {
  const atual = await buscarPorId(contratoDocumentoId);
  const revisaoAtual = obterRevisao(atual);
  const manifestoAtualizado = {
    ...(atual.manifesto_documento || {}),
    revisao: { ...revisaoAtual, ...revisaoParcial },
  };
  return pb.collection(COL).update(contratoDocumentoId, {
    manifesto_documento: manifestoAtualizado,
  }, { $autoCancel: false });
}

// ── Workflow Jurídico (Bloco D.7) ─────────────────────────────────────────────
// Ciclo de PREPARAÇÃO do Documento Vivo antes de ir para assinatura — vive
// inteiramente aqui em `contratos_documento` (campos de 1ª classe, migration
// 102), nunca em `contratos.status` (nível de negócio do Contrato, migration
// 056, inalterado). `historico_transicoes` é append-only (nunca sobrescreve,
// mesmo espírito de `contratos_documento_versoes`); `aprovacoes_internas`
// segue o mesmo padrão de "defaults calculados em runtime" já usado em
// `obterRevisao` (D.6) — o schema é json livre, a forma é responsabilidade
// de quem lê/escreve aqui.

export const ESTADOS_WORKFLOW = [
  'rascunho',
  'em_revisao_comercial',
  'em_revisao_juridica',
  'aprovado',
  'pronto_para_envio',
  'enviado',
  'assinado',
  'congelado',
];

export const ESTADOS_WORKFLOW_LABEL = {
  rascunho: 'Rascunho',
  em_revisao_comercial: 'Em Revisão Comercial',
  em_revisao_juridica: 'Em Revisão Jurídica',
  aprovado: 'Aprovado',
  pronto_para_envio: 'Pronto para Envio',
  enviado: 'Enviado',
  assinado: 'Assinado',
  congelado: 'Congelado',
};

export const AREAS_APROVACAO = ['comercial', 'juridico', 'financeiro', 'coordenacao'];

export const AREAS_APROVACAO_LABEL = {
  comercial: 'Comercial',
  juridico: 'Jurídico',
  financeiro: 'Financeiro',
  coordenacao: 'Coordenação',
};

/** Estado das aprovações internas — nunca `null`, sempre com as 4 áreas (defaults `pendente`). */
export function obterAprovacoes(documento) {
  const salvas = Array.isArray(documento?.aprovacoes_internas) ? documento.aprovacoes_internas : [];
  return AREAS_APROVACAO.map((area) => {
    const existente = salvas.find((a) => a.area === area);
    return existente || { area, status: 'pendente', responsavel: null, data: null, observacao: '' };
  });
}

/** `true` quando as 4 áreas estão com status `concluido`. */
export function aprovacoesCompletas(documento) {
  return obterAprovacoes(documento).every((a) => a.status === 'concluido');
}

/** Histórico de transições de status — sempre um array (nunca `null`). */
export function obterHistoricoTransicoes(documento) {
  return Array.isArray(documento?.historico_transicoes) ? documento.historico_transicoes : [];
}

/**
 * Registra a aprovação/rejeição de uma área — merge simples (não cria versão
 * nova, não é conteúdo do contrato, é metadado do fluxo de revisão).
 */
export async function atualizarAprovacao(contratoDocumentoId, area, { status, responsavel, observacao } = {}) {
  if (!AREAS_APROVACAO.includes(area)) {
    throw new Error(`Área de aprovação inválida: ${area}`);
  }
  const atual = await buscarPorId(contratoDocumentoId);
  const aprovacoesAtuais = obterAprovacoes(atual);
  const aprovacoesAtualizadas = aprovacoesAtuais.map((a) => a.area === area
    ? { area, status: status || a.status, responsavel: responsavel ?? a.responsavel, data: new Date().toISOString(), observacao: observacao ?? a.observacao }
    : a);
  return pb.collection(COL).update(contratoDocumentoId, {
    aprovacoes_internas: aprovacoesAtualizadas,
  }, { $autoCancel: false });
}

/**
 * Transiciona o estado do Workflow Jurídico — sempre grava no histórico
 * (append-only), nunca sobrescreve entradas anteriores. Bloqueia transição
 * a partir de um documento já `congelado` (a partir daí só Aditivo, mesma
 * regra de `salvarNovaVersao`).
 */
export async function transicionarStatus(contratoDocumentoId, novoStatus, { usuario, origem = 'manual', observacoes = '' } = {}) {
  if (!ESTADOS_WORKFLOW.includes(novoStatus)) {
    throw new Error(`Estado de workflow inválido: ${novoStatus}`);
  }
  const atual = await buscarPorId(contratoDocumentoId);
  if (atual.status === 'congelado') {
    throw new Error('Documento congelado — o fluxo de revisão já foi concluído. Use um Aditivo Contratual para mudanças.');
  }
  const agora = new Date().toISOString();
  const historicoAtualizado = [
    ...obterHistoricoTransicoes(atual),
    { de: atual.status, para: novoStatus, usuario: usuario || 'Sistema', data_hora: agora, origem, observacoes },
  ];
  return pb.collection(COL).update(contratoDocumentoId, {
    status: novoStatus,
    historico_transicoes: historicoAtualizado,
  }, { $autoCancel: false });
}

/**
 * Gate final do botão "Enviar para Assinatura": checklist completo +
 * nenhuma pendência técnica + as 4 aprovações concluídas + status já em
 * `pronto_para_envio`.
 */
export function prontoParaEnvio(documento, pendenciasTecnicas) {
  const semPendenciasTecnicas = !pendenciasTecnicas
    || (pendenciasTecnicas.placeholders?.length === 0 && pendenciasTecnicas.links === 0 && pendenciasTecnicas.imagens === 0);
  return checklistCompleto(documento)
    && semPendenciasTecnicas
    && aprovacoesCompletas(documento)
    && documento?.status === 'pronto_para_envio';
}
