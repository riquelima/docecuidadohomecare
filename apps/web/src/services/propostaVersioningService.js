/**
 * propostaVersioningService.js — TASK-HML-007 (Homologação Definitiva do
 * Versionamento de Propostas). Implementação de referência do padrão oficial
 * "Workflow por Estados + Operações Idempotentes" (DEC-005 / ADR-D033),
 * substituindo definitivamente o "rollback best effort" usado antes.
 *
 * ÚNICO lugar do sistema que executa versionamento de Propostas. Nenhuma
 * tela (`PropostasPage`, `PropostaFormModal`) decide isso; todas chamam
 * `usePropostas.salvarProposta()`, que delega inteiramente para
 * `processarEdicaoProposta()` abaixo.
 *
 * Autoridade: status persistido, lido por consulta fresca
 * (`propostas.buscarPorId`) NO MOMENTO do Save — nunca `initialData.status`.
 *
 * MODELO DE FALHA (DEC-005): nenhuma etapa tenta desfazer a anterior.
 *   - Falha ANTES do flip de status (copiando snapshot/pricing/itens): a V2
 *     fica em `processando_versionamento` com `workflow_erro`/`workflow_etapa`
 *     preenchidos; V1 NUNCA é tocada — é seguro continuar ou cancelar depois.
 *   - Falha DEPOIS do flip (Timeline/Atividade/validação final): V1 e V2 já
 *     estão no estado correto (historica/rascunho) — a proposta já é
 *     utilizável; a falha fica registrada em `workflow_erro` da V2 como
 *     pendência de auditoria, não bloqueia o uso comercial do registro.
 *
 * IDEMPOTÊNCIA: reexecutar `processarEdicaoProposta` sobre a MESMA V1 sem
 * alteração comercial nova nunca cria uma segunda versão (ver
 * `exigeNovaVersao` no engine). Um lock leve (`workflow_travado_em` na V1)
 * reduz a janela de "duplo clique cria V2 e V3" — não é uma trava atômica
 * (o PocketBase não oferece compare-and-swap), é mitigação, não garantia.
 */

import { propostas as propSvc, propostaItens as itensSvc } from '@/services/proposalsService';
import { criarAtividade, listarPorEntidade as listarAtividadesPorEntidade } from '@/services/atividadeService';
import { listarPorEntidade as listarTimelinePorEntidade } from '@/services/timelineService';
import { subtotalItem, totalProposta, montarAuditoriaTransicaoProposta } from '@/lib/propostasShared';
import {
  DECISAO_EDICAO, decidirAcao, exigeNovaVersao, ehAceiteComVencedor,
  validarCopiaAntesDoFlip, validarConsistenciaFinal,
} from '@/lib/propostaVersioningEngine';
// E2.1 — espelhamento definitivo do vencedor no aceite: a projeção oficial
// (fonte única, E0) aplicada AQUI, o ponto único de escrita de Propostas.
// E2.3 — snapshot da negociação (`opcoes[]`): congelado no ENVIO e
// atualizado no ACEITE, sempre por este mesmo ponto único.
import { buildScenarioProjection, buildNegotiationSnapshot } from '@/lib/commercialProjectionEngine';
import { buscarPorId as buscarCenarioPorId, listarPorEstudo as listarCenariosDoEstudo } from '@/services/simulacaoService';
import { normalizarStatusCenario, STATUS_CENARIO } from '@/lib/simulacaoEngine';

const LOG = '[VERSIONAMENTO]'; // remover todos os logs deste prefixo após a homologação
const JANELA_LOCK_MS = 2 * 60 * 1000; // 2 min — janela de proteção do duplo-clique

export class PropostaBloqueadaError extends Error {
  constructor(status) {
    super(`Esta proposta não pode mais ser editada (status atual: "${status}").`);
    this.name = 'PropostaBloqueadaError';
    this.status = status;
  }
}

export class WorkflowIncompletoError extends Error {
  constructor(propostaId) {
    super('Existe um workflow de versionamento incompleto para esta proposta. Resolva-o (continuar ou cancelar) antes de editar.');
    this.name = 'WorkflowIncompletoError';
    this.propostaId = propostaId;
  }
}

