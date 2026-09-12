/**
 * varredorDeSegredos.mjs — detecção de segredo na ÁRVORE VERSIONADA.
 * ============================================================================
 * FASE 8 (11/09/2026).
 *
 * Este módulo existe para que a MESMA lógica sirva a dois consumidores, sem
 * duplicata:
 *   - `apps/web/src/lib/__tests__/segredosVersionados.test.js` (a guarda que
 *     roda na suíte, criada na Fase 5);
 *   - `tools/portao/validar.mjs` (o portão central, que precisa rodar em
 *     ~1s no pre-commit, sem subir o Vite).
 *
 * POR QUE DETECTAR FORMA, E NÃO VALOR
 * -----------------------------------
 * Seria mais simples guardar o hash das quatro credenciais conhecidas e
 * recusar quem as reintroduzisse. Rejeitado por duas razões:
 *
 *   1. Guardar o hash de uma credencial VIVA no repositório é, ele mesmo, uma
 *      exposição: senha curta com hash conhecido é atacável por força bruta.
 *      Nenhuma das quatro foi rotacionada ainda.
 *   2. Uma lista de hashes só pega o que já aconteceu. Detectar FORMA pega a
 *      próxima credencial, que ninguém ainda escreveu.
 *
 * OS FALSOS POSITIVOS QUE ESTA VARREDURA PRECISA EVITAR
 * ----------------------------------------------------
 * Cada filtro abaixo custou um erro real, documentado:
 *
 *   - `AGENT_ICON_TECH_PASSWORD` é NOME de variável de ambiente, não segredo.
 *     O catálogo `apps/agent-os-core/src/agentCredentials.js` guarda nomes de
 *     propósito — é o padrão CERTO. A primeira varredura da Fase 7 contou 21
 *     "segredos"; 15 eram nomes.
 *   - `$(openssl rand -hex 16)` tem 23 caracteres e forma de credencial, e é
 *     um GERADOR de senha aleatória em tempo de execução. Foi publicado na
 *     Fase 7 como "SEC-003, crítico, provisiona superusuário" e é FALSO
 *     POSITIVO — `apps/pocketbase/pilot-scripts/` já fazia a coisa certa.
 *   - `process.env.PB_ADMIN_PASSWORD` é o jeito CORRETO de ler credencial.
 *   - `'sua_senha_aqui'` é gabarito. Nove arquivos de `homologacao/` usam
 *     falha-aberta com gabarito: o anti-padrão é real, o vazamento não.
 *
 * O QUE ELA PRECISA PEGAR
 * -----------------------
 *   - `authWithPassword('conta@x', '<literal>')`  — SEC-004, posicional;
 *   - `process.env.X || '<literal com forma de credencial>'` — falha ABERTA
 *     com credencial real no lugar do default: rodar sem a variável não dava
 *     erro, dava acesso;
 *   - `const SENHA = '<literal>'` — atribuição direta.
 * ============================================================================
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Extensões que nunca são varridas por conteúdo. */
const BINARIO =
  /\.(png|jpe?g|gif|webp|ico|svg|woff2?|ttf|eot|mp4|vtt|pdf|zip|tar|gz|tgz|exe|dll|db|sqlite3?|wasm|xlsx?|docx?)$/i;

/** Um `.env` REAL — o gabarito `.example`/`.sample`/`.template` não conta. */
export const ehDotEnvReal = (caminho) => {
  const base = caminho.split('/').pop() ?? '';
  if (!/^\.env($|\.)/.test(base)) return false;
  return !/\.(example|sample|template|dist)$/i.test(base);
};

/** Arquivo compactado — a "caixa fechada" que a Fase 6 aprendeu a abrir. */
export const ehArquivoCompactado = (caminho) => /\.(tar|tar\.gz|tgz|zip)$/i.test(caminho);

/**
 * Documentos de escritório são ZIP por dentro. A Fase 7 registrou que as duas
 * guardas os isentam por decisão — aqui a isenção fica explícita e nomeada,
 * em vez de implícita.
 */
