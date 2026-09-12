/**
 * Empty — família 7 da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Fase Feedback (construção) · `API_REFERENCE.md` §7.
 *
 * Objetivo: indicar "não há nada aqui ainda" dentro de um espaço que já tem
 * dono — uma célula de tabela, um painel, um widget, um card. É o irmão
 * EMBUTÍVEL do `EmptyCard` (Card §7m): mesmos tokens de título/texto, sem a
 * superfície do Card e sem o gradiente quiet (exclusivo do `EmptyCard`).
 *
 * Diferença deliberada em relação ao `EmptyCard`:
 *   • `action` é OPCIONAL aqui — o levantamento da Fase Feedback (2026-07-29)
 *     mostrou que nenhum dos 9 usos reais do `Empty` legado tinha botão de
 *     próximo passo; são indicadores secundários, não a primeira tela.
 *   • sem borda, sem raio, sem fundo — quem hospeda já tem essas três coisas.
 *
 * O que NÃO muda: o título continua nomeando o que aconteceu, não a
 * ausência — "Sem dados" e variações disparam aviso em desenvolvimento,
 * mesma régua do `EmptyCard` (Cap. 5).
 */
import { forwardRef } from 'react';
import { EMPTY_ICONE, EMPTY_ICONE_TONS, EMPTY_PILHA, EMPTY_TEXTO, EMPTY_TITULO, cx } from './Empty.classes.js';

const avisar = (condicao, mensagem) => {
  if (condicao && import.meta.env?.DEV) {
    console.warn(`[design-system/Empty] ${mensagem}`);
  }
};

/**
 * @type {React.ForwardRefExoticComponent<import('./Empty.types').EmptyProps>}
 */
const Empty = forwardRef(function Empty(
  { icon, title, description, action, tone = 'neutral', className, ...rest },
  ref,
) {
  avisar(
    /^(sem dados|nenhum dado|vazio)$/i.test(String(title ?? '')),
    `"${title}" nomeia a ausência, não o que aconteceu. Prefira "Nenhum documento encontrado" a "Sem dados".`,
  );

  return (
    <div {...rest} ref={ref} className={cx(EMPTY_PILHA, className)}>
      {icon && (
        <span aria-hidden="true" className={cx(EMPTY_ICONE, EMPTY_ICONE_TONS[tone])}>
          {icon}
        </span>
      )}
      <strong className={EMPTY_TITULO}>{title}</strong>
      {description && <span className={EMPTY_TEXTO}>{description}</span>}
      {action}
    </div>
  );
});

export { Empty };
