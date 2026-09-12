import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"

/**
 * Skeleton — componente de estado de carregamento.
 *
 * BUG-024 FIX: delay de 200ms antes de exibir o skeleton.
 * Se o fetch completar antes de 200ms, o skeleton nunca fica visível —
 * eliminando o "véu" cinza durante navegações rápidas (fetch local PocketBase).
 * Para fetches lentos (> 200ms), o skeleton aparece normalmente.
 *
 * @param {number} delay — ms antes de aparecer (default: 200)
 */
function Skeleton({ className, delay = 200, ...props }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  if (!visible) return null;

  return (
    <div
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}

export { Skeleton }
