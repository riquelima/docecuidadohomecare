/**
 * useDatePickerPanel.js — Comportamento de CALENDÁRIO do DatePicker
 * ============================================================================
 * DS v1.0.0 · Fase Data Entry Avançado (construção).
 *
 * Mesma separação que a Fase 8 já aplicou ao `useListbox` do Select:
 *
 *   portal, posicionamento, descarte, pilha, foco   →  `overlay/useOverlay`
 *   abrir/fechar, navegar por dia, mês e ano         →  aqui
 *
 * Continua interno: não sai por `index.js` nem por `internal.js`. Quem
 * precisa de um calendário usa `DatePicker`.
 *
 * CONVERSÃO DE DATA — preserva byte a byte a convenção já usada em toda a
 * base ('YYYY-MM-DD' com meio-dia fixo, T12:00:00, para nunca sofrer
 * off-by-one por fuso horário: mesmo padrão de `escalaShared`, `pricingEngine`
 * e `formatters`, e do próprio `DatePicker` legado que esta família
 * substitui).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useOverlay } from '../../overlay/index.js';

/**
 * Largura fixa do painel do calendário (2026-07-31, evolução da
 * infraestrutura de Overlay — auditoria de 2026-07-31, "Causa 2"). Medida
 * empiricamente em Chromium real: com o gatilho bem mais largo do que o
 * calendário precisa (então nada o aperta), o cabeçalho (2 setas de
 * navegação + `Select` de mês + `Select` de ano) e a grade de 7 dias
 * chegam, os dois, a exatos 228px de largura intrínseca. Ajuste fino visual
 * (2026-07-31, mesmo dia): comparado lado a lado contra 232px/236px/240px
 * em navegador real — os três eliminam igualmente o corte/sobreposição, mas
 * 240px carregava 12px de folga sobre o mínimo intrínseco, mais do que a
 * variação de fonte entre navegadores exige. Congelado em 236px: 8px de
 * folga, visualmente mais compacto, ainda com margem de segurança real
 * (232px, com só 4px, foi descartado por risco de reintroduzir o corte de
 * forma intermitente em fontes/SOs diferentes do medido) — mesmo espírito
 * da `FOLGA` de `useAnchoredPosition.js`, uma margem de segurança nomeada,
 * não um número solto.
 *
 * Diferente do `Select` (cujo painel de opções pode, por natureza,
 * legitimamente ser tão estreito quanto o campo — por isso não passa
 * `larguraDaCamada`, fica no default `'ancora'` de `useOverlay`), o
 * calendário tem uma largura própria, sempre a mesma, independente da
 * largura do campo: nem deve cortar o cabeçalho quando o campo é estreito
 * (bug relatado — Dashboard/Contratos/Propostas), nem deve esticar para
 * acompanhar um campo largo.
 */
const LARGURA_PAINEL_CALENDARIO = 236;

