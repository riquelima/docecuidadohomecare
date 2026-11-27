/**
 * mobileDetection.js — Detecção unificada de navegador mobile e viewport.
 *
 * Combina sinais reais de dispositivo (User-Agent Client Hints, User-Agent,
 * ponteiro coarse sem hover, presença de toque) com a largura da viewport para
 * decidir quando o sistema deve assumir a experiência mobile completa.
 */

export const MOBILE_BREAKPOINT_PX = 768;
export const TABLET_BREAKPOINT_PX = 1024;

const MOBILE_UA_RE = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i;
const TABLET_UA_RE = /iPad|Tablet|PlayBook|Silk/i;

/**
 * Classifica o dispositivo a partir dos sinais fornecidos.
 * Mantida pura e determinística para testes unitários sem DOM.
 */
export function detectMobileEnvironment(signals = {}) {
  const width = Number.isFinite(signals.width) ? signals.width : 1280;
  const userAgent = String(signals.userAgent || '');
  const maxTouchPoints = Number(signals.maxTouchPoints || 0);
  const hasTouchEvent = Boolean(signals.hasTouchEvent);
  const pointerCoarse = Boolean(signals.pointerCoarse);
  const hoverNone = Boolean(signals.hoverNone);
  const userAgentDataMobile = signals.userAgentDataMobile === true;

  const isIpadOsDesktopUa = /Macintosh/i.test(userAgent) && maxTouchPoints > 1;
  const isUaPhone = userAgentDataMobile || MOBILE_UA_RE.test(userAgent);
  const isUaTablet = TABLET_UA_RE.test(userAgent) || isIpadOsDesktopUa;
  const isTouchPointerOnly = pointerCoarse && hoverNone;

  const isTouchDevice = hasTouchEvent || maxTouchPoints > 0 || pointerCoarse;
  const isMobileViewport = width < MOBILE_BREAKPOINT_PX;
  const isMobileBrowser =
    isUaPhone ||
    isUaTablet ||
    (isTouchPointerOnly && width < TABLET_BREAKPOINT_PX);

  // Ativa experiência mobile completa em qualquer tela < 768px OU quando o
  // acesso vem de navegador mobile/tablet em largura abaixo de desktop (>= 1024px).
  const isMobile = isMobileViewport || (isMobileBrowser && width < TABLET_BREAKPOINT_PX);

  let deviceType = 'desktop';
  if (isMobileViewport || isUaPhone) {
    deviceType = 'mobile';
  } else if (width < TABLET_BREAKPOINT_PX || isUaTablet) {
    deviceType = 'tablet';
  }

  return {
    width,
    deviceType,
    isMobileViewport,
    isMobileBrowser,
    isTouchDevice,
    isMobile,
  };
}

/** Lê os sinais reais do navegador atual com guards defensivos para SSR/testes. */
export function readBrowserSignals() {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      userAgent: '',
      maxTouchPoints: 0,
      hasTouchEvent: false,
      pointerCoarse: false,
      hoverNone: false,
      userAgentDataMobile: false,
    };
  }

  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const match = (query) => {
    try {
      return Boolean(window.matchMedia?.(query)?.matches);
    } catch {
      return false;
    }
  };

  return {
    width: window.innerWidth || document.documentElement?.clientWidth || 1280,
    userAgent: nav.userAgent || '',
    maxTouchPoints: nav.maxTouchPoints || 0,
    hasTouchEvent: 'ontouchstart' in window,
    pointerCoarse: match('(pointer: coarse)'),
    hoverNone: match('(hover: none)'),
    userAgentDataMobile: Boolean(nav.userAgentData?.mobile),
  };
}

/** Sincroniza atributos `data-*` em `<html>` para adaptações CSS globais. */
export function applyDeviceAttributes(state) {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const root = document.documentElement;
  root.dataset.device = state.isMobile ? 'mobile' : 'desktop';
  root.dataset.deviceType = state.deviceType;
  root.dataset.mobileBrowser = state.isMobileBrowser ? 'true' : 'false';
  root.dataset.touch = state.isTouchDevice ? 'true' : 'false';
}
