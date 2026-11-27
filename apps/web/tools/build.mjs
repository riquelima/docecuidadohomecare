/**
 * tools/build.mjs — build oficial do frontend, à prova de shell.
 * ============================================================================
 * FASE 4 · Sprint 2 — Hardening pré-Go-Live.
 * Ref.: BUG-002 (homologacao/CERTIFICACAO_E2E_2026-07-27.md)
 *
 * PROBLEMA QUE ESTE ARQUIVO RESOLVE
 * ---------------------------------
 * O script anterior era:
 *
 *     "build": "node apps/web/tools/generate-llms.js || true && vite build --outDir ..."
 *
 * No Windows o `script-shell` padrão do npm é o `cmd.exe`, que agrupa
 * `A || B && C` como `A || (B && C)` — e não como `(A || B) && C`, que é o
 * agrupamento do `sh`. Como `generate-llms.js` termina com sucesso, o
 * `cmd.exe` pula o ramo "else" INTEIRO: **`vite build` nunca executava**.
 *
 * O `npm run build` então terminava com exit code 0, sem imprimir nada do
 * Vite e sem gerar nenhum artefato. Um pipeline de CI/CD passaria em verde e
 * um deploy publicaria silenciosamente a build anterior.
 *
 * Reproduzido em 27/07/2026:
 *     cmd /c "node apps/web/tools/generate-llms.js || true && echo VITE_TERIA_RODADO"
 *     → (nenhuma saída)
 *
 * O QUE MUDA
 * ----------
 * Toda a orquestração passa a viver aqui, em JavaScript, sem depender de
 * nenhum operador de shell. O comportamento fica idêntico em cmd.exe,
 * PowerShell, bash, zsh e no runner de CI.
 *
 * REGRA DO ARTEFATO
 * -----------------
 * Exit code NUNCA é aceito como prova de build. Ao final, este script
 * verifica no disco que o diretório de saída existe, que `index.html` existe
 * e não está vazio, que há assets gerados, e que tudo isso foi ESCRITO NESTA
 * EXECUÇÃO (mtime posterior ao início). Qualquer falha nessa verificação
 * encerra o processo com exit code 1 e mensagem explícita.
 *
 * Isso protege contra os dois modos de falha silenciosa: build que não roda
 * (o bug original) e build que roda mas não escreve (permissão, disco cheio,
 * outDir errado) deixando artefato velho para trás.
 * ============================================================================
 */

