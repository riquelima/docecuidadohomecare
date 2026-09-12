/**
 * useListbox.js — Comportamento de LISTA do Select
 * ============================================================================
 * DS v1.0.0 · Fase 7 (ADR-DS-004) · reescrito na Fase 8 (ADR-DS-005).
 *
 * A Fase 7 escreveu aqui uma infraestrutura de abertura própria — descarte,
 * clique fora, `Esc` — porque a camada de Overlay não existia. A Fase 8
 * construiu essa camada, e este gancho **devolveu tudo que não era dele**:
 *
 *   portal, posicionamento, descarte, pilha, foco   →  `overlay/useOverlay`
 *   abrir/fechar, setas, Home/End, type-ahead       →  continua aqui
 *
 * O que sobrou é o que sempre foi específico de listbox: navegar por uma
 * lista de opções, pular as desabilitadas e achar item pela primeira letra.
 * Descartar camada não é comportamento de lista — é de camada.
 *
 * Continua interno: não sai por `index.js` nem por `internal.js`. Quem
 * precisa de um listbox usa `Select`.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useOverlay } from '../../overlay/index.js';

/** Janela de digitação do type-ahead. Duas teclas seguidas somam a busca. */
const JANELA_DIGITACAO = 500;

/**
 * Índice da próxima opção habilitada a partir de `origem`, andando `passo`.
 * Devolve `origem` quando não há nenhuma — lista inteira desabilitada não
 * pode travar o teclado num laço.
 */
function proximaHabilitada(opcoes, origem, passo) {
  for (let i = 1; i <= opcoes.length; i += 1) {
    const alvo = origem + passo * i;
    if (alvo < 0 || alvo >= opcoes.length) break;
    if (!opcoes[alvo].disabled) return alvo;
  }
  return origem;
}

/** Primeira (ou última) opção habilitada da lista. */
function extremoHabilitado(opcoes, doFim = false) {
  const indices = opcoes.map((_, i) => i);
  const ordem = doFim ? indices.reverse() : indices;
  const achado = ordem.find((i) => !opcoes[i].disabled);
  return achado ?? -1;
}

/**
 * Estado de abertura, navegação e type-ahead de um listbox ancorado.
 *
 * @param {object} params
 * @param {Array<{value: string, label: string, disabled?: boolean}>} params.opcoes
 *   Lista ACHATADA — grupos já resolvidos. O teclado navega a lista visual,
 *   não a árvore de grupos.
 * @param {string|undefined} params.valor Valor selecionado.
 * @param {(valor: string) => void} params.aoEscolher
 * @param {boolean} params.bloqueado `disabled`, `readOnly` ou `loading`.
 */
