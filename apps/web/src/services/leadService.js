/**
 * leadService.js — EPIC-CRM-001 + EPIC-CRM-002
 *
 * Fachada pública + Data Access Layer do CRM de Leads — porta de entrada
 * oficial da Jornada Comercial.
 *
 * EPIC-CRM-002: adaptado para máquina de estados rígida (8 estados),
 * transições automáticas, regra do Lead congelado, e integração com
 * timelineService (collection universal). API pública preservada.
 *
 * REGRA DE OURO: este arquivo NUNCA calcula preço, NUNCA cria Paciente,
 * NUNCA cria Contrato, NUNCA cria Proposta, NUNCA cria Estudo Comercial.
 * A conversão Lead→EC é orquestrada pelo Workflow (Fase 4) — este Service
 * apenas marca o Lead como convertido após o Workflow ter criado o EC.
 *
 * Referência: docs/crm/anexos/DOMAIN_MODEL_CRM.md §6.1
 *
 * Dependências:
 *   ✓ leadEngine (validações + máquina de estados + transições automáticas)
 *   ✓ timelineService (registro na collection universal — fire-and-forget)
 *   ✓ pb / pbClient (IO)
 *   ✓ domainEvents (eventos publicados)
 *   ✓ getPbErrorMessage
 *   ✗ estudoComercialService (nunca — orquestração é do Workflow)
 *   ✗ pricingEngine (nunca)
 *   ✗ clienteEngine (nunca — Cliente nasce no workflow, não aqui)
 *   ✗ simulacaoEngine (nunca)
 *   ✗ workflowEngine (nunca)
 */
import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada, primeiro } from '@/lib/pbClient';
import {
  validarIdentificacaoLead, validarTransicaoStatus, validarConversaoParaEstudo,
  validarPodeReceberAtividade, determinarTransicaoAutomatica,
  criarEntradaTimeline, adicionarEntradaTimeline,
  STATUS_LEAD,
} from '@/lib/leadEngine';
import { LD_ERROR_CODES, resultadoSucesso, resultadoErro } from '@/lib/leadEngine/errorCodes';
import { registrarEvento as registrarTimelineEvent } from '@/services/timelineService';
import {
  eventBus, leadCriado, leadAtualizado, leadQualificado, leadConvertido,
  responsavelAlterado, followupCriado, statusLeadAlterado,
} from '@/lib/domainEvents';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';

const COL_LEAD = 'leads';
const COL_FUP = 'lead_followups';
const COL_CAT = 'leads_catalogos';
const hoje = () => new Date().toISOString();
const hojeData = () => new Date().toISOString().slice(0, 10);

/**
 * Envolve uma operação assíncrona capturando QUALQUER exceção (ClientResponseError
 * do PocketBase, erro de rede, etc.) — nunca deixa escapar para a UI. Loga o
 * detalhe técnico completo (status HTTP, resposta do PocketBase, stack) no
 * console e devolve `resultadoErro` com mensagem amigável via o helper já
 * oficial do projeto (`getPbErrorMessage`, mesmo usado por
 * `PacienteFormModal`/`CuidadoraFormModal` — nunca um segundo formato de
 * mensagem de erro é inventado aqui).
 */
async function comTratamentoDeErro(operacao, fn) {
  try {
    return await fn();
  } catch (err) {
    const status = err?.status ?? err?.response?.status ?? null;
    const pbResponse = err?.response ?? err?.data ?? null;
    console.error(`[leadService] Falha em "${operacao}" — status:${status ?? 'n/d'}`, {
      status, pocketbaseResponse: pbResponse, message: err?.message, stack: err?.stack,
    });
    return resultadoErro('LD_IO', getPbErrorMessage(err, 'Erro ao salvar Lead.'), {
      status, original: pbResponse ?? err?.message ?? String(err),
    });
  }
}

// ── Catálogos configuráveis (origem/temperatura/status — nunca hardcoded) ────

/** Lista um catálogo (tipo: 'origem'|'temperatura'|'status'), ordenado. */
export const listarCatalogo = (tipo) =>
  listaLimitada(COL_CAT, 100, { filter: `tipo = "${tipo}" && ativo = true`, sort: 'ordem', $autoCancel: false });

