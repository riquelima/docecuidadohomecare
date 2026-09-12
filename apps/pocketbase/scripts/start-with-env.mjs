#!/usr/bin/env node
// start-with-env.mjs — S-005-CONFIG-PERSISTENCE-001
//
// Problema resolvido: `pocketbase.exe` não carrega `.env` sozinho — ele só
// enxerga variáveis que já estejam no ambiente do processo que o inicia.
// Antes desta mudança, isso obrigava o usuário a digitar `$env:...` no
// PowerShell antes de cada `npm run dev`, incluindo `PB_ENCRYPTION_KEY` e
// `TURNSTILE_SECRET_KEY` — se esquecido, o CAPTCHA falha fechado (correto,
// mas bloqueia login de verdade) e/ou o PocketBase recusa abrir o banco.
//
// Solução: reaproveitar o MESMO mecanismo que o repositório já usa em outro
// lugar (`--env-file` do próprio Node, ver `package.json` raiz, script
// `test:e2e`) — o `package.json` deste pacote agora invoca:
//   node --env-file-if-exists=.env apps/pocketbase/scripts/start-with-env.mjs <args...>
// O Node carrega `.env` (se existir; não falha se não existir — permite que
// homologação/produção continuem injetando variáveis por outro meio, sem
// depender deste arquivo) para dentro do PRÓPRIO processo Node, e este
// script então inicia o `pocketbase.exe` como processo filho, herdando
// automaticamente esse ambiente (comportamento padrão de `child_process`,
// nenhuma variável é lida ou logada aqui).
//
// Este script não lê, não imprime e não decide nada sobre o CONTEÚDO de
// nenhuma variável — ele só repassa argv para o binário e herda o ambiente
// do processo Node pai.
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);

if (args.length === 0) {
  console.error(
    '[start-with-env] uso: node --env-file-if-exists=.env apps/pocketbase/scripts/start-with-env.mjs <argumentos do pocketbase.exe>'
  );
  process.exit(1);
}

const child = spawn('.\\pocketbase.exe', args, {
  stdio: 'inherit',
  shell: true,
  windowsHide: false,
});

// Repassa sinais de encerramento (Ctrl+C, `concurrently --kill-others`) para
// o processo filho, para não deixar `pocketbase.exe` órfão ocupando a porta
// numa próxima subida.
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    if (!child.killed) child.kill(sig);
  });
}

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});

child.on('error', (err) => {
  console.error('[start-with-env] falha ao iniciar pocketbase.exe:', err.message);
  process.exit(1);
});
