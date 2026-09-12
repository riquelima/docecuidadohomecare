/**
 * Select — família 5 da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Cap. 4 / Fase 7 · ADR-DS-004.
 *
 * Objetivo: escolher **um** valor de uma lista conhecida.
 *
 * REGRAS DURAS
 *   • um select é um CAMPO — a casca, os estados e o foco vêm da família
 *     Campos, não de uma cópia;
 *   • rótulo sempre visível: `placeholder` é exemplo do que escolher, nunca
 *     o rótulo (Cap. 4);
 *   • o foco NUNCA sai do gatilho — a opção ativa é anunciada por
 *     `aria-activedescendant` (padrão APG para listbox de seleção única);
 *   • lista vazia e lista carregando são ESTADOS DO PAINEL, com texto — nunca
 *     um painel em branco.
 *
 * O que este componente NÃO é: `Autocomplete`. Não há campo de texto no
 * gatilho e não há filtragem por digitação livre — só type-ahead por primeira
 * letra, como no `<select>` nativo. Busca dentro do painel pertence ao
 * `Autocomplete`, que é família própria e fase própria (ver
 * ROADMAP_COMPONENT_LIBRARY.md e ADR-DS-004 · D43).
 */
import { Children, forwardRef, isValidElement, useCallback, useId, useMemo } from 'react';
import {
  HOVER_EDITAVEL,
  INVOLUCRO_BASE,
  SPINNER,
  TAMANHOS_LINHA,
  classesDoCampo,
} from '../Field/Field.classes.js';
import { AJUDA } from '../Field/Field.classes.js';
import { resolverEstado } from '../Field/Input.jsx';
import { useFieldContext } from '../Field/Field.jsx';
import {
  ANCORA,
  GATILHO,
  GRUPO_LABEL,
  INDICADOR,
  INDICADOR_ABERTO,
  MARCA,
  OPCAO_BASE,
  OPCAO_DESCRICAO,
  OPCAO_LINHA,
  PAINEL,
  PAINEL_AVISO,
  VALOR,
  VALOR_VAZIO,
  classesDaOpcao,
  cx,
} from './Select.classes.js';
import { useListbox } from './useListbox.js';
import { OverlayPortal } from '../../overlay/index.js';

const avisar = (condicao, mensagem) => {
  if (condicao && import.meta.env?.DEV) {
    console.warn(`[design-system/Select] ${mensagem}`);
  }
};

/* ══════════════════════════════════════════════════════════════════════════
 * Marcadores declarativos
 *
 * `Select.Option` e `Select.Group` NÃO se renderizam. São descrição: o
 * `Select` lê a árvore, monta o modelo e desenha o painel. É o que permite
 * ao teclado navegar uma lista achatada enquanto o olho vê grupos — sem que
 * quem escreve precise manter duas estruturas em sincronia.
 * ═════════════════════════════════════════════════════════════════════════ */

/** @type {React.FC<import('./Select.types').SelectOptionProps>} */
const Option = () => null;
Option.displayName = 'Select.Option';

/** @type {React.FC<import('./Select.types').SelectGroupProps>} */
const Group = () => null;
Group.displayName = 'Select.Group';

/**
 * Lê a árvore declarativa e devolve dois modelos da MESMA lista:
 * `blocos` para desenhar (grupos preservados) e `opcoes` achatada, na ordem
 * visual, para o teclado.
 *
 * IDENTIFICA `Option`/`Group` PELO `displayName`, NÃO por identidade de
 * referência de função (`filho.type === Option`) — achado da auditoria de
 * estabilidade de HMR (BT-001, 2026-07-31). Causa raiz: Fast Refresh
 * reexecuta `Select.jsx` como "self-accepting boundary" sempre que uma
 * dependência-folha muda (`Select.classes.js`, `useListbox.js`), recriando
 * `Option`/`Group` como referências de função NOVAS — mas quem consome
 * (`RelatoriosPage.jsx`, por ex.) não é reexecutado nesse mesmo ciclo, e seus
 * elementos `<Select.Option>` já montados continuam apontando para a
 * referência ANTIGA. `filho.type === Option` então falhava para toda opção
 * já renderizada, a lista ficava vazia e o painel caía em `emptyState`
 * ("Nenhuma opção disponível") até um F5 manual — só em dev; o build de
 * produção avalia o módulo uma única vez, então `Option`/`Group` nunca são
 * recriados ali, e o sintoma não existe fora do Fast Refresh.
 * `displayName` é uma string literal reatribuída de forma IDÊNTICA a cada
 * execução do módulo — sobrevive à recriação da função e resolve o
 * descasamento sem mudar a API pública (`Select.Option`/`Select.Group`
 * continuam os mesmos componentes, só a comparação interna mudou).
 */
