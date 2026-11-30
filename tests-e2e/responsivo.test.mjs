/**
 * responsivo.test.mjs — a tela de 390x844 (celular) nao rola de lado.
 *
 * Roda com `node --test`, no mesmo runner da suite do repositorio.
 * Exige a instancia local no ar e as credenciais no ambiente:
 *
 *   CAPTCHA_PROVIDER=dummy (em apps/web/.env)
 *   npm run salutis -- restart web
 *   E2E_EMAIL=... E2E_SENHA=... npm run test:e2e
 *
 * O navegador movel e um contexto SEPARADO, com viewport 390x844. Um
 * off-canvas (a gaveta do menu) e um container com rolagem propria
 * (tabelas) podem ultrapassar a borda da tela sem que a PAGINA inteira
 * role — por isso o que se mede e `documentElement.scrollWidth` contra
 * `documentElement.clientWidth`, e nao a posicao de cada elemento.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import {
  BASE,
  abrirNavegador,
  aguardarPagina,
  entrar,
  semCredenciais,
} from './lib/ambiente.mjs';

const MOBILE = { width: 390, height: 844 };

const semAmbiente = semCredenciais();
let navegador;
let contexto;
let pagina;
let navegadorMovel;
let contextoMovel;
let paginaMovel;

before(async () => {
  if (semAmbiente) return;
  ({ navegador, contexto, pagina } = await abrirNavegador());
  await entrar(pagina);

  const movel = await abrirNavegador({ viewport: MOBILE });
  navegadorMovel = movel.navegador;
  contextoMovel = movel.contexto;
  paginaMovel = movel.pagina;
  await paginaMovel.setViewportSize(MOBILE);
  await entrar(paginaMovel);
});

after(async () => {
  await navegadorMovel?.close();
  await navegador?.close();
});

const aviso = (nome, fn) =>
  semAmbiente ? test.skip(nome, { skip: semAmbiente }, fn) : test(nome, fn);

const abrirNoCelular = async (rota) => {
  await aguardarPagina(paginaMovel, { caminho: rota });
  await paginaMovel.waitForTimeout(1200);
  await paginaMovel
    .waitForLoadState('networkidle', { timeout: 15000 })
    .catch(() => {});
};

/** Mede a rolagem horizontal da pagina inteira, nao de um elemento. */
const medirRolagemHorizontal = async () =>
  paginaMovel.evaluate(() => {
    const raiz = document.documentElement;
    return {
      scrollWidth: raiz.scrollWidth,
      clientWidth: raiz.clientWidth,
      innerWidth: window.innerWidth,
    };
  });

for (const rota of ['/dashboard', '/pacientes', '/configuracoes']) {
  aviso(`a tela ${rota} nao cria rolagem horizontal em 390x844`, async () => {
    await abrirNoCelular(rota);
    const medido = await medirRolagemHorizontal();

    assert.ok(
      medido.scrollWidth <= medido.clientWidth + 1,
      `a pagina ${rota} nao pode ter rolagem horizontal em 390x844. ` +
        `scrollWidth: ${medido.scrollWidth}, clientWidth: ${medido.clientWidth}`,
    );
  });
}

aviso('o botao Entrar fica visivel dentro da tela em 390x844', async () => {
  // Contexto anonimo: com sessao a rota /login redireciona para o dashboard
  // e o botao nem existe na tela.
  const anonimo = await navegadorMovel.newContext({
    viewport: MOBILE,
    locale: 'pt-BR',
  });
  try {
    const paginaAnonima = await anonimo.newPage();
    await paginaAnonima.setViewportSize(MOBILE);
    await paginaAnonima.goto(`${BASE}/login`, {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    });
    await paginaAnonima.waitForTimeout(1500);

    const botao = await paginaAnonima.evaluate(() => {
      const alvo = [...document.querySelectorAll('button')].find((b) =>
        /entrar/i.test((b.innerText || '').trim()),
      );
      if (!alvo) return null;
      const r = alvo.getBoundingClientRect();
      return {
        visivel: r.width > 0 && r.height > 0,
        left: r.left,
        right: r.right,
        innerWidth: window.innerWidth,
        texto: (alvo.innerText || '').trim(),
      };
    });

    assert.ok(botao, 'a tela de login precisa ter um botao "Entrar"');
    assert.ok(botao.visivel, `o botao "${botao.texto}" precisa estar visivel em 390x844`);
    assert.ok(
      botao.left >= -1 && botao.right <= botao.innerWidth + 1,
      `o botao "${botao.texto}" precisa caber na largura da tela. ` +
        `Esquerda: ${Math.round(botao.left)}, direita: ${Math.round(botao.right)}, largura da tela: ${botao.innerWidth}`,
    );
  } finally {
    await anonimo.close();
  }
});
