import { useState, useEffect, useCallback, useRef } from 'react';
import { runCriticalChecksOnly, countBySeverity } from '@/services/systemHealthService';
import { useAlertas } from './useAlertas';

/**
 * useHeaderStatusCounts.js — HDR-STATUS (2026-08-01).
 *
 * Alimenta os dois botões de status do Smart Header (Saúde do Sistema /
 * Alertas) com contagens de itens CRÍTICOS apenas.
 *
 * Decisões (aprovadas pelo usuário antes da implementação):
 *   - Intervalo de atualização: 10 minutos (pergunta feita via
 *     AskUserQuestion; o usuário escolheu "A cada 10 minutos"). Roda uma
 *     vez ao montar e depois a cada 10min em background — NÃO é atrelado à
 *     navegação entre páginas (rodar o audit a cada troca de rota seria
 *     caro demais, ver comentário de `runCriticalChecksOnly` em
 *     systemHealthService.js).
 *   - Saúde do Sistema: usa `runCriticalChecksOnly()` (4 dos 16 checks,
 *     os únicos com `severity: 'critico'`) + `countBySeverity(...).critico`
 *     — reaproveita 100% a lógica existente de SystemHealthPage.jsx, sem
 *     duplicar regra de negócio.
 *   - Alertas: usa `getAlertasCount()` (já existente, PERF-004, bounded por
 *     status=ativo) e soma apenas os 3 tipos marcados `tone: 'critical'`
 *     em AlertaSummaryCards.jsx (pagamento_cuidadora, recebimento_cliente,
 *     escala_sem_cobertura) — mesma fonte de verdade de "o que é crítico"
 *     usada na página de Alertas, sem inventar uma nova classificação.
 *
 * Falhas de rede/consulta são capturadas e ignoradas silenciosamente (o
 * contador simplesmente não atualiza naquele ciclo) — nunca deve quebrar o
 * Header.
 */
const INTERVALO_MS = 10 * 60 * 1000; // 10 minutos — decisão do usuário (2026-08-01)
const TIPOS_ALERTA_CRITICO = ['pagamento_cuidadora', 'recebimento_cliente', 'escala_sem_cobertura'];

export function useHeaderStatusCounts() {
  const { getAlertasCount } = useAlertas();
  const [saudeCriticos, setSaudeCriticos] = useState(0);
  const [alertasCriticos, setAlertasCriticos] = useState(0);
  const montadoRef = useRef(true);

  const atualizarSaude = useCallback(async () => {
    try {
      const findings = await runCriticalChecksOnly();
      if (!montadoRef.current) return;
      setSaudeCriticos(countBySeverity(findings).critico || 0);
    } catch (e) {
      console.warn('[useHeaderStatusCounts] falha ao verificar saúde crítica (ignorando):', e?.message);
    }
  }, []);

  const atualizarAlertas = useCallback(async () => {
    try {
      const counts = await getAlertasCount();
      if (!montadoRef.current) return;
      const total = TIPOS_ALERTA_CRITICO.reduce((soma, tipo) => soma + (counts?.[tipo] || 0), 0);
      setAlertasCriticos(total);
    } catch (e) {
      console.warn('[useHeaderStatusCounts] falha ao contar alertas críticos (ignorando):', e?.message);
    }
  }, [getAlertasCount]);

  useEffect(() => {
    montadoRef.current = true;
    atualizarSaude();
    atualizarAlertas();
    const id = setInterval(() => {
      atualizarSaude();
      atualizarAlertas();
    }, INTERVALO_MS);
    return () => {
      montadoRef.current = false;
      clearInterval(id);
    };
  }, [atualizarSaude, atualizarAlertas]);

  return { saudeCriticos, alertasCriticos };
}
