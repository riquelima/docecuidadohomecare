// registerLoader.mjs - ponto de entrada de registro do loader de alias.
// Uso: node --import ./src/registerLoader.mjs src/index.js
import { register } from 'node:module';

register('./aliasLoader.mjs', import.meta.url);
