
import { useState } from 'react';
import { subtotalItem, totalProposta, montarAuditoriaTransicaoProposta } from '@/lib/propostasShared';
// A0.3: DAL — acesso via services
import { propostas as propSvc, propostaItens as itensSvc } from '@/services/proposalsService';
// TASK-HML-007 — Workflow por Estados + Operações Idempotentes (DEC-005 /
// ADR-D033): a decisão "atualizar x nova versão x bloquear" mora
// EXCLUSIVAMENTE em `propostaVersioningService`. `salvarProposta()` é o único
// método público deste hook para editar/criar uma proposta — nenhuma tela
// decide isso. Recuperação de workflow incompleto (`processando_versionamento`)
// também mora aqui, nunca em uma tela.
import {
  processarEdicaoProposta, PropostaBloqueadaError, WorkflowIncompletoError,
  temWorkflowIncompleto, continuarWorkflowVersionamento, cancelarWorkflowVersionamento,
} from '@/services/propostaVersioningService';
import { rotuloAcaoEdicao, edicaoBloqueada } from '@/lib/propostaVersioningEngine';

export const usePropostas = () => {
  const [loading, setLoading] = useState(false);

  const fetchPropostas = async (filters = {}) => {
    const f = [];
    if (filters.status && filters.status !== 'todos') f.push(`status = "${filters.status}"`);
    if (filters.cliente) f.push(`cliente ~ "${filters.cliente}"`);
    if (filters.paciente) f.push(`paciente ~ "${filters.paciente}"`);
    if (filters.numero) f.push(`numero_proposta ~ "${filters.numero}"`);
    // 2026-08-23 (a pedido do usuário): o antigo filtro avulso "Início
    // Previsto Até" (`inicio_previsto_atendimento <=`) foi substituído por um
    // filtro de PERÍODO com presets, pra responder "quantas propostas foram
    // ganhas/perdidas em cada período" — Propostas não tem um campo dedicado
    // de "quando mudou de status", então filtra por `updated` (aproximação
    // aceita explicitamente pelo usuário via AskUserQuestion — ver
    // `hooks/usePeriodoFiltro.js`). Datas em `yyyy-MM-dd`, faixa inclusiva.
    if (filters.periodoInicio) f.push(`updated >= "${filters.periodoInicio} 00:00:00"`);
    if (filters.periodoFim) f.push(`updated <= "${filters.periodoFim} 23:59:59"`);
    // PERF-011: limite 500; filtros refinam. A0.3: via service
    return propSvc.listar({ filter: f.join(' && ') });
  };

  // PERF-011b: bounded por proposta; raramente >30 itens. A0.3: via service
  const fetchItens = async (propostaId) => itensSvc.listarPorProposta(propostaId);

  // BUG-019: este gerador usava o formato "PROP-AAAA-####" — divergente do
  // padrão oficial (ADR-D030) "PR-DDMMAAAA-NNN", sequencial diário, já usado
  // por todas as outras origens de Proposta (conversão de Lead/EC/Simulação,
  // ver workflowExecutor.js). Corrigido para gerar no mesmo formato, com a
  // mesma lógica de consulta (maior sequencial do dia + 1) — nenhuma proposta
  // criada pelo botão "Nova Proposta" devia ter um número num padrão
  // diferente das demais.
  const proximoNumero = async () => {
    const d = new Date();
    const prefixo = `PR-${String(d.getDate()).padStart(2, '0')}${String(d.getMonth() + 1).padStart(2, '0')}${d.getFullYear()}-`;
    try {
      const existentes = await propSvc.listar({ filter: `numero_proposta ~ "${prefixo}"`, sort: '-numero_proposta' });
      if (existentes?.length) {
        const seq = parseInt(existentes[0].numero_proposta.split('-').pop(), 10) || 0;
        return `${prefixo}${String(seq + 1).padStart(3, '0')}`;
      }
    } catch { /* fallback abaixo */ }
    return `${prefixo}001`;
  };

  /**
   * ÚNICO ponto de entrada para criar OU editar uma proposta.
   *
   * - `id` ausente → criação de uma V1 nova (nada a decidir, sempre `criar`).
   * - `id` presente → delega inteiramente para
   *   `propostaVersioningService.processarEdicaoProposta()`, que busca o
   *   status PERSISTIDO no banco (nunca confia em `id`/`dados` vindos da
   *   tela) e decide atualizar/versionar/bloquear. Esta função NUNCA
   *   implementa esse `if` — só monta o payload de campos editados e
   *   repassa adiante.
   *
   * @returns {Promise<{ proposta: object, versionou: boolean }>}
   * @throws {PropostaBloqueadaError} se o status persistido não permite edição.
   */
  const salvarProposta = async (dados, itens, id = null, operadorId = 'Sistema') => {
    console.log('[2] usePropostas.salvarProposta entrou — id:', id, '| operadorId:', operadorId);
    setLoading(true);
    try {
      const itensValidos = (itens || []).filter(it => it.tipo_item || it.descricao || Number(it.valor_unitario) || Number(it.quantidade));
      const itensCalc = itensValidos.map(it => ({ ...it, valor_total: subtotalItem(it) }));
      // Converte os campos monetários (string do input) em número para o PocketBase
      const num = (v) => (v === '' || v == null) ? null : parseFloat(String(v).replace(',', '.'));
      // TASK-COM-003: valor_plantao/quantidade_personalizada são ENTRADA digitada
      // pelo usuário (precisam de parse). quantidade_plantoes/valor_mensal/
      // valor_por_periodo/valor_por_ciclo/memoria_calculo/observacoes_precificacao
      // já vêm prontos (número/objeto) do retorno do Pricing Engine — nunca
      // recalculados aqui, apenas repassados via `...dados`.
      const dadosEditados = {
        ...dados,
        valor_plantao: num(dados.valor_plantao),
        quantidade_personalizada: num(dados.quantidade_personalizada),
        valor_equipamentos: num(dados.valor_equipamentos),
        valor_insumos: num(dados.valor_insumos),
        valor_implantacao: num(dados.valor_implantacao),
      };

      if (!id) {
        console.log('[2b] salvarProposta — sem id, tratando como CRIAÇÃO (V1 nova) — este NÃO é o fluxo de edição/versionamento.');
        // Criação — não há status persistido a considerar, sempre V1 rascunho.
        // C3: caso raro de criação já em "enviada"/"aprovada" (status escolhido
        // no formulário) — carimba a auditoria de envio/aceite (mig 093) do
        // mesmo jeito que o fluxo de edição (fonte única em propostasShared).
        const carimboCriacao = montarAuditoriaTransicaoProposta({}, dadosEditados, operadorId);
        const payload = { ...dadosEditados, ...carimboCriacao, versao: dadosEditados.versao || 1, origem: dadosEditados.origem || 'manual', valor_total: totalProposta(itensCalc) };
        const proposta = await propSvc.criar(payload);
        // PERF-N+1: criação em paralelo (mesmo padrão de usePlanoAssistencial.js).
        await Promise.all(itensCalc.map(it => itensSvc.criar({
          proposta_id: proposta.id, tipo_item: it.tipo_item || '', descricao: it.descricao || '',
          quantidade: Number(it.quantidade) || 0, valor_unitario: Number(it.valor_unitario) || 0,
          valor_total: it.valor_total, observacoes: it.observacoes || '',
        })));
        return { proposta, versionou: false };
      }

      console.log('[2c] salvarProposta — com id, chamando processarEdicaoProposta (fluxo de edição/versionamento) — id:', id);
      // Edição — decisão 100% dentro do serviço de domínio (Workflow por
      // Estados — pode devolver workflowFinalizado:false se uma etapa falhou;
      // a proposta nunca fica perdida, apenas registrada como pendência).
      const { proposta, versionou, workflowFinalizado } = await processarEdicaoProposta({
        propostaId: id, dadosEditados, itensEditados: itensCalc, operadorId,
      });
      return { proposta, versionou, workflowFinalizado };
    } finally { setLoading(false); }
  };

  // Marca a proposta como "convertida" (a geração real de contrato/paciente é
  // de fase futura — aqui apenas registramos o status preparado).
  // A0.3: via services
  const marcarConvertida = async (id) => propSvc.atualizar(id, { status: 'convertida' });
  const deleteProposta   = async (id) => propSvc.deletar(id);

  // Sprint Fluxo 001: atalho "Aprovar" (Kanban/modal) para não obrigar o
  // usuário a abrir o formulário de edição só para trocar o Status. NÃO
  // chama propSvc.atualizar() direto — passa pelo MESMO caminho sancionado
  // de salvarProposta()/processarEdicaoProposta() (Workflow por Estados,
  // DEC-005/ADR-D033) usado pelo formulário, para não pular a lógica de
  // versionamento/bloqueio já existente.
  // C3 (Consolidação Comercial): `extras` carrega os campos de contexto do
  // diálogo de transição (canal_envio / forma_aceite / aceite_por — colunas
  // reais da mig 093). O carimbo automático (data/quem/origem) é aplicado
  // pelo serviço de versionamento, nunca aqui.
  const aprovarProposta = async (proposta, operadorId = 'Sistema', extras = {}) => {
    const itens = await fetchItens(proposta.id);
    return salvarProposta({ ...proposta, ...extras, status: 'aprovada' }, itens, proposta.id, operadorId);
  };

  // TASK-CRM-004: régua de avanço simples do Kanban (rascunho→enviada→
  // em_negociação→aprovada) e arrastar-e-soltar entre colunas — mesmo
  // caminho sancionado de `aprovarProposta` acima (nunca update direto).
  // Repassa qualquer erro/bloqueio de `salvarProposta` (ex.: status
  // terminal) para quem chamou decidir o toast.
  const avancarProposta = async (proposta, novoStatus, operadorId = 'Sistema', extras = {}) => {
    const itens = await fetchItens(proposta.id);
    return salvarProposta({ ...proposta, ...extras, status: novoStatus }, itens, proposta.id, operadorId);
  };

  return {
    loading, fetchPropostas, fetchItens, proximoNumero, salvarProposta,
    marcarConvertida, aprovarProposta, avancarProposta, deleteProposta,
    // Apenas para EXIBIÇÃO na UI (ex.: tooltip/desabilitar botão Editar) —
    // a decisão real de salvarProposta() é sempre feita de novo, no momento
    // do Save, contra o status persistido — nunca contra este rótulo.
    rotuloAcaoEdicao,
    // Idem — fonte única para o `disabled` do botão Editar/Pencil (todos os
    // status terminais, não só 'historica'). Ver propostaVersioningEngine.js.
    edicaoBloqueada,
    // Recuperação de Workflow incompleto (DEC-005) — nunca automática/silenciosa.
    temWorkflowIncompleto,
    continuarWorkflow: continuarWorkflowVersionamento,
    cancelarWorkflow: cancelarWorkflowVersionamento,
  };
};

export { PropostaBloqueadaError, WorkflowIncompletoError };
