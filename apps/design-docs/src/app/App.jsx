import { useCallback, useEffect, useState } from 'react';
import { DocsLayout } from '@/layouts/DocsLayout.jsx';
import { PAGINAS, paginaPorId } from '@/app/routes.jsx';
import { FamilyPage } from '@/pages/FamilyPage.jsx';
import { HomePage } from '@/pages/HomePage.jsx';
import { TokensPage } from '@/pages/TokensPage.jsx';
import { ThemeGlobalPage } from '@/pages/ThemeGlobalPage.jsx';
import { ContractsPage } from '@/pages/ContractsPage.jsx';
import { FoundationPage } from '@/pages/FoundationPage.jsx';
import { ApiPage } from '@/pages/ApiPage.jsx';

/**
 * App.jsx — a aplicação de documentação
 * ============================================================================
 * Não é o `App.jsx` do ERP e não tem relação com ele. Esta aplicação vive em
 * `apps/design-docs`, sobe na porta 3002 e consome a Component Library pelo
 * alias `@ds` — exatamente como um consumidor externo faria.
 */

const idDoHash = () => (typeof window === 'undefined' ? 'home' : window.location.hash.slice(1) || 'home');

/** Renderiza a página pedida. Página de família usa o renderizador comum. */
export function renderizarPagina(pagina, irPara) {
  if (pagina.spec) return <FamilyPage spec={pagina.spec} />;

  switch (pagina.id) {
    case 'tokens':
      return <TokensPage />;
    case 'theme-global':
      return <ThemeGlobalPage />;
    case 'contracts':
      return <ContractsPage />;
    case 'foundation':
      return <FoundationPage />;
    case 'api':
      return <ApiPage />;
    default:
      return <HomePage irPara={irPara} />;
  }
}

export function App() {
  const [id, setId] = useState(idDoHash);

  useEffect(() => {
    const aoMudar = () => setId(idDoHash());
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);

  const irPara = useCallback((destino) => {
    window.location.hash = destino;
    setId(destino);
    window.scrollTo({ top: 0 });
  }, []);

  const pagina = paginaPorId(id);

  return (
    <DocsLayout atual={pagina.id} irPara={irPara}>
      {renderizarPagina(pagina, irPara)}
    </DocsLayout>
  );
}

export { PAGINAS };
export default App;
