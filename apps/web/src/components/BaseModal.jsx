import React, { useRef, useEffect, useId, Children, isValidElement, cloneElement } from 'react';
// FASE 9 — reescrito sobre o `Dialog` do Design System.
//
// A API de props deste componente NÃO mudou: `isOpen`, `onClose`, `title`,
// `size`, `footer`, `fixedHeight`, `scrollResetKey` e as demais continuam
// idênticas. É isso que torna esta uma migração de UMA linha para as ~50
// telas que o consomem — elas não precisam saber que a camada por baixo
// mudou de Radix para o Design System.
//
// O botão de fechar (X) é explícito agora. O `DialogContent` do Radix
// renderizava um sozinho; o do Design System não renderiza nada que não foi
// pedido. Sem esta linha, 50 modais perderiam o X.
import { Dialog, Button, IconButton } from '@/design-system';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * BaseModal.jsx — TASK-CRM-002: Padrão Oficial de Modal do Salutis Care OS.
 *
 * Todo modal do sistema deve reutilizar este componente — nunca reimplementar
 * o layout Header/Body/Footer por conta própria (elimina a duplicação de
 * `w-[95vw] sm:max-w-[...]` + `max-h-[...vh] overflow-y-auto` que existia
 * espalhada, com valores divergentes, em cada um dos *Modal.jsx do projeto).
 *
 * Construído SOBRE os primitivos já oficiais de `@/components/ui/dialog.jsx`
 * (Radix Dialog) — nunca reimplementa portal/overlay/foco/Escape, apenas
 * padroniza a estrutura interna.
 *
 * CONTRATO DE LAYOUT (fixo, nunca ultrapassa a viewport):
 *   - Container: `max-h-[90vh]`, `flex flex-col`, largura responsiva por `size`.
 *   - HEADER: altura fixa (`shrink-0`), sempre visível, nunca rola.
 *   - BODY: `flex-1 overflow-y-auto` — ÚNICO ponto de scroll do modal.
 *   - FOOTER: altura fixa (`shrink-0`), sempre visível, botões nunca saem da
 *     viewport (mesmo com o teclado virtual aberto em mobile, ou em telas
 *     baixas como 1366x768).
 *
 * @param {boolean}  isOpen
 * @param {Function} onClose
 * @param {string}   title
 * @param {string}   [description]
 * @param {'sm'|'md'|'lg'|'xl'|'2xl'} [size='md'] — largura máxima em telas grandes
 * @param {React.ReactNode} children — conteúdo do BODY (rolável)
 * @param {React.ReactNode} [footer] — substitui completamente o footer padrão (Cancelar/Salvar)
 * @param {Function} [onSubmit] — se informado (e `footer` não for), renderiza o botão de submit padrão
 * @param {string}   [submitLabel='Salvar']
 * @param {string}   [cancelLabel='Cancelar']
 * @param {boolean}  [loading=false] — desabilita os botões e mostra spinner no submit
 * @param {boolean}  [hideFooter=false]
 * @param {boolean}  [hideCancel=false]
 * @param {boolean}  [submitDisabled=false]
 * @param {string}   [className] — classes extras no DialogContent (container)
 * @param {string}   [bodyClassName] — classes extras no BODY
 * @param {string|number} [scrollResetKey] — Item 3 (Homologação Jornada
 *   Comercial, 2026-07-21): "Próximo"/"Anterior"/"Abrir etapa" de um wizard
 *   (WizardLayout) trocavam o conteúdo do BODY sem nunca resetar o scroll —
 *   o modal ficava rolado no meio de uma etapa longa quando a próxima
 *   (mais curta) era exibida. Comportamento COMPARTILHADO (nunca por
 *   campo/tela): sempre que este valor muda, o BODY (único ponto de scroll
 *   do modal — ver contrato acima) volta para o topo. Opt-in — modais sem
 *   etapas nunca passam essa prop, então nada muda para eles.
 * @param {boolean}  [fixedHeight=false] — ADR-011 (WizardLayout). Opt-in,
 *   aditivo, default preserva 100% do comportamento atual de todos os
 *   demais modais do sistema. Quando `true`, troca `max-h-[90vh]` (teto —
 *   correto para modais comuns, que crescem/encolhem com o conteúdo) por
 *   `h-[90vh]` (altura verdadeiramente fixa — necessário só para wizards
 *   multi-etapa, onde o conteúdo muda a cada passo e o modal não pode
 *   "pular" de tamanho). Nunca usar fora de um `WizardLayout`.
 */
