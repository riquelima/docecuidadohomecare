
import { useState } from 'react';
import { uiFeedbackService } from '@/lib/uiFeedbackService';
// A0.3: DAL — acesso via services
import { planos as planosSvc, planoItens as itensSvc, contratos as contratosSvc, aditivos as aditivosSvc } from '@/services/contratosService';
import { montarAditivoAutomaticoMudancaEscopo } from '@/lib/aditivosShared';
import { isUniqueConstraintViolation } from '@/lib/pbErrorMessage';

const hoje = () => new Date().toISOString().slice(0, 10);
const ontem = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); };
const numInt = (v) => (v === '' || v == null) ? null : parseInt(String(v), 10);
const numFloat = (v) => (v === '' || v == null) ? null : parseFloat(String(v).replace(',', '.'));

// Monta o payload de um item (apenas campos relevantes à natureza)
const itemPayload = (it, planoId) => ({
  plano_assistencial_id: planoId,
  natureza: it.natureza || '',
  modalidade: it.natureza === 'modalidade_assistencial' ? (it.modalidade || '') : '',
  servico: it.natureza === 'servico_assistencial' ? (it.servico || '') : '',
  recurso: it.natureza === 'recurso_material' ? (it.recurso || '') : '',
  descricao: it.descricao || '',
  perfil_profissional_requerido: it.natureza === 'recurso_material' ? '' : (it.perfil_profissional_requerido || ''),
  frequencia: it.natureza === 'recurso_material' ? '' : (it.frequencia || ''),
  intervalo_dias: it.frequencia === 'a_cada_x_dias' ? numInt(it.intervalo_dias) : null,
  dias_semana: Array.isArray(it.dias_semana) ? it.dias_semana : [],
  turno: it.natureza === 'modalidade_assistencial' ? (it.turno || '') : '',
  carga_horaria: numFloat(it.carga_horaria),
  quantidade_profissionais: numInt(it.quantidade_profissionais),
  observacoes: it.observacoes || '',
});

