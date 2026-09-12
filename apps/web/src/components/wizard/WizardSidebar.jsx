import React from 'react';
import { cn } from '@/lib/utils';

/**
 * WizardSidebar — painel lateral permanente de resumo contextual (item do
 * pedido original: "evita que o usuário se perca durante o preenchimento").
 *
 * Generaliza o padrão `Recap` que já existia, duplicado inline, dentro do
 * `VisitaTecnicaWizard.jsx` — mesma ideia (lista label/valor, oculta o que
 * está vazio), agora como peça reutilizável do Wizard Design System.
 *
 * Uso: `<WizardLayout sidebar={<WizardSidebar title="Resumo" items={itens} />}>`.
 * Só aparece em telas `lg:` para cima (`hidden lg:block`) — em telas
 * pequenas o resumo tomaria o espaço do formulário; o usuário já vê o que
 * preencheu na própria etapa.
 *
 * @param {string} [title='Resumo']
 * @param {Array<{label:string, value:React.ReactNode}>} items — só os
 *   itens com `value` truthy são exibidos (mesma regra do `Recap` original).
 * @param {React.ReactNode} [footer] — ex.: status/badge fixo no rodapé do painel.
 */
const WizardSidebar = ({ title = 'Resumo', items = [], footer, className }) => {
  const preenchidos = items.filter((i) => i.value != null && i.value !== '');
  return (
    <aside className={cn('hidden lg:flex lg:flex-col w-64 shrink-0 border-l pl-4 space-y-3', className)}>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h4>
      <div className="space-y-2.5 text-sm overflow-y-auto">
        {preenchidos.length === 0 && (
          <p className="text-muted-foreground text-xs">Nenhum dado preenchido ainda.</p>
        )}
        {preenchidos.map((item) => (
          <div key={item.label}>
            <p className="text-[11px] text-muted-foreground">{item.label}</p>
            <p className="font-medium leading-snug">{item.value}</p>
          </div>
        ))}
      </div>
      {footer && <div className="pt-2 border-t">{footer}</div>}
    </aside>
  );
};

export default WizardSidebar;