function novoWorkflowId() {
  return `wf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// ─── Sincroniza os itens de uma proposta (apaga e recria — idempotente: ─────
// ─── executar 2x com os mesmos itens produz o mesmo resultado final) ───────
async function sincronizarItens(propostaId, itens) {
  const existentes = await itensSvc.listarPorProposta(propostaId);
  await Promise.all(existentes.map(e => itensSvc.deletar(e.id)));
  const criados = [];
  for (const it of (itens || [])) {
    criados.push(await itensSvc.criar({
      proposta_id: propostaId,
      tipo_item: it.tipo_item || '',
      descricao: it.descricao || '',
      quantidade: Number(it.quantidade) || 0,
      valor_unitario: Number(it.valor_unitario) || 0,
      valor_total: it.valor_total ?? subtotalItem(it),
      observacoes: it.observacoes || '',
    }));
  }
  return criados;
}

// ─── ATUALIZAR (status aberto, OU nada comercial mudou) ──────────────────────
async function atualizarDireto(propostaAtual, dadosEditados, itensEditados) {
  const payload = { ...dadosEditados, valor_total: totalProposta(itensEditados) };
  const atualizada = await propSvc.atualizar(propostaAtual.id, payload);
  await sincronizarItens(propostaAtual.id, itensEditados);
  return atualizada;
}

// ─── Registra Atividade Comercial (encadeia Timeline) e confirma via IO ─────
async function registrarAtividadeETimeline({ novaId, versaoAnterior, versaoNova, numeroProposta, operadorId }) {
  try {
    await criarAtividade({
      entity_type: 'proposta',
      entity_id: novaId,
      tipo: 'tarefa',
      descricao: `Proposta ${numeroProposta} V${versaoNova} criada. Origem: V${versaoAnterior}. Motivo: alteração comercial durante negociação. Responsável: ${operadorId}.`,
      status: 'concluido',
    }, operadorId);
  } catch (e) {
    console.warn(LOG, 'falha ao registrar Atividade Comercial/Timeline (não bloqueia — vira pendência de auditoria):', e?.message);
  }
  const [atividades, timeline] = await Promise.all([
    listarAtividadesPorEntidade('proposta', novaId),
    listarTimelinePorEntidade('proposta', novaId),
  ]);
  return {
    atividadeOk: Array.isArray(atividades) && atividades.length > 0,
    timelineOk: Array.isArray(timeline) && timeline.length > 0,
  };
}

/**
 * Workflow de criação de nova versão — Workflow por Estados (DEC-005).
 * Segue a ordem obrigatória: buscar → validar status → criar V2 (processando)
 * → copiar snapshot/pricing → copiar itens → validar cópia → V1→historica →
 * V2→rascunho → Timeline → Atividade → validação final → finalizar.
 */
async function executarWorkflowNovaVersao(propostaAtual, dadosEditados, itensEditados, operadorId) {
  console.log('[6] executarWorkflowNovaVersao (criarNovaVersao) entrou — V1 id:', propostaAtual.id, '| versao atual:', propostaAtual.versao);
  const workflowId = novoWorkflowId();
  const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const versaoAnterior = Number(propostaAtual.versao) || 1;
  const novaVersaoNum = versaoAnterior + 1;
  console.log(LOG, 'workflow_id:', workflowId, '| status_original:', propostaAtual.status, '| versao_original:', versaoAnterior);

  // Lock leve na V1 — mitiga duplo-clique/duplo-submit (não é atômico).
  await propSvc.atualizar(propostaAtual.id, { workflow_travado_em: new Date().toISOString() });

  // 3. Criar V2 em `processando_versionamento`, já com snapshot/pricing
  //    copiados (passos 4-5 do enunciado — são campos do mesmo payload, não
  //    exigem uma segunda escrita).
  const { id, created, updated, collectionId, collectionName, expand, workflow_travado_em, ...cloneBase } = propostaAtual;
  const payload = {
    ...cloneBase,
    ...dadosEditados,
    numero_proposta: propostaAtual.numero_proposta,
    versao: novaVersaoNum,
    status: 'processando_versionamento',
    data_emissao: new Date().toISOString().slice(0, 10),
    valor_total: totalProposta(itensEditados),
    workflow_etapa: 'v2_criada',
    workflow_erro: '',
    workflow_origem_id: propostaAtual.id,
    workflow_iniciado_em: new Date().toISOString(),
    workflow_travado_em: null,
    workflow_payload: { itensEditados },
  };
  console.log('[7] chamando propSvc.criar() para a V2 — payload.status:', payload.status, '| payload.versao:', payload.versao);
  const nova = await propSvc.criar(payload);
  console.log('[8] propSvc.criar() retornou id', nova.id, '| status gravado:', nova.status, '| versao gravada:', nova.versao);
  console.log(LOG, 'nova_versao:', nova.id, '| versao criada:', nova.versao);

  return continuarWorkflow(nova, propostaAtual, operadorId, workflowId, t0);
}

/**
 * Continua (ou conclui, se chamado sobre um workflow já pronto) um workflow
 * de versionamento a partir do estado atual da V2 — usado tanto pela criação
 * inicial quanto pela recuperação manual ("Continuar processamento").
 * Idempotente: reexecutar sobre uma V2 que já terminou (`status: rascunho`)
 * é um no-op seguro.
 */
async function continuarWorkflow(nova, propostaAtualOuNull, operadorId, workflowId = novoWorkflowId(), t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now())) {
  if (nova.status !== 'processando_versionamento') {
    console.log(LOG, 'workflow_id:', workflowId, '| nada a fazer — V2 já não está mais processando (status:', nova.status, ').');
    return { versionou: true, proposta: nova, workflowFinalizado: true };
  }

  const propostaAtual = propostaAtualOuNull || await propSvc.buscarPorId(nova.workflow_origem_id);
  const itensEditados = nova.workflow_payload?.itensEditados || [];

  try {
    // 6. Copiar itens (idempotente — apagar/recriar sempre converge ao mesmo resultado).
    console.log('[9] copiando itens — proposta_id:', nova.id, '| quantidade de itens a gravar:', (itensEditados || []).length);
    await propSvc.atualizar(nova.id, { workflow_etapa: 'copiando_itens' });
    const itensCriados = await sincronizarItens(nova.id, itensEditados);
    console.log(LOG, 'itens_ok:', itensCriados.length > 0);

    // 7. Validar (PRÉ-flip — se falhar aqui, V1 nunca é tocada).
    await propSvc.atualizar(nova.id, { workflow_etapa: 'validando_copia' });
    const validacaoCopia = validarCopiaAntesDoFlip({ original: propostaAtual, nova, itensNova: itensCriados });
    console.log(LOG, 'snapshot_ok:', !!nova.snapshot_comercial, '| pricing_ok:', nova.valor_mensal != null || nova.quantidade_plantoes != null);
    if (!validacaoCopia.ok) {
      const msg = `Falha na cópia (etapa "validando_copia"): ${validacaoCopia.falhas.join('; ')}`;
      await propSvc.atualizar(nova.id, { workflow_etapa: 'validando_copia', workflow_erro: msg });
      console.error(LOG, 'workflow_id:', workflowId, '|', msg, '| workflow_finalizado: false');
      console.log(LOG, 'tempo_execucao:', Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0), 'ms');
      return { versionou: false, proposta: nova, workflowFinalizado: false, erro: msg };
    }

    // 8. Atualizar V1 → Histórica (destrava o lock ao mesmo tempo).
    console.log('[10] atualizando V1 → historica — V1 id:', propostaAtual.id);
    await propSvc.atualizar(propostaAtual.id, { status: 'historica', workflow_travado_em: null });
    console.log(LOG, 'status_v1: historica');

    // 9. Atualizar V2 → Rascunho.
    const novaFinal = await propSvc.atualizar(nova.id, {
      status: 'rascunho', workflow_etapa: 'v1_v2_atualizadas', workflow_erro: '',
    });

    // 10-11. Timeline + Atividade Comercial.
    await propSvc.atualizar(nova.id, { workflow_etapa: 'registrando_atividade_timeline' });
    const { atividadeOk, timelineOk } = await registrarAtividadeETimeline({
      novaId: nova.id, versaoAnterior: propostaAtual.versao, versaoNova: nova.versao,
      numeroProposta: nova.numero_proposta, operadorId,
    });
    console.log(LOG, 'atividade_ok:', atividadeOk, '| timeline_ok:', timelineOk);

    // 12. Finalizar Workflow — validação final completa.
    const itensNovaCarregados = await itensSvc.listarPorProposta(nova.id);
    const propostaAtualPosUpdate = await propSvc.buscarPorId(propostaAtual.id);
    const validacaoFinal = validarConsistenciaFinal({
      original: propostaAtualPosUpdate, nova: novaFinal, itensNova: itensNovaCarregados, atividadeOk, timelineOk,
    });

    if (!validacaoFinal.ok) {
      // Falha PÓS-flip: V1/V2 já estão no estado correto e utilizável — não
      // revertemos (DEC-005). Registra a pendência para acompanhamento manual.
      const msg = `Validação final incompleta: ${validacaoFinal.falhas.join('; ')}`;
      await propSvc.atualizar(nova.id, { workflow_etapa: 'validacao_final_pendente', workflow_erro: msg });
      console.error(LOG, msg, '| workflow_finalizado: false (proposta já utilizável, pendência de auditoria)');
      console.log(LOG, 'tempo_execucao:', Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0), 'ms');
      return { versionou: true, proposta: novaFinal, workflowFinalizado: false, erro: msg };
    }

    await propSvc.atualizar(nova.id, { workflow_etapa: 'concluido', workflow_erro: '', workflow_payload: null });
    console.log(LOG, 'workflow_id:', workflowId, '| workflow_finalizado: true');
    console.log(LOG, 'tempo_execucao:', Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0), 'ms');
    return { versionou: true, proposta: { ...novaFinal, workflow_etapa: 'concluido' }, workflowFinalizado: true };
  } catch (e) {
    const msg = `Erro inesperado: ${e?.message || String(e)}`;
    console.error(LOG, 'workflow_id:', workflowId, '|', msg);
    try { await propSvc.atualizar(nova.id, { workflow_erro: msg }); } catch (_e) { /* melhor esforço */ }
    throw e;
  }
}

/**
 * Ponto de entrada ÚNICO da decisão de edição de uma proposta. Chamado
 * exclusivamente por `usePropostas.salvarProposta()`.
 *
 * @returns {Promise<{ proposta: object, versionou: boolean, workflowFinalizado?: boolean }>}
 */
export async function processarEdicaoProposta({ propostaId, dadosEditados, itensEditados, operadorId }) {
  console.log('[3] processarEdicaoProposta entrou — propostaId:', propostaId);
  const propostaAtual = await propSvc.buscarPorId(propostaId);
  console.log('[4] status do banco (fresco) =', propostaAtual.status, '| versao =', propostaAtual.versao, '| workflow_travado_em =', propostaAtual.workflow_travado_em || null);
  console.log(LOG, 'proposta_original:', propostaId, '| status_banco:', JSON.stringify(propostaAtual.status), '| versao_original:', propostaAtual.versao);

  if (propostaAtual.status === 'processando_versionamento') {
    console.log('[4b] status já é processando_versionamento — lançando WorkflowIncompletoError, NÃO vai para decidirAcao.');
    throw new WorkflowIncompletoError(propostaId);
  }

  // Consolidação Comercial (achado C3): carimbo de auditoria de envio/aceite
  // (migration 093) aplicado AQUI — o único ponto de escrita sancionado —
  // para cobrir todos os caminhos (formulário, Kanban seta/arrastar,
  // PropostaViewModal) sem lógica paralela. Regra pura em propostasShared;
  // idempotente (nunca sobrescreve rastro já gravado); nenhum campo do
  // carimbo participa de CAMPOS_COMERCIAIS, logo NÃO influencia a decisão
  // de versionamento abaixo.
  const carimboAuditoria = montarAuditoriaTransicaoProposta(propostaAtual, dadosEditados, operadorId);
  if (Object.keys(carimboAuditoria).length > 0) {
    Object.assign(dadosEditados, carimboAuditoria);
    console.log(LOG, 'auditoria de transição aplicada (C3):', Object.keys(carimboAuditoria).join(', '));
  }

  // ── E2.3 — SNAPSHOT DA NEGOCIAÇÃO NO ENVIO ─────────────────────────────────
  // Na PRIMEIRA transição para "enviada" (mesma guarda idempotente do
  // carimbo C3), congela em `snapshot_comercial.opcoes[]` a fotografia do
  // que está sendo comunicado ao cliente: cada cenário não-arquivado vira
  // uma opção `situacao: 'oferecida'` com sua projeção completa (contrato
  // ScenarioProjection — `buildNegotiationSnapshot`, pura). As demais chaves
  // do snapshot (cliente/paciente/endereço — mig 051) são preservadas.
  const ehPrimeiroEnvio = dadosEditados.status === 'enviada'
    && propostaAtual.status !== 'enviada' && !propostaAtual.data_envio;
  if (ehPrimeiroEnvio && propostaAtual.estudo_comercial_id) {
    try {
      const cenariosDaNegociacao = (await listarCenariosDoEstudo(propostaAtual.estudo_comercial_id) || [])
        .filter((c) => normalizarStatusCenario(c.status) !== STATUS_CENARIO.ARQUIVADO);
      if (cenariosDaNegociacao.length > 0) {
        dadosEditados.snapshot_comercial = {
          ...(propostaAtual.snapshot_comercial || {}),
          opcoes: buildNegotiationSnapshot(cenariosDaNegociacao, null),
        };
        console.log(LOG, `E2.3: ${cenariosDaNegociacao.length} opção(ões) congelada(s) no envio.`);
      }
    } catch (e) {
      // Não-fatal: o envio nunca é bloqueado por falha na fotografia; a
      // pendência fica logada e o aceite ainda materializa (fallback abaixo).
      console.warn(LOG, 'E2.3: falha ao congelar opções no envio (não-fatal):', e?.message);
    }
  }

  // ── E2.1 — ESPELHAMENTO DEFINITIVO DO VENCEDOR (aceite com cenário) ────────
  // Quando o aceite chega com o cenário escolhido (E1), a Proposta torna-se
  // a fonte de verdade do Comercial: campos flat e proposta_itens passam a
  // ser EXATAMENTE a projeção oficial do vencedor. Regra estrutural: o
  // aceite-com-vencedor NUNCA versiona (o cliente escolheu uma opção já
  // comunicada — R2.10; predicado puro `ehAceiteComVencedor`, com teste
  // permanente). Escopo E2.1: SÓ a Proposta — status dos cenários (E2.2),
  // snapshot.opcoes (E2.3) e downstream (E2.4) ficam nas próximas microfases.
  const aceiteComVencedor = ehAceiteComVencedor(propostaAtual, dadosEditados);
  if (aceiteComVencedor) {
    const vencedor = await buscarCenarioPorId(dadosEditados.simulacao_id);
    if (!vencedor?.id) {
      throw new Error('Aceite não aplicado: o cenário escolhido não foi encontrado — recarregue a proposta e tente novamente.');
    }
    if (propostaAtual.estudo_comercial_id && vencedor.estudo_comercial_id !== propostaAtual.estudo_comercial_id) {
      throw new Error('Aceite não aplicado: o cenário escolhido não pertence a esta negociação (Estudo Comercial divergente).');
    }
    const projecao = buildScenarioProjection(vencedor);
    if (!projecao.pricingAtivo) {
      throw new Error(`Aceite não aplicado: o cenário ${vencedor.codigo || ''} está sem precificação calculada — calcule o pricing antes de aprovar.`);
    }
    Object.assign(dadosEditados, projecao.campos);
    // proposta_itens = espelho puro do vencedor (pricing + complementares).
    itensEditados = projecao.itens.map((it) => ({ ...it, valor_total: subtotalItem(it) }));
    // E2.2 — DECISION_ID: identificador IMUTÁVEL da decisão comercial, em
    // CAMPO PRÓPRIO (mig 109 — ajuste da homologação: `workflow_id` segue
    // reservado para execuções de workflow; conceitos distintos nunca
    // compartilham campo). Contrato/faturamento/documento poderão
    // referenciá-lo. Nunca sobrescrito se já existir (imutável).
    dadosEditados.decision_id = propostaAtual.decision_id || `dec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    console.log(LOG, `E2.1: espelho do vencedor ${vencedor.codigo || vencedor.id} aplicado (${projecao.itens.length} item(ns)) | decision_id: ${dadosEditados.decision_id}`);

    // ── E2.3 — SNAPSHOT NO ACEITE: atualiza as situações das opções ─────────
    // Regra de fidelidade: se as opções JÁ foram congeladas no envio, o
    // CONJUNTO comunicado é preservado — só a `situacao` muda (escolhida/
    // arquivada); um vencedor criado APÓS o envio é anexado com a própria
    // projeção. Sem congelamento prévio (proposta legada/aceite direto),
    // materializa dos cenários atuais com o vencedor marcado.
    try {
      const opcoesEnviadas = (dadosEditados.snapshot_comercial || propostaAtual.snapshot_comercial || {}).opcoes;
      let opcoes;
      if (Array.isArray(opcoesEnviadas) && opcoesEnviadas.length > 0) {
        opcoes = opcoesEnviadas.map((o) => ({
          ...o,
          situacao: o.simulacao_id === vencedor.id ? 'escolhida' : 'arquivada',
        }));
        if (!opcoes.some((o) => o.simulacao_id === vencedor.id)) {
          opcoes.push(...buildNegotiationSnapshot([vencedor], vencedor.id));
        }
      } else {
        const irmaosAtuais = (await listarCenariosDoEstudo(vencedor.estudo_comercial_id) || [])
          .filter((c) => normalizarStatusCenario(c.status) !== STATUS_CENARIO.ARQUIVADO);
        opcoes = buildNegotiationSnapshot(irmaosAtuais, vencedor.id);
      }
      dadosEditados.snapshot_comercial = {
        ...(dadosEditados.snapshot_comercial || propostaAtual.snapshot_comercial || {}),
        opcoes,
        decision_id: dadosEditados.decision_id,
      };
      console.log(LOG, `E2.3: snapshot da decisão materializado (${opcoes.length} opção(ões), 1 escolhida).`);
    } catch (e) {
      console.warn(LOG, 'E2.3: falha ao materializar snapshot no aceite (não-fatal — aceite preservado):', e?.message);
    }
  }

  const itensAtuais = await itensSvc.listarPorProposta(propostaId);
  // E2.1: aceite-com-vencedor força o caminho ATUALIZAR (nunca versiona) —
  // o bloqueio de status terminal continua valendo via decidirAcao.
  const precisaVersionar = aceiteComVencedor
    ? false
    : exigeNovaVersao(propostaAtual, dadosEditados, itensAtuais, itensEditados);
  const acao = decidirAcao({ statusPersistido: propostaAtual.status, exigeNovaVersao: precisaVersionar });
  console.log('[5] engine decidiu:', acao.toUpperCase(), '| exigeNovaVersao() retornou:', precisaVersionar);
  console.log(LOG, 'acao_decidida:', acao, '| exige_nova_versao:', precisaVersionar);

  if (acao === DECISAO_EDICAO.BLOQUEAR) {
    console.log('[5b] decisão = BLOQUEAR — lançando PropostaBloqueadaError, NÃO vai criar V2.');
    throw new PropostaBloqueadaError(propostaAtual.status);
  }

  if (acao === DECISAO_EDICAO.ATUALIZAR) {
    console.log('[5c] decisão = ATUALIZAR — indo para atualizarDireto() (propSvc.atualizar), NÃO vai criar V2. Se você esperava NOVA_VERSAO aqui, o problema está em decidirAcao()/exigeNovaVersao() — verifique o log [5] acima e compare os campos comerciais enviados.');
    const propostaAtualizada = await atualizarDireto(propostaAtual, dadosEditados, itensEditados);
    // ── E2.2 — DECISÃO DE VENCEDOR nos cenários (após o aceite persistir) ──
    // Aprova o escolhido, arquiva os demais (vencedor ÚNICO), timeline com
    // decision_id. Não-fatal por desenho: a proposta já está aceita e
    // auditada; falha aqui vira pendência logada (re-execução manual via
    // PocketBase Admin) — nunca desfaz o aceite. Escopo: SEM snapshot (E2.3)
    // e SEM downstream (E2.4).
    if (aceiteComVencedor) {
      try {
        const { registrarDecisaoDeVencedor } = await import('@/services/cenarioService');
        const r = await registrarDecisaoDeVencedor({
          cenarioVencedorId: dadosEditados.simulacao_id,
          decisionId: dadosEditados.decision_id,
          operadorId,
        });
        if (!r.ok) console.warn(LOG, 'E2.2: decisão registrada com pendência:', r.erro?.mensagem);
        else console.log(LOG, `E2.2: vencedor aprovado e ${r.dados.arquivados} cenário(s) arquivado(s) | decision_id: ${r.dados.decisionId}`);
      } catch (e) {
        console.warn(LOG, 'E2.2: falha ao registrar decisão nos cenários (não-fatal — aceite preservado):', e?.message);
      }
    }
    return { versionou: false, proposta: propostaAtualizada, workflowFinalizado: true };
  }

  console.log('[6] decisão = NOVA_VERSAO confirmada — indo para executarWorkflowNovaVersao (equivalente a "criarNovaVersao").');

  // Idempotência: se a V1 já está travada por um workflow recém-iniciado,
  // não cria outra V2 — devolve a V2 que já existe/está sendo processada.
  const lockAtivo = propostaAtual.workflow_travado_em
    && (Date.now() - new Date(propostaAtual.workflow_travado_em).getTime()) < JANELA_LOCK_MS;
  if (lockAtivo) {
    const existentes = await propSvc.listar({ filter: `numero_proposta = "${propostaAtual.numero_proposta}" && versao = ${Number(propostaAtual.versao) + 1}` });
    if (existentes?.length) {
      console.warn(LOG, 'lock ativo — reaproveitando V2 já em processamento (idempotência), nenhuma versão nova foi criada.');
      return continuarWorkflow(existentes[0], propostaAtual, operadorId);
    }
    throw new Error('Um versionamento desta proposta já está em andamento. Aguarde alguns instantes e tente novamente.');
  }

  return executarWorkflowNovaVersao(propostaAtual, dadosEditados, itensEditados, operadorId);
}

