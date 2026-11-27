import { useEffect, useState } from 'react';
import {
  applyDeviceAttributes,
  detectMobileEnvironment,
  MOBILE_BREAKPOINT_PX,
  readBrowserSignals,
  TABLET_BREAKPOINT_PX,
} from '@/lib/mobileDetection';

const MEDIA_QUERIES = [
  `(max-width: ${MOBILE_BREAKPOINT_PX - 1}px)`,
  `(max-width: ${TABLET_BREAKPOINT_PX - 1}px)`,
  '(pointer: coarse)',
  '(hover: none)',
];

const readSnapshot = () => detectMobileEnvironment(readBrowserSignals());

/**
 * Hook reativo de detecção mobile.
 * Monitora resize, troca de orientação e mudanças de media query em tempo real,
 * mantendo os atributos `data-device` / `data-touch` sincronizados em `<html>`.
 */
export function useMobileDetection() {
  const [state, setState] = useState(readSnapshot);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const atualizar = () => {
      const next = readSnapshot();
      setState((prev) => (
        prev.isMobile === next.isMobile &&
        prev.isMobileViewport === next.isMobileViewport &&
        prev.isMobileBrowser === next.isMobileBrowser &&
        prev.isTouchDevice === next.isTouchDevice &&
        prev.deviceType === next.deviceType &&
        prev.width === next.width
          ? prev
          : next
      ));
    };

    atualizar();

    const mqls = [];
    if (window.matchMedia) {
      for (const query of MEDIA_QUERIES) {
        try {
          const mq = window.matchMedia(query);
          if (mq.addEventListener) mq.addEventListener('change', atualizar);
          else if (mq.addListener) mq.addListener(atualizar);
          mqls.push(mq);
        } catch {
          // Ambiente sem suporte completo a matchMedia
        }
      }
    }

    window.addEventListener('resize', atualizar, { passive: true });
    window.addEventListener('orientationchange', atualizar, { passive: true });

    return () => {
      for (const mq of mqls) {
        if (mq.removeEventListener) mq.removeEventListener('change', atualizar);
        else if (mq.removeListener) mq.removeListener(atualizar);
      }
      window.removeEventListener('resize', atualizar);
      window.removeEventListener('orientationchange', atualizar);
    };
  }, []);

  useEffect(() => {
    applyDeviceAttributes(state);
  }, [state]);

  return state;
}

export default useMobileDetection;
