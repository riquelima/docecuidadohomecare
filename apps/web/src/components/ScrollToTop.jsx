import { useLocation } from 'react-router-dom';
import { useLayoutEffect } from 'react';

/**
 * ScrollToTop — reseta o scroll a cada troca de rota.
 *
 * Importante: no shell autenticado (App.jsx), o scroll está em
 * `<main className="flex-1 overflow-y-auto">`, não no window.
 * `window.scrollTo` não afeta o <main>. Por isso buscamos o elemento
 * correto via querySelector e usamos window apenas como fallback para
 * rotas públicas (Login, Home) onde não existe <main> autenticado.
 *
 * Diagnóstico: BUG registrado em auditoria de renderização 2026-07-10.
 */
const ScrollToTop = () => {
    const { pathname } = useLocation();

    useLayoutEffect(() => {
        const main = document.querySelector('main.flex-1');
        if (main) {
            main.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        } else {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }
    }, [pathname]);

    return null;
}

export default ScrollToTop;