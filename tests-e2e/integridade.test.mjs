/**
 * integridade.test.mjs — cabecalhos de seguranca, robots.txt, CAPTCHA e
 * ausência de secret key no bundle.
 *
 * Roda com `node --test`, no mesmo runner da suite do repositorio.
 * NAO usa navegador: sao requisicoes HTTP diretas (fetch).
 *
 * Onde cada coisa e verificada:
 *
 * - `BASE` (a instancia local) responde `/login` e `/robots.txt`. O
 *   servidor local de desenvolvimento e o Vite em modo dev, que serve o
 *   fonte nao empacotada (`/src/main.jsx`) e nao aplica os cabecalhos de
 *   producao.
 * - A superficie PUBLICADA e onde os cabecalhos de seguranca existem: eles
 *   sao declarados em `vercel.json` (CSP, HSTS, X-Frame-Options,
 *   Permissions-Policy) e so chegam ao navegador no deploy. E la tambem
 *   que existe o bundle empacotado (`/assets/index-*.js`) — o unico lugar
 *   onde uma secret key poderia vazar. Ambas as verificacoes sao de
 *   leitura: nao gravam nada em producao.
 *
 * O endpoint de CAPTCHA e o Edge Function do Supabase, que nao faz parte
 * do front local.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { BASE } from './lib/ambiente.mjs';

/** A superficie implantada, onde o bundle e os cabecalhos existem. */
const PUBLICA = process.env.E2E_PUBLICA_URL ?? 'https://www.salutiscareos.com.br';

/** O app Supabase do projeto. */
const SUPABASE = 'https://nuyjnsxqddwknhjbhtcp.supabase.co';

/** Chave publicavel — publica de proposito, nao e segredo. */
const CHAVE_PUBLICA = 'sb_publishable_TK74av45aznL5wyeLDp93Q_KDyPGYy8';

/** Toda chave de segredo do Cloudflare Turnstile comeca assim e tem 37 caracteres. */
const MARCA_DA_SECRET = /0x4AAAAA[A-Za-z0-9_-]*/g;

test('a pagina de login do ambiente local responde 200', async () => {
  const resposta = await fetch(`${BASE}/login`, { redirect: 'follow' });

  assert.equal(
    resposta.status,
    200,
    `a pagina de login local precisa responder 200. Status visto: ${resposta.status}`,
  );
});

test('a pagina de login publicada traz CSP, HSTS e X-Frame-Options', async () => {
  const resposta = await fetch(`${PUBLICA}/login`, { redirect: 'follow' });
  const cabecalhos = resposta.headers;

  assert.equal(
    resposta.status,
    200,
    `a pagina de login publicada precisa responder 200. Status visto: ${resposta.status}`,
  );

  assert.ok(
    cabecalhos.get('content-security-policy'),
    'a resposta precisa trazer o cabecalho content-security-policy',
  );

  assert.ok(
    cabecalhos.get('x-frame-options'),
    'a resposta precisa trazer o cabecalho x-frame-options',
  );

  // HSTS so vale (e so e exigido) em https.
  if (PUBLICA.startsWith('https://')) {
    assert.ok(
      cabecalhos.get('strict-transport-security'),
      'em https a resposta precisa trazer o cabecalho strict-transport-security',
    );
  }
});

test('o robots.txt responde 200', async () => {
  const resposta = await fetch(`${BASE}/robots.txt`, { redirect: 'follow' });

  assert.equal(
    resposta.status,
    200,
    `o robots.txt precisa responder 200. Status visto: ${resposta.status}`,
  );

  const corpo = await resposta.text();
  assert.ok(
    corpo.trim().length > 0,
    'o robots.txt precisa ter conteudo — um arquivo vazio nao guia nenhum crawler',
  );
});

test('o endpoint de CAPTCHA falha fechado para token falso', async () => {
  const resposta = await fetch(`${SUPABASE}/functions/v1/captcha-validate`, {
    method: 'POST',
    headers: {
      apikey: CHAVE_PUBLICA,
      Authorization: `Bearer ${CHAVE_PUBLICA}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ token: 'token-invalido' }),
  });

  assert.equal(
    resposta.status,
    200,
    `o endpoint de CAPTCHA precisa responder 200 para token invalido. Status visto: ${resposta.status}`,
  );

  const corpo = await resposta.json();
  assert.equal(
    corpo.valid,
    false,
    `um token falso nunca pode ser aceito. Resposta vista: ${JSON.stringify(corpo)}`,
  );
});

test('o bundle publicado nao embute a secret key do Turnstile', async () => {
  const html = await (await fetch(`${PUBLICA}/login`, { redirect: 'follow' })).text();

  const referencia = html.match(/\/assets\/index-[A-Za-z0-9_-]+\.js/);
  assert.ok(
    referencia,
    'o HTML do login precisa referenciar o bundle /assets/index-*.js',
  );

  const bundle = await (
    await fetch(`${PUBLICA}${referencia[0]}`, { redirect: 'follow' })
  ).text();

  const ocorrencias = [...bundle.matchAll(MARCA_DA_SECRET)].map((m) => m[0]);
  const comTamanhoDeSecret = ocorrencias.filter((t) => t.length === 37);

  assert.deepEqual(
    comTamanhoDeSecret,
    [],
    'nenhuma ocorrencia de 0x4AAAAA no bundle pode medir 37 caracteres (a secret key). ' +
      `Vistas: ${JSON.stringify(comTamanhoDeSecret)}`,
  );

  // A mesma regra escrita como limite exato, para pegar a secret key
  // seguida de outro caractere de palavra.
  const secretLimitada = bundle.match(
    /0x4AAAAA[A-Za-z0-9_-]{31}(?![A-Za-z0-9_-])/g,
  );
  assert.deepEqual(
    secretLimitada ?? [],
    [],
    'o bundle nao pode conter uma secret key do Turnstile (0x4AAAAA + 31 caracteres)',
  );
});
