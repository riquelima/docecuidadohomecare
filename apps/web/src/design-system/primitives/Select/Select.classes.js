/**
 * Select.classes.js — Composição de classes da família Select
 * ============================================================================
 * DS v1.0.0 · Cap. 4 / Fase 7 · ADR-DS-004.
 *
 * Separado do componente pelo mesmo motivo das famílias anteriores: a suíte
 * de navegador monta fixture estática com estas strings e não pode importar
 * JSX. Fixture e componente não têm como divergir.
 *
 * REGRA DESTA FAMÍLIA: o **controle** não tem classe própria. Um select é um
 * campo, então ele reusa `INVOLUCRO_BASE`, `TAMANHOS_LINHA`, `classesDoCampo`
 * e `HOVER_EDITAVEL` da família Campos — os mesmos, não cópias. Só o
 * **painel** é novo, e é só ele que aparece aqui.
 *
 * Isso não é economia de digitação: é o que garante que mudar a borda de foco
 * do campo mude a do select junto, para sempre.
 *
 * CT-DS-02: uma única classe por propriedade CSS em cada namespace.
 *
 * `cx` vem de `tokens/cx.js` desde 2026-07-29 (correção do handoff §6.1/§8.2)
 * — não é mais definido aqui. Ver aquele módulo para o diagnóstico completo.
 */

import { CAMPO_INTERNO } from '../Field/Field.classes.js';
import { cx } from '../../tokens/cx.js';
export { cx };

/**
 * Gatilho. Reaproveita a reinicialização do controle interno da família
 * Campos — sem borda, sem fundo, sem contorno próprio — porque a moldura e o
 * halo de foco são do invólucro, exatamente como no `Input`.
 */
export const GATILHO = cx(CAMPO_INTERNO, 'flex items-center gap-ds-field-gap text-left');

/**
 * Painel de opções.
 *
 * FASE 8 — o painel saiu da árvore do campo e passou a ser renderizado por
 * portal, em coordenadas de viewport (`position: fixed`, calculadas por
 * `overlay/useAnchoredPosition`). A geometria não está mais aqui: estas
 * classes cuidam só de superfície, borda, raio, sombra e rolagem.
 *
 * O que a mudança comprou, e por que ela não era opcional:
 *   • o painel deixa de ser conteúdo de um `contenteditable` quando o campo
 *     está dentro de um editor (o caso que travou a Wave 3);
 *   • deixa de ser recortado por qualquer ancestral com `overflow: hidden`;
 *   • passa a inverter para cima quando não cabe abaixo.
 */
export const PAINEL = cx(
  'z-ds-select-panel overflow-y-auto',
  'max-h-ds-select-panel py-ds-select-panel-y',
  'border rounded-ds-select-panel shadow-ds-select-panel',
  'bg-ds-select-panel-bg border-ds-select-panel-border',
);

/**
 * Invólucro do controle. Continua existindo depois do portal — não mais para
 * ancorar posicionamento (isso virou conta, em `useAnchoredPosition`), mas
 * porque é ele que o descarte mede como "região de dentro" junto do painel.
 */
export const ANCORA = 'w-full';

/**
 * Opção. A altura é a mesma da linha de tabela: uma lista é uma lista, venha
 * ela de um painel ou de um grid.
 */
export const OPCAO_BASE = cx(
  'flex w-full select-none flex-col justify-center',
  'min-h-ds-select-option px-ds-select-option-x',
  'font-ds-sans text-ds-body',
);

/**
 * Fundo da opção — resolvido em UMA classe, nunca concatenado.
 *
 * Ponteiro e teclado são pistas independentes e coexistem: o mouse pode estar
 * sobre uma opção enquanto o teclado mantém outra ativa. Emitir `hover:bg-*`
 * junto de `bg-*` no mesmo namespace seria conflito de propriedade — por isso
 * o hover só é emitido quando a opção NÃO está ativa nem selecionada.
 */
const OPCAO_FUNDO = Object.freeze({
  selecionada: 'bg-ds-select-option-selected-bg',
  ativa: 'bg-ds-select-option-active-bg',
});

const OPCAO_TINTA = Object.freeze({
  selecionada: 'text-ds-select-option-selected-text',
  desabilitada: 'text-ds-select-option-disabled-text',
  repouso: 'text-ds-select-option-text',
});

