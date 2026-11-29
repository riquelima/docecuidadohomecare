import { useEffect, useRef, useCallback } from 'react';
import { TURNSTILE_SITE_KEY } from '@/config/security';

/**
 * TurnstileProvider — Cloudflare Turnstile via CDN oficial.
 *
 * Utiliza window.turnstile (render=explicit) carregado em index.html.
 * Não requer nenhuma dependência npm — integração direta com a API da Cloudflare.
 *
 * Documentação: https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/
 *
 * @param {(token: string) => void} onSuccess
 * @param {() => void}             onError
 * @param {() => void}             onExpire
 * @param {'light'|'dark'|'auto'}  theme
 */
const TurnstileProvider = ({ onSuccess, onError, onExpire, theme = 'light' }) => {
  const containerRef = useRef(null);
  const widgetIdRef  = useRef(null);

  const render = useCallback(() => {
    if (!containerRef.current) return;
    if (widgetIdRef.current !== null) return;
    if (!window.turnstile?.render) return;
    if (!TURNSTILE_SITE_KEY) {
      console.warn('[TurnstileProvider] TURNSTILE_SITE_KEY não configurada. Defina a variável no ambiente e reinicie o servidor.');
      return;
    }

    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey:           TURNSTILE_SITE_KEY,
      theme,
      language:          'pt-br',
      callback:          (token) => onSuccess?.(token),
      'error-callback':  ()      => onError?.(),
      'expired-callback': ()     => onExpire?.(),
    });
  }, [theme, onSuccess, onError, onExpire]);

  useEffect(() => {
    /* API já disponível */
    if (window.turnstile?.render) {
      render();
      return;
    }

    /* Aguarda o script CDN carregar */
    const interval = setInterval(() => {
      if (window.turnstile?.render) {
        clearInterval(interval);
        render();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [render]);

  /* Limpa o widget ao desmontar o componente */
  useEffect(() => {
    return () => {
      if (window.turnstile && widgetIdRef.current !== null) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, []);

  return <div ref={containerRef} style={{ minHeight: '65px', display: 'flex', justifyContent: 'center' }} />;
};

export default TurnstileProvider;