import { spawnSync } from 'node:child_process';
import { existsSync, statSync, readdirSync, rmSync, renameSync, utimesSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RAIZ_WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR_REL = process.env.BUILD_OUT_DIR || '../../dist/apps/web';
const OUT_DIR_ABS = path.resolve(RAIZ_WEB, OUT_DIR_REL);

const log = (msg) => console.log(`[build] ${msg}`);
const erro = (msg) => console.error(`[build] ERRO: ${msg}`);

const abortar = (msg) => {
  erro(msg);
  process.exit(1);
};

/** Resolve o executável do Vite lidando com hoisting de workspaces. */
const resolverViteBin = () => {
  const candidatos = [
    path.join(RAIZ_WEB, 'node_modules', 'vite', 'bin', 'vite.js'),
    path.join(RAIZ_WEB, '..', '..', 'node_modules', 'vite', 'bin', 'vite.js'),
  ];
  const encontrado = candidatos.find((c) => existsSync(c));
  if (!encontrado) {
    abortar(
      'binário do Vite não encontrado. Caminhos testados:\n  - ' +
        candidatos.join('\n  - ') +
        '\nExecute `npm install` na raiz do monorepo.',
    );
  }
  return encontrado;
};

// ─── Etapa 1: geração do llms.txt (tolerante a falha, como o `|| true` original)
const gerarLlms = () => {
  const script = path.join(RAIZ_WEB, 'tools', 'generate-llms.js');
  if (!existsSync(script)) {
    log('apps/web/tools/generate-llms.js ausente — etapa ignorada.');
    return;
  }
  const r = spawnSync(process.execPath, [script], { cwd: RAIZ_WEB, stdio: 'inherit' });
  if (r.status !== 0) {
    // Deliberadamente não-fatal: llms.txt é metadado auxiliar, não faz parte
    // do bundle. Era essa a intenção do `|| true` no script antigo.
    log(`generate-llms.js falhou (exit ${r.status}) — seguindo assim mesmo, é etapa auxiliar.`);
  }
};

// ─── Etapa 1.5: limpeza do OUT_DIR desta app antes do build (SPRINT-PERF-001,
// 02/08/2026)
//
// PROBLEMA ENCONTRADO NA AUDITORIA: como OUT_DIR_ABS aponta pra fora da raiz
// do projeto (`../../dist/apps/web`, um dist COMPARTILHADO com as outras
// apps do monorepo — ver `apps/design-docs` no mesmo `dist/`), o Vite recusa
// `emptyOutDir` automático por segurança. Sem limpeza nenhuma, cada
// `npm run build` só ACRESCENTA arquivos novos com hash novo em `assets/` —
// nunca remove os antigos. Na auditoria desta sprint, isso tinha acumulado
// 30+ builds anteriores só em `dist/apps/web/assets` (~208 MB, dezenas de
// `index-*.js` de ~5,4 MB cada, todos igualmente "atuais" pro navegador —
// nada os diferencia sem ler o `index.html` mais recente).
//
// FIX: limpar SÓ `dist/apps/web` (o próprio OUT_DIR desta app) antes de
// buildar — nunca `dist/` inteiro, então `dist/apps/design-docs` (build de
// outra app do workspace) nunca é tocado. Guard de segurança: só apaga se o
// caminho resolvido realmente terminar em `apps/web` dentro de um `dist/`
// (protege contra um `BUILD_OUT_DIR` mal configurado apontando pra fora).
const limparOutDirAnterior = () => {
  const segmentos = OUT_DIR_ABS.split(path.sep);
  const pareceSeguro =
    segmentos.at(-1) === 'web' &&
    segmentos.at(-2) === 'apps' &&
    segmentos.includes('dist');
  if (!pareceSeguro) {
    log(`OUT_DIR (${OUT_DIR_ABS}) não bate o padrão esperado .../dist/apps/web — pulando limpeza automática por segurança.`);
    return;
  }
  if (!existsSync(OUT_DIR_ABS)) {
    return;
  }
  const antes = existsSync(path.join(OUT_DIR_ABS, 'assets'))
    ? readdirSync(path.join(OUT_DIR_ABS, 'assets')).length
    : 0;
  rmSync(OUT_DIR_ABS, { recursive: true, force: true });
  log(`OUT_DIR anterior removido (${antes} arquivo(s) em assets/) — build começa limpo, sem acumular chunks de builds passados.`);
};

// ─── Etapa 2: build do Vite (fatal se falhar)
/**
 * Carimba a versão corrente no artefato, a partir da TAG do Git.
 *
 * `services/auditService.js:47-50` lê `VITE_APP_VERSION` e grava o valor em
 * `app_version` de TODA entrada de auditoria (collection `settings_audit`,
 * campo criado pela migration 065). A variável nunca era definida em lugar
 * nenhum — então toda a trilha de auditoria do sistema vinha carimbada como
 * `'dev'`, inclusive em produção.
 *
 * A fonte é `git describe --tags --always`, que é exatamente o que
 * ADR-VERSION-001 · D3 elege como versão canônica. O build só carimba; não
 * inventa nem armazena número em lugar nenhum.
 *
 * Fallback `'dev'` preservado: build a partir de tarball (sem `.git`) ou sem
 * git no PATH continua funcionando, só sem carimbo.
 */
/**
 * Teto do campo de destino: `settings_audit.app_version` é declarado com
 * `"max": 30` na migration 065 (linha 190).
 *
 * Isto NÃO é detalhe cosmético. `auditService.js` escreve o valor cru no
 * payload e, se o PocketBase recusar o registro por tamanho, o `catch` do
 * serviço só emite um `console.warn` dizendo "não crítico" — o efeito real
 * seria perder a ENTRADA INTEIRA de auditoria, em silêncio.
 *
 * O carimbo introduzido na Fase 3 passava disso: `git describe --tags
 * --always` devolve hoje 46 caracteres ("checkpoint/pre-unificacao-academia-NN-gSHA"),
 * e mesmo restrito às tags de release (`v[0-9]*`) daria 43. Antes da Fase 3 o
 * valor era sempre 'dev' — três caracteres, que cabiam — então a correção que
 * carimbou a versão real criou a regressão ao consertar o carimbo.
 */
const LIMITE_APP_VERSION = 30;

const git = (args) => {
  const r = spawnSync('git', args, { cwd: RAIZ_WEB, encoding: 'utf-8' });
  if (r.error || r.status !== 0) return null;
  const v = (r.stdout || '').trim();
  return v || null;
};

/**
 * Versão carimbada no bundle, garantidamente dentro do teto do campo.
 *
 * Preferência, nesta ordem:
 *   1. `git describe` completo, quando couber — diz a release, a distância e o commit;
 *   2. `<distância>-g<sha>`, quando o nome da tag não couber — perde o nome da
 *      release, preserva a identificação exata do commit;
 *   3. o próprio `<sha>` curto — sempre cabe e sempre identifica o commit.
 *
 * Nunca trunca no meio: uma versão cortada pela metade é pior que uma versão
 * curta e correta, porque parece completa.
 */
const resolverVersaoDoGit = () => {
  const descricao = git(['describe', '--tags', '--always']);
  if (descricao && descricao.length <= LIMITE_APP_VERSION) return descricao;

  const sha = git(['rev-parse', '--short', 'HEAD']);
  if (!sha) return descricao ? null : null;

  // `<distância>-g<sha>`: mantém quanto o artefato andou desde a última tag.
  const casa = descricao && descricao.match(/-(\d+)-g[0-9a-f]+$/);
  const compacta = casa ? `${casa[1]}-g${sha}` : `g${sha}`;
  if (descricao) {
    log(
      `versao do git ("${descricao}", ${descricao.length} chars) excede o teto de ` +
        `${LIMITE_APP_VERSION} de settings_audit.app_version — carimbando "${compacta}"`,
    );
  }
  return compacta.length <= LIMITE_APP_VERSION ? compacta : `g${sha}`;
};

const buildVite = () => {
  const viteBin = resolverViteBin();
  const versao = resolverVersaoDoGit();
  if (versao) log(`VITE_APP_VERSION=${versao} (git describe)`);
  else log('VITE_APP_VERSION indisponivel (sem git/tag) — auditoria carimbara "dev"');

  log(`vite build --outDir ${OUT_DIR_REL}`);
  const r = spawnSync(process.execPath, [viteBin, 'build', '--outDir', OUT_DIR_REL], {
    cwd: RAIZ_WEB,
    stdio: 'inherit',
    env: versao ? { ...process.env, VITE_APP_VERSION: versao } : process.env,
  });
  if (r.error) abortar(`falha ao executar o Vite: ${r.error.message}`);
  if (r.status !== 0) abortar(`vite build terminou com exit code ${r.status}.`);
};

// ─── Etapa 2.5: promover a homepage institucional para a raiz (`index.html`)
// e mover o entry point do SPA React para `app.html`.
// Na Vercel, arquivos estáticos (`index.html`) têm precedência sobre `rewrites`:
// assim `GET /` entrega a homepage estática direto do CDN sem rewrite nem
// redirect JS, enquanto `/login`, `/dashboard`, `/leads`, etc. são reescritos
// para `/app.html` (ver `vercel.json`).
const promoverHomepageNaRaiz = () => {
  const spaDist = path.join(OUT_DIR_ABS, 'index.html');
  const homeDist = path.join(OUT_DIR_ABS, 'home.html');
  const appDist = path.join(OUT_DIR_ABS, 'app.html');

  if (!existsSync(homeDist)) {
    log('home.html não encontrado em OUT_DIR — mantendo index.html como SPA.');
    return;
  }

  renameSync(spaDist, appDist);
  renameSync(homeDist, spaDist);
  const agora = new Date();
  utimesSync(spaDist, agora, agora);
  utimesSync(appDist, agora, agora);
  log('homepage promovida para index.html e SPA movido para app.html.');
};

// ─── Etapa 3: verificação do artefato (a regra que faltava)
const verificarArtefato = (inicioMs) => {
  if (!existsSync(OUT_DIR_ABS)) {
    abortar(`diretório de saída não existe após o build: ${OUT_DIR_ABS}`);
  }

  const indexHtml = path.join(OUT_DIR_ABS, 'index.html');
  if (!existsSync(indexHtml)) {
    abortar(`index.html não foi gerado em ${OUT_DIR_ABS}`);
  }

  const stIndex = statSync(indexHtml);
  if (stIndex.size === 0) {
    abortar('index.html foi gerado, mas está vazio (0 byte).');
  }
  if (stIndex.mtimeMs < inicioMs) {
    abortar(
      'index.html NÃO foi reescrito nesta execução — o artefato no disco é de um build anterior.\n' +
        `        mtime do arquivo: ${new Date(stIndex.mtimeMs).toISOString()}\n` +
        `        início deste build: ${new Date(inicioMs).toISOString()}`,
    );
  }

  const appHtml = path.join(OUT_DIR_ABS, 'app.html');
  if (!existsSync(appHtml) || statSync(appHtml).size === 0) {
    abortar(`app.html (SPA React) não foi gerado corretamente em ${OUT_DIR_ABS}`);
  }

  const assetsDir = path.join(OUT_DIR_ABS, 'assets');
  if (!existsSync(assetsDir)) {
    abortar(`diretório de assets não foi gerado em ${OUT_DIR_ABS}`);
  }
  const assets = readdirSync(assetsDir);
  if (assets.length === 0) {
    abortar('diretório de assets foi criado, mas está vazio.');
  }

  const jsRecentes = assets.filter((f) => {
    if (!f.endsWith('.js')) return false;
    return statSync(path.join(assetsDir, f)).mtimeMs >= inicioMs;
  });
  if (jsRecentes.length === 0) {
    abortar('nenhum bundle .js foi escrito nesta execução dentro de assets/.');
  }

  log(`artefato verificado em ${OUT_DIR_ABS}`);
  log(`  index.html ....... ${stIndex.size} bytes (homepage)`);
  log(`  app.html ......... ${statSync(appHtml).size} bytes (SPA React)`);
  log(`  assets/ .......... ${assets.length} arquivos (${jsRecentes.length} .js escritos agora)`);
};

// ─── Execução
const inicioMs = Date.now();
log(`iniciando build do frontend (saída: ${OUT_DIR_ABS})`);
limparOutDirAnterior();
gerarLlms();
buildVite();
promoverHomepageNaRaiz();
verificarArtefato(inicioMs);
log('build concluído e artefato validado.');
