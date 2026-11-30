/**
 * ambiente.mjs — a base comum dos testes E2E.
 *
 * O E2E roda contra uma instancia LOCAL do front, e nao contra producao:
 * os dados de producao sao reais e um teste que grava neles deixa lixo.
 * A captura de tela do roteiro manual e a verificacao do CAPTCHA real
 * continuam em producao (ver docs/qa/ROTEIRO_TESTE_MANUAL.md).
 *
 * O CAPTCHA e a unica barreira que atrapalha a automacao: o Turnstile
 * recusa navegador automatizado. Por isso o front precisa estar com
 * CAPTICHA_PROVIDER=dummy — que e a saida que o proprio projeto documenta
 * para automacao (docs/governanca/AMBIENTE_OPERACIONAL.md).
 *
 *   npm run salutis -- restart web     (com CAPTCHA_PROVIDER=dummy no .env)
 *   npm run test:e2e
 */
import { chromium } from 'playwright';

export const BASE = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3003';
export const EMAIL = process.env.E2E_EMAIL ?? '';
export const SENHA = process.env.E2E_SENHA ?? '';

/** Rotas do sistema, com o titulo que a pagina deve exibir. */
export const ROTAS = [
  ['/dashboard', 'Dashboard Executivo'],
  ['/pacientes', 'Pacientes'],
  ['/cuidadoras', 'Profissionais'],
  ['/plano-assistencial', 'PAD'],
  ['/eventos-assistenciais', 'Reabilitação'],
  ['/escala', 'Escala'],
  ['/leads', 'Leads'],
  ['/propostas', 'Propostas'],
  ['/contratos', 'Contratos'],
  ['/recebimentos', 'Recebimentos'],
  ['/pagamentos', 'Pagamentos'],
  ['/adiantamentos', 'Adiantamentos'],
  ['/despesas', 'Despesas'],
  ['/fluxo-caixa', 'Fluxo de Caixa'],
  ['/competencias', 'Competências'],
  ['/conferencia-competencia', 'Conferência'],
  ['/financeiro-config', 'Configuração'],
  ['/documentos-central', 'Documentos'],
  ['/documentos-central/todos', 'Documentos'],
  ['/documentos-central/anexos', 'Anexos'],
  ['/document-studio', 'Modelos'],
  ['/biblioteca-componentes', 'Biblioteca de Componentes'],
  ['/academia', 'Academia'],
  ['/academia/certificados', 'Certificados'],
  ['/academia/admin', 'Academia'],
  ['/historico', 'Histórico'],
  ['/alertas', 'Alertas'],
  ['/relatorios', 'Relatórios'],
  ['/configuracoes', 'Configurações'],
  ['/saude-sistema', 'Saúde do Sistema'],
  ['/pendencias', 'Pendências'],
];

/** Erros de console que nao indicam defeito do sistema. */
const IGNORAR_CONSOLE = [
  /favicon/i,
  /Download the React DevTools/i,
  /\[vite\]/i,
  /ERR_BLOCKED_BY_CLIENT/i,
  /Failed to load resource.*fonts\.googleapis/i,
];

export const semCredenciais = () =>
  !EMAIL || !SENHA
    ? 'Defina E2E_EMAIL e E2E_SENHA no ambiente antes de rodar o E2E.'
    : null;

/**
 * Abre o navegador e devolve os manipuladores.
 *
 * `headless: false` importa: com o Chromium headless o Cloudflare recusa
 * o desafio, e o projeto nao tem um caminho de automacao que contorne isso
 * sem falsear o que o E2E precisa provar.
 */
export const abrirNavegador = async ({ headless = false, viewport } = {}) => {
  const navegador = await chromium.launch({ headless });
  const contexto = await navegador.newContext({
    viewport: viewport ?? { width: 1440, height: 900 },
    locale: 'pt-BR',
  });
  const pagina = await contexto.newPage();
  return { navegador, contexto, pagina };
};

/** Coleta os erros de console e de pagina de uma navegação. */
export const vigiarConsole = (pagina) => {
  const erros = [];
  pagina.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const texto = msg.text();
    if (IGNORAR_CONSOLE.some((padrao) => padrao.test(texto))) return;
    erros.push(texto);
  });
  pagina.on('pageerror', (erro) => {
    erros.push(`pageerror: ${String(erro)}`);
  });
  return erros;
};

/**
 * Entra no sistema e devolve a pagina ja autenticada.
 *
 * Espera o formulario ficar pronto de duas maneiras: o token do Turnstile
 * aparecendo no campo, ou o botao "Entrar" habilitando (que e o que
 * acontece com CAPTICHA_PROVIDER=dummy).
 */
export const entrar = async (pagina) => {
  await pagina.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  // Sem isso, um teste que ja autenticou choca com o redirecionamento do
  // app para o dashboard e o formulario de login nunca aparece.
  await pagina.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await pagina.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await pagina.waitForSelector('input[type=email]');
  await pagina.fill('input[type=email]', EMAIL);
  await pagina.fill('input[type=password]', SENHA);
  try {
    await pagina.waitForFunction(
      () => {
        const botao = document.querySelector('button[type=submit]');
        const token = document.querySelector('input[name="cf-turnstile-response"]')?.value;
        return Boolean(token) || Boolean(botao && !botao.disabled);
      },
      { timeout: 20000 },
    );
  } catch {
    const estado = await pagina.evaluate(() => ({
      campoDoDesafio: Boolean(document.querySelector('input[name="cf-turnstile-response"]')),
      botaoHabilitado: !document.querySelector('button[type=submit]')?.disabled,
    }));
    if (estado.campoDoDesafio && !estado.botaoHabilitado) {
      throw new Error(
        'o CAPTCHA real esta ativo e o Turnstile recusa navegador automatizado. ' +
          'Para o E2E, o front precisa estar com CAPTCHA_PROVIDER=dummy em apps/web/.env ' +
          'e o servico web reiniciado.',
      );
    }
    throw new Error('o formulario de login nao ficou pronto em 20 s');
  }
  await pagina.click('button[type=submit]');
  await pagina.waitForURL(/\/dashboard/, { timeout: 30000 });
  return pagina;
};

/** Espera a pagina assentar: conteudo carregado e rede em silencio. */
export const aguardarPagina = async (pagina, { caminho = null } = {}) => {
  if (caminho) {
    await pagina.goto(`${BASE}${caminho}`, {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    });
  }
  await pagina.waitForTimeout(1200);
  return pagina;
};
