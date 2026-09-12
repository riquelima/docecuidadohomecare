/**
 * components/header/SmartHeaderPauseContext.js
 *
 * HDR-CENTER (2026-08-01) — centralização visual do botão de pausa/play do
 * Smart Header (modos contínuos Bloomberg/Marquee, WCAG 2.2.2 "Pause, Stop,
 * Hide" — ver cabeçalho de `SmartHeaderTicker.jsx` para a origem do
 * controle).
 *
 * CAUSA RAIZ do pedido original (print anexado pelo usuário, círculo
 * vermelho no botão): o botão vivia colado à faixa de texto dentro do
 * próprio `SmartHeaderTicker.jsx`, porque a faixa é forçada a ocupar 100%
 * do espaço do Smart Header (Fase 5.4, "o ticker não poderá possuir
 * espaços vazios"). O vão visualmente vazio entre o botão e o ícone de
 * status (escudo) pertence à estrutura FIXA de `Header.jsx` — fora do
 * componente do Smart Header — então não havia como centralizar o botão
 * ali sem ele passar a morar fisicamente em `Header.jsx`.
 *
 * Este contexto é o canal mínimo entre:
 *   - `SmartHeader.jsx`  — continua sendo o dono do estado real de
 *     "pausado" e de QUANDO o botão deve existir (já calcula
 *     `estrategia.continuo`/`semConteudoRotativo` para o próprio render,
 *     nenhum cálculo novo precisou ser inventado);
 *   - `Header.jsx`       — passa a ser o dono da POSIÇÃO visual do botão,
 *     numa zona própria e centralizada entre o Smart Header e o ícone de
 *     status (mesmo `gap-4` já usado ali, nenhum espaçamento novo).
 *
 * `SmartHeaderTicker.jsx` continua sendo quem efetivamente pausa a
 * animação CSS (via `trackRef`/classe `--pausado-manual`) — isso não
 * muda; só QUEM desenha o `<button>` clicável muda de lugar.
 *
 * `SmartHeaderPreview.jsx` (modal de configurações) NUNCA usa este
 * contexto — continua 100% no modo não controlado de `SmartHeaderTicker`
 * (botão próprio, inline, exatamente como antes desta mudança), porque não
 * existe nenhum `Header.jsx` real por perto do preview para prover a zona
 * externa. Ver comentário de `SmartHeaderTicker.jsx` (prop `pausado`
 * indefinida = modo não controlado, zero regressão no preview).
 */
import { createContext, useContext } from 'react';

export const SmartHeaderPauseContext = createContext({
  paused: false,
  setPaused: () => {},
  visible: false,
  setVisible: () => {},
});

export const useSmartHeaderPause = () => useContext(SmartHeaderPauseContext);
