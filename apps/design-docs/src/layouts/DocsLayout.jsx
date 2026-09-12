import { GRUPOS, PAGINAS } from '@/app/routes.jsx';

/**
 * DocsLayout — coluna de navegação e área de conteúdo
 * ============================================================================
 * A moldura da documentação usa classes nativas do Tailwind, não `ds-*`. Se
 * usasse, não daria para distinguir onde termina a página e começa o
 * componente documentado — e a doc passaria a ser um exemplo de si mesma.
 */
export function DocsLayout({ atual, irPara, children }) {
  return (
    <div className="mx-auto flex min-h-full max-w-[1440px]">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 overflow-y-auto border-r border-slate-200 bg-white px-4 py-6 lg:block">
        <div className="px-2">
          <div className="text-sm font-semibold text-slate-900">Design System</div>
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-teal-700">
            Salutis Care OS · v1.0.0
          </div>
        </div>

        <nav className="mt-6 space-y-6" aria-label="Navegação da documentação">
          {GRUPOS.map((grupo) => (
            <div key={grupo}>
              <div className="px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
                {grupo}
              </div>
              <ul className="mt-1 space-y-0.5">
                {PAGINAS.filter((pagina) => pagina.grupo === grupo).map((pagina) => {
                  const ativo = pagina.id === atual;
                  return (
                    <li key={pagina.id}>
                      <button
                        type="button"
                        onClick={() => irPara(pagina.id)}
                        aria-current={ativo ? 'page' : undefined}
                        className={`w-full rounded px-2 py-1.5 text-left text-sm transition-colors ${
                          ativo
                            ? 'bg-teal-50 font-medium text-teal-900'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        {pagina.titulo}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 px-6 py-8 lg:px-12">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
    </div>
  );
}

export default DocsLayout;
