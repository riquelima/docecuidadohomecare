/**
 * FinancialProvider.js — Busca Global, categoria "Financeiro" (Fase 1 →
 * HOTFIX ranking).
 *
 * Escopo desta Fase — decisão deliberada (ver nota de escopo em
 * `SchedulesProvider.js`, mesmo raciocínio de cautela com dado financeiro):
 * a especificação pede busca por "competências, lotes, pagamentos,
 * faturamentos". `competencias` é uma entidade nomeável e estável (período +
 * status) — busca segura e direta. `pagamentos`/`recebimentos` já são
 * batches vinculados 1:1 a uma Competência (nunca um registro "solto"
 * pesquisável por si — a regra de negócio deste projeto proíbe
 * duplicação/contagem solta de valores financeiros); expor busca textual
 * neles sem uma revisão de UX de para onde cada resultado deveria levar
 * arriscaria sugerir uma ação (abrir um pagamento avulso) que não existe no
 * fluxo real do sistema. Por isso a Fase 1 cobre `competencias` — a âncora
 * central do módulo financeiro (Fluxo de Caixa, Conferência, Pagamentos e
 * Recebimentos são todos filtrados A PARTIR de uma competência) — e fica
 * registrado aqui como extensão natural de Fase 2 (Busca Inteligente) incluir
 * pagamentos/recebimentos/faturamento com o destino de navegação correto.
 *
 * RBAC: MODULES.FINANCEIRO (mesmo módulo da rota /competencias em roles.js).
 *
 * HOTFIX (ranking) — troca de `bestFieldScore` por `rankMatch`: label da
 * competência = "título" (tiers 5/4), status = keyword (tier 1).
 */
import { MODULES, canReadModule } from '@/lib/permissions';
import { competencias } from '@/services/financeiroService';
import { rankMatch } from '../rankMatch';
import { createDatasetCache } from './datasetCache';

const dataset = createDatasetCache(() => competencias.listar());

function formatarPeriodo(competencia) {
  const inicio = competencia.data_inicio ? String(competencia.data_inicio).slice(0, 10) : null;
  const fim = competencia.data_fim ? String(competencia.data_fim).slice(0, 10) : null;
  if (inicio && fim) return `${inicio} — ${fim}`;
  return inicio || fim || 'Competência';
}

export const FinancialProvider = {
  id: 'financeiro',
  label: 'Financeiro',
  icon: 'DollarSign',
  isAllowed: (role) => canReadModule(role, MODULES.FINANCEIRO),

  // Fase 1.1 — "preload dos providers após login" (ver PatientsProvider.js).
  preload: () => dataset.preload(),

  async search(normalizedQuery, { limit = 10 } = {}) {
    const lista = await dataset.get();
    return lista
      .map((competencia) => {
        const label = competencia.nome || competencia.label || formatarPeriodo(competencia);
        return {
          competencia,
          label,
          ...rankMatch(normalizedQuery, {
            title: label,
            // Fase 1.1 — âncora de sinônimo (ex.: "fatura" → "financeiro"; ver PatientsProvider.js).
            keywords: [competencia.status, 'financeiro'],
          }),
        };
      })
      .filter((entry) => entry.tier > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ competencia, label, score }) => ({
        id: competencia.id,
        type: 'financeiro',
        title: label,
        subtitle: competencia.status ? `Competência · ${competencia.status}` : 'Competência',
        route: '/competencias',
        score,
      }));
  },
};

export default FinancialProvider;