export const ehDocumentoDeEscritorio = (caminho) => /\.(docx|xlsx|pptx|odt|ods)$/i.test(caminho);

// ── Detecção de credencial embutida, por forma ──────────────────────────────

/**
 * Palavras que, no NOME de um identificador, levantam suspeita.
 *
 * `PASS` sozinho saiu da lista: casa `passo`, `passagem`, `bypass`,
 * `passthrough` — ruído puro. `PASSWORD` e `PASSWD` cobrem o caso real.
 * `TOKEN` ficou, mas só sobrevive à triagem do VALOR — neste repositório
 * "token" quase sempre é design token.
 */
const NOME_SENSIVEL = '(PASSWORD|PASSWD|SENHA|SECRET|TOKEN|APIKEY|API_KEY|PWD|CREDENCIAL|CREDENTIAL)';

/** Um valor que é só MAIÚSCULA_COM_UNDERSCORE é NOME de variável, não segredo. */
const EH_NOME_DE_VARIAVEL = /^[A-Z][A-Z0-9_]*$/;

/** Começa por palavra genérica: gabarito, não credencial. */
const EH_GABARITO =
  /^(senha|password|secret|token|troque|change|your|sua|seu|xxx|admin|exemplo|example|informe|coloque|defina|placeholder|dummy|fake|test|<)/i;

/**
 * Referência a outra coisa — não é um valor literal:
 *   `$(cmd)`  substituição de comando (o caso do openssl)
 *   `${VAR}`  expansão de variável
 *   `%VAR%`   idem, cmd.exe
 *   process.env / import.meta.env / $env: / $os.getenv
 */
const EH_REFERENCIA = (v) =>
  v.includes('$(') || v.includes('${') || v.includes('process.env') ||
  v.includes('import.meta.env') || v.includes('$env:') || v.includes('$os.getenv') ||
  /^%[A-Za-z_]+%$/.test(v) || /^https?:\/\//.test(v) || v.includes('</');

/**
 * Formas que NÃO são credencial, por mais que o nome da variável sugira.
 *
 * Esta lista é a parte cara do detector. Neste repositório a palavra "token"
 * quase nunca significa credencial: significa **design token**
 * (`apps/web/src/design-system/tokens/bridge.js` é quase inteiro disso), ou
 * `max_tokens` de LLM. Um detector que não soubesse distinguir devolveria 87
 * achados, todos falsos — foi exatamente o que aconteceu na primeira versão.
 */
