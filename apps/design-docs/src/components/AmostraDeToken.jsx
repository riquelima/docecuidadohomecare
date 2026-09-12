/**
 * AmostraDeToken.jsx — Mostra o valor resolvido de um token
 * ============================================================================
 * Cor vira quadrado; medida vira barra proporcional; o resto vira texto. É a
 * diferença entre uma tabela que se lê e uma que se decifra.
 */
import { ehCor } from '@/lib/tokenGroups.js';

export function AmostraDeToken({ valor }) {
  if (!valor) return <span className="text-slate-400">—</span>;

  if (ehCor(valor)) {
    return (
      <span className="inline-flex items-center gap-2">
        <span
          className="inline-block h-4 w-4 shrink-0 rounded border border-slate-300"
          style={valor.startsWith('#') ? { backgroundColor: valor } : { backgroundImage: valor }}
        />
        <span className="font-mono text-xs text-slate-600">{valor}</span>
      </span>
    );
  }

  const pixels = /^(\d+(?:\.\d+)?)px$/.exec(valor);
  if (pixels && Number(pixels[1]) <= 64) {
    return (
      <span className="inline-flex items-center gap-2">
        <span
          className="inline-block h-2 shrink-0 rounded-sm bg-slate-400"
          style={{ width: `${pixels[1]}px` }}
        />
        <span className="font-mono text-xs text-slate-600">{valor}</span>
      </span>
    );
  }

  return <span className="font-mono text-xs text-slate-600">{valor}</span>;
}

export default AmostraDeToken;
