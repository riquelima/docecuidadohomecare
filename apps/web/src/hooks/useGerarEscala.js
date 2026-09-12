
import { useState } from 'react';
import { format, addDays, getISOWeek } from 'date-fns';
// A0.3: import pb removido — hook usa apenas WorkflowEngine
import { useEscalaPadrao } from './useEscalaPadrao';
import { WEEKDAY_KEYS, getGradeDoPacienteAsync, acharVinculo, resolverCustoPlantao, faturamentoDiarioPaciente } from '@/lib/escalaShared';
// M1: EscalaEngine — preload em background ao montar o hook (aquece o cache)
import { ensureLoaded } from '@/services/escalaEngineService';
import { uiFeedbackService } from '@/lib/uiFeedbackService';
// M2: EscalaValidator — gate obrigatório antes de qualquer geração
import {
  validarPacienteParaGeracao,
  validarPeriodoGeracao,
  primeiroErroMensagem,
} from '@/services/escalaEngineService';
// M3: OperationalStateEngine — gate de estado operacional (antes do EscalaValidator)
import { podeGerarEscala } from '@/services/operationalStateService';
// M4: DomainEvents — publicação fire-and-forget após geração bem-sucedida
import { eventBus, escalaGerada } from '@/lib/domainEvents';
// F1.1: FIN-003 snapshot do lucro no atendimento → calcMargemBruta
import { calcMargemBruta } from '@/services/financialService';
// F2.1: CoverageEngine — conflito de cuidadoras centralizado (COV-003)
import { construirMapaAlocadas, verificarConflitoMapa } from '@/services/coverageService';