/**
 * O cursor também é propriedade disputada — e o CT-DS-02 passou a saber
 * disso por causa desta família. Fica junto do resto da resolução, nunca na
 * base: opção desabilitada e opção clicável não podem emitir os dois.
 */
const OPCAO_CURSOR = Object.freeze({
  clicavel: 'cursor-pointer',
  bloqueada: 'cursor-not-allowed',
});

/** Hover só existe quando nenhuma pista mais forte já pintou a opção. */
const OPCAO_HOVER = 'hover:bg-ds-select-option-hover-bg';

/**
 * Resolve fundo e tinta da opção em exatamente uma classe cada.
 *
 * Precedência: desabilitada > selecionada > ativa > repouso. Uma opção
 * desabilitada nunca reage ao ponteiro, porque reagir sugeriria que aceita
 * clique.
 *
 * @param {{ selecionada?: boolean, ativa?: boolean, desabilitada?: boolean }} estado
 */
export function classesDaOpcao({ selecionada = false, ativa = false, desabilitada = false } = {}) {
  if (desabilitada) {
    return cx(OPCAO_CURSOR.bloqueada, OPCAO_TINTA.desabilitada);
  }
  if (selecionada) {
    return cx(OPCAO_CURSOR.clicavel, OPCAO_FUNDO.selecionada, OPCAO_TINTA.selecionada);
  }
  if (ativa) {
    return cx(OPCAO_CURSOR.clicavel, OPCAO_FUNDO.ativa, OPCAO_TINTA.repouso);
  }
  return cx(OPCAO_CURSOR.clicavel, OPCAO_HOVER, OPCAO_TINTA.repouso);
}

/** Linha de apoio da opção — menor e mais suave que o rótulo. */
export const OPCAO_DESCRICAO = 'text-ds-small text-ds-select-option-description';

/**
 * Rótulo do grupo — a MESMA tipografia do rótulo de campo, e é de propósito
 * que seja a mesma: os dois nomeiam algo dentro de um formulário, e o
 * usuário lê os dois na mesma passada.
 *
 * Acompanhou o rótulo do campo para a caixa natural. Um grupo chamado
 * "Custos Fixos" ou "Em férias" em caixa alta com tracking largo pesa mais
 * que as próprias opções que ele agrupa — e um cabeçalho não deve competir
 * com o conteúdo.
 *
 * DOCUMENT TYPE UX (2026-08-26) — filete inferior: tipografia sozinha
 * (tamanho menor + peso médio + cor `--ds-text-color-muted`) não bastou para
 * deixar inequívoco, numa leitura rápida, que a linha é cabeçalho e não
 * opção — usuário real leu "Proposta"/"Contrato" como se fossem os próprios
 * modelos (ver docs/document-platform/DOCUMENT_TYPE_UX_INVENTARIO_56_MODELOS_2026-08-26.md,
 * seção 3). O filete reusa o MESMO token do contorno do próprio painel
 * (`--ds-border-surface`, via `border-ds-select-panel-border`) — nenhuma cor
 * nova, nenhuma variante inventada — e não altera tipografia, mantendo a
 * decisão de caixa natural registrada acima.
 */
export const GRUPO_LABEL = cx(
  'block text-ds-small font-medium text-ds-select-group-label',
  'px-ds-select-option-x py-ds-1',
  'border-b border-b-ds-select-panel-border',
);

/** Estado vazio e estado de carregamento dentro do painel. */
export const PAINEL_AVISO = cx(
  'flex items-center gap-ds-2 min-h-ds-select-option px-ds-select-option-x',
  'font-ds-sans text-ds-small text-ds-select-empty-text',
);

/** Valor exibido no gatilho. `truncate` porque rótulo longo não quebra linha. */
export const VALOR = 'min-w-0 flex-1 truncate text-left';

/** Sem valor escolhido — mesma tinta de placeholder do campo. */
export const VALOR_VAZIO = 'text-ds-field-placeholder';

/** Seta do gatilho — decorativa; gira quando o painel abre. */
export const INDICADOR = cx(
  'shrink-0 text-ds-field-prefix',
  'transition-transform duration-ds-fast ease-ds-out motion-reduce:transition-none',
);
export const INDICADOR_ABERTO = 'rotate-180';

/** Marca de selecionado, à direita da opção. */
export const MARCA = 'shrink-0 text-ds-select-option-selected-text';

/** Linha da opção: rótulo à esquerda, marca à direita. */
export const OPCAO_LINHA = 'flex w-full items-center gap-ds-2';
