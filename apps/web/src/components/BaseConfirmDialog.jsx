
import { useRef } from 'react';
import { Dialog, Button } from '@/design-system';

/** Fallback quando `description` é omitida, `null`/`undefined`, ou string vazia. */
const FALLBACK_DESCRICAO =
  'Tem certeza que deseja executar esta ação? Esta ação não pode ser desfeita.';

/**
 * BaseConfirmDialog.jsx — TASK-CRM-003 (Melhoria Obrigatória #2).
 *
 * Padrão oficial único para confirmações simples (exclusão, cancelamento,
 * inativação, qualquer ação que exija "tem certeza?" antes de executar) —
 * nunca usar BaseModal para isso (BaseModal é para formulários/conteúdo,
 * não para uma pergunta de sim/não) e nunca reimplementar um Dialog inline
 * ad-hoc dentro de um Component (padrão encontrado e eliminado em
 * `MotorEscalasAdmin.jsx`/`PacientesTable.jsx` nesta mesma task).
 *
 * DS-014C (2026-07-31): reimplementado internamente sobre o `Dialog` do
 * Design System — deixa de usar `@radix-ui/react-alert-dialog` diretamente.
 * A API pública (todas as props abaixo) não mudou uma vírgula; os 24
 * consumidores existentes não precisam de nenhuma alteração. Ver nota de
 * proveniência ao final do arquivo para o detalhe de cada peça.
 *
 * @param {boolean} isOpen
 * @param {Function} onClose
 * @param {Function} onConfirm
 * @param {string} title
 * @param {React.ReactNode} [description]
 * @param {string} [confirmLabel='Confirmar']
 * @param {string} [cancelLabel='Cancelar']
 * @param {string} [loadingLabel] — texto exibido no botão de confirmar enquanto `loading=true` (padrão: `confirmLabel`)
 * @param {boolean} [loading=false]
 * @param {'destructive'|'default'} [variant='destructive'] — cor do botão de confirmar
 */
const BaseConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirmar ação',
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  loadingLabel,
  loading = false,
  variant = 'destructive',
}) => {
  // Foco inicial no Cancelar (mesmo default de segurança que o Radix
  // AlertDialog já aplicava via `onOpenAutoFocus`/`cancelRef`) — repassado a
  // `Dialog.Content` via `initialFocusRef`, infraestrutura já homologada na
  // DS-014A.
  const cancelarRef = useRef(null);

  /**
   * Mesma regra de fallback que a implementação anterior já tinha: string
   * vazia/`null`/`undefined` cai no texto padrão; qualquer outra coisa
   * (incluindo um Fragment com `<strong>`, como em `ConfiguracoesPage.jsx`/
   * `UsuariosPage.jsx`) é passada direto para `Dialog.Description`, que
   * aceita `children` livre sem precisar de `asChild`/clonagem — é isso que
   * corrige o `aria-describedby` pendurado documentado na DS-014B: não há
   * mais um Fragment sendo clonado para receber um `id` que ele não pode
   * carregar.
   */
  const conteudoDescricao =
    typeof description === 'string' || !description
      ? description || FALLBACK_DESCRICAO
      : description;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose?.(); }}>
      {/*
        `role="alertdialog"` e `fecharAoClicarFora={false}` — infraestrutura
        aditiva homologada na DS-014A, criada exatamente para este consumidor.
        `size="sm"` (440px) é a largura do Dialog do DS mais próxima do
        `max-w-lg` (512px) que o AlertDialog do Radix usava — validar
        visualmente é o único ponto em aberto desta migração (ver relatório
        de entrega, item 2).
      */}
      <Dialog.Content role="alertdialog" fecharAoClicarFora={false} initialFocusRef={cancelarRef} size="sm">
        <Dialog.Header>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{conteudoDescricao}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
          {/*
            `Dialog.Close` fecha automaticamente ao clicar — equivalente ao
            que `AlertDialogCancel` já fazia por conta própria no Radix.
            `disabled={loading}` (nativo, via `Button`) reproduz o mesmo
            `disabled` que o Cancelar tinha antes: um botão desabilitado não
            dispara `click`, então nem o fechamento nem `onClose` acontecem
            enquanto `loading=true`.
          */}
          <Dialog.Close>
            <Button ref={cancelarRef} variant="outline" disabled={loading}>
              {cancelLabel}
            </Button>
          </Dialog.Close>
          {/*
            NÃO envolvido em `Dialog.Close` — de propósito. O Radix original
            chamava `e.preventDefault()` no clique do `AlertDialogAction`
            para que o diálogo NÃO fechasse sozinho ao confirmar (quem decide
            fechar, depois de tratar o resultado, é o consumidor via
            `onClose`). Um `Button` solto com `onClick` preserva exatamente
            esse comportamento.
            `disabled={loading}` (além de `loading={loading}`, que já
            desenha o spinner e troca o rótulo) reproduz o `disabled` nativo
            que o botão de confirmar também tinha antes — o Design System
            deliberadamente NÃO desabilita nativamente durante `loading`
            sozinho (mantém foco, ver `Button.jsx`), então esta é a peça que
            faltava para igualar o comportamento anterior exatamente.
          */}
          <Button
            variant={variant === 'destructive' ? 'danger' : 'primary'}
            onClick={() => onConfirm?.()}
            loading={loading}
            loadingLabel={loadingLabel}
            disabled={loading}
          >
            {confirmLabel}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
};

export default BaseConfirmDialog;

/**
 * Nota de proveniência (DS-014C, 2026-07-31): reimplementação controlada,
 * autorizada pelo Product Owner após a DS-014 (investigação), DS-014A
 * (evolução aditiva do `Dialog`) e DS-014B (suíte de regressão) terem sido
 * homologadas em sequência. Nenhum consumidor foi alterado. A única melhoria
 * funcional autorizada foi a correção do `aria-describedby` pendurado com
 * `description` em Fragment — documentada acima e no relatório de entrega.
 * Diferença conhecida e aceita: o `Dialog` do DS, na versão homologada nesta
 * consolidação, não tem animação de entrada/saída — a transição instantânea
 * substitui o fade/zoom/slide que o Radix aplicava. Ver relatório de
 * entrega, item 2, para o detalhe completo e a recomendação de tratamento
 * como sprint futura própria do `Dialog`, não desta.
 */
