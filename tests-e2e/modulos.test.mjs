/**
 * modulos.test.mjs — as telas de lista dos modulos respondem.
 *
 * Roda com `node --test`, no mesmo runner da suite do repositorio.
 * Exige a instancia local no ar e as credenciais no ambiente:
 *
 *   CAPTCHA_PROVIDER=dummy (em apps/web/.env)
 *   npm run salutis -- restart web
 *   E2E_EMAIL=... E2E_SENHA=... npm run test:e2e
 *
 * O que este arquivo prova NAO e que existe dado: e que a tela de lista
 * responde. Uma tela pode ter linhas ou um estado vazio explicito — as
 * duas coisas sao resultado valido. O que nao pode acontecer e a tela ficar
 * sem titulo, sem lista e sem estado vazio (area morta), ou a busca
 * deixar de filtrar e nao voltar ao estado original quando o campo e
 * limpo.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import {
  abrirNavegador,
  aguardarPagina,
  entrar,
  semCredenciais,
} from './lib/ambiente.mjs';

/** Telas de lista representativas dos modulos do sistema. */
const MODULOS = [
  '/pacientes',
  '/cuidadoras',
  '/contratos',
  '/leads',
  '/propostas',
  '/recebimentos',
  '/pagamentos',
  '/despesas',
  '/escala',
  '/documentos-central',
];

/**
 * Frases de estado vazio que o app usa de fato nas listas. O inicio da
 * frase e o que distingue o estado vazio de uma linha de dado que por
 * acaso contenha a palavra "nenhum" no meio.
 */
const VAZIO = /^(nenhum|nenhuma|sem registros|sem itens|sem resultados|n[aã]o encontrad|nada cadastrad)/i;

const semAmbiente = semCredenciais();
let navegador;
let contexto;
let pagina;

before(async () => {
  if (semAmbiente) return;
  ({ navegador, contexto, pagina } = await abrirNavegador());
  await entrar(pagina);
});

after(async () => {
  await navegador?.close();
});

const aviso = (nome, fn) =>
  semAmbiente ? test.skip(nome, { skip: semAmbiente }, fn) : test(nome, fn);

/** Abre o modulo e espera o cabecalho da tela aparecer. */
const abrirModulo = async (rota) => {
  await aguardarPagina(pagina, { caminho: rota });
  await pagina.waitForSelector('h1, h2', { timeout: 8000 }).catch(() => {});
};

/**
 * Espera a busca assentar: primeiro passa o debounce de 300 ms do campo,
 * depois espera a rede silenciar (a consulta de filtragem ja disparou).
 */
const assentarBusca = async () => {
  await pagina.waitForTimeout(600);
  await pagina.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
};

/**
 * Mede a lista ate o numero PARAR de mudar.
 *
 * Uma unica medicao e um retrato de um instante qualquer do render: a tabela pode
 * ainda estar trocando as linhas do esqueleto, e a contagem sai errada.
 * Aqui a medicao so vale quando duas leituras seguidas coincidem.
 */
const medirEstavel = async () => {
  let anterior = await medirLista();
  for (let tentativa = 0; tentativa < 10; tentativa += 1) {
    await pagina.waitForTimeout(400);
    const atual = await medirLista();
    if (
      atual.linhasDados === anterior.linhasDados &&
      atual.temEstadoVazio === anterior.temEstadoVazio
    ) {
      return atual;
    }
    anterior = atual;
  }
  return anterior;
};

/**
 * Mede a lista sem depender do formato do componente: conta os registros
 * (linha de tabela, papel de linha ou cartao de Kanban) e detecta o
 * estado vazio explicito, ignorando botoes e campos de filtro (o filtro
 * "Nenhum" e um rotulo, nao um estado vazio).
 *
 * O estado vazio e procurado no corpo inteiro, e nao dentro de `<main>`:
 * a visao Kanban (Leads, Propostas, Contratos) nao usa `<main>`, e cada
 * coluna vazia escreve o rotulo "Nenhum Lead" / "Nenhum Contrato" num
 * `<p>` de folha — sem elemento filho.
 */
