import React from 'react';
import ReactDOM from 'react-dom/client';
import '@/index.css';
import { assertTestBackendIdentity, isTestEnvironment } from '@/lib/testEnvironment';
import { aplicarIconeDaJanela } from '@/lib/iconeDaJanela';

// CONSOLIDATION-001 (2026-08-02, ETAPA 10): o import da instrumentação de
// debug do BUG-024 foi removido daqui — a correção real do bug vive
// permanentemente em `design-system/primitives/Skeleton/Skeleton.jsx`,
// coberta por teste próprio. A pasta `src/debug/` em si sobreviveu àquela
// wave e foi apagada na reestruturação de 2026-09, completando o passo 2
// que o próprio `debug/index.js` documentava.

async function bootstrap() {
  // Barra de título da janela do Launcher sem o logo. Não faz nada quando o
  // Salutis é aberto no navegador comum — ver lib/iconeDaJanela.js.
  aplicarIconeDaJanela();
  if (isTestEnvironment()) {
    document.documentElement.dataset.appEnv = 'test';
    document.title = '[TESTE] SalutisCareOS';
  }
  await assertTestBackendIdentity();
  const { default: App } = await import('@/App');
  ReactDOM.createRoot(document.getElementById('root')).render(<App />);
}

bootstrap().catch((error) => {
  if (!isTestEnvironment()) throw error;
  document.title = '[TESTE BLOQUEADO] SalutisCareOS';
  const root = document.getElementById('root');
  root.textContent = 'AMBIENTE DE TESTE BLOQUEADO: a identidade do backend não pôde ser confirmada.';
  root.className = 'test-environment-blocked';
});