/**
 * Primeiro status do Pipeline (menor `ordem`) — usado como status inicial de
 * um Lead novo. NUNCA lança exceção: se `leads_catalogos` estiver vazia OU
 * inacessível (ex.: migrations 036-038 ainda não aplicadas no ambiente —
 * requer reiniciar o processo PocketBase para aplicar migrations pendentes),
 * cai no mesmo fallback estático `'novo_lead'` usado por
 * `useLeadCatalogos.js` — a criação do Lead nunca deve falhar só por causa
 * de uma leitura de catálogo.
 */
async function statusInicial() {
  try {
    const status = await listarCatalogo('status');
    return status[0]?.codigo || 'novo_lead'; // fallback só se catálogo estiver vazio
  } catch (err) {
    console.error('[leadService] statusInicial(): falha ao ler leads_catalogos — usando fallback "novo_lead".', err);
    return 'novo_lead';
  }
}

// ── DAL — Leads ────────────────────────────────────────────────────────────

export const listar = (opcoes = {}) =>
  listaLimitada(COL_LEAD, 1000, { sort: '-created', $autoCancel: false, ...opcoes });

/**
 * Lista paginada (Padrão Oficial de Tabelas, 2026-07-12) — usada pela
 * lista em tabela de LeadsPage via useDataTableController. `listar()`
 * acima continua existindo tal como está, usada pelo Kanban (que precisa
 * do dataset agrupado por status, não paginado).
 */
export const listarPaginado = (page = 1, perPage = 20, opcoes = {}) =>
  paginado(COL_LEAD, page, perPage, { $autoCancel: false, ...opcoes });

export const buscarPorId = (id, opcoes = {}) =>
  pb.collection(COL_LEAD).getOne(id, { $autoCancel: false, ...opcoes });

/**
 * Gera código do Lead: LD-DDMMAAAA-NNN (ADR-D030, BUG-019: 4→3 dígitos).
 * Sequencial diário. Consulta último do dia.
 */
async function gerarCodigoLead() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const aaaa = String(d.getFullYear());
  const prefixo = `LD-${dd}${mm}${aaaa}-`;

  try {
    const existentes = await listaLimitada(COL_LEAD, 1, {
      filter: `codigo ~ "${prefixo}"`,
      sort: '-codigo',
      $autoCancel: false,
    });

    if (existentes.length > 0) {
      const ultimo = existentes[0].codigo;
      const seqStr = ultimo.split('-').pop();
      const seq = parseInt(seqStr, 10) || 0;
      return `${prefixo}${String(seq + 1).padStart(3, '0')}`;
    }
  } catch { /* fallback */ }

  return `${prefixo}001`;
}

/**
 * Cria um novo Lead — ÚNICO ponto de entrada oficial da Jornada Comercial.
 * Nunca cria Paciente/Contrato/Proposta/Estudo Comercial neste momento.
 */
