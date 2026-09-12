#!/usr/bin/env node
// salutis.mjs — ponto de entrada da CLI do Salutis Launcher.
//
//   node tools/launcher/salutis.mjs <comando> [...]
//
// Nenhuma dependencia externa: so APIs nativas do Node. Isso e deliberado
// (secao 30 do enunciado) — o orquestrador nao pode depender de um
// `npm install` bem-sucedido para conseguir subir ou diagnosticar o
// ambiente que ele mesmo orquestra.
import { LauncherError } from './src/config.mjs';
import { executarCli } from './src/cli.mjs';

// `salutis status | head` fecha a saida antes do fim da escrita. Sem este
// guarda o Node derruba o processo com EPIPE nao tratado — barulho inutil
// num comando que ja terminou o que importava.
process.stdout.on('error', (erro) => {
  if (erro?.code === 'EPIPE') process.exit(0);
  throw erro;
});

executarCli(process.argv.slice(2))
  .then((codigo) => {
    process.exitCode = codigo ?? 0;
  })
  .catch((erro) => {
    if (erro instanceof LauncherError) {
      process.stderr.write(`salutis: ${erro.message}\n`);
      if (erro.hint) process.stderr.write(`         ${erro.hint}\n`);
    } else {
      process.stderr.write(`salutis: falha inesperada — ${erro.message}\n`);
    }
    process.exitCode = 1;
  });