const EH_IDENTIFICADOR_DE_ESTILO = (v) =>
  /^--/.test(v) ||                          // custom property CSS: --ds-card-bg
  /^[a-z0-9]+(-[a-z0-9]+)+$/.test(v) ||     // kebab-case: ds-card-bg, text-sm
  /^[a-z0-9]+(_[a-z0-9]+)+$/.test(v) ||     // snake_case minúsculo: max_tokens
  /^[a-z]+(\.[a-z0-9]+)+$/i.test(v) ||      // pontuado: cores.primaria.base
  /^[\d.]+(px|rem|em|%|vh|vw|s|ms)$/.test(v) || // medida CSS
  /^#[0-9a-f]{3,8}$/i.test(v) ||            // cor hexadecimal
  /^(rgb|rgba|hsl|hsla|var|calc)\(/i.test(v);

/** Frase: tem espaço e parece texto, não segredo. */
const EH_FRASE = (v) => /\s/.test(v);

/** Caminho de arquivo ou URL relativa. */
const EH_CAMINHO = (v) => /^[./~]|^[a-z]:[\\/]/i.test(v) || (v.includes('/') && !/[A-Z]/.test(v));

/** Entropia de Shannon por caractere. */
function entropia(v) {
  const freq = Object.create(null);
  for (const c of v) freq[c] = (freq[c] || 0) + 1;
  let h = 0;
  for (const k in freq) {
    const p = freq[k] / v.length;
    h -= p * Math.log2(p);
  }
  return h;
}

/**
 * Forma de credencial.
 *
 * O NOME da variável levanta a suspeita; é o VALOR que decide. O critério é
 * deliberadamente exigente, porque o custo de um falso positivo aqui é alto:
 * um portão que acusa design token é desligado na primeira semana, e aí não
 * guarda mais nada.
 */
export function temFormaDeCredencial(valor) {
  if (typeof valor !== 'string') return false;
  const v = valor.trim();
  if (v.length < 8 || v.length > 200) return false;
  if (EH_NOME_DE_VARIAVEL.test(v)) return false;
  if (EH_GABARITO.test(v)) return false;
  if (EH_REFERENCIA(v)) return false;
  if (EH_FRASE(v)) return false;
  if (EH_CAMINHO(v)) return false;
  if (EH_IDENTIFICADOR_DE_ESTILO(v)) return false;

  let classes = 0;
  if (/[a-z]/.test(v)) classes += 1;
  if (/[A-Z]/.test(v)) classes += 1;
  if (/[0-9]/.test(v)) classes += 1;
  if (/[^A-Za-z0-9]/.test(v)) classes += 1;

  // Três classes é o padrão de uma senha gerada. Duas só passam quando o valor
  // é longo E desordenado o bastante para não ser um identificador.
  if (classes >= 3) return true;
  return classes === 2 && v.length >= 16 && entropia(v) >= 3.4;
}

const FORMAS = [
  {
    id: 'posicional-authWithPassword',
    descricao: 'segundo argumento literal de authWithPassword()',
    re: /authWithPassword\s*\(\s*['"][^'"\n]+['"]\s*,\s*['"]([^'"\n]{8,})['"]/g,
  },
  {
    id: 'falha-aberta',
    descricao: "default literal de `env.X || '...'` — falha ABERTA com credencial",
    re: new RegExp(
      "env(?:\\.|\\[['\"])\\w*" + NOME_SENSIVEL + "\\w*(?:['\"]\\])?\\s*(?:\\|\\||\\?\\?)\\s*['\"]([^'\"\\n]{8,})['\"]",
      'gi',
    ),
  },
  {
    id: 'atribuicao-direta',
    descricao: 'literal atribuído a identificador com nome de credencial',
    // O prefixo antes da palavra sensível é OPCIONAL (`[\w$]*`, não
    // `[A-Za-z_$][\w$]*`). Com o prefixo obrigatório, a forma mais óbvia de
    // todas — `const SENHA = '...'`, `const TOKEN = '...'` — não casava,
    // porque não há nenhum caractere antes da palavra. O teste
    // `relata forma, linha e COMPRIMENTO` pegou exatamente isso.
    re: new RegExp(
      "(?:const|let|var|export)?\\s*[\\w$]*" + NOME_SENSIVEL + "[\\w$]*\\s*[:=]\\s*['\"]([^'\"\\n]{8,})['\"]",
      'gi',
    ),
  },
  {
    id: 'atribuicao-sem-aspas',
    // Um valor de classe UNICA e aceito nesta forma quando e longo (>= 24).
    // `PB_ENCRYPTION_KEY` tem 32 digitos e nada mais: pela regra geral (tres
    // classes, ou duas com entropia) ele nao e credencial — um numero longo
    // costuma ser id, timestamp ou soma de verificacao. Numa linha
    // `NOME_SENSIVEL=valor` de 24+ caracteres essa leitura se inverte, e o
    // segredo de maior valor do sistema deixaria de ser visto pelo portao.
    aceitaClasseUnica: true,
    descricao: 'linha `NOME=valor` sem aspas — a forma de um arquivo .env',
    // As tres formas acima exigem o valor ENTRE ASPAS. Uma linha dotenv nao
    // tem aspas, e por isso nenhuma delas a enxergava. A protecao contra .env
    // dependia entao so do NOME do arquivo (`ehDotenvReal`): bastava renomear
    // a copia para `qualquer-coisa.txt` e as duas camadas erravam juntas.
    // Verificado ao vivo na Fase 12 — o pre-commit deixou passar um arquivo
    // com a chave de criptografia, a secret do Turnstile e seis senhas de
    // agente, e o commit entrou.
    //
    // `_KEY` e `ENCRYPTION_KEY` entram AQUI e nao em NOME_SENSIVEL: numa
    // linha `NOME=valor` crua, `_KEY` quase sempre e chave de verdade; em
    // codigo JS, "key" e prop de React, chave de objeto e design token, e a
    // palavra devolveria dezenas de falsos.
    //
    // Ancorada no inicio da linha, para nao casar comparacao (`a == b`) nem
    // atribuicao dentro de expressao. O valor ainda passa inteiro pela
    // triagem de `temFormaDeCredencial` — entropia, classes de caractere e
    // as listas de gabarito, referencia de ambiente, caminho e URL.
    re: /^[ \t]*(?:export[ \t]+)?[\w$]*(PASSWORD|PASSWD|SENHA|SECRET|TOKEN|APIKEY|API_KEY|PWD|CREDENCIAL|CREDENTIAL|ENCRYPTION_KEY|_KEY)[\w$]*[ \t]*=[ \t]*([^\s'"#][^\s#]*)[ \t]*(?:#.*)?$/gim,
  },
];

/**
 * Remove comentário PRESERVANDO a numeração de linha.
 *
 * Duas armadilhas, as duas já tendo custado erro neste repositório:
 *
 *  1. CRLF — em regex JS o ponto NÃO casa `\r`, que é terminador de linha.
 *     Sem normalizar o EOL antes, `/\/\/.*$/` nunca ancora e o filtro vira um
 *     no-op silencioso. Foi assim que a Fase 7 publicou dois números errados.
 *
 *  2. Comentário de bloco — apagar `/*...*\/` inteiro COLAPSA as linhas dele e
 *     desloca todas as seguintes, fazendo o detector reportar
 *     `arquivo:20` para algo que está na linha 47. Por isso o bloco é
 *     substituído pelos MESMOS `\n` que continha, não por vazio.
 */
export function semComentario(texto) {
  return texto
    .replace(/\r\n/g, '\n')
    .replace(/\/\*[\s\S]*?\*\//g, (bloco) => bloco.replace(/[^\n]/g, ' '))
    .split('\n')
    .map((l) => l.replace(/(^|[^:])\/\/.*$/, '$1'))
    .map((l) => l.replace(/^\s*#.*$/, ''))
    .join('\n');
}

/**
 * MARCADOR DE ISENÇÃO EXPLÍCITA.
 *
 * Um literal com forma de credencial num arquivo de teste normalmente é
 * fixture, não segredo — mas a forma sozinha não distingue os dois. Em vez de
 * isentar `*.test.*` em bloco (o que abriria um esconderijo), a isenção é
 * declarada NO CÓDIGO, na mesma linha ou na linha imediatamente acima:
 *
 *   // NAO-E-SEGREDO: fixture de assinatura do webhook, valor arbitrário
 *   const APP_SECRET = '...';
 *
 * O vocabulário vem de `tools/launcher/src/log.mjs:41`, que já usa
 * `NAO_E_SEGREDO` para o mesmo tipo de decisão.
 *
 * Duas propriedades que a isenção em bloco não teria: ela aparece no diff de
 * quem revisa, e o portão CONTA as isenções — elas não podem crescer em
 * silêncio.
 */
const MARCADOR_ISENCAO = /NAO-E-SEGREDO/;

/**
 * Procura credencial embutida no texto de UM arquivo.
 * @returns {{forma, descricao, linha, comprimento, isento}[]} Nunca devolve o valor.
 */
/**
 * Valor longo formado por uma unica classe de caractere (so digito, ou so
 * letra). Reaproveita TODAS as desqualificacoes de `temFormaDeCredencial`
 * — gabarito, referencia de ambiente, caminho, URL, nome de variavel — e so
 * relaxa a exigencia de diversidade de classes.
 */
function ehValorLongoDeClasseUnica(valor) {
  if (typeof valor !== 'string') return false;
  const v = valor.trim();
  if (v.length < 24 || v.length > 200) return false;
  if (EH_NOME_DE_VARIAVEL.test(v)) return false;
  if (EH_GABARITO.test(v)) return false;
  if (EH_REFERENCIA(v)) return false;
  if (EH_FRASE(v)) return false;
  if (EH_CAMINHO(v)) return false;
  if (EH_IDENTIFICADOR_DE_ESTILO(v)) return false;
  return /^[0-9]+$/.test(v) || /^[a-z]+$/.test(v) || /^[A-Z]+$/.test(v);
}

export function credenciaisNoTexto(texto) {
  // As linhas ORIGINAIS guardam os comentários — é neles que mora o marcador.
  const originais = texto.replace(/\r\n/g, '\n').split('\n');
  const limpo = semComentario(texto);
  const linhas = limpo.split('\n');
  const achados = [];

  const estaIsenta = (i) =>
    MARCADOR_ISENCAO.test(originais[i] ?? '') || MARCADOR_ISENCAO.test(originais[i - 1] ?? '');

  for (let i = 0; i < linhas.length; i++) {
    for (const forma of FORMAS) {
      forma.re.lastIndex = 0;
      let m;
      while ((m = forma.re.exec(linhas[i])) !== null) {
        const valor = m[m.length - 1];
        const passa = temFormaDeCredencial(valor) ||
          (forma.aceitaClasseUnica && ehValorLongoDeClasseUnica(valor));
        if (!passa) continue;
        achados.push({
          forma: forma.id,
          descricao: forma.descricao,
          linha: i + 1,
          comprimento: valor.trim().length,
          isento: estaIsenta(i),
        });
      }
    }
  }
  return achados;
}

// ── Varredura da árvore ─────────────────────────────────────────────────────

export function arquivosVersionados(raiz) {
  return execFileSync('git', ['-C', raiz, 'ls-files'], {
    encoding: 'utf-8',
    maxBuffer: 1 << 28,
  })
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Varre a árvore versionada inteira.
 * @param {string} raiz
 * @param {{limiteBytes?: number, apenas?: string[]}} [opcoes]
 *   `apenas` restringe a um subconjunto (usado pelo pre-commit, que só olha o
 *   que está staged).
 */
export function varrer(raiz, opcoes = {}) {
  const limite = opcoes.limiteBytes ?? 3 * 1024 * 1024;
  const todos = opcoes.apenas ?? arquivosVersionados(raiz);

  const dotenv = todos.filter(ehDotEnvReal);
  const compactados = todos.filter(ehArquivoCompactado);
  const documentos = todos.filter(ehDocumentoDeEscritorio);
  const credenciais = [];

  for (const f of todos) {
    if (BINARIO.test(f)) continue;
    let texto;
    try {
      const abs = join(raiz, f);
      if (statSync(abs).size > limite) continue;
      texto = readFileSync(abs, 'utf-8');
    } catch {
      continue;
    }
    for (const a of credenciaisNoTexto(texto)) {
      credenciais.push({ arquivo: f, ...a });
    }
  }

  return {
    totalVarrido: todos.length,
    dotenvReais: dotenv,
    arquivosCompactados: compactados,
    documentosDeEscritorio: documentos,
    /** Só o que BLOQUEIA: isenções declaradas ficam de fora. */
    credenciaisEmbutidas: credenciais.filter((c) => !c.isento),
    /** Visíveis de propósito: o portão as conta para que não cresçam em silêncio. */
    isencoesDeclaradas: credenciais.filter((c) => c.isento),
  };
}