/** Detecta, na abertura de uma proposta, se há um workflow incompleto pendente de resolução. */
export function temWorkflowIncompleto(proposta) {
  return proposta?.status === 'processando_versionamento';
}

/** Recuperação — "Continuar processamento": retoma do ponto em que parou. Idempotente. */
export async function continuarWorkflowVersionamento(propostaId, operadorId) {
  const nova = await propSvc.buscarPorId(propostaId);
  if (nova.status !== 'processando_versionamento') return { versionou: true, proposta: nova, workflowFinalizado: true };
  return continuarWorkflow(nova, null, operadorId);
}

/**
 * Recuperação — "Cancelar versionamento": remove a V2 nunca finalizada e
 * destrava a V1. Ação de negócio explícita — não é rollback técnico.
 *
 * BUG-017 (TASK-HML-007): só é seguro apagar o registro em
 * `processando_versionamento` quando ele tem `workflow_origem_id` — ou seja,
 * foi de fato criado pelo workflow (`executarWorkflowNovaVersao`), como uma
 * V2 descartável cuja V1 de origem continua existindo. Sem `workflow_origem_id`
 * não há como confirmar que existe uma versão anterior para a qual "voltar";
 * apagar às cegas pode destruir a única versão real de uma proposta (achado
 * ao vivo: status `processando_versionamento` selecionado manualmente no
 * formulário — sem passar pelo workflow — fazia o Cancelar apagar a proposta
 * inteira). Nesse caso, recusamos o cancelamento com um erro claro em vez de
 * apagar.
 */
