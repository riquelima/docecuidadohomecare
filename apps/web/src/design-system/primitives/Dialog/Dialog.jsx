/**
 * Dialog — família 6 da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Cap. 8 · Fase 9 · ADR-DS-006.
 *
 * Objetivo: interromper o fluxo para uma decisão ou uma edição que não cabe
 * na página — e devolver o usuário exatamente onde ele estava.
 *
 * REGRAS DURAS (comportamento DEFAULT — continua exatamente assim)
 *   • é MODAL: o fundo fica inerte (`aria-modal`), o foco não escapa e a
 *     rolagem da página trava;
 *   • o corpo é o ÚNICO ponto de rolagem — cabeçalho e rodapé nunca somem;
 *   • título obrigatório, e ele nomeia o diálogo por `aria-labelledby`;
 *   • `Esc` e clique no véu fecham; nada mais fecha sozinho.
 *
 * TODA A CAMADA VEM DA INFRAESTRUTURA (Fase 8 · ADR-DS-005). Este arquivo
 * não abre portal, não empilha, não escuta clique fora, não devolve foco e
 * não trava rolagem — ele **usa** `useOverlay`, que faz as cinco coisas. A
 * única peça própria é a armadilha de foco, e ela mora aqui porque prender
 * `Tab` é propriedade do que é modal (ADR-DS-005 · D53).
 *
 * DS-014A (aditivo, 2026-07-31): `DialogContent` ganhou duas props opcionais
 * — `role` (default `'dialog'`) e `fecharAoClicarFora` (default `true`) —
 * para servir um consumidor futuro (`BaseConfirmDialog`/DS-014) que precisa
 * de `role="alertdialog"` e de manter `Esc` funcionando sem fechar por
 * clique no véu. Nenhum Dialog existente muda de comportamento: os defaults
 * são exatamente as regras duras acima.
 */