export function useListbox({ opcoes, valor, aoEscolher, bloqueado }) {
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(-1);

  const gatilhoRef = useRef(null);
  const digitacaoRef = useRef({ texto: '', em: 0 });

  const indiceDoValor = opcoes.findIndex((o) => o.value === valor);

  const fechar = useCallback((devolverFoco = true) => {
    setAberto(false);
    setAtivo(-1);
    if (devolverFoco) gatilhoRef.current?.focus();
  }, []);

  /**
   * Descarte por clique fora e por `Esc` vem da infraestrutura. O motivo
   * decide se o foco volta: `Esc` devolve (o usuário continua no campo);
   * clique fora não (ele já foi para outro lugar).
   *
   * `travarRolagem: false` de propósito — um dropdown NÃO prende a página.
   * Rolar com a lista aberta é normal, e o painel acompanha a âncora.
   *
   * `devolverFoco: false` porque este componente já cuida do foco sozinho:
   * ele nunca sai do gatilho (padrão APG), então não há o que restaurar.
   */
  const camada = useOverlay({
    aberto,
    aoDescartar: (motivo) => fechar(motivo === 'escape'),
    ancorar: true,
    travarRolagem: false,
    devolverFoco: false,
  });

  const abrir = useCallback(
    (inicial) => {
      if (bloqueado) return;
      setAberto(true);
      setAtivo(inicial ?? (indiceDoValor >= 0 ? indiceDoValor : extremoHabilitado(opcoes)));
    },
    [bloqueado, indiceDoValor, opcoes],
  );

  const escolher = useCallback(
    (indice) => {
      const opcao = opcoes[indice];
      if (!opcao || opcao.disabled) return;
      aoEscolher(opcao.value);
      fechar();
    },
    [opcoes, aoEscolher, fechar],
  );

  /**
   * Type-ahead. Funciona aberto E fechado — é assim que um `<select>` nativo
   * se comporta, e quem usa teclado conta com isso.
   */
  const digitar = useCallback(
    (tecla) => {
      const agora = Date.now();
      const anterior = digitacaoRef.current;
      const texto =
        agora - anterior.em > JANELA_DIGITACAO ? tecla.toLowerCase() : anterior.texto + tecla.toLowerCase();
      digitacaoRef.current = { texto, em: agora };

      const achado = opcoes.findIndex(
        (o) => !o.disabled && o.label.toLowerCase().startsWith(texto),
      );
      if (achado < 0) return;

      if (aberto) setAtivo(achado);
      else aoEscolher(opcoes[achado].value);
    },
    [opcoes, aberto, aoEscolher],
  );

  /** Teclado do gatilho — padrão APG para listbox de seleção única. */
  const aoTeclar = useCallback(
    (evento) => {
      if (bloqueado) return;
      const { key, altKey } = evento;

      if (!aberto) {
        if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
          evento.preventDefault();
          abrir();
          return;
        }
        if (key === 'Home' || key === 'End') {
          evento.preventDefault();
          abrir(extremoHabilitado(opcoes, key === 'End'));
          return;
        }
      } else {
        switch (key) {
          case 'ArrowDown':
            evento.preventDefault();
            setAtivo((i) => proximaHabilitada(opcoes, i, 1));
            return;
          case 'ArrowUp':
            evento.preventDefault();
            // Alt+↑ fecha sem escolher — simetria com Alt+↓ que abre.
            if (altKey) fechar();
            else setAtivo((i) => proximaHabilitada(opcoes, i, -1));
            return;
          case 'Home':
            evento.preventDefault();
            setAtivo(extremoHabilitado(opcoes));
            return;
          case 'End':
            evento.preventDefault();
            setAtivo(extremoHabilitado(opcoes, true));
            return;
          case 'Enter':
          case ' ':
            evento.preventDefault();
            escolher(ativo);
            return;
          case 'Escape':
            evento.preventDefault();
            fechar();
            return;
          case 'Tab':
            // Tab NÃO é interceptado: fecha o painel e deixa o foco seguir.
            // Prender o Tab seria armadilha de foco — infraestrutura de
            // Overlay, proibida nesta fase.
            fechar(false);
            return;
          default:
            break;
        }
      }

      // Caractere imprimível único → type-ahead. Modificadores não contam.
      if (key.length === 1 && !evento.ctrlKey && !evento.metaKey && !evento.altKey && key !== ' ') {
        evento.preventDefault();
        digitar(key);
      }
    },
    [aberto, bloqueado, opcoes, ativo, abrir, fechar, escolher, digitar],
  );

  /**
   * Mantém a opção ativa visível durante a navegação por teclado. Sem isto, a
   * seta continua andando enquanto a lista fica parada — o defeito clássico
   * de listbox com rolagem.
   */
  useEffect(() => {
    if (!aberto || ativo < 0) return;
    const alvo = camada.camadaRef.current?.querySelector('[data-ds-ativo="true"]');
    // Guarda de ambiente: `scrollIntoView` não existe em jsdom, e um host sem
    // essa API não pode derrubar o componente — a rolagem é conforto, não
    // função. Sem a guarda, o teste inteiro cai num erro de commit do React.
    if (typeof alvo?.scrollIntoView === 'function') alvo.scrollIntoView({ block: 'nearest' });
  }, [aberto, ativo]);

  /** O campo deixou de aceitar interação enquanto estava aberto. */
  useEffect(() => {
    if (bloqueado && aberto) fechar(false);
  }, [bloqueado, aberto, fechar]);

  return {
    aberto,
    ativo,
    setAtivo,
    abrir,
    fechar,
    escolher,
    aoTeclar,
    gatilhoRef,
    indiceDoValor,
    // Vindos da camada: a âncora medida, o nó do painel e o estilo já
    // calculado. O componente só os aplica — não recalcula nada.
    ancoraRef: camada.ancoraRef,
    painelRef: camada.camadaRef,
    estiloDoPainel: camada.estiloDaCamada,
    ladoDoPainel: camada.posicao?.lado,
  };
}
