import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raizDoMonorepo = path.resolve(aqui, '../..');

/**
 * vite.config.js — Aplicação de documentação do Design System
 * ============================================================================
 * DS v1.0.0 · ADR-DS-002 · D30.
 *
 * Esta aplicação NÃO pertence ao ERP. Ela não compartilha `App.jsx`, não cria
 * rotas dentro do sistema e não importa nada de `apps/web` além da
 * Component Library — exatamente como faria um consumidor externo.
 *
 * O alias `@ds` é o único ponto de contato. Enquanto a biblioteca viver em
 * `apps/web/src/design-system`, ele aponta para lá; no dia em que virar
 * `packages/design-system`, muda uma linha aqui e nada mais.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@ds': path.resolve(aqui, '../web/src/design-system'),
      '@': path.resolve(aqui, 'src'),
    },
  },
  server: {
    port: 3002,
    fs: {
      // A biblioteca vive fora da raiz desta app — o acesso precisa ser
      // liberado explicitamente para o servidor de desenvolvimento.
      allow: [raizDoMonorepo],
    },
  },
  build: {
    outDir: '../../dist/apps/design-docs',
    emptyOutDir: true,
  },
});
