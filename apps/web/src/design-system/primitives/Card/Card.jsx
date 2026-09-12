/**
 * Card — família 4 da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Cap. 5 / `API_REFERENCE.md` §4.
 *
 * Objetivo: agrupar informação que é lida junta.
 *
 * REGRAS DURAS
 *   • card não define margem externa — espaçamento é do container;
 *   • card **não aninha** card;
 *   • um assunto por card;
 *   • no máximo uma ação no cabeçalho;
 *   • **sem sombra** — elevação estrutural vem de borda (Fundação 2.7).
 *
 * Sombra para separar cards adjacentes é exatamente o que o Cap. 5 proíbe: se
 * dois cards precisam de sombra para se distinguir, o problema é o
 * espaçamento do container, não o card.
 */
import { createContext, forwardRef, useContext } from 'react';
import {
  CARD_BASE,
  CARD_BODY,
  CARD_FOOTER,
  CARD_HEADER,
  CARD_HEADER_DESCRICAO,
  CARD_HEADER_EMPILHADO,
  CARD_HEADER_PILHA,
  CARD_HEADER_TITULO,
  CARD_INFORMATIVO,
  CARD_INTERATIVO,
  CARD_RAIO,
  CARD_RAIO_FLUTUANTE,
  cx,
} from './Card.classes.js';

const CardContext = createContext(false);

const avisar = (condicao, mensagem) => {
  if (condicao && import.meta.env?.DEV) {
    console.warn(`[design-system/Card] ${mensagem}`);
  }
};

/**
 * @type {React.ForwardRefExoticComponent<import('./Card.types').CardProps>}
 */
const Card = forwardRef(function Card(
  { floating = false, interactive = false, disabled = false, className, onClick, children, ...rest },
  ref,
) {
  const dentroDeCard = useContext(CardContext);

  avisar(
    dentroDeCard,
    'card dentro de card. Um assunto por card (Cap. 5) — se há dois assuntos, há dois cards irmãos, não aninhados.',
  );
  avisar(
    interactive && typeof onClick !== 'function',
    'interactive sem onClick: um card marcado como interativo sem ação não faz sentido.',
  );

  // `interactive` (Wave 8b): torna o card operável por teclado — mesma regra
  // do `KpiCard` (Cap. 14, qualquer alvo clicável precisa ser operável por
  // teclado, não só o card de KPI). Sem `interactive`, `onClick` continua
  // passando direto por `...rest` como sempre — retrocompatível por
  // construção, não por cuidado.
  //
  // `disabled` (CORREÇÃO, 2026-08-16): "estado desabilitado deve ser
  // reconhecível" — um card `disabled` nunca vira alvo clicável de verdade,
  // mesmo que `interactive`/`onClick` tenham sido passados por engano ou por
  // um estado transitório do chamador (ex.: ação bloqueada até um pré-
  // requisito ser cumprido).
  const ehInterativo = interactive && !disabled && typeof onClick === 'function';

  const interativo = ehInterativo
    ? {
        onClick,
        role: 'button',
        tabIndex: 0,
        onKeyDown: (evento) => {
          if (evento.key === 'Enter' || evento.key === ' ') {
            evento.preventDefault();
            onClick(evento);
          }
        },
      }
    : { onClick: disabled ? undefined : onClick };

  // O elemento host muda de `<section>` para `<div>` só quando `role="button"`
  // está de fato sendo aplicado. Achado ao testar esta prop com axe-core:
  // `role="button"` num `<section>` viola `aria-allowed-role` — ARIA não
  // permite esse papel em conteúdo de seção, só em elementos genéricos. Um
  // `<div>` é genérico por natureza, então o mesmo `role="button"` nele é
  // válido. Sem `interactive`, o host continua `<section>`, como sempre.
  const Host = ehInterativo ? 'div' : 'section';

  // CORREÇÃO (2026-08-16, mesmo dia): "todos os cards devem apresentar
  // destaque discreto no hover" — SDP-PO-015 tinha deixado isto como opt-in
  // por composição (`CARD_INFORMATIVO` exportado, cada tela decide usar). O
  // PO revisou horas depois: não é mais opt-in, é o padrão de QUALQUER card
  // que não seja `disabled`. `interactive` continua ganhando o hover mais
  // forte (`CARD_INTERATIVO`, cursor + anel de foco); todo o resto ganha o
  // discreto (`CARD_INFORMATIVO`, só reforço de borda). `disabled` não ganha
  // nenhum dos dois — card desabilitado não sugere interação nenhuma.
  return (
    <CardContext.Provider value>
      <Host
        {...rest}
        {...interativo}
        ref={ref}
        aria-disabled={disabled || undefined}
        className={cx(
          CARD_BASE,
          floating ? CARD_RAIO_FLUTUANTE : CARD_RAIO,
          disabled && 'opacity-60',
          !disabled && (ehInterativo ? CARD_INTERATIVO : CARD_INFORMATIVO),
          className,
        )}
      >
        {children}
      </Host>
    </CardContext.Provider>
  );
});

/**
 * Cabeçalho. `action` é o único lugar de ação do card — e é uma só (Cap. 5).
 *
 * Duas formas, escolhidas pelo conteúdo e nunca pelo chamador:
 *
 *   sem `description`  faixa de 36, tudo numa linha  ← anatomia original
 *   com `description`  duas linhas, altura própria   ← Fase 6.0 · E-04
 *
 * A segunda forma existe porque o cabeçalho "título em negrito + linha de
 * apoio" é o mais comum do ERP e não cabia em 36px — a Wave 1 mediu isso em
 * BackupPage. Manter a faixa fixa obrigaria a descrição a ir para o corpo,
 * que é o que `InfoCard` já fazia e é exatamente o que se queria evitar.
 *
 * Retrocompatível por construção: sem `description`, a marcação e as classes
 * são as mesmas de antes, byte a byte.
 */
const Header = forwardRef(function CardHeader(
  { title, description, action, className, children, ...rest },
  ref,
) {
  // `children` continua sendo a saída para cabeçalho totalmente customizado —
  // e nesse caso a descrição não tem onde encaixar sem inventar hierarquia.
  const temPilha = Boolean(title) && Boolean(description);

  if (!temPilha) {
    return (
      <header {...rest} ref={ref} className={cx(CARD_HEADER, className)}>
        {title ? <h3 className={CARD_HEADER_TITULO}>{title}</h3> : children}
        {action}
      </header>
    );
  }

  return (
    <header {...rest} ref={ref} className={cx(CARD_HEADER_EMPILHADO, className)}>
      <span className={CARD_HEADER_PILHA}>
        <h3 className={CARD_HEADER_TITULO}>{title}</h3>
        <span className={CARD_HEADER_DESCRICAO}>{description}</span>
      </span>
      {action}
    </header>
  );
});

const Body = forwardRef(function CardBody({ className, children, ...rest }, ref) {
  return (
    <div {...rest} ref={ref} className={cx(CARD_BODY, className)}>
      {children}
    </div>
  );
});

const Footer = forwardRef(function CardFooter({ className, children, ...rest }, ref) {
  return (
    <footer {...rest} ref={ref} className={cx(CARD_FOOTER, className)}>
      {children}
    </footer>
  );
});

Card.Header = Header;
Card.Body = Body;
Card.Footer = Footer;

export { Card, Header as CardHeader, Body as CardBody, Footer as CardFooter };