export const useGerarEscala = () => {
  const [loading, setLoading] = useState(false);
  const { getByPaciente } = useEscalaPadrao();

  // M1: aquece o cache do EscalaEngine na primeira montagem do hook
  // (sem await: fire-and-forget — não bloqueia nada)
  ensureLoaded().catch(() => {});

  // W1.1 — Thin wrapper do WorkflowEngine para geração por Escala Padrão.
  // A lógica de geração foi extraída para EscalaEngine.gerarPayloadsAtendimento
  // e é orquestrada pelo WorkflowEngine via GERACAO_ESCALA_PADRAO.
  // Interface pública inalterada — GerarEscalaModal não precisa de atualização.
  const gerarEscala = async (pacienteId, startDate, endDate) => {
    setLoading(true);
    try {
      const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');

      const resultado = await wfe.executar(WORKFLOW_IDS.GERACAO_ESCALA_PADRAO, {
        pacienteId,
        startDate,
        endDate,
      });

      // BUGFIX-013 (BUG-E2E-005): `resultado.erro` do WorkflowEngine é
      // sempre uma STRING (ver workflowEngine/errorCodes.js `resultadoErro()`),
      // nunca `{mensagem}` — `resultado.erro?.mensagem` era sempre undefined
      // e escondia a causa real do erro atrás do texto genérico. Mesmo
      // padrão já corrigido em useConverterProposta.js/useContratos.js.
      if (!resultado.ok) {
        return { erro: resultado.erro || 'Falha na geração de escala' };
      }

      // BUGFIX-013 (BUG-E2E-005): os campos de etapa (_gerados/_pulados/
      // _conflitos/_erros) são mesclados pelo WorkflowEngine dentro de
      // `resultado.dados.contexto`, NUNCA direto em `resultado.dados`
      // (ver workflowExecutor.js `executarWorkflow()`, retorno final, e
      // `_executarEtapa()` que faz `atualizarContexto(ctxNext, resultado.dados)`
      // — comprovado por workflowExecutor.operacional.test.js:356). Ler
      // `resultado.dados._gerados` sempre caía no fallback `?? 0`/`?? []`,
      // então o toast de "Gerar Escala" mostrava sempre "0 atendimento(s)
      // gerado(s)!" mesmo com sucesso real. runId também vinha de um campo
      // (`resultado.runId`) que nunca existiu — o real é
      // `resultado.dados.workflowRunId`.
      // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos.
      // O painel do GerarEscalaModal já mostra `pulados`/`conflitos`, então
      // aqui não há duplicação e sim complemento: quando uma etapa DEGRADA
      // (ex.: o mapa de alocadas volta vazio) o PRÉ-CHECK em memória é
      // desligado e a contagem exibida passa a subestimar os conflitos. A
      // proteção real não some — `pb_hooks/bloqueio-conflito-escala.pb.js`
      // continua recusando os conflitantes na gravação —, mas o número na
      // tela deixa de ser confiável, e o aviso é o único sinal disso.
      uiFeedbackService.avisosDeWorkflow(resultado);
      const d = resultado.dados?.contexto || {};
      return {
        gerados:   d._gerados   ?? 0,
        pulados:   d._pulados   ?? 0,
        conflitos: d._conflitos ?? [],
        erros:     d._erros     ?? [],
        runId:     resultado.dados?.workflowRunId,
      };
    } catch (err) {
      return { erro: err.message };
    } finally {
      setLoading(false);
    }
  };

  // ── Geração POR ALOCAÇÕES ──────────────────────────────────────────────
  // W1.2: thin wrapper do WorkflowEngine para geração por Alocações.
  // Lógica pura em EscalaEngine.gerarPayloadsAtendimentoPorAlocacoes.
  const gerarEscalaPorAlocacoes = async (pacienteId, startDate, endDate) => {
    setLoading(true);
    try {
      const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
      const resultado = await wfe.executar(WORKFLOW_IDS.GERACAO_ESCALA_ALOCACOES, {
        pacienteId, startDate, endDate,
      });
      // BUGFIX-013 (BUG-E2E-005): ver nota em gerarEscala() acima —
      // `resultado.erro` já é a mensagem (string), não `{mensagem}`.
      if (!resultado.ok) {
        return { erro: resultado.erro || 'Falha na geração por alocações' };
      }
      // BUGFIX-013 (BUG-E2E-005): ver nota em gerarEscala() acima — os
      // campos de etapa vêm em `resultado.dados.contexto`, não em
      // `resultado.dados` diretamente.
      // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos.
      // O painel do GerarEscalaModal já mostra `pulados`/`conflitos`, então
      // aqui não há duplicação e sim complemento: quando uma etapa DEGRADA
      // (ex.: o mapa de alocadas volta vazio) o PRÉ-CHECK em memória é
      // desligado e a contagem exibida passa a subestimar os conflitos. A
      // proteção real não some — `pb_hooks/bloqueio-conflito-escala.pb.js`
      // continua recusando os conflitantes na gravação —, mas o número na
      // tela deixa de ser confiável, e o aviso é o único sinal disso.
      uiFeedbackService.avisosDeWorkflow(resultado);
      const d = resultado.dados?.contexto || {};
      return {
        gerados:   d._gerados   ?? 0,
        pulados:   d._pulados   ?? 0,
        conflitos: d._conflitos ?? [],
        erros:     d._erros     ?? [],
        runId:     resultado.dados?.workflowRunId,
      };
    } catch (err) {
      return { erro: err.message };
    } finally {
      setLoading(false);
    }
  };

  // W1.2: thin wrapper do WorkflowEngine para geração por Plano Assistencial.
  // Lógica pura em EscalaEngine.gerarPayloadsAtendimentoPorPlano.
  const gerarEscalaPorPlano = async (pacienteId, startDate, endDate) => {
    setLoading(true);
    try {
      const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
      const resultado = await wfe.executar(WORKFLOW_IDS.GERACAO_ESCALA_PLANO, {
        pacienteId, startDate, endDate,
      });
      // BUGFIX-013 (BUG-E2E-005): ver nota em gerarEscala() acima —
      // `resultado.erro` já é a mensagem (string), não `{mensagem}`.
      if (!resultado.ok) {
        return { erro: resultado.erro || 'Falha na geração por plano assistencial' };
      }
      // BUGFIX-013 (BUG-E2E-005): ver nota em gerarEscala() acima — os
      // campos de etapa vêm em `resultado.dados.contexto`, não em
      // `resultado.dados` diretamente.
      // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos.
      // O painel do GerarEscalaModal já mostra `pulados`/`conflitos`, então
      // aqui não há duplicação e sim complemento: quando uma etapa DEGRADA
      // (ex.: o mapa de alocadas volta vazio) o PRÉ-CHECK em memória é
      // desligado e a contagem exibida passa a subestimar os conflitos. A
      // proteção real não some — `pb_hooks/bloqueio-conflito-escala.pb.js`
      // continua recusando os conflitantes na gravação —, mas o número na
      // tela deixa de ser confiável, e o aviso é o único sinal disso.
      uiFeedbackService.avisosDeWorkflow(resultado);
      const d = resultado.dados?.contexto || {};
      return {
        gerados:   d._gerados   ?? 0,
        pulados:   d._pulados   ?? 0,
        conflitos: d._conflitos ?? [],
        erros:     d._erros     ?? [],
        runId:     resultado.dados?.workflowRunId,
      };
    } catch (err) {
      return { erro: err.message };
    } finally {
      setLoading(false);
    }
  };


  return { loading, gerarEscala, gerarEscalaPorAlocacoes, gerarEscalaPorPlano };
};
