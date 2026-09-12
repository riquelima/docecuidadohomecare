// daemon.mjs — ponto de entrada do supervisor quando ele roda como
// processo proprio (sem janela). E deliberadamente minusculo: toda a
// logica esta em supervisor.mjs, que tambem e reaproveitado em modo
// direto pela CLI quando nao ha supervisor no ar.
import { LAUNCHER_LOG } from './config.mjs';
import { criarLogger } from './log.mjs';
import { executarComoDaemon } from './supervisor.mjs';

executarComoDaemon().catch((error) => {
  criarLogger(LAUNCHER_LOG, 'supervisor').error('falha fatal ao iniciar o supervisor', { erro: error.message });
  process.exit(1);
});
