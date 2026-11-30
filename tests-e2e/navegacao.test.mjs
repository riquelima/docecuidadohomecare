/**
 * navegacao.test.mjs — toda rota do sistema abre, com título e conteúdo.
 *
 * Roda com `node --test`, no mesmo runner da suite do repositorio.
 * Exige a instancia local no ar e as credenciais no ambiente:
 *
 *   CAPTCHA_PROVIDER=dummy (em apps/web/.env)
 *   npm run salutis -- restart web
 *   E2E_EMAIL=... E2E_SENHA=... npm run test:e2e
 *
 * Cada rota e visitada UMA vez na mesma pagina autenticada: a sessao
 * persiste em localStorage, entao nao ha login entre uma rota e outra.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import {
  ROTAS,
  abrirNavegador,
  aguardarPagina,
  entrar,
  semCredenciais,
  vigiarConsole,
} from './lib/ambiente.mjs';

const semAmbiente = semCredenciais();
let navegador;
let contexto;
let pagina;
let erros;

before(async () => {
  if (semAmbiente) return;
  ({ navegador, contexto, pagina } = await abrirNavegador());
  await entrar(pagina);
  // A coleta comeca DEPOIS do login: o Turnstile e o bootstrap da sessao
  // nao interessam aqui — o que este arquivo prova e o que cada rota
  // faz DEPOIS da autenticacao.
  erros = vigiarConsole(pagina);
});

after(async () => {
  await navegador?.close();
});

const aviso = (nome, fn) =>
  semAmbiente ? test.skip(nome, { skip: semAmbiente }, fn) : test(nome, fn);

/**
 * O `document.title` segue o padrao "[Pagina] - [Nome Fantasia]". O sufixo
 * e removido antes da comparacao para que a assercao olhe apenas para o
 * nome da pagina.
 */
const SUFIXO_DO_TITULO = /\s*-\s*Doce Cuidado Home Care\s*$/i;

for (const [rota, tituloEsperado] of ROTAS) {
  aviso(`a rota ${rota} abre com titulo "${tituloEsperado}" e conteudo`, async () => {
    const errosAntes = erros.length;

    await aguardarPagina(pagina, { caminho: rota });
    await pagina.waitForSelector('h1, h2', { timeout: 8000 }).catch(() => {});
    await pagina.waitForTimeout(800);

    const titulo = (await pagina.title()).replace(SUFIXO_DO_TITULO, '').trim();
    assert.ok(
      titulo.toLocaleLowerCase('pt-BR').includes(tituloEsperado.toLocaleLowerCase('pt-BR')),
      `o titulo de ${rota} precisa conter "${tituloEsperado}". Titulo visto: "${titulo}"`,
    );

    const conteudo = await pagina.evaluate(() => (document.body.innerText || '').trim());
    assert.ok(
      conteudo.length > 40,
      `a rota ${rota} precisa renderizar conteudo, nao uma area vazia. Caracteres vistos: ${conteudo.length}`,
    );

    const novos = erros.slice(errosAntes);
    assert.deepEqual(
      novos,
      [],
      `a navegacao para ${rota} nao pode acumular erro de console. Vistos: ${novos.join(' | ')}`,
    );
  });
}
