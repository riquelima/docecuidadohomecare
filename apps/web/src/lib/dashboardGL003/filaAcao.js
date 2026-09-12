/**
 * lib/dashboardGL003/filaAcao.js — GL-003 (2026-08-24).
 *
 * Módulo PURO (zero IO) que transforma a contagem por tipo já real de
 * `alertasService.contarAtivosPorTipo` (via `useAlertas().getAlertasCount()`)
 * na "Fila de Ação" do Operacional / alertas resumidos de "Minha Empresa
 * Hoje" (handoff §2/§3). Mesma fonte para os dois — "mesma verdade dos
 * dados, perspectivas diferentes" (princípio central do handoff): o
 * Operacional detalha todos os tipos com contagem > 0, "Hoje" mostra só os
 * 2-3 de maior severidade.
 *
 * Rota de destino: `/alertas?tipo=<tipo>` — única rota real confirmada por
 * auditoria (`AlertasPage.jsx` não tinha nenhum mapa tipo→rota específica;
 * a Central de Alertas em si é a rota real e já aceita filtro por tipo,
 * agora também via query string — ver `AlertasPage.jsx`).
 */
import { TIPOS_ALERTA, severidadeParaTipoAlerta } from '@/lib/alertEngine/tiposAlerta.js';
import { SEVERIDADE_ORDEM } from '@/lib/alertEngine/AlertEngine.js';

const SEVERIDADE_LABEL = Object.freeze({ critica: 'Crítico', alta: 'Alto', media: 'Médio', baixa: 'Baixo' });

/**
 * @param {Record<string, number>} contagemPorTipo — retorno de `getAlertasCount()`
 * @returns {Array<{tipo, severidade, severidadeLabel, titulo, quantidade, rota}>}
 *   ordenado por severidade (mais grave primeiro), só tipos com quantidade > 0.
 */
export function montarFilaAcao(contagemPorTipo = {}) {
  return Object.entries(contagemPorTipo)
    .filter(([, qtd]) => qtd > 0)
    .map(([tipo, quantidade]) => {
      const severidade = severidadeParaTipoAlerta(tipo);
      return {
        tipo,
        severidade,
        severidadeLabel: SEVERIDADE_LABEL[severidade] || 'Médio',
        titulo: TIPOS_ALERTA[tipo]?.label || 'Alerta',
        quantidade,
        rota: `/alertas?tipo=${encodeURIComponent(tipo)}`,
      };
    })
    .sort((a, b) => (SEVERIDADE_ORDEM[a.severidade] ?? 2) - (SEVERIDADE_ORDEM[b.severidade] ?? 2) || b.quantidade - a.quantidade);
}

/** Total de itens na fila — soma das quantidades (não conta "tipos", conta "itens"). */
export function totalFilaAcao(fila = []) {
  return fila.reduce((s, f) => s + f.quantidade, 0);
}