/**
 * Texto puro de um rótulo de opção, que pode ser JSX.
 *
 * ACAD-PRE-001 (2026-08-28) — o rótulo era reduzido com `String(rotulo ?? '')`.
 * Isso funciona para `<Select.Option>Texto</Select.Option>`, e produz
 * `"[object Object],[object Object]"` para qualquer rótulo composto, que é o
 * padrão em quatro telas do produto (o seletor de modelos do "Gerar Documento"
 * e o de competências da Conferência entre elas — este último é o
 * `TRAINING_BUG-03` registrado na produção do treinamento, cuja causa raiz
 * estava aqui, no Design System, e não na tela).
 *
 * A correção separa as duas necessidades que estavam sobrepostas: a LISTA
 * renderiza o JSX original (com seus `<span>` e classes), e o BOTÃO fechado —
 * que precisa de uma linha só, truncável — usa este texto puro. A API pública
 * não muda: `Select.Option` sempre aceitou filhos.
 */
function textoDoRotulo(no) {
  if (no === null || no === undefined || typeof no === 'boolean') return '';
  if (typeof no === 'string' || typeof no === 'number') return String(no);
  if (Array.isArray(no)) return no.map(textoDoRotulo).join('');
  if (isValidElement(no)) return textoDoRotulo(no.props?.children);
  return '';
}

function lerFilhos(children) {
  const blocos = [];
  const opcoes = [];

  const adicionar = (elemento) => {
    const { value, disabled = false, disabledReason, description, children: rotulo } = elemento.props;
    const opcao = {
      value,
      label: rotulo ?? '',
      // Texto puro do rótulo — para o botão fechado, para o `aria-label` e para
      // qualquer comparação. Ver `textoDoRotulo`.
      labelTexto: textoDoRotulo(rotulo),
      disabled, disabledReason, description,
    };
    opcoes.push(opcao);
    return opcao;
  };

  Children.forEach(children, (filho) => {
    if (!isValidElement(filho)) return;

    if (filho.type?.displayName === Group.displayName) {
      const doGrupo = [];
      Children.forEach(filho.props.children, (neto) => {
        if (isValidElement(neto) && neto.type?.displayName === Option.displayName) doGrupo.push(adicionar(neto));
      });
      blocos.push({ tipo: 'grupo', label: filho.props.label, opcoes: doGrupo });
      return;
    }

    if (filho.type?.displayName === Option.displayName) {
      blocos.push({ tipo: 'opcao', opcao: adicionar(filho) });
    }
  });

  return { blocos, opcoes };
}