const medirLista = async () =>
  pagina.evaluate((padraoVazio) => {
    const visivel = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const vazio = new RegExp(padraoVazio, 'i');

    const linhasTabela = [...document.querySelectorAll('tbody tr')].filter(visivel);
    const linhasDeDado = linhasTabela.filter((l) => !vazio.test((l.innerText || '').trim()));
    const linhasComPapel = [...document.querySelectorAll('[role="row"]')].filter(visivel);
    // Cartao de Kanban: o Design System marca o cartao com `rounded-ds-card`.
    // So conta cartao COM texto: quando uma busca nao acha nada, a tela
    // desenha o cartao de placeholder vazio, e placeholder nao e registro.
    const cartoes = [...document.querySelectorAll('.rounded-ds-card')].filter((el) => {
      if (!visivel(el)) return false;
      const texto = (el.innerText || '').trim();
      return texto.length > 0 && !vazio.test(texto);
    });

    const estadosVazios = [...document.querySelectorAll('body *')].filter((el) => {
      if (!visivel(el)) return false;
      if (el.closest('button, input, select, option, label, nav, aside, header')) return false;
      if (el.children.length > 0) return false;
      const texto = (el.innerText || '').trim();
      return texto.length > 0 && texto.length <= 140 && vazio.test(texto);
    });

    const titulos = [...document.querySelectorAll('h1, h2')]
      .map((h) => (h.innerText || '').trim())
      .filter(Boolean);

    return {
      titulo: titulos[0] ?? '',
      temTabela: Boolean(document.querySelector('table')),
      linhasDados: linhasDeDado.length + linhasComPapel.length + cartoes.length,
      temEstadoVazio: estadosVazios.length > 0,
    };
  }, VAZIO.source);

/**
 * Marca o primeiro campo de busca VISIVEL. A marcacao evita depender do
 * texto exato do placeholder — o que importa e que o campo existe e
 * responde.
 */
const marcarCampoDeBusca = async () =>
  pagina.evaluate(() => {
    const visivel = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    for (const el of document.querySelectorAll('[data-e2e-busca]')) {
      el.removeAttribute('data-e2e-busca');
    }
    const candidatos = [...document.querySelectorAll('input')].filter(
      (i) =>
        visivel(i) &&
        (i.type === 'search' || /buscar|pesquisar/i.test(i.placeholder || '')),
    );
    if (!candidatos.length) return false;
    candidatos[0].setAttribute('data-e2e-busca', '1');
    return true;
  });

for (const rota of MODULOS) {
  aviso(`a tela ${rota} mostra o titulo e lista registros ou um estado vazio`, async () => {
    await abrirModulo(rota);
    const medido = await medirLista();

    assert.ok(
      medido.titulo.length > 0,
      `a tela ${rota} precisa mostrar um h1 ou h2 com texto nao vazio`,
    );

    assert.ok(
      medido.temTabela || medido.linhasDados > 0 || medido.temEstadoVazio,
      `a tela ${rota} precisa de uma lista/tabela ou de um estado vazio explicito. ` +
        `Tabela: ${medido.temTabela}, linhas: ${medido.linhasDados}, estado vazio: ${medido.temEstadoVazio}`,
    );
  });

  aviso(`a busca da tela ${rota} filtra a lista e o campo volta ao limpar`, async () => {
    await abrirModulo(rota);

    const temCampo = await marcarCampoDeBusca();
    if (!temCampo) {
      // A tela nao tem busca (ex.: /leads usa o filtro de nome/codigo/e-mail).
      // O que se prova ali e que ela continua respondendo.
      const medido = await medirLista();
      assert.ok(
        medido.temTabela || medido.linhasDados > 0 || medido.temEstadoVazio,
        `a tela ${rota} sem campo de busca precisa continuar listando ou mostrando estado vazio`,
      );
      return;
    }

    const campo = pagina.locator('input[data-e2e-busca="1"]');
    try {
      await campo.fill('');
      await assentarBusca();
      const base = await medirEstavel();

      await campo.fill('zzz-inexistente-e-inexistente');
      await assentarBusca();
      const filtrado = await medirEstavel();

      assert.ok(
        filtrado.linhasDados <= base.linhasDados,
        `a busca da tela ${rota} nao pode aumentar a lista. ` +
          `Antes: ${base.linhasDados}, depois: ${filtrado.linhasDados}`,
      );
      assert.ok(
        filtrado.linhasDados < base.linhasDados || filtrado.temEstadoVazio,
        `a busca da tela ${rota} precisa reduzir a lista ou produzir um estado vazio. ` +
          `Antes: ${base.linhasDados}, depois: ${filtrado.linhasDados}, estado vazio: ${filtrado.temEstadoVazio}`,
      );

      await campo.fill('');
      await assentarBusca();
      const restaurado = await medirEstavel();

      assert.equal(
        restaurado.linhasDados,
        base.linhasDados,
        `limpar a busca da tela ${rota} precisa devolver a lista original. ` +
          `Antes: ${base.linhasDados}, depois de limpar: ${restaurado.linhasDados}`,
      );
    } finally {
      // O campo nunca fica com o texto de teste: em varios modulos a busca
      // e persistida por usuario e vazaria para a proxima execucao.
      await campo.fill('').catch(() => {});
    }
  });
}
