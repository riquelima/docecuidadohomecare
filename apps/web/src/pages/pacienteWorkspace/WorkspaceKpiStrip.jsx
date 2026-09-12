/**
 * WorkspaceKpiStrip — faixa de KPIs persistente, visível em qualquer aba
 * (diretriz da Fase B). Carrega 1x ao montar a página (não depende de qual
 * aba está ativa) e usa buscas enxutas — mês corrente apenas, não os 6
 * meses da aba Financeiro.
 *
 * Pendência documentada: "Próxima Supervisão" não tem fonte de dados hoje
 * (não existe collection/serviço de supervisões no sistema) — exibido como
 * "—" propositalmente, em vez de fabricar um valor. Fica para quando o
 * módulo de Supervisões existir.
 *
 * Fase B.1 (homologação e correções, 2026-07-14):
 *  - achado #1: o atendimento de hoje não é mais buscado aqui — vem por
 *    prop (`atendimentoHoje`), buscado 1x em `PacienteWorkspacePage` e
 *    compartilhado com `WorkspaceSidebar` (mesma consulta, antes duplicada).
 *  - achado #3: erro de rede nos KPIs restantes (receita/margem/próximo
 *    faturamento) agora mostra "Falha ao carregar" em vez de aparecer como
 *    zero/traço (que parecia dado real). Este componente não é uma "aba"
 *    (é chrome persistente), então o indicador é inline e compacto — o
 *    `ErrorMessage` de card inteiro (usado nas abas) não caberia aqui.
 */
import React, { useEffect, useState, useCallback } from 'react';
import { Skeleton } from '@/design-system';
import { TrendingUp, Percent, Stethoscope, Receipt, CalendarCheck, RotateCw } from 'lucide-react';
import * as atendSvc from '@/services/atendimentosService'; // A0.3: DAL
import { contratos as contratosSvc } from '@/services/contratosService'; // A0.3: DAL
import { configFaturamento as cfSvc } from '@/services/financeiroService'; // A0.3: DAL
import { formatCurrency } from '@/lib/formatters';
import { format, startOfMonth, endOfMonth } from 'date-fns';

function proximaData(diaVencimento) {
  if (!diaVencimento) return null;
  const hoje = new Date();
  const dia = Number(diaVencimento);
  let alvo = new Date(hoje.getFullYear(), hoje.getMonth(), dia);
  if (alvo < hoje) alvo = new Date(hoje.getFullYear(), hoje.getMonth() + 1, dia);
  return alvo;
}

const WorkspaceKpiStrip = ({ paciente, atendimentoHoje, onRetryAtendimentoHoje }) => {
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(false);
  const [kpis, setKpis] = useState(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro(false);
    try {
      const inicio = startOfMonth(new Date());
      const fim = endOfMonth(new Date());

      const [atendimentosMes, contratosPaciente] = await Promise.all([
        atendSvc.listar(200, {
          filter: `paciente_id = "${paciente.id}" && data >= "${format(inicio, 'yyyy-MM-dd')} 00:00:00" && data <= "${format(fim, 'yyyy-MM-dd')} 23:59:59"`,
        }),
        contratosSvc.listar({ filter: `paciente_id = "${paciente.id}"`, sort: '-created' }),
      ]);

      const receita = atendimentosMes.reduce((s, a) => s + (a.faturamento || 0), 0);
      const custo = atendimentosMes.reduce((s, a) => s + (a.custo_total || 0), 0);
      const margem = receita > 0 ? ((receita - custo) / receita) * 100 : 0;

      let proximoFaturamento = null;
      const contratoVigente = contratosPaciente.find((c) => c.status === 'vigente') || contratosPaciente[0];
      if (contratoVigente) {
        const cfs = await cfSvc.listar({ filter: `contrato_id = "${contratoVigente.id}"` });
        if (cfs?.[0]?.dia_vencimento) proximoFaturamento = proximaData(cfs[0].dia_vencimento);
      }

      setKpis({ receita, margem, proximoFaturamento });
    } catch (e) {
      console.error('[WorkspaceKpiStrip]', e);
      setErro(true);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paciente.id]);

  useEffect(() => { carregar(); }, [carregar]);

  const escalaHojeValue = () => {
    if (atendimentoHoje?.status === 'carregando') return null;
    if (atendimentoHoje?.status === 'erro') return 'erro';
    const reg = atendimentoHoje?.dados;
    return reg ? (reg.cuidadora_diurno_id || reg.cuidadora_noturno_id ? 'Coberta' : 'Sem cobertura') : 'Não gerada';
  };
  const escalaHoje = escalaHojeValue();

  const items = [
    { label: 'Receita (mês)', value: loading ? null : (erro ? 'erro' : formatCurrency(kpis?.receita || 0)), icon: TrendingUp },
    { label: 'Margem (mês)', value: loading ? null : (erro ? 'erro' : `${(kpis?.margem || 0).toFixed(1)}%`), icon: Percent },
    { label: 'Próxima Supervisão', value: '—', icon: Stethoscope },
    { label: 'Próximo Faturamento', value: loading ? null : (erro ? 'erro' : (kpis?.proximoFaturamento ? format(kpis.proximoFaturamento, 'dd/MM') : '—')), icon: Receipt },
    { label: 'Escala de Hoje', value: escalaHoje, icon: CalendarCheck, onRetry: escalaHoje === 'erro' ? onRetryAtendimentoHoje : null },
  ];

  return (
    <div className="border-b bg-muted/20 px-4 py-2.5 flex flex-wrap gap-x-6 gap-y-2">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-2">
          <item.icon className="h-3.5 w-3.5 text-muted-foreground" />
          <div>
            <p className="text-[10px] text-muted-foreground leading-none">{item.label}</p>
            {item.value === null ? (
              <Skeleton delay={0} className="h-3.5 w-14 mt-1" />
            ) : item.value === 'erro' ? (
              <button
                type="button"
                onClick={item.onRetry || carregar}
                className="flex items-center gap-1 text-xs font-medium text-destructive hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
                title="Falha ao carregar — clique para tentar novamente"
              >
                <RotateCw className="h-3 w-3" /> Falha
              </button>
            ) : (
              <p className="text-xs font-semibold text-foreground leading-tight">{item.value}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default WorkspaceKpiStrip;