export async function criarLead(dados = {}, operadorId) {
  const validacao = validarIdentificacaoLead(dados);
  if (!validacao.ok) return validacao;

  return comTratamentoDeErro('criarLead', async () => {
    const status = dados.status || await statusInicial();
    const timeline = [criarEntradaTimeline({ evento: 'Lead criado', autor: operadorId, quando: hoje() })];

    const payload = {
      codigo: dados.codigo || await gerarCodigoLead(),
      nome: dados.nome,
      telefone: dados.telefone || '', whatsapp: dados.whatsapp || '', email: dados.email || '',
      cidade: dados.cidade || '', estado: dados.estado || '', bairro: dados.bairro || '',
      origem: dados.origem || '', campanha: dados.campanha || '',
      responsavel_id: dados.responsavelId || operadorId || '',
      status, temperatura: dados.temperatura || '',
      observacoes: dados.observacoes || '', tags: dados.tags || [],
      data_primeiro_contato: dados.dataPrimeiroContato || hojeData(),
      data_ultimo_contato: dados.dataPrimeiroContato || hojeData(),
      proximo_followup: dados.proximoFollowup || null,
      // TASK-HML-004: campos expandidos do pré-cadastro completo
      responsavel_nome: dados.responsavel_nome || '',
      responsavel_cpf: dados.responsavel_cpf || '',
      responsavel_parentesco: dados.responsavel_parentesco || '',
      responsavel_telefone: dados.responsavel_telefone || '',
      responsavel_whatsapp: dados.responsavel_whatsapp || '',
      responsavel_email: dados.responsavel_email || '',
      endereco_cep: dados.endereco_cep || '',
      endereco_logradouro: dados.endereco_logradouro || '',
      endereco_numero: dados.endereco_numero || '',
      endereco_complemento: dados.endereco_complemento || '',
      endereco_referencia: dados.endereco_referencia || '',
      paciente_nome: dados.paciente_nome || '',
      paciente_data_nascimento: dados.paciente_data_nascimento || null,
      paciente_sexo: dados.paciente_sexo || null,
      paciente_altura: dados.paciente_altura || null,
      paciente_peso: dados.paciente_peso || null,
      diagnostico_principal: dados.diagnostico_principal || '',
      condicoes_clinicas: dados.condicoes_clinicas || [],
      observacoes_clinicas: dados.observacoes_clinicas || '',
      tipo_atendimento: dados.tipo_atendimento || null,
      previsao_inicio: dados.previsao_inicio || null,
      urgencia: dados.urgencia || null,
      objetivo_atendimento: dados.objetivo_atendimento || '',
      // SDP-PO-006 Checkpoint 2 — Objetivo do Atendimento estruturado
      // (migration 184). Sem estes campos aqui, um Lead criado pelo wizard
      // perderia silenciosamente a seleção de objetivo/complemento feita no
      // formulário (atualizarLead já os propaga via spread; criarLead usa
      // whitelist explícita e por isso precisava desta extensão).
      objetivo_atendimento_id: dados.objetivo_atendimento_id || '',
      objetivo_atendimento_versao: dados.objetivo_atendimento_versao || null,
      objetivo_atendimento_complemento: dados.objetivo_atendimento_complemento || '',
      objetivo_atendimento_complemento_validado_por: dados.objetivo_atendimento_complemento_validado_por || '',
      objetivo_atendimento_complemento_validado_em: dados.objetivo_atendimento_complemento_validado_em || null,
      quem_indicou: dados.quem_indicou || '',
      concorrente_atual: dados.concorrente_atual || '',
      valor_atualmente_pago: dados.valor_atualmente_pago || null,
      expectativa_financeira: dados.expectativa_financeira || '',
      timeline,
    };

    const registro = await pb.collection(COL_LEAD).create(payload, { $autoCancel: false });
    eventBus.publish(leadCriado({ leadId: registro.id, codigo: registro.codigo, origem: registro.origem, operadorId }));
    return resultadoSucesso(registro);
  });
}

/** Atualiza campos gerais do Lead — bloqueado se Lead congelado (ganho). */
export async function atualizarLead(id, patch = {}, operadorId) {
  return comTratamentoDeErro('atualizarLead', async () => {
    const atual = await buscarPorId(id);

    // EPIC-CRM-002: Lead congelado não aceita alterações
    const podeReceber = validarPodeReceberAtividade(atual);
    if (!podeReceber.ok) return podeReceber;

    const timeline = adicionarEntradaTimeline(atual.timeline,
      criarEntradaTimeline({ evento: 'Lead atualizado', autor: operadorId, quando: hoje() }));
    const registro = await pb.collection(COL_LEAD).update(id, { ...patch, timeline }, { $autoCancel: false });
    eventBus.publish(leadAtualizado({ leadId: id, camposAlterados: Object.keys(patch), operadorId }));

    // Timeline universal (fire-and-forget)
    registrarTimelineEvent({ entity_type: 'lead', entity_id: id, event_type: 'lead_atualizado', actor: operadorId, payload: { campos: Object.keys(patch) } }).catch(() => {});

    return resultadoSucesso(registro);
  });
}

/**
 * Move o Lead no Pipeline Oficial. Usa a máquina de estados rígida do
 * leadEngine (EPIC-CRM-002). Registra na timeline JSON + timeline universal.
 */
export async function mudarStatus(id, novoStatus, operadorId) {
  return comTratamentoDeErro('mudarStatus', async () => {
    const atual = await buscarPorId(id);
    const validacao = validarTransicaoStatus(atual.status, novoStatus);
    if (!validacao.ok) return validacao;

    const timeline = adicionarEntradaTimeline(atual.timeline, criarEntradaTimeline({
      evento: 'Status alterado', autor: operadorId, quando: hoje(),
      detalhes: { de: atual.status, para: novoStatus },
    }));
    const registro = await pb.collection(COL_LEAD).update(id, { status: novoStatus, timeline }, { $autoCancel: false });

    eventBus.publish(statusLeadAlterado({ leadId: id, statusAnterior: atual.status, statusNovo: novoStatus, operadorId }));

    // Timeline universal (fire-and-forget)
    registrarTimelineEvent({ entity_type: 'lead', entity_id: id, event_type: 'status_alterado', actor: operadorId, payload: { de: atual.status, para: novoStatus } }).catch(() => {});

    return resultadoSucesso(registro);
  });
}

