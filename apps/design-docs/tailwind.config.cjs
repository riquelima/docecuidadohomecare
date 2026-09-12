/**
 * tailwind.config.cjs — Documentação do Design System
 * ============================================================================
 * Estende a MESMA config do ERP em vez de duplicá-la. Se as duas divergissem,
 * a documentação passaria a mostrar um sistema que não é o que roda em
 * produção — que é justamente o defeito que uma doc app existe para não ter.
 *
 * O que muda é só o `content`: aqui é preciso varrer as páginas da doc E os
 * arquivos da biblioteca, para que as classes `ds-*` usadas pelos componentes
 * sejam geradas neste bundle também.
 */
const path = require('node:path');
const base = require('../web/tailwind.config.js');

module.exports = {
  ...base,
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
    path.join(__dirname, '../web/src/design-system/**/*.{js,jsx}'),
  ],
};
