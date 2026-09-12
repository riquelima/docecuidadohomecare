/**
 * Doc.jsx — Blocos de construção da documentação
 * ============================================================================
 * Estes componentes são da DOC APP, não do Design System. Eles usam classes
 * nativas do Tailwind de propósito: se usassem `ds-*`, a moldura da
 * documentação e o conteúdo documentado ficariam indistinguíveis, e não daria
 * para ver onde termina a página e começa o componente.
 */
import { useState } from 'react';

export function Titulo({ children }) {
  return <h1 className="text-3xl font-bold tracking-tight text-slate-900">{children}</h1>;
}

export function Subtitulo({ children }) {
  return <p className="mt-2 max-w-3xl text-base leading-relaxed text-slate-600">{children}</p>;
}

export function Secao({ id, titulo, children }) {
  return (
    <section id={id} data-secao={id} className="mt-10 scroll-mt-8">
      <h2 className="text-xl font-semibold tracking-tight text-slate-900">{titulo}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-700">{children}</div>
    </section>
  );
}

/** Superfície neutra onde o componente real é renderizado. */
export function Palco({ titulo, children, escuro = false }) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      {titulo && (
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 font-mono text-xs uppercase tracking-wider text-slate-500">
          {titulo}
        </div>
      )}
      <div
        className={`flex flex-wrap items-start gap-4 p-6 ${escuro ? 'bg-slate-900' : 'bg-white'}`}
      >
        {children}
      </div>
    </div>
  );
}

/** Bloco de código com cópia — sem realce, para não trazer dependência nova. */
export function Codigo({ children }) {
  const [copiado, setCopiado] = useState(false);
  const texto = String(children).trim();

  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
        <code>{texto}</code>
      </pre>
      <button
        type="button"
        className="absolute right-2 top-2 rounded border border-slate-700 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-slate-300 hover:bg-slate-800"
        onClick={() => {
          navigator.clipboard?.writeText(texto);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 1500);
        }}
      >
        {copiado ? 'copiado' : 'copiar'}
      </button>
    </div>
  );
}

/** Correto ao lado de incorreto — a forma mais rápida de ensinar uma regra. */
export function CertoErrado({ certo, errado }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
        <div className="font-mono text-xs uppercase tracking-wider text-emerald-700">Correto</div>
        <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-slate-700">
          {certo.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-4">
        <div className="font-mono text-xs uppercase tracking-wider text-rose-700">Incorreto</div>
        <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-slate-700">
          {errado.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function Lista({ itens }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {itens.map((item) => (
        <li key={typeof item === 'string' ? item : item.key}>{item}</li>
      ))}
    </ul>
  );
}

export function Tabela({ colunas, linhas, vazio = 'Nada declarado.' }) {
  if (!linhas.length) {
    return <p className="text-sm italic text-slate-500">{vazio}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="bg-slate-50">
            {colunas.map((coluna) => (
              <th
                key={coluna}
                className="border-b border-slate-200 px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-slate-500"
              >
                {coluna}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha, i) => (
            <tr key={i} className="align-top">
              {linha.map((celula, j) => (
                <td key={j} className="border-b border-slate-100 px-3 py-2 text-slate-700">
                  {celula}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Nota({ tom = 'info', children }) {
  const tons = {
    info: 'border-sky-200 bg-sky-50/60 text-sky-900',
    atencao: 'border-amber-200 bg-amber-50/60 text-amber-900',
    regra: 'border-slate-300 bg-slate-50 text-slate-800',
  };
  return (
    <div className={`rounded-lg border p-4 text-sm leading-relaxed ${tons[tom]}`}>{children}</div>
  );
}

export const Mono = ({ children }) => (
  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs text-slate-800">
    {children}
  </code>
);