import {
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { OverlayPortal, useOverlay } from '../../overlay/index.js';
import { useFocusTrap } from './useFocusTrap.js';
import {
  CABECALHO,
  CORPO,
  DESCRICAO,
  LARGURAS,
  PAINEL,
  PALCO,
  RODAPE,
  TITULO,
  VEU,
  cx,
} from './Dialog.classes.js';

const avisar = (condicao, mensagem) => {
  if (condicao && import.meta.env?.DEV) {
    console.warn(`[design-system/Dialog] ${mensagem}`);
  }
};

const DialogContext = createContext(null);

/** Lê o contexto do diálogo. `null` fora dele. */
const useDialogContext = (quem) => {
  const contexto = useContext(DialogContext);
  avisar(!contexto, `${quem} usado fora de <Dialog>. Ele não renderiza nada assim.`);
  return contexto;
};

/**
 * Raiz. Controla a abertura e distribui os identificadores.
 *
 * Aceita as duas formas: **controlado** (`open` + `onOpenChange`) e
 * **não controlado** (estado interno, aberto por `Dialog.Trigger`). A segunda
 * existe porque a maioria dos diálogos do ERP nasce de um botão e não precisa
 * que a tela guarde esse estado.
 *
 * @type {React.FC<import('./Dialog.types').DialogProps>}
 */
function Dialog({ open, defaultOpen = false, onOpenChange, children }) {
  const [abertoInterno, setAbertoInterno] = useState(defaultOpen);
  const controlado = open !== undefined;
  const aberto = controlado ? open : abertoInterno;

  const gerado = useId();

  const definirAberto = useCallback(
    (proximo) => {
      if (!controlado) setAbertoInterno(proximo);
      onOpenChange?.(proximo);
    },
    [controlado, onOpenChange],
  );

  /**
   * Presença da descrição, registrada em efeito pelo próprio
   * `Dialog.Description`. Sem isso, um diálogo sem descrição apontaria
   * `aria-describedby` para um `id` que não existe — atributo pendurado que
   * o axe acusa e que leitor de tela ignora em silêncio.
   *
   * Estado, e não mutação durante a renderização: mutar aqui funcionaria por
   * acaso e quebraria no StrictMode, que renderiza duas vezes.
   */
  const [temDescricao, setTemDescricao] = useState(false);

  const contexto = useMemo(
    () => ({
      aberto,
      abrir: () => definirAberto(true),
      fechar: () => definirAberto(false),
      idTitulo: `${gerado}-titulo`,
      idDescricao: `${gerado}-descricao`,
      temDescricao,
      registrarDescricao: setTemDescricao,
    }),
    [aberto, definirAberto, gerado, temDescricao],
  );

  return <DialogContext.Provider value={contexto}>{children}</DialogContext.Provider>;
}

/**
 * Gatilho. Não desenha nada: clona o filho e acrescenta o que abre o diálogo.
 *
 * É `asChild` por natureza — o botão continua sendo o `Button` do Design
 * System, com a variante e o tamanho que a tela escolheu. Um gatilho que
 * renderizasse o próprio botão obrigaria a duplicar a API do `Button` aqui.
 *
 * @type {React.FC<import('./Dialog.types').DialogTriggerProps>}
 */
function DialogTrigger({ children }) {
  const contexto = useDialogContext('Dialog.Trigger');
  if (!contexto || !isValidElement(children)) return null;

  return cloneElement(children, {
    onClick: (evento) => {
      children.props.onClick?.(evento);
      if (!evento.defaultPrevented) contexto.abrir();
    },
    'aria-haspopup': 'dialog',
    'aria-expanded': contexto.aberto,
  });
}

/**
 * Conteúdo. É aqui que a camada acontece.
 *
 * `role` e `fecharAoClicarFora` (DS-014A, aditivo): nenhum dos dois muda o
 * comportamento padrão do Dialog genérico (`role='dialog'`,
 * `fecharAoClicarFora=true` preservam exatamente o que já existia). Servem
 * para um consumidor específico — confirmação de ação destrutiva, ver
 * `BaseConfirmDialog`/DS-014 — pedir `role="alertdialog"` e desligar só o
 * descarte por clique no véu, mantendo `Esc` e o fechamento explícito
 * (`Dialog.Close`/ação) funcionando normalmente. A segunda reaproveita
 * `descartarForaDoClique`, parâmetro que já existia em `useDismiss.js` desde
 * a Fase 8 (ADR-DS-005) mas que `useOverlay`/`Dialog` não repassavam ainda —
 * nenhuma lógica nova de descarte foi criada aqui.
 *
 * @type {React.ForwardRefExoticComponent<import('./Dialog.types').DialogContentProps>}
 */
const DialogContent = forwardRef(function DialogContent(
  { size = 'md', role = 'dialog', fecharAoClicarFora = true, className, children, initialFocusRef, ...rest },
  ref,
) {
  const contexto = useDialogContext('Dialog.Content');
  const aberto = Boolean(contexto?.aberto);

  /**
   * `ancorar: false` — diálogo não se prende a elemento nenhum, ele
   * centraliza. `travarRolagem: true` — o fundo está inerte e não deve rolar;
   * é a primeira camada do sistema a usar essa peça (ADR-DS-005 · D54).
   */
  const veuRef = useRef(null);

  const camada = useOverlay({
    aberto,
    aoDescartar: () => contexto?.fechar(),
    ancorar: false,
    travarRolagem: true,
    devolverFoco: true,
    descartarForaDoClique: fecharAoClicarFora,
  });

  /**
   * MODAL FECHA NO PRÓPRIO VÉU — não em "qualquer coisa fora do painel".
   *
   * A diferença não é filosófica. Um `Select` legado (Radix) dentro de um
   * diálogo renderiza suas opções no PORTAL DELE, fora do painel: com a
   * regra genérica, clicar numa opção contava como clique fora e o diálogo
   * fechava antes de a escolha acontecer. Foi um teste real que acusou
   * (`NovoTemplateModal`), depois que o `BaseModal` passou a usar esta
   * família.
   *
   * A infraestrutura pergunta "o alvo está dentro de alguma região?" chamando
   * `contains` em cada uma. A âncora — que um diálogo não usa para nada —
   * recebe aqui uma região que responde **tudo, menos o véu**. Assim o único
   * clique que descarta é o clique no véu, que é o que um modal deve fazer, e
   * camadas de terceiros empilhadas por cima deixam de derrubá-lo.
   */
  useEffect(() => {
    camada.ancoraRef.current = {
      contains: (alvo) => alvo !== veuRef.current && !veuRef.current?.contains(alvo),
    };
  });

  /**
   * O painel em ESTADO, não só em ref: o `OverlayPortal` resolve seu
   * contêiner em efeito, então no primeiro render depois da abertura o painel
   * ainda não existe. Uma ref não avisa quando é preenchida, e a armadilha de
   * foco rodaria com `null` — o foco nunca entraria no diálogo.
   */
  const [painel, setPainel] = useState(null);

  useFocusTrap({ ativo: aberto, painel, focoInicialRef: initialFocusRef });

  const guardarPainel = useCallback(
    (no) => {
      camada.camadaRef.current = no;
      setPainel(no);
      if (typeof ref === 'function') ref(no);
      else if (ref) ref.current = no;
    },
    [camada.camadaRef, ref],
  );

  if (!contexto || !aberto) return null;

  return (
    <OverlayPortal>
      {/* Véu e palco são IRMÃOS: aninhar o palco no véu faria o diálogo
          inteiro herdar a opacidade e nascer translúcido. */}
      <div ref={veuRef} className={VEU} data-ds-dialog-backdrop="true" aria-hidden="true" />
      <div className={PALCO}>
        <div
          {...rest}
          ref={guardarPainel}
          role={role}
          aria-modal="true"
          aria-labelledby={contexto.idTitulo}
          aria-describedby={contexto.temDescricao ? contexto.idDescricao : undefined}
          // Recurso para o foco inicial quando o diálogo não tem controle
          // nenhum — sem isto, o foco ficaria no fundo inerte.
          tabIndex={-1}
          className={cx(PAINEL, LARGURAS[size], className)}
          data-ds-size={size}
        >
          {children}
        </div>
      </div>
    </OverlayPortal>
  );
});

/** Cabeçalho — altura fixa, nunca rola. */
const DialogHeader = forwardRef(function DialogHeader({ className, children, ...rest }, ref) {
  return (
    <header {...rest} ref={ref} className={cx(CABECALHO, className)}>
      {children}
    </header>
  );
});

/**
 * Título. Obrigatório, e é ele que dá nome ao diálogo — o `id` vem do
 * contexto e o `aria-labelledby` do painel aponta para cá.
 */
const DialogTitle = forwardRef(function DialogTitle({ className, children, ...rest }, ref) {
  const contexto = useDialogContext('Dialog.Title');

  avisar(
    typeof children === 'string' && !children.trim(),
    'título vazio: é ele que nomeia o diálogo para quem usa leitor de tela.',
  );

  return (
    <h2 {...rest} ref={ref} id={contexto?.idTitulo} className={cx(TITULO, className)}>
      {children}
    </h2>
  );
});

/** Descrição. Opcional — quando existe, descreve o diálogo por ARIA. */
const DialogDescription = forwardRef(function DialogDescription(
  { className, children, ...rest },
  ref,
) {
  const contexto = useDialogContext('Dialog.Description');
  const registrar = contexto?.registrarDescricao;

  // Anuncia a própria existência em efeito, e retira ao desmontar: um
  // diálogo que perde a descrição não pode continuar apontando para ela.
  useEffect(() => {
    if (!registrar) return undefined;
    registrar(true);
    return () => registrar(false);
  }, [registrar]);

  return (
    <p {...rest} ref={ref} id={contexto?.idDescricao} className={cx(DESCRICAO, className)}>
      {children}
    </p>
  );
});

/** Corpo — o único ponto de rolagem do diálogo. */
const DialogBody = forwardRef(function DialogBody({ className, children, ...rest }, ref) {
  return (
    <div {...rest} ref={ref} className={cx(CORPO, className)}>
      {children}
    </div>
  );
});

/** Rodapé — altura fixa; os botões nunca saem da viewport. */
const DialogFooter = forwardRef(function DialogFooter({ className, children, ...rest }, ref) {
  return (
    <footer {...rest} ref={ref} className={cx(RODAPE, className)}>
      {children}
    </footer>
  );
});

/**
 * Fechar. Como o gatilho, não desenha nada: clona o filho e acrescenta o
 * fechamento. Assim o botão de cancelar continua sendo o `Button` do DS.
 *
 * @type {React.FC<import('./Dialog.types').DialogCloseProps>}
 */
function DialogClose({ children }) {
  const contexto = useDialogContext('Dialog.Close');
  if (!contexto || !isValidElement(children)) return null;

  return cloneElement(children, {
    onClick: (evento) => {
      children.props.onClick?.(evento);
      if (!evento.defaultPrevented) contexto.fechar();
    },
  });
}

Dialog.Trigger = DialogTrigger;
Dialog.Content = DialogContent;
Dialog.Header = DialogHeader;
Dialog.Title = DialogTitle;
Dialog.Description = DialogDescription;
Dialog.Body = DialogBody;
Dialog.Footer = DialogFooter;
Dialog.Close = DialogClose;

export {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
  DialogClose,
};
export default Dialog;
