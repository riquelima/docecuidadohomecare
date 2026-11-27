import React from 'react';
import { IndicatorCard } from '@/components/ui/indicator-card';

/**
 * IndicadoresModulo — grid de indicadores contextuais ao módulo aberto.
 *
 * TASK-HML-007+ (refatoração dos cards do Comercial): substitui indicadores
 * genéricos por um contrato simples — cada página passa uma lista de
 * descritores já calculados (ver `@/lib/indicadoresComercial.js`) e este
 * componente só renderiza, usando sempre o mesmo `IndicatorCard`. Adicionar
 * uma métrica nova (tempo médio por etapa, valor por etapa, taxa de conversão
 * específica) é só acrescentar mais um descritor no array — nunca exige
 * mudar este componente nem o `IndicatorCard`.
 *
 * @param {{ key:string, label:string, valor:any, valorFormatado?:string, icone?:string, tom?:'default'|'positivo'|'negativo'|'primario', filtro?:string }[]} indicadores
 *   `filtro` (2026-08-23, clique-para-filtrar — ver `lib/indicadoresComercial.js`)
 *   é OPCIONAL: só os descritores que mapeiam 1:1 pra um valor de filtro real
 *   (ex. `status === 'ganho'`) o carregam. Descritores sem `filtro` (ex.
 *   "Total de Leads", "Taxa de Conversão") continuam puramente informativos.
 * @param {boolean} [compact] — TASK-HML-007+: cards menores, sempre em UMA
 * única linha (Leads/Propostas/Contratos), independente da quantidade de
 * indicadores — `grid-flow-col auto-cols-fr` divide a largura disponível
 * igualmente entre as colunas, ao contrário do grid fixo (sm:2/lg:4) usado
 * no modo não-compacto, que quebra linha quando há mais de 4 indicadores.
 * @param {string} [filtroAtivo] — valor do filtro de status atualmente
 *   aplicado na página (ex. `status` de Leads/Propostas/Contratos). Decide
 *   qual card recebe o anel de seleção — mesmo mecanismo de
 *   `AlertaSummaryCards.jsx`/`PendenciasPage.jsx`.
 * @param {(valor:string) => void} [onSelecionarFiltro] — chamado com
 *   `ind.filtro` do card clicado (ou `'todos'` se já era o ativo — clique
 *   de novo desliga o filtro, mesmo padrão dos outros cards clicáveis do
 *   sistema). Omitido = nenhum card desta grade fica clicável, comportamento
 *   idêntico a antes desta extensão.
 * @param {() => void} [onLimparFiltros] — (2026-08-23, pedido do usuário:
 *   "quando eu apertar no card total de leads, funcionar como um limpar
 *   filtros") chamado quando um descritor com `resetar: true` (ex. "Total de
 *   Leads"/"Total de Contratos") é clicado, em vez do toggle de `filtro`.
 *   Reaproveita a função `limparFiltros` que a própria página já expõe pro
 *   botão "Limpar Filtros" do header — nenhuma lógica nova de reset, só um
 *   segundo gatilho pra mesma ação. Card "resetar" nunca mostra o anel de
 *   seleção (não representa um estado de filtro único, é uma ação).
 */
export const IndicadoresModulo = React.memo(({ indicadores = [], className = '', compact = false, filtroAtivo, onSelecionarFiltro, onLimparFiltros }) => (
  <div className={compact
    ? `grid grid-cols-2 sm:grid-cols-3 lg:grid-flow-col lg:auto-cols-fr gap-2 ${className}`
    : `grid gap-4 sm:grid-cols-2 lg:grid-cols-4 ${className}`
  }>
    {indicadores.map(ind => {
      const ehReset = ind.resetar === true && typeof onLimparFiltros === 'function';
      const filtravel = !ehReset && ind.filtro !== undefined && typeof onSelecionarFiltro === 'function';
      const clicavel = ehReset || filtravel;
      return (
        <IndicatorCard
          key={ind.key}
          label={ind.label}
          value={ind.valorFormatado ?? ind.valor}
          icon={ind.icone}
          tone={ind.tom}
          compact={compact}
          tooltip={ind.tooltip}
          active={filtravel && filtroAtivo === ind.filtro}
          onClick={ehReset ? onLimparFiltros : (filtravel ? () => onSelecionarFiltro(filtroAtivo === ind.filtro ? 'todos' : ind.filtro) : undefined)}
        />
      );
    })}
  </div>
));
IndicadoresModulo.displayName = 'IndicadoresModulo';

export default IndicadoresModulo;