export async function cancelarWorkflowVersionamento(propostaId) {
  const nova = await propSvc.buscarPorId(propostaId);
  if (nova.status !== 'processando_versionamento') return { cancelado: false, motivo: 'esta proposta não está em um workflow de versionamento.' };

  if (!nova.workflow_origem_id) {
    throw new Error(
      'Esta proposta está em "Processando Versionamento" mas não tem uma origem de versionamento rastreada (workflow_origem_id vazio) — ' +
      'provavelmente o status foi definido manualmente, não por um workflow real. Cancelar apagaria a única versão existente desta proposta. ' +
      'Corrija o status manualmente (ex.: via PocketBase Admin) para o status correto antes de continuar.'
    );
  }

  const itens = await itensSvc.listarPorProposta(nova.id);
  await Promise.all(itens.map(it => itensSvc.deletar(it.id)));
  await propSvc.deletar(nova.id);
  if (nova.workflow_origem_id) {
    try { await propSvc.atualizar(nova.workflow_origem_id, { workflow_travado_em: null }); } catch (_e) { /* V1 pode já ter sido removida/alterada */ }
  }
  console.log(LOG, 'cancelamento: V2', nova.id, 'removida; V1', nova.workflow_origem_id, 'destravada.');
  return { cancelado: true };
}

export { decidirAcao, DECISAO_EDICAO, rotuloAcaoEdicao } from '@/lib/propostaVersioningEngine';
