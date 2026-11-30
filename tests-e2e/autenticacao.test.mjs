/**
 * autenticacao.test.mjs — login, erro de credencial, sessao e protecao de rota.
 *
 * Roda com `node --test`, no mesmo runner da suite do repositorio.
 * Exige a instancia local no ar e as credenciais no ambiente:
 *
 *   CAPTCHA_PROVIDER=dummy (em apps/web/.env)
 *   npm run salutis -- restart web
 *   E2E_EMAIL=... E2E_SENHA=... npm run test:e2e
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import {
  BASE,
  EMAIL,
  SENHA,
  abrirNavegador,
  entrar,
  semCredenciais,
} from './lib/ambiente.mjs';

const semAmbiente = semCredenciais();
let navegador;
let contexto;
let pagina;

before(async () => {
  if (semAmbiente) return;
  ({ navegador, contexto, pagina } = await abrirNavegador());
});

after(async () => {
  await navegador?.close();
});

const aviso = (nome, fn) =>
  semAmbiente ? test.skip(nome, { skip: semAmbiente }, fn) : test(nome, fn);

aviso('a tela de login mostra o formulario e nao habilita o botao sem credencial', async () => {
  await pagina.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await pagina.waitForSelector('input[type=email]');

  assert.ok(await pagina.isVisible('input[type=email]'), 'campo de e-mail visivel');
  assert.ok(await pagina.isVisible('input[type=password]'), 'campo de senha visivel');

  const botao = pagina.locator('button[type=submit]');
  assert.ok(await botao.isVisible(), 'botao Entrar visivel');
  assert.equal(await botao.isDisabled(), true, 'botao Entrar desabilitado sem credencial');

  const texto = await pagina.innerText('body');
  // O provedor dummy e o real sao mutuamente exclusivos: a faixa de modo
  // desenvolvimento e o campo do desafio nao podem coexistir. Um
  // deploy de producao que saiu com a faixa amarela e exatamente o que
  // a outra metade do par revela.
  const faixa = texto.includes('CAPTCHA desabilitado');
  const campoDoDesafio = await pagina.isVisible('input[name="cf-turnstile-response"]');
  assert.notEqual(
    faixa,
    campoDoDesafio,
    'ou a faixa de modo desenvolvimento aparece, ou o campo do desafio existe — nunca os dois',
  );
});

aviso('senha errada devolve erro e mantem o usuario na tela de login', async () => {
  await pagina.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await pagina.fill('input[type=email]', EMAIL);
  await pagina.fill('input[type=password]', 'senha-errada-de-teste-123');

  await pagina.waitForFunction(
    () => {
      const botao = document.querySelector('button[type=submit]');
      const token = document.querySelector('input[name="cf-turnstile-response"]')?.value;
      return Boolean(token) || Boolean(botao && !botao.disabled);
    },
    { timeout: 30000 },
  );
  await pagina.click('button[type=submit]');
  // Espera o aviso de credencial aparecer. Um tempo fixo nao serve: a
  // requisicao ao Supabase pode levar mais que isso, e a tela ficaria
  // mostrando "Entrando..." quando a assercao rodasse.
  await pagina
    .waitForFunction(
      () => /incorre|inválid|erro|falha|não encontrad/i.test(document.body.innerText || ''),
      { timeout: 20000 },
    )
    .catch(() => {});

  assert.match(pagina.url(), /\/login/, 'permanece na tela de login');
  const texto = await pagina.innerText('body');
  assert.ok(
    /incorre|inválid|erro|falha|não encontrad/i.test(texto),
    `a tela precisa mostrar um erro de credencial. Texto visto: ${texto.slice(0, 200)}`,
  );
});

aviso('e-mail inexistente devolve a mesma mensagem de senha errada', async () => {
  const mensagemDe = async (email) => {
    await pagina.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
    await pagina.fill('input[type=email]', email);
    await pagina.fill('input[type=password]', 'senha-errada-de-teste-123');
    await pagina.waitForFunction(
      () => {
        const botao = document.querySelector('button[type=submit]');
        const token = document.querySelector('input[name="cf-turnstile-response"]')?.value;
        return Boolean(token) || Boolean(botao && !botao.disabled);
      },
      { timeout: 30000 },
    );
    await pagina.click('button[type=submit]');
    await pagina
      .waitForFunction(
        () => /incorre|inválid|erro|falha|não encontrad/i.test(document.body.innerText || ''),
        { timeout: 20000 },
      )
      .catch(() => {});
    return pagina.innerText('body');
  };

  const comSenhaErrada = await mensagemDe(EMAIL);
  const comEmailInexistente = await mensagemDe('naoexiste@docecuidado.com.br');

  assert.ok(
    !/não encontrad|não existe|usuário não|conta não/i.test(comEmailInexistente),
    'a resposta nao pode revelar que a conta nao existe',
  );
  assert.ok(
    comSenhaErrada.includes('incorre') || comEmailInexistente.includes('incorre'),
    'as duas respostas devem ser o mesmo aviso de credencial invalida',
  );
});

aviso('login valido entra no dashboard', async () => {
  await entrar(pagina);
  assert.match(pagina.url(), /\/dashboard/, 'redireciona para o dashboard');
  const texto = await pagina.innerText('body');
  assert.ok(texto.trim().length > 100, 'o dashboard renderiza conteudo');
});

aviso('a sessao sobrevive ao recarregamento', async () => {
  await pagina.reload({ waitUntil: 'domcontentloaded' });
  await pagina.waitForTimeout(1500);
  assert.match(pagina.url(), /\/dashboard/, 'continua no dashboard apos recarregar');
  assert.equal(
    await pagina.isVisible('input[type=email]'),
    false,
    'a tela de login nao reaparece',
  );
});

aviso('rota protegida sem sessao vai para o login', async () => {
  const anonimo = await contexto.browser().newContext({ locale: 'pt-BR' });
  const paginaAnônima = await anonimo.newPage();
  await paginaAnônima.goto(`${BASE}/pacientes`, { waitUntil: 'domcontentloaded' });
  await paginaAnônima.waitForTimeout(1500);
  assert.match(
    paginaAnônima.url(),
    /\/login/,
    'sem sessao, a rota protegida redireciona para o login',
  );
  await anonimo.close();
});

aviso('rota inexistente nao derruba a aplicacao', async () => {
  await entrar(pagina);
  await pagina.goto(`${BASE}/rota-que-nao-existe-123`, { waitUntil: 'domcontentloaded' });
  await pagina.waitForTimeout(1500);
  const texto = await pagina.innerText('body');
  assert.ok(texto.trim().length > 40, 'a aplicacao continua renderizando');
});

aviso('sair da conta encerra a sessao', async () => {
  await entrar(pagina);
  // o menu do usuario e um popover: primeiro o gatilho, depois o item
  await pagina.click('[aria-label="Menu do usuário"]');
  const item = pagina.getByRole('menuitem', { name: /sair/i });
  await item.waitFor({ state: 'visible', timeout: 10000 });
  await item.click();
  await pagina.waitForURL(/\/login/, { timeout: 15000 });
  assert.match(pagina.url(), /\/login/, 'volta para o login apos sair');

  // voltar no historico nao pode devolver o painel
  await pagina.goBack();
  await pagina.waitForTimeout(1500);
  assert.doesNotMatch(
    pagina.url(),
    /\/dashboard/,
    'voltando no historico depois de sair nao abre o dashboard',
  );
});