export const usePlanoAssistencial = () => {
  const [loading, setLoading] = useState(false);

  const fetchPlanos = async (filters = {}) => {
    const f = [];
    if (filters.pacienteId && filters.pacienteId !== 'todos') f.push(`paciente_id = "${filters.pacienteId}"`);
    if (filters.contratoId && filters.contratoId !== 'todos') f.push(`contrato_id = "${filters.contratoId}"`);
    if (filters.status && filters.status !== 'todos') f.push(`status = "${filters.status}"`);
    if (filters.vigenteEm) f.push(`vigencia_inicio <= "${filters.vigenteEm} 23:59:59" && (vigencia_fim = "" || vigencia_fim >= "${filters.vigenteEm} 00:00:00")`);
    // PERF-013: 1 req HTTP. A0.3: via service
    return planosSvc.listar({ filter: f.join(' && ') });
  };

  // PERF-013b: bounded por plano. A0.3: via service
  const fetchItens = async (planoId) => itensSvc.listarPorPlano(planoId);

  const proximaVersao = async (contratoId) => {
    // A0.3: via service
    const ultimo = await planosSvc.buscarUltimaVersao(contratoId);
    return ultimo ? (Number(ultimo.versao) || 0) + 1 : 1;
  };

  // GO-LIVE-BLOCKER-CRM-001 (fechamento de CRM-001/G13, Princípio 8 do
  // ADR-CRM-004: "mudança pós-Contrato-vigente é sempre via Aditivo, nunca
  // edição direta"). Não bloqueia a alteração operacional do Plano — o
  // Coordenador continua podendo ajustar o plano do paciente normalmente.
  // Garante apenas que, quando isso substitui um Plano JÁ vigente de um
  // Contrato JÁ vigente (ou seja, uma alteração material pós-contrato, não a
  // primeira criação do plano — Cenário 1 do mandato), o sistema deixe
  // sempre um rastro formal: cria automaticamente um Aditivo em "rascunho",
  // vinculado ao novo plano, reaproveitando o MESMO schema/ciclo de vida do
  // Aditivo manual (rascunho → emitido → assinado → vigente) — nenhum
  // mecanismo paralelo. Falha aqui propaga como erro (mesmo padrão de erro
  // já usado neste hook, ex.: "Não há versão anterior para este contrato.")
  // e aborta toda a operação — não se persiste a troca de plano sem o
  // Aditivo correspondente.
  const criarAditivoSeContratoVigente = async (contratoId, planoId) => {
    const contrato = await contratosSvc.buscarPorId(contratoId);
    if (contrato.status !== 'vigente') return null; // Cenário 1: pré-contrato/pré-ativação — inalterado
    const [numero, plano] = await Promise.all([
      aditivosSvc.proximoNumero(),
      planosSvc.buscarPorId(planoId),
    ]);
    const payload = montarAditivoAutomaticoMudancaEscopo({
      contratoId, planoId, numero, dataVigencia: plano.vigencia_inicio || hoje(),
    });
    return aditivosSvc.criar(payload);
  };

  // Garante a invariante: só UMA versão vigente por contrato.
  //
  // GO-LIVE-BLOCKER-CRM-001 (achado crítico, descoberto pelo teste real de
  // concorrência de CRM-001/G13 — não fazia parte do escopo original de "só
  // adicionar o Aditivo automático"): `idx_pa_contrato_vigente_unique`
  // (migration 180) só permite UMA linha 'vigente' por contrato a QUALQUER
  // instante. Antes desta correção, o caminho era "criar/promover a nova
  // como vigente" e SÓ DEPOIS rebaixar a(s) antiga(s)" — o que sempre
  // funcionou por não haver nenhuma restrição de banco, mas QUEBRA o
  // caminho feliz inteiro (não só a concorrência real) assim que o índice
  // único existe: a própria inserção/promoção da nova linha 'vigente'
  // colide com a antiga, que ainda não foi rebaixada. Corrigido invertendo
  // a ordem: `demoverOutrasVigentes` roda SEMPRE ANTES de qualquer
  // create/update que marque uma linha como 'vigente' — nunca depois.
  const demoverOutrasVigentes = async (contratoId, excluirId) => {
    // PERF-013c: invariante — máximo 1 vigente por contrato. A0.3: via service
    const outras = await planosSvc.listarVigentesPorContrato(contratoId, excluirId);
    for (const p of outras) {
      await planosSvc.atualizar(p.id, { status: 'substituido', vigencia_fim: p.vigencia_fim || hoje() });
    }
    return outras; // outras.length > 0 == havia um vigente ANTES — substituição material (CRM-001/G13), não a 1ª criação
  };

  // Cria/atualiza o plano + sincroniza itens (apaga e recria — simples p/ PA-1).
  const salvarPlano = async (header, itens, planoId = null) => {
    setLoading(true);
    try {
      const payload = {
        ...header,
        versao: numInt(header.versao),
        requisitos_assistenciais: Array.isArray(header.requisitos_assistenciais) ? header.requisitos_assistenciais : [],
      };
      const tornandoVigente = payload.status === 'vigente';
      // Rebaixar ANTES de criar/atualizar esta linha como 'vigente' (ver
      // comentário de `demoverOutrasVigentes` acima) — quando `planoId` é
      // null (criação), `excluirId` fica undefined e simplesmente rebaixa
      // qualquer vigente pré-existente do contrato, já que a nova linha
      // ainda nem existe.
      const outras = tornandoVigente ? await demoverOutrasVigentes(payload.contrato_id, planoId) : [];
      // A0.3: via services
      let plano;
      if (planoId) {
        plano = await planosSvc.atualizar(planoId, payload);
      } else {
        payload.origem = payload.origem || 'manual';
        plano = await planosSvc.criar(payload);
      }
      // Sincroniza itens — PERF-013d: bounded por plano.
      const existentes = await itensSvc.listarPorPlano(plano.id);
      await Promise.all(existentes.map(e => itensSvc.deletar(e.id)));
      // PERF-N+1-003: creates paralelos
      await Promise.all(
        (itens || []).filter(it => it.natureza).map(it => itensSvc.criar(itemPayload(it, plano.id)))
      );
      if (tornandoVigente && outras.length > 0) await criarAditivoSeContratoVigente(plano.contrato_id, plano.id);
      return plano;
    } finally { setLoading(false); }
  };

  // W1.2: fail-open genuíno — cria a nova versão diretamente, sem passar
  // pelo WorkflowEngine (usado só quando o próprio WFE está indisponível,
  // nunca para contornar uma rejeição de negócio dele — ver criarNovaVersao,
  // BUGFIX-014).
  const criarNovaVersaoFailOpen = async (contratoId) => {
    // A0.3: via services
    const base = await planosSvc.buscarUltimaVersao(contratoId);
    if (!base) throw new Error('Não há versão anterior para este contrato.');
    const baseItens = await fetchItens(base.id);
    // GO-LIVE-BLOCKER-CRM-001 (achado crítico): rebaixar `base` para
    // 'substituido' ANTES de criar a nova como 'vigente' — mesma inversão
    // de ordem aplicada em `salvarPlano`/`ativarVersao` (índice único
    // parcial não permite 2 linhas 'vigente' simultâneas, nem no caminho
    // 100% sequencial). Resíduo de risco aceito e documentado: como este é
    // o caminho fail-open (WFE indisponível — já um fallback secundário,
    // sem o rollback transacional do workflow oficial), se o `create`
    // abaixo falhar por concorrência real de um TERCEIRO ator, `base` já
    // terá sido rebaixado sem uma nova versão vigente tomar seu lugar —
    // cenário raro (2 fail-opens concorrentes) e não pior do que o estado
    // de erro que already existia antes desta correção.
    await planosSvc.atualizar(base.id, { status: 'substituido', vigencia_fim: ontem() });
    let nova;
    try {
      nova = await planosSvc.criar({
        contrato_id: base.contrato_id, paciente_id: base.paciente_id,
        versao: (Number(base.versao) || 0) + 1, status: 'vigente', vigencia_inicio: hoje(),
        grau_complexidade: base.grau_complexidade, criticidade: base.criticidade, prioridade: base.prioridade,
        requisitos_assistenciais: base.requisitos_assistenciais || [], observacoes: base.observacoes || '', origem: 'versao',
      });
    } catch (createErr) {
      if (isUniqueConstraintViolation(createErr)) {
        throw new Error('Conflito de concorrência detectado: outra alteração já criou uma nova versão vigente para este contrato. Releia o plano atual e tente novamente.');
      }
      throw createErr;
    }
    await Promise.all(baseItens.map(it => itensSvc.criar(itemPayload(it, nova.id))));
    // `base` já era 'vigente' antes desta chamada — isto é sempre uma
    // substituição material (nunca a 1ª criação do plano do contrato).
    await criarAditivoSeContratoVigente(base.contrato_id, nova.id);
    return nova;
  };

  // W1.2: Cria a PRÓXIMA versão via WorkflowEngine.NOVA_VERSAO_PLANO.
  // Orquestra: buscar vigente → criar nova versão → substituir anterior → publicar evento.
  const criarNovaVersao = async (contratoId) => {
    setLoading(true);
    try {
      let resultado;
      try {
        const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
        resultado = await wfe.executar(WORKFLOW_IDS.NOVA_VERSAO_PLANO, { contratoId });
      } catch (infraErr) {
        // W1.2: fail-open — WFE genuinely indisponível (falha de import ou
        // exceção de infraestrutura antes de qualquer resposta estruturada
        // do motor) — cria diretamente.
        console.warn('[usePlanoAssistencial] WFE indisponível, usando create direto:', infraErr.message);
        return await criarNovaVersaoFailOpen(contratoId);
      }
      // BUGFIX-014 (achado registrado na CORREÇÃO 13, investigado nesta
      // correção): uma REJEIÇÃO DE NEGÓCIO legítima do workflow
      // (`resultado.ok === false`, ex.: WFE042 "Nenhum plano assistencial
      // vigente encontrado" quando o contrato não tem nenhum Plano com
      // status "vigente") NÃO deve cair no fail-open — o fallback manual
      // (`criarNovaVersaoFailOpen`) busca a MAIOR versão do contrato via
      // `planosSvc.buscarUltimaVersao`, que NÃO filtra por status, ao
      // contrário do workflow real (`buscarPlanoVigente`, que exige
      // `status="vigente"`). Antes desta correção, o `throw` abaixo caía no
      // MESMO catch do fail-open (try/catch único cobrindo tanto a chamada
      // ao WFE quanto esta rejeição) — clicar em "Nova versão" num contrato
      // sem nenhum plano vigente (ex.: o mais recente está "encerrado")
      // reativava SILENCIOSAMENTE esse plano encerrado, criando uma nova
      // versão "vigente" a partir dele, sem passar pelo rollback/transação
      // do WorkflowEngine. Agora a rejeição de negócio é propagada como erro
      // real para o usuário, igual a qualquer outra falha de validação.
      // `resultado.erro` já é a mensagem (string) — nunca `{mensagem}` (ver
      // workflowEngine/errorCodes.js `resultadoErro()`; mesmo padrão já
      // corrigido em useConverterProposta.js/useContratos.js/useGerarEscala.js).
      if (!resultado.ok) {
        throw new Error(resultado.erro || 'Falha ao criar nova versão do plano');
      }
      // BUGFIX-014: os campos de etapa (aqui `_novaVersao`) são mesclados
      // pelo WorkflowEngine dentro de `resultado.dados.contexto`, nunca em
      // `resultado.dados` direto (mesmo padrão de BUGFIX-013/useGerarEscala.js,
      // comprovado por workflowExecutor.operacional.test.js:356). Antes desta
      // correção, `resultado.dados?._novaVersao` era sempre `undefined`,
      // retornando `null` mesmo em sucesso real — sem impacto funcional
      // observável hoje (o único consumidor, PlanoAssistencialPage.jsx,
      // descarta o valor de retorno e apenas recarrega a lista), mas
      // corrigido para que o contrato do hook fique correto e não vire uma
      // armadilha para futuros consumidores.
      // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos.
      uiFeedbackService.avisosDeWorkflow(resultado);
      return resultado.dados?.contexto?._novaVersao ?? null;
    } finally { setLoading(false); }
  };

  // Duplica uma versão como RASCUNHO (não mexe na vigente).
  const duplicarVersao = async (planoId) => {
    setLoading(true);
    try {
      // A0.3: via services
      const base = await planosSvc.buscarPorId(planoId);
      const baseItens = await fetchItens(planoId);
      const versao = await proximaVersao(base.contrato_id);
      const nova = await planosSvc.criar({
        contrato_id: base.contrato_id, paciente_id: base.paciente_id, versao, status: 'rascunho', vigencia_inicio: hoje(),
        grau_complexidade: base.grau_complexidade, criticidade: base.criticidade, prioridade: base.prioridade,
        requisitos_assistenciais: base.requisitos_assistenciais || [], observacoes: base.observacoes || '', origem: 'duplicacao',
      });
      // PERF-N+1-004: creates paralelos
      await Promise.all(baseItens.map(it => itensSvc.criar(itemPayload(it, nova.id))));
      return nova;
    } finally { setLoading(false); }
  };

  // A0.3: via services. GO-LIVE-BLOCKER-CRM-001: rebaixar outras vigentes
  // ANTES de promover esta para 'vigente' (mesma inversão de ordem de
  // `salvarPlano` — índice único parcial, migration 180).
  const ativarVersao = async (plano) => {
    const outras = await demoverOutrasVigentes(plano.contrato_id, plano.id);
    await planosSvc.atualizar(plano.id, { status: 'vigente', vigencia_inicio: plano.vigencia_inicio || hoje() });
    if (outras.length > 0) await criarAditivoSeContratoVigente(plano.contrato_id, plano.id);
  };

  const encerrarVersao = async (planoId) =>
    planosSvc.atualizar(planoId, { status: 'encerrado', vigencia_fim: hoje() });

  const deletePlano = async (planoId) => planosSvc.deletar(planoId);

  return { loading, fetchPlanos, fetchItens, proximaVersao, salvarPlano, criarNovaVersao, duplicarVersao, ativarVersao, encerrarVersao, deletePlano };
};