/** 'YYYY-MM-DD' → Date (meio-dia fixo) · `undefined` se vazia ou inválida. */
export function paraData(isoStr) {
  if (!isoStr) return undefined;
  const d = new Date(`${String(isoStr).slice(0, 10)}T12:00:00`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/** Date → 'YYYY-MM-DD' · '' se vazia. */
export function paraIso(date) {
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const mesmoDia = (a, b) => Boolean(a && b) && paraIso(a) === paraIso(b);

/**
 * Grade de 6 semanas (42 dias) contendo o mês de `mesVisivel`, começando no
 * domingo — a mesma convenção de calendário do legado (`fixedWeeks`, padrão
 * do sistema desde 2026-07-11: altura constante entre meses de 4 e 6
 * semanas, para o painel nunca "pular" de posição ao trocar de mês).
 */
function grade(mesVisivel) {
  const ano = mesVisivel.getFullYear();
  const mes = mesVisivel.getMonth();
  const primeiroDoMes = new Date(ano, mes, 1);
  const inicio = new Date(ano, mes, 1 - primeiroDoMes.getDay());

  const dias = [];
  for (let i = 0; i < 42; i += 1) {
    const dia = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
    dias.push(dia);
  }
  return dias;
}

/**
 * @param {object} params
 * @param {string|undefined} params.value 'YYYY-MM-DD' ou ''.
 * @param {(iso: string) => void} params.aoEscolher
 * @param {boolean} params.bloqueado
 * @param {number} params.anoMin
 * @param {number} params.anoMax
 */
export function useDatePickerPanel({ value, aoEscolher, bloqueado, anoMin, anoMax }) {
  const [aberto, setAberto] = useState(false);
  const selecionada = paraData(value);
  const hoje = useMemo(() => new Date(), []);
  const [mesVisivel, setMesVisivel] = useState(selecionada ?? hoje);
  const [diaFocado, setDiaFocado] = useState(selecionada ?? hoje);
  const gatilhoRef = useRef(null);

  const fechar = useCallback((devolverFoco = true) => {
    setAberto(false);
    if (devolverFoco) gatilhoRef.current?.focus();
  }, []);

  const camada = useOverlay({
    aberto,
    aoDescartar: (motivo) => fechar(motivo === 'escape'),
    ancorar: true,
    travarRolagem: false,
    devolverFoco: false,
    larguraDaCamada: LARGURA_PAINEL_CALENDARIO,
  });

  // Reabre sempre no mês da data selecionada — ou, sem data ainda, no mês
  // atual —, nunca numa navegação anterior deixada "presa" (mesma correção
  // de UX que o legado já tinha).
  useEffect(() => {
    if (!aberto) return;
    const base = selecionada ?? hoje;
    setMesVisivel(base);
    setDiaFocado(base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);

  const abrir = useCallback(() => {
    if (bloqueado) return;
    setAberto(true);
  }, [bloqueado]);

  const dentroDoLimite = useCallback(
    (data) => data.getFullYear() >= anoMin && data.getFullYear() <= anoMax,
    [anoMin, anoMax],
  );

  const escolher = useCallback(
    (data) => {
      if (!dentroDoLimite(data)) return;
      aoEscolher(paraIso(data));
      fechar();
    },
    [dentroDoLimite, aoEscolher, fechar],
  );

  const irParaHoje = useCallback(() => escolher(hoje), [escolher, hoje]);
  const limpar = useCallback(() => {
    aoEscolher('');
    fechar();
  }, [aoEscolher, fechar]);

  const mudarMes = useCallback((delta) => {
    setMesVisivel((m) => {
      const proximo = new Date(m.getFullYear(), m.getMonth() + delta, 1);
      return proximo;
    });
  }, []);

  const irParaMes = useCallback((indice) => {
    setMesVisivel((m) => new Date(m.getFullYear(), indice, 1));
  }, []);

  const irParaAno = useCallback((ano) => {
    setMesVisivel((m) => new Date(ano, m.getMonth(), 1));
  }, []);

  const noAnoMin = mesVisivel.getFullYear() <= anoMin && mesVisivel.getMonth() === 0;
  const noAnoMax = mesVisivel.getFullYear() >= anoMax && mesVisivel.getMonth() === 11;

  const dias = useMemo(() => grade(mesVisivel), [mesVisivel]);

  /** Move o foco por `deltaDias`, acompanhando o mês visível quando necessário. */
  const moverFoco = useCallback(
    (deltaDias) => {
      setDiaFocado((atual) => {
        const proximo = new Date(atual.getFullYear(), atual.getMonth(), atual.getDate() + deltaDias);
        if (!dentroDoLimite(proximo)) return atual;
        if (proximo.getMonth() !== mesVisivel.getMonth() || proximo.getFullYear() !== mesVisivel.getFullYear()) {
          setMesVisivel(new Date(proximo.getFullYear(), proximo.getMonth(), 1));
        }
        return proximo;
      });
    },
    [dentroDoLimite, mesVisivel],
  );

  const moverMes = useCallback(
    (deltaMeses) => {
      setDiaFocado((atual) => {
        const proximo = new Date(atual.getFullYear(), atual.getMonth() + deltaMeses, atual.getDate());
        if (!dentroDoLimite(proximo)) return atual;
        setMesVisivel(new Date(proximo.getFullYear(), proximo.getMonth(), 1));
        return proximo;
      });
    },
    [dentroDoLimite],
  );

  /** Teclado da grade — padrão APG "Date Picker Dialog". */
  const aoTeclarNaGrade = useCallback(
    (evento) => {
      switch (evento.key) {
        case 'ArrowRight':
          evento.preventDefault();
          moverFoco(1);
          return;
        case 'ArrowLeft':
          evento.preventDefault();
          moverFoco(-1);
          return;
        case 'ArrowDown':
          evento.preventDefault();
          moverFoco(7);
          return;
        case 'ArrowUp':
          evento.preventDefault();
          moverFoco(-7);
          return;
        case 'Home':
          evento.preventDefault();
          moverFoco(-diaFocado.getDay());
          return;
        case 'End':
          evento.preventDefault();
          moverFoco(6 - diaFocado.getDay());
          return;
        case 'PageUp':
          evento.preventDefault();
          moverMes(evento.shiftKey ? -12 : -1);
          return;
        case 'PageDown':
          evento.preventDefault();
          moverMes(evento.shiftKey ? 12 : 1);
          return;
        case 'Enter':
        case ' ':
          evento.preventDefault();
          escolher(diaFocado);
          return;
        case 'Escape':
          evento.preventDefault();
          fechar();
          return;
        default:
          break;
      }
    },
    [diaFocado, moverFoco, moverMes, escolher, fechar],
  );

  return {
    aberto,
    abrir,
    fechar,
    escolher,
    limpar,
    irParaHoje,
    mesVisivel,
    mudarMes,
    irParaMes,
    irParaAno,
    noAnoMin,
    noAnoMax,
    dias,
    diaFocado,
    setDiaFocado,
    aoTeclarNaGrade,
    dentroDoLimite,
    ehHoje: (data) => mesmoDia(data, hoje),
    ehSelecionado: (data) => mesmoDia(data, selecionada),
    gatilhoRef,
    ancoraRef: camada.ancoraRef,
    painelRef: camada.camadaRef,
    estiloDoPainel: camada.estiloDaCamada,
    ladoDoPainel: camada.posicao?.lado,
  };
}
