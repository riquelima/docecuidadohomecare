/**
 * components/header/SmartHeaderAnimatedContent.jsx
 *
 * Fase 5 do Smart Header Center (Etapa 6 — "Animações"). Camada de
 * transição para os modos DISCRETOS (troca de 1 widget por vez, ao
 * contrário dos modos contínuos Bloomberg/Marquee — ver
 * `SmartHeaderTicker.jsx`). Usa `framer-motion` — já uma dependência
 * existente do projeto (`package.json`, não adicionada nesta fase) — via
 * `AnimatePresence`, o jeito correto de animar ENTRADA e SAÍDA ao mesmo
 * tempo (o que `SmartHeaderContent.jsx` sozinho, com apenas classes
 * `animate-in` do `tailwindcss-animate`, não conseguia: só anima entrada,
 * nunca a saída do widget anterior).
 *
 * `SmartHeaderContent.jsx` (componente burro, inalterado) continua sendo
 * quem renderiza o conteúdo em si — este arquivo só decide COMO ele entra/
 * sai da tela.
 */
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SmartHeaderContent from './SmartHeaderContent';

// Cada variante: { initial, animate, exit, transition, modoAnimatePresence }
// `modoAnimatePresence`: 'wait' = espera a saída terminar antes de entrar
// (troca sequencial); 'sync' (default do framer-motion sem `mode`) = saída
// e entrada sobrepostas (crossfade de verdade).
// BUGFIX ("sombra" no header, 2026-08-23 — achado do usuário em vídeo, em
// TODAS as páginas): `modo: 'sync'` (herdado da correção GL-003 P1 acima,
// preservado por causa do bug real de animação travada em aba oculta) monta
// o widget ENTRANTE no mesmo instante em que o widget SAINTE começa a sumir
// — os dois ficam de verdade sobrepostos na tela por toda a duração de
// `transition`. Com a duração original (0.3-0.5s) e o texto SAINTE
// (ex. "58 alertas críticos exigem atenção...") sendo mais longo que o
// ENTRANTE (ex. "Cuidar é transformar vidas."), esse meio segundo de
// sobreposição real de opacidade é visível a olho nu como um "fantasma"/
// sombra de texto — não é uma sombra CSS nem um artefato de gravação, é a
// própria sobreposição do crossfade, só que longa demais pra passar
// despercebida. Correção: cada variante agora declara uma `transition`
// PRÓPRIA e bem mais curta dentro do seu `exit` (a saída, que é a metade da
// sobreposição que dá a sensação de "sombra"), mantendo a duração original
// só na ENTRADA (`animate`) — o widget novo continua com uma transição
// suave e perceptível, mas o antigo agora sai quase instantaneamente em vez
// de ficar meio segundo semi-visível por cima do novo. `modo: 'sync'`
// continua intocado (a causa raiz da GL-003 P1 não muda: só a duração da
// saída).
const SAIDA_RAPIDA = { duration: 0.12 };

const VARIANTES = Object.freeze({
  fade: {
    // CORREÇÃO GL-003 P1 — ONDA 5A (2026-08-22): era 'wait'. Com 'wait',
    // AnimatePresence só monta o widget ENTRANTE depois que a animação de
    // SAÍDA do widget anterior termina (onExitComplete). Essa conclusão
    // depende de requestAnimationFrame — que o Chrome suspende quando a
    // aba perde visibilidade/foco (comportamento padrão do navegador, não
    // um bug do app). Reproduzido e confirmado ao vivo: com a aba oculta,
    // a animação de saída fica presa em currentTime=0 para sempre
    // (`document.getAnimations()`), e o widget novo (ex.: Alertas
    // Críticos) nunca chega a aparecer, mesmo com o estado React já
    // correto — o Smart Header fica visualmente travado no widget antigo.
    // 'sync' (mesmo padrão já usado por `crossfade` abaixo) monta o
    // widget entrante imediatamente, em paralelo à saída do antigo — o
    // texto correto passa a estar no DOM assim que o React renderiza,
    // independentemente da animação de opacidade concluir. `position:
    // 'absolute'` no exit evita que os dois ocupem espaço no layout ao
    // mesmo tempo (mesma técnica do `crossfade`).
    modo: 'sync',
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0, position: 'absolute', transition: SAIDA_RAPIDA },
    transition: { duration: 0.3 },
  },
  'slide-horizontal': {
    // CORREÇÃO GL-003 P1 — ONDA 5A (2026-08-22): ver comentário completo em `fade` acima — mesma causa raiz, mesma correção.
    modo: 'sync',
    initial: { opacity: 0, x: 16 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -16, position: 'absolute', transition: SAIDA_RAPIDA },
    transition: { duration: 0.3 },
  },
  'slide-vertical': {
    // CORREÇÃO GL-003 P1 — ONDA 5A (2026-08-22): ver comentário completo em `fade` acima — mesma causa raiz, mesma correção.
    modo: 'sync',
    initial: { opacity: 0, y: -10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 10, position: 'absolute', transition: SAIDA_RAPIDA },
    transition: { duration: 0.3 },
  },
  crossfade: {
    modo: 'sync', // saída e entrada sobrepostas — diferença real vs 'fade'
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0, position: 'absolute', transition: SAIDA_RAPIDA },
    transition: { duration: 0.5 },
  },
  flip: {
    // CORREÇÃO GL-003 P1 — ONDA 5A (2026-08-22): ver comentário completo em `fade` acima — mesma causa raiz, mesma correção.
    modo: 'sync',
    initial: { opacity: 0, rotateX: -90 },
    animate: { opacity: 1, rotateX: 0 },
    exit: { opacity: 0, rotateX: 90, position: 'absolute', transition: SAIDA_RAPIDA },
    transition: { duration: 0.35 },
    style: { transformPerspective: 400 },
  },
  cards: {
    // CORREÇÃO GL-003 P1 — ONDA 5A (2026-08-22): ver comentário completo em `fade` acima — mesma causa raiz, mesma correção.
    modo: 'sync',
    initial: { opacity: 0, y: 10, scale: 0.94 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -10, scale: 0.94, position: 'absolute', transition: SAIDA_RAPIDA },
    transition: { duration: 0.3, ease: 'easeOut' },
  },
});

const SmartHeaderAnimatedContent = ({ widget, animationId, textColor, mutedColor, iconColor }) => {
  const variante = VARIANTES[animationId] ?? VARIANTES.fade;

  return (
    <AnimatePresence mode={variante.modo} initial={false}>
      {widget && (
        <motion.div
          key={widget.id}
          initial={variante.initial}
          animate={variante.animate}
          exit={variante.exit}
          transition={variante.transition}
          style={{ minWidth: 0, maxWidth: '100%', ...(variante.style ?? {}) }}
        >
          <SmartHeaderContent widget={widget} textColor={textColor} mutedColor={mutedColor} iconColor={iconColor} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SmartHeaderAnimatedContent;