/** Altera o responsável pelo Lead — bloqueado se Lead congelado. */
export async function mudarResponsavel(id, novoResponsavelId, operadorId) {
  return comTratamentoDeErro('mudarResponsavel', async () => {
    const atual = await buscarPorId(id);

    // EPIC-CRM-002: Lead congelado não aceita alterações
    const podeReceber = validarPodeReceberAtividade(atual);
    if (!podeReceber.ok) return podeReceber;

    const timeline = adicionarEntradaTimeline(atual.timeline, criarEntradaTimeline({
      evento: 'Responsável alterado', autor: operadorId, quando: hoje(),
      detalhes: { de: atual.responsavel_id, para: novoResponsavelId },
    }));
    const registro = await pb.collection(COL_LEAD).update(id, { responsavel_id: novoResponsavelId, timeline }, { $autoCancel: false });
    eventBus.publish(responsavelAlterado({ leadId: id, responsavelAnterior: atual.responsavel_id, responsavelNovo: novoResponsavelId, operadorId }));
    return resultadoSucesso(registro);
  });
}

// ── Follow-ups ────────────────────────────────────────────────────────────

export const listarFollowups = (leadId) =>
  listaLimitada(COL_FUP, 200, { filter: `lead_id = "${leadId}"`, sort: '-data', $autoCancel: false });

/** Registra um novo follow-up — bloqueado se Lead congelado. Dispara transição automática (1ª atividade → contato_inicial). */
export async function criarFollowup(leadId, dados = {}, operadorId) {
  return comTratamentoDeErro('criarFollowup', async () => {
    const atual = await buscarPorId(leadId);

    // EPIC-CRM-002: Lead congelado não aceita novas atividades
    const podeReceber = validarPodeReceberAtividade(atual);
    if (!podeReceber.ok) return podeReceber;

    const payload = {
      lead_id: leadId,
      data: dados.data || hojeData(),
      responsavel: dados.responsavel || operadorId || '',
      tipo: dados.tipo || '',
      resultado: dados.resultado || '',
      proxima_acao: dados.proximaAcao || '',
      status: dados.status || 'aberto',
    };
    const registro = await pb.collection(COL_FUP).create(payload, { $autoCancel: false });

    const timeline = adicionarEntradaTimeline(atual.timeline, criarEntradaTimeline({
      evento: 'Follow-up registrado', autor: operadorId, quando: hoje(),
      detalhes: { tipo: payload.tipo, resultado: payload.resultado },
    }));

    const updatePayload = {
      timeline,
      data_ultimo_contato: payload.data,
      proximo_followup: dados.proximoFollowup ?? atual.proximo_followup,
    };

    // EPIC-CRM-002: transição automática (1ª atividade → contato_inicial)
    const novoStatusAuto = determinarTransicaoAutomatica(atual.status, 'atividade_registrada');
    if (novoStatusAuto) {
      updatePayload.status = novoStatusAuto;
    }

    await pb.collection(COL_LEAD).update(leadId, updatePayload, { $autoCancel: false });

    eventBus.publish(followupCriado({ leadId, followupId: registro.id, tipo: payload.tipo, operadorId }));

    // Se mudou status automaticamente, publicar evento
    if (novoStatusAuto) {
      eventBus.publish(statusLeadAlterado({ leadId, statusAnterior: atual.status, statusNovo: novoStatusAuto, operadorId }));
    }

    // Timeline universal (fire-and-forget)
    registrarTimelineEvent({ entity_type: 'lead', entity_id: leadId, event_type: 'followup_registrado', actor: operadorId, payload: { tipo: payload.tipo } }).catch(() => {});

    return resultadoSucesso(registro);
  });
}

// ── Conversão — Lead → Estudo Comercial (única conversão permitida) ─────────

/**
 * Marca um Lead como convertido (atualiza estudo_comercial_id e status).
 * Single-domain: apenas atualiza o Lead. A criação do Estudo Comercial
 * é responsabilidade do Workflow CONVERSAO_LEAD_EC (Fase 4).
 *
 * @param {string} leadId
 * @param {string} estudoComercialId — ID do EC já criado pelo Workflow
 * @param {string} operadorId
 * @param {string} [numeroEstudo] — código legível do EC (ex.: "EC-11072026-001"),
 *   gravado na Timeline no lugar do ID interno do PocketBase (fora do padrão
 *   de códigos do sistema — LD-/PR-/CT- — e sem sentido para o usuário final).
 */