/** Spinner do estado loading — o mesmo do campo, não uma segunda animação. */
function Spinner() {
  return (
    <svg className={SPINNER} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** Seta do gatilho. Decorativa — o estado é dito por `aria-expanded`. */
function Seta({ aberto }) {
  return (
    <svg
      className={cx(INDICADOR, aberto && INDICADOR_ABERTO)}
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Marca da opção escolhida. Cor é reforço — a pista real é `aria-selected`. */
function Marca() {
  return (
    <svg className={MARCA} viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true" focusable="false">
      <path d="M3 8.5l3.5 3.5L13 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * @type {React.ForwardRefExoticComponent<import('./Select.types').SelectProps>}
 */
const Select = forwardRef(function Select(
  {
    value,
    onChange,
    placeholder = 'Selecione',
    variant = 'default',
    size = 'md',
    state,
    disabled,
    readOnly,
    loading,
    loadingLabel,
    loadingState = 'Carregando opções…',
    emptyState = 'Nenhuma opção disponível',
    disabledReason,
    invalid,
    helpText,
    className,
    id,
    children,
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref,
) {
  const contexto = useFieldContext();
  const gerado = useId();
  const idFinal = id ?? contexto?.id ?? gerado;
  const idPainel = `${gerado}-painel`;
  const idMotivo = `${gerado}-motivo`;
  const idAjuda = `${gerado}-ajuda`;

  const estaDesabilitado = disabled ?? contexto?.disabled ?? false;
  const estaSomenteLeitura = readOnly ?? contexto?.readOnly ?? false;
  const estaCarregando = loading ?? contexto?.loading ?? false;
  const estaInvalido = invalid ?? contexto?.invalid ?? false;

  const estado = resolverEstado({
    state,
    disabled: estaDesabilitado,
    readOnly: estaSomenteLeitura,
    loading: estaCarregando,
    invalid: estaInvalido,
    tom: contexto?.tom,
  });

  avisar(
    estaCarregando && !loadingLabel,
    'loading sem loadingLabel: o texto de progresso é o que comunica o estado a quem usa leitor de tela. Ver ADR-DS-001 · D11.',
  );
  avisar(
    estaDesabilitado && !disabledReason,
    'desabilitado sem disabledReason: campo desabilitado sempre explica por quê (Cap. 4).',
  );
  avisar(
    Boolean(helpText) && Boolean(contexto),
    'helpText dentro de um Field: a ajuda do campo é `hint`, no Field. Duas linhas de ajuda para o mesmo controle é ruído — remova uma.',
  );

  const { blocos, opcoes } = useMemo(() => lerFilhos(children), [children]);

  /**
   * Bloqueado para ABERTURA. `readonly` continua focável e com valor legível,
   * como manda o Cap. 4 — o que ele não faz é abrir a lista.
   *
   * `loading` NÃO bloqueia, e essa é uma divergência deliberada em relação ao
   * `Input` (ADR-DS-004 · D42). Num campo de texto, "carregando" quer dizer
   * *o valor está sendo resolvido, não digite*. Num select, quer dizer *as
   * opções estão vindo* — e abrir para ler "Carregando opções…" informa em
   * vez de atrapalhar. Escolher continua impossível, porque não há o que
   * escolher. Sem isso, `loadingState` seria uma prop inalcançável.
   */
  const bloqueado = estaDesabilitado || estaSomenteLeitura;

  const aoEscolher = useCallback((novo) => onChange?.(novo), [onChange]);

  const listbox = useListbox({ opcoes, valor: value, aoEscolher, bloqueado });
  const { aberto, ativo, setAtivo, abrir, fechar, escolher, aoTeclar } = listbox;

  const selecionada = opcoes.find((o) => o.value === value);
  const idOpcao = (indice) => `${gerado}-opcao-${indice}`;

  // `helpText` só existe fora de um Field: dentro dele, a ajuda é do Field.
  const mostraAjuda = Boolean(helpText) && !contexto;

  /**
   * `aria-describedby` do consumidor entra na lista, não é substituído por ela
   * (Wave 4.5).
   *
   * O atributo é ACUMULATIVO por especificação — vale uma lista de ids, e cada
   * um contribui com um pedaço da descrição. Emitir só os descritores próprios
   * do componente apagava silenciosamente a descrição de quem chamou; foi
   * assim que os campos do Smart Header perderam a explicação que já tinham.
   *
   * Sai do `rest` de propósito: se ficasse lá, o `{...rest}` no botão
   * escreveria o atributo e o `aria-describedby` explícito logo abaixo o
   * sobrescreveria — que é exatamente o defeito corrigido aqui.
   */
  const descritores =
    cx(
      ariaDescribedBy,
      contexto?.describedBy,
      disabledReason && idMotivo,
      mostraAjuda && idAjuda,
    ) || undefined;

  /** Índice global da opção dentro da lista achatada. */
  let cursor = -1;
  const proximoIndice = () => {
    cursor += 1;
    return cursor;
  };

  const renderizarOpcao = (opcao, indice) => {
    const estaSelecionada = opcao.value === value;
    const estaAtiva = indice === ativo;

    return (
      <div
        key={opcao.value}
        id={idOpcao(indice)}
        role="option"
        aria-selected={estaSelecionada}
        aria-disabled={opcao.disabled || undefined}
        data-ds-ativo={estaAtiva || undefined}
        data-ds-valor={opcao.value}
        className={cx(OPCAO_BASE, classesDaOpcao({
          selecionada: estaSelecionada,
          ativa: estaAtiva,
          desabilitada: opcao.disabled,
        }))}
        // `pointerdown` em vez de `click`: o listener de clique-fora também
        // escuta `pointerdown`, e sem isto o painel fecharia antes de a
        // escolha acontecer.
        onPointerDown={(evento) => {
          evento.preventDefault();
          escolher(indice);
        }}
        onPointerEnter={() => !opcao.disabled && setAtivo(indice)}
      >
        <span className={OPCAO_LINHA}>
          <span className="min-w-0 flex-1 truncate">{opcao.label}</span>
          {estaSelecionada && <Marca />}
        </span>
        {opcao.description && <span className={OPCAO_DESCRICAO}>{opcao.description}</span>}
        {opcao.disabled && opcao.disabledReason && (
          <span className="sr-only">{opcao.disabledReason}</span>
        )}
      </div>
    );
  };

  const painelVazio = !estaCarregando && opcoes.length === 0;

  return (
    <>
      <div className={ANCORA} ref={listbox.ancoraRef}>
        <div
          className={cx(
            INVOLUCRO_BASE,
            TAMANHOS_LINHA[size],
            classesDoCampo(variant, estado),
            !bloqueado && HOVER_EDITAVEL,
            className,
          )}
          data-ds-state={estado}
        >
          {estaCarregando && <Spinner />}

          <button
            {...rest}
            ref={(no) => {
              listbox.gatilhoRef.current = no;
              if (typeof ref === 'function') ref(no);
              else if (ref) ref.current = no;
            }}
            id={idFinal}
            type="button"
            role="combobox"
            className={GATILHO}
            disabled={estaDesabilitado}
            aria-haspopup="listbox"
            aria-expanded={aberto}
            aria-controls={aberto ? idPainel : undefined}
            aria-activedescendant={aberto && ativo >= 0 ? idOpcao(ativo) : undefined}
            aria-invalid={estado === 'error' || undefined}
            aria-required={contexto?.required || undefined}
            aria-disabled={estaDesabilitado || estaSomenteLeitura || undefined}
            aria-busy={estaCarregando || undefined}
            aria-describedby={descritores}
            onClick={() => (aberto ? fechar() : abrir())}
            onKeyDown={aoTeclar}
          >
            <span className={cx(VALOR, !selecionada && VALOR_VAZIO)}>
              {selecionada ? (selecionada.labelTexto || selecionada.label) : placeholder}
            </span>
            <Seta aberto={aberto} />
          </button>
        </div>

        {/* Painel em `div`, não em `ul`. Lista com semântica implícita entra
            em conflito com `role="group"`/`role="option"` — o axe acusou
            exatamente isso. `div` não carrega semântica, então o único
            significado que existe aqui é o declarado por ARIA. */}
        {aberto && (
          <OverlayPortal>
            <div
              id={idPainel}
              role="listbox"
              ref={listbox.painelRef}
              className={PAINEL}
              style={listbox.estiloDoPainel}
              data-ds-lado={listbox.ladoDoPainel}
              aria-label={placeholder}
            >
            {estaCarregando && (
              <div className={PAINEL_AVISO}>
                <Spinner />
                {loadingState}
              </div>
            )}
            {painelVazio && <div className={PAINEL_AVISO}>{emptyState}</div>}

            {/* Enquanto carrega, a lista some: mostrar opções antigas sob um
                spinner convida a escolher um valor que está prestes a mudar. */}
            {!estaCarregando && blocos.map((bloco, i) =>
              bloco.tipo === 'grupo' ? (
                // `role="group"` com `aria-label`: o leitor anuncia o nome do
                // grupo ao entrar nele, e o rótulo não vira uma opção falsa.
                <div key={`g${i}`} role="group" aria-label={bloco.label}>
                  <span className={GRUPO_LABEL} aria-hidden="true">
                    {bloco.label}
                  </span>
                  {bloco.opcoes.map((opcao) => renderizarOpcao(opcao, proximoIndice()))}
                </div>
              ) : (
                renderizarOpcao(bloco.opcao, proximoIndice())
              ),
            )}
            </div>
          </OverlayPortal>
        )}
      </div>

      {/* Leitor de tela não vê tooltip: o motivo precisa existir como texto. */}
      {disabledReason && (
        <span id={idMotivo} className="sr-only">
          {disabledReason}
        </span>
      )}
      {mostraAjuda && (
        <span id={idAjuda} className={AJUDA}>
          {helpText}
        </span>
      )}
      {estaCarregando && (
        <span className="sr-only" aria-live="polite">
          {loadingLabel ?? loadingState}
        </span>
      )}
    </>
  );
});

Select.Option = Option;
Select.Group = Group;

export { Select, Option as SelectOption, Group as SelectGroup };
export default Select;
