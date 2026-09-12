/**
 * estrutura.test.mjs — as invariantes que nao dependem de nenhum servico no ar.
 *
 * Cada teste aqui existe porque o defeito correspondente JA ACONTECEU neste
 * repositorio, foi medido e foi corrigido. Nao ha teste de contagem: se um
 * deles falhar, alguma coisa concreta regrediu.
 *
 * Roda com `node --test`, sem dependencia nenhuma alem do proprio Node.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = (rel) => readFileSync(path.join(RAIZ, rel), 'utf8');
// `import()` dinamico no Windows exige URL file://: um caminho `C:...` cru
// e lido como especificador de protocolo e falha.
const VARREDOR = pathToFileURL(path.join(RAIZ, 'tools/seguranca/varredorDeSegredos.mjs')).href;
const versionados = () =>
  execFileSync('git', ['-C', RAIZ, 'ls-files'], { encoding: 'utf8', maxBuffer: 1 << 28 })
    .split('\n').map((s) => s.trim()).filter(Boolean);

// ── Rede ────────────────────────────────────────────────────────────────────

test('nenhum servico do Launcher escuta fora de loopback', () => {
  const registry = JSON.parse(ler('tools/launcher/services.json'));
  const aberto = [];

  for (const s of registry.services) {
    // O valor e a flag ficam em ELEMENTOS SEPARADOS do array. Foi exatamente
    // por isso que a varredura anterior nao viu o `--host ::` do vite: ela
    // procurava a string contigua. Normalizar o array antes de olhar elimina
    // essa classe inteira de ponto cego.
    const plano = (s.arguments || []).join(' ');
    if (/(^|[\s=])(0\.0\.0\.0|::)([\s:]|$)/.test(plano)) aberto.push(`${s.id}: ${plano}`);
    const url = s.healthCheck?.url ?? '';
    if (url && !url.includes('127.0.0.1')) aberto.push(`${s.id} healthCheck: ${url}`);
  }

  assert.deepEqual(aberto, [], 'servico(s) com bind ou health check fora de 127.0.0.1');
});

// ── Segredos ────────────────────────────────────────────────────────────────

test('o varredor enxerga credencial em linha `NOME=valor` sem aspas', async () => {
  const { credenciaisNoTexto } = await import(
    VARREDOR
  );

  // A forma de um .env. As tres formas originais exigiam o valor entre aspas,
  // e por isso um `.env` real renomeado passou pelo pre-commit com a chave de
  // criptografia dentro. Este teste e a trava dessa regressao.
  const semAspas = credenciaisNoTexto('PB_ADMIN_PASSWORD=T3mp0r4l#Xk92ZqLm');
  assert.ok(semAspas.length > 0, 'credencial sem aspas passou despercebida');

  // Chave de classe UNICA e longa: 32 digitos e nada mais. Pela regra geral
  // (tres classes de caractere) um numero longo nao e credencial — mas numa
  // linha `NOME_SENSIVEL=valor` a leitura se inverte.
  const soDigitos = credenciaisNoTexto('PB_ENCRYPTION_KEY=48210574926318905471263084915372');
  assert.ok(soDigitos.length > 0, 'chave de 32 digitos passou despercebida');

  // E o outro lado: gabarito nao pode virar alarme, ou o portao vira ruido e
  // as pessoas param de ler.
  const gabarito = [
    'PB_ADMIN_PASSWORD=troque-me',
    'TURNSTILE_SECRET_KEY=<sua-chave-aqui>',
    'PB_URL=http://127.0.0.1:8091',
    'AGENT_ISA_TECH_PASSWORD=${AGENT_ISA_TECH_PASSWORD}',
  ].join('\n');
  assert.deepEqual(credenciaisNoTexto(gabarito), [], 'gabarito virou falso positivo');
});

test('a arvore versionada esta limpa de segredo', async () => {
  const mod = await import(
    VARREDOR
  );
  const r = mod.varrer(RAIZ);

  // Anti-vacuidade: uma varredura que nao viu nada nao prova nada.
  assert.ok(r.totalVarrido > 100, `varredura vacua: ${r.totalVarrido} arquivos`);
  assert.deepEqual(r.dotenvReais, [], '.env real versionado');
  assert.deepEqual(r.arquivosCompactados, [], 'arquivo compactado versionado');
  assert.deepEqual(
    r.credenciaisEmbutidas.map((c) => `${c.arquivo}:${c.linha}`), [],
    'credencial embutida em arquivo versionado',
  );
});

// ── Fronteira de renderizacao ───────────────────────────────────────────────

test('todo HTML injetado no DOM passa por sanitizacao ou tem isencao declarada', () => {
  const alvos = versionados().filter((f) => /\.(jsx|js)$/.test(f) && f.startsWith('apps/'));
  const cruas = [];
  let isencoes = 0;

  for (const rel of alvos) {
    if (rel.endsWith('lib/sanitizarHtml.js')) continue;
    const linhas = ler(rel).split(/\r?\n/);
    linhas.forEach((l, i) => {
      // `={` exclui as mencoes em comentario e em texto de documentacao.
      if (!/dangerouslySetInnerHTML\s*=\s*\{/.test(l)) return;
      if (/htmlSeguro\(|sanitizarHtml\(/.test(l)) return;
      const janela = linhas.slice(Math.max(0, i - 10), i + 1).join('\n');
      if (/HTML-CONFIAVEL/.test(janela)) { isencoes += 1; return; }
      cruas.push(`${rel}:${i + 1}`);
    });
  }

  assert.deepEqual(cruas, [], 'HTML injetado sem sanitizar e sem isencao declarada');
  // A isencao conta. Ela nao pode crescer em silencio — e a mesma disciplina
  // que o portao de segredos aplica com `NAO-E-SEGREDO`.
  assert.equal(isencoes, 1, `isencoes HTML-CONFIAVEL: ${isencoes} (esperado 1: o <style> do grafico)`);
});

// ── Independencia do legado ─────────────────────────────────────────────────

test('nenhum arquivo executavel aponta para o checkout legado', () => {
  // O caminho novo termina em "-NOVO"; o antigo, em nada. A negativa depois do
  // nome e o que separa os dois.
  const ANTIGO = /Documents[\/]SalutisCareOS(?![-A-Za-z0-9])/;
  const EXECUTAVEL = /\.(mjs|js|cjs|json|ps1|cmd|bat|vbs|yml|yaml)$/;
  const presos = [];

  for (const rel of versionados()) {
    if (!EXECUTAVEL.test(rel)) continue;
    ler(rel).split(/\r?\n/).forEach((l, i) => {
      if (!ANTIGO.test(l)) return;
      if (/^\s*(\/\/|#|\*|<!--|')/.test(l)) return; // comentario e referencia, nao dependencia
      presos.push(`${rel}:${i + 1}`);
    });
  }

  assert.deepEqual(presos, [], 'arquivo executavel referencia o checkout legado');
});