export async function marcarComoConvertido(leadId, estudoComercialId, operadorId, numeroEstudo) {
  return comTratamentoDeErro('marcarComoConvertido', async () => {
    const lead = await buscarPorId(leadId);
    const validacao = validarConversaoParaEstudo(lead);
    if (!validacao.ok) return validacao;

    // Transição automática → estudo_comercial
    const novoStatusAuto = determinarTransicaoAutomatica(lead.status, 'estudo_criado');

    const timeline = adicionarEntradaTimeline(lead.timeline, criarEntradaTimeline({
      evento: 'Estudo Comercial criado a partir deste Lead', autor: operadorId, quando: hoje(),
      detalhes: numeroEstudo ? { numeroEstudo } : {},
    }));

    const updatePayload = {
      estudo_comercial_id: estudoComercialId,
      timeline,
      ...(novoStatusAuto ? { status: novoStatusAuto } : {}),
    };

    const registro = await pb.collection(COL_LEAD).update(leadId, updatePayload, { $autoCancel: false });

    eventBus.publish(leadConvertido({ leadId, estudoComercialId, operadorId }));

    if (novoStatusAuto) {
      eventBus.publish(statusLeadAlterado({ leadId, statusAnterior: lead.status, statusNovo: novoStatusAuto, operadorId }));
    }

    // ACHADO (CERT-X02, GO-LIVE-READINESS-001, 08/08/2026): este `marcarComoConvertido`
    // é chamado por um único caminho de produção — o step `marcar_lead_convertido`
    // de CONVERSAO_LEAD_EC (workflowExecutor.js `marcarLeadConvertidoWF`). Esse
    // mesmo workflow já tem um step SEGUINTE, explícito e documentado,
    // dedicado a isso: `registrar_timeline` / `registrarTimelineConversaoLeadEC`,
    // que grava o EXATO mesmo evento (entity_type:'lead', event_type:
    // 'lead_convertido'). O write abaixo, que existia aqui também, gravava um
    // 2º registro idêntico e redundante toda vez — confirmado ao vivo (teste
    // real: 2 linhas em timeline_events para 1 conversão). Removido; a
    // gravação da Timeline para este evento passa a ter uma única fonte (o
    // step explícito do workflow), evitando timeline duplicada sem perder
    // cobertura nenhuma (nenhum outro chamador de marcarComoConvertido
    // dependia deste write — confirmado por busca no repositório).

    return resultadoSucesso(registro);
  });
}

/**
 * Exclui um Lead e suas dependências (follow-ups, atividades, timeline).
 * Cascade manual — PocketBase cascade delete cuida de lead_followups
 * (cascadeDelete:true na relation), mas atividades_comerciais e timeline_events
 * usam entity_id (text, sem cascade automático).
 *
 * @param {string} leadId
 */
export async function excluirLead(leadId) {
  return comTratamentoDeErro('excluirLead', async () => {
    // 1. Excluir atividades comerciais vinculadas
    try {
      const atividades = await listaLimitada('atividades_comerciais', 500, {
        filter: `entity_type = "lead" && entity_id = "${leadId}"`,
        $autoCancel: false,
      });
      for (const a of atividades) {
        await pb.collection('atividades_comerciais').delete(a.id, { $autoCancel: false });
      }
    } catch { /* silencioso — pode não existir a collection ainda */ }

    // 2. Excluir timeline_events vinculados
    try {
      const eventos = await listaLimitada('timeline_events', 500, {
        filter: `entity_type = "lead" && entity_id = "${leadId}"`,
        $autoCancel: false,
      });
      for (const e of eventos) {
        await pb.collection('timeline_events').delete(e.id, { $autoCancel: false });
      }
    } catch { /* silencioso */ }

    // 3. Excluir o Lead (lead_followups tem cascadeDelete automático)
    await pb.collection(COL_LEAD).delete(leadId, { $autoCancel: false });

    return resultadoSucesso({ excluido: leadId });
  });
}

export const leadService = {
  listarCatalogo, listar, buscarPorId, criarLead, atualizarLead,
  mudarStatus, mudarResponsavel, listarFollowups, criarFollowup,
  marcarComoConvertido, excluirLead,
};

export { LD_ERROR_CODES };
