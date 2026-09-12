import { useEffect, useState } from "react"
import { Toaster as Sonner } from "sonner"

/**
 * Toaster (Sonner) — Fase 1.6, Etapa 1: não usa mais `next-themes`.
 *
 * Este componente renderiza FORA de <PreferencesProvider> (ver App.jsx —
 * precisa estar disponível na rota /login, não autenticada), então não pode
 * chamar usePreferences(). Em vez disso, lê o modo diretamente da classe
 * .light/.dark já aplicada em <html> por applyThemeToDom()/applyMode()
 * (lib/configurationEngine.js / lib/themeLivePreview.js) e escuta o evento
 * `dc_mode_changed` para permanecer reativo quando o usuário troca o modo em
 * "Configurações" — mesmo padrão já usado por Header/Sidebar/HelpTitleButton
 * para outros campos de tema.
 */
const getDomMode = () =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light';

const Toaster = ({
  ...props
}) => {
  const [theme, setThemeState] = useState(() =>
    typeof document !== 'undefined' ? getDomMode() : 'light'
  );

  useEffect(() => {
    const onModeChanged = () => setThemeState(getDomMode());
    window.addEventListener('dc_mode_changed', onModeChanged);
    return () => window.removeEventListener('dc_mode_changed', onModeChanged);
  }, []);

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props} />
  );
}

export { Toaster }