/**
 * Os cinco tamanhos são os MESMOS de antes — o Design System nomeou
 * exatamente estes números em `--ds-dialog-width-*` justamente para que esta
 * migração não mudasse a largura de nenhum modal do ERP. O mapa vira
 * identidade e existe só para deixar a equivalência escrita.
 */
const SIZE_DS = { sm: 'sm', md: 'md', lg: 'lg', xl: 'xl', '2xl': '2xl' };

const BaseModal = ({
  isOpen,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
  onSubmit,
  submitLabel = 'Salvar',
  cancelLabel = 'Cancelar',
  loading = false,
  hideFooter = false,
  hideCancel = false,
  submitDisabled = false,
  className,
  bodyClassName,
  headerExtra,
  fixedHeight = false,
  scrollResetKey,
}) => {
  const bodyRef = useRef(null);

  // Item 3 — reseta o scroll do BODY sempre que `scrollResetKey` muda (ex.:
  // WizardLayout passa `activeStep`). `isOpen` também na dependência: reabrir
  // o mesmo modal (mesma key) também deve nascer no topo.
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [scrollResetKey, isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose?.(); }}>
      <Dialog.Content
        size={SIZE_DS[size] || 'md'}
        className={cn(
          // A largura por `size` e o teto de 90vh agora vêm do próprio
          // `Dialog.Content` (tokens `--ds-dialog-width-*`, os mesmos números
          // do SIZE_MAP antigo). Só o `fixedHeight` continua aqui: é altura
          // FIXA, não teto, e existe apenas para wizards (ADR-011).
          fixedHeight && 'h-[90vh]',
          className,
        )}
      >
        {/* O X é explícito agora — o Radix desenhava um sozinho, o Design
            System não desenha o que não foi pedido. Posicionado sobre o
            cabeçalho, com `pr-12` reservando a folga: sem ela, um badge de
            status ao lado do título fica por baixo do X (bug real do
            DocumentoViewer). */}
        <div className="absolute right-3 top-3 z-10">
          <Dialog.Close>
            <IconButton variant="ghost" aria-label={cancelLabel}>
              <X className="h-4 w-4" />
            </IconButton>
          </Dialog.Close>
        </div>

        {/* HEADER — altura fixa, sempre visível, nunca rola. */}
        <Dialog.Header className="pr-12 text-left">
          <Dialog.Title>{title}</Dialog.Title>
          {description && <Dialog.Description>{description}</Dialog.Description>}
          {headerExtra}
        </Dialog.Header>

        {/* BODY — único ponto de scroll do modal inteiro. */}
        <Dialog.Body ref={bodyRef} className={bodyClassName}>
          {children}
        </Dialog.Body>

        {/* FOOTER — altura fixa, botões nunca saem da viewport. A quebra de
            linha em rodapé cheio já vem do `Dialog.Footer`. */}
        {!hideFooter && (
          <Dialog.Footer>
            {footer ?? (
              <>
                {!hideCancel && (
                  <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
                    {cancelLabel}
                  </Button>
                )}
                {onSubmit && (
                  <Button
                    variant="primary"
                    onClick={onSubmit}
                    disabled={submitDisabled}
                    loading={loading}
                    loadingLabel="Salvando"
                  >
                    {submitLabel}
                  </Button>
                )}
              </>
            )}
          </Dialog.Footer>
        )}
      </Dialog.Content>
    </Dialog>
  );
};

export default BaseModal;

/**
 * ModalSection — seção rotulada de formulário, usada dentro do BODY de um
 * BaseModal para evitar "uma coluna extremamente longa" (exigência
 * TASK-CRM-002). Padroniza espaçamento/grid/labels entre todos os
 * formulários do sistema — nunca declarar um grid ad-hoc divergente.
 *
 * @param {string} title
 * @param {React.ReactNode} [icon]
 * @param {1|2|3} [cols=2] — colunas do grid em telas `sm:` para cima
 */
export const ModalSection = ({ title, icon, cols = 2, children, className }) => (
  <section className={cn('space-y-3', className)}>
    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
      {icon}
      {title}
    </h3>
    <div className={cn(
      'grid grid-cols-1 gap-4',
      cols === 3 ? 'sm:grid-cols-3' : cols === 1 ? 'sm:grid-cols-1' : 'sm:grid-cols-2',
    )}>
      {children}
    </div>
  </section>
);

/**
 * ModalField — wrapper de Label + controle + mensagem de erro por campo.
 *
 * RECLASSIFICADO (ADR-DS-011, 2026-07-30): **legado de escopo fechado**, não
 * "padrão oficial de formulário em modal". Levantamento real de uso mostrou
 * que apenas 7 arquivos (o cluster Lead/Proposta/Contrato/Aditivo, abaixo)
 * usam `ModalField` — os demais ~17 formulários sobre `BaseModal`, e todo
 * Wizard/Dialog do app, já usam `Field` do Design System (`@/design-system`),
 * que resolve o MESMO problema de acessibilidade (associação rótulo↔controle)
 * por Context em vez de `cloneElement`. `Field` é o padrão único daqui em
 * diante — `ModalField` não deve ganhar novos consumidores fora dos 7
 * arquivos já existentes: `LeadFormModal.jsx`, `LeadViewModal.jsx`,
 * `ContratoFormModal.jsx`, `ContratoViewModal.jsx`, `PropostaFormModal.jsx`,
 * `PropostaViewModal.jsx`, `AditivoFormModal.jsx`. Ver
 * `docs/design-system/adrs/ADR_DS_011_FIELD_MODALFIELD_CONVENCAO.md` para o levantamento
 * completo. API deste componente não muda — só a orientação de uso.
 *
 * CORREÇÃO DE ACESSIBILIDADE (2026-07-27, achado em homologação E2E — causa
 * raiz, não é ajuste de teste): antes, `label` e `children` eram apenas
 * irmãos dentro da mesma `<div>`, sem `htmlFor`/`id` — não existia NENHUMA
 * associação programática entre o rótulo visível e o campo real. Não era só
 * um problema de teste (Playwright `getByLabel()` não localizava o campo):
 * clicar no texto do rótulo não focava o campo, e um leitor de tela não
 * anunciava o propósito do campo ao tabular até ele.
 *
 * Agora, quando `children` é um ÚNICO elemento React que ainda não define seu
 * próprio `id` (o caso comum: `<Input>`, `<Textarea>`, `<Select>`), o
 * `ModalField` gera um id via `useId()` e injeta no `<label htmlFor>` e no
 * próprio filho — sem precisar tocar em cada `*Modal.jsx` individualmente.
 * 100% aditivo e retrocompatível:
 *   - Filho já define seu próprio `id` → não sobrescreve, só usa esse id no
 *     `htmlFor` (nunca conflita com um id que algum modal já controlava).
 *   - `children` com múltiplos elementos (ex.: campos lado a lado dentro do
 *     mesmo `ModalField`, grupo de radio) → sem alvo único e óbvio para o
 *     id; comportamento idêntico ao anterior (label sem `htmlFor`) — nunca
 *     associa o rótulo ao elemento errado.
 *   - Componente que não repassa `id` a um nó DOM focável → prop extra
 *     simplesmente ignorada, sem quebrar nada (mesmo estado de hoje).
 */
export const ModalField = ({ label, required, error, span, children, hint }) => {
  const idGerado = useId();

  const listaFilhos = Children.toArray(children);
  const unicoFilho = listaFilhos.length === 1 && isValidElement(listaFilhos[0]) ? listaFilhos[0] : null;
  const idFinal = unicoFilho ? (unicoFilho.props.id || idGerado) : undefined;
  const conteudo = unicoFilho ? cloneElement(unicoFilho, { id: idFinal }) : children;

  return (
    <div className={cn('space-y-1.5', span === 2 && 'sm:col-span-2', span === 3 && 'sm:col-span-3')}>
      {label && (
        <label htmlFor={idFinal} className="text-xs font-medium text-foreground">
          {label}{required && <span className="text-destructive"> *</span>}
        </label>
      )}
      {conteudo}
      {hint && !error && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
};
