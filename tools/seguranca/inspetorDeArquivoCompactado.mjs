/**
 * inspetorDeArquivoCompactado.mjs — olha DENTRO de tar/tar.gz/tgz/zip.
 * ============================================================================
 * Fase 6 da reestruturação (11/09/2026).
 *
 * POR QUE ISTO EXISTE
 * -------------------
 * O `.gitignore` cobria `.env` desde sempre, e mesmo assim há `.env` reais —
 * com senha de verdade — dentro de quatro tarballs no histórico deste
 * repositório. Um deles carrega, byte a byte, a credencial S-001.
 *
 * A rota de fuga é trivial e não estava prevista: `tar czf pacote.tar.gz .`
 * empacota os arquivos ignorados junto, e o tarball — que o `.gitignore` não
 * cobria — foi commitado. **O `.gitignore` protege contra commitar o `.env`;
 * não protege contra commitar uma caixa com o `.env` dentro.**
 *
 * Pior: a auditoria que declarou "nenhum `.env` foi commitado" filtrava os
 * objetos do Git por NOME DE CAMINHO. Um `.env` dentro de um `.tar.gz` não tem
 * caminho próprio — o objeto versionado é a caixa. A conclusão errada ficou
 * registrada como *hipótese descartada*, o que desligou a investigação.
 *
 * Este módulo é a resposta: ele abre a caixa.
 *
 * REGRA DE SAÍDA — INEGOCIÁVEL
 * ----------------------------
 * **Nenhum valor de segredo sai daqui.** O retorno traz caminho da entrada,
 * tamanho, SHA-256 do conteúdo e a CLASSE do que foi detectado. Quem precisar
 * do valor extrai por conta própria, com intenção — não por acidente de log.
 *
 * SEM DEPENDÊNCIA NOVA
 * --------------------
 * `.zip` usa `jszip`, que já é dependência declarada de `apps/web` (o exportador
 * de `.docx` a usa). `.tar` é lido aqui mesmo: o formato é uma sequência de
 * blocos de 512 bytes com cabeçalho em campos de posição fixa, e implementá-lo
 * é mais honesto que acrescentar um pacote ao repositório só para auditá-lo.
 * `.gz` usa `node:zlib`, da biblioteca padrão.
 */
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';

// ─── Classificação ──────────────────────────────────────────────────────────

/** Nome que, por si só, já denuncia segredo. */
const POR_NOME = [
  { re: /(^|\/)\.env($|\.)/i, classe: 'DOTENV' },
  { re: /(^|\/)\.npmrc$/i, classe: 'NPMRC' },
  { re: /(^|\/)\.netrc$/i, classe: 'NETRC' },
  { re: /(^|\/)id_(rsa|dsa|ecdsa|ed25519)$/i, classe: 'CHAVE_SSH_PRIVADA' },
  { re: /\.(pem|p12|pfx|key|keystore|jks)$/i, classe: 'CHAVE_OU_CERTIFICADO' },
  { re: /(^|\/)(credentials|secrets?|service-account[^/]*)\.(json|ya?ml|txt)$/i, classe: 'CREDENCIAL' },
];

/** Conteúdo que denuncia segredo. O valor casado NUNCA é devolvido. */
const POR_CONTEUDO = [
  { re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/, classe: 'CHAVE_PRIVADA' },
  { re: /\bsk-[A-Za-z0-9_-]{20,}/, classe: 'API_KEY' },
  { re: /\bgh[pousr]_[A-Za-z0-9]{20,}/, classe: 'TOKEN_GITHUB' },
  { re: /\bAKIA[0-9A-Z]{16}\b/, classe: 'AWS_ACCESS_KEY' },
  { re: /\bxox[baprs]-[A-Za-z0-9-]{10,}/, classe: 'TOKEN_SLACK' },
  {
    // `CHAVE=valor` onde a chave carrega palavra de segredo e o valor NÃO é
    // vazio nem placeholder óbvio. É o padrão que pega `.env` real e deixa
    // passar `.env.example`.
    //
    // SÓ vale em arquivo de AMBIENTE (`soEmAmbiente`). Medido contra os 28
    // tarballs reais do histórico: aplicado a qualquer arquivo, ele acusava
    // `const SENHA = env.PB_ADMIN_PASSWORD` de `scripts/pb.mjs` — que é
    // exatamente o jeito CERTO de ler credencial — e mais quatro fontes de
    // `node_modules` empacotadas por acidente. Seis falsos positivos treinam
    // a equipe a ignorar o detector, e detector ignorado não protege nada.
    // Em código-fonte valem os padrões específicos acima (`sk-`, `ghp_`,
    // `AKIA`, `xox`, BEGIN PRIVATE KEY), que não têm ambiguidade.
    soEmAmbiente: true,
    // FASE 8 — dois falsos positivos fechados, ambos medidos:
    //
    //   CHAVE=""   e   CHAVE=''   eram ACUSADOS. O `(?!["']?\s*$)` só barrava
    //   valor ausente, não par de aspas vazio — e gabarito escrito com aspas
    //   vazias é a forma mais comum de `.env.example`.
    //
    //   CHAVE=$OUTRA  e  CHAVE="${1:?}"  eram ACUSADOS. Referência a outra
    //   variável não é valor: é exatamente o padrão CERTO de não embutir
    //   segredo, o mesmo que `scripts/pb.mjs` usa.
    re: /^[\t ]*(?:export[\t ]+)?[A-Z0-9_]*(?:PASSWORD|SENHA|SECRET|TOKEN|APIKEY|API_KEY|PRIVATE_KEY|ENCRYPTION_KEY|PASSWD)[A-Z0-9_]*[\t ]*=[\t ]*(?!["']?\s*$)(?!""\s*$)(?!''\s*$)(?!["']?\$)(?!["']?%[A-Za-z_])(?!["']?(?:<|\{\{|xxx|change[_-]?me|todo|your[_-]|sua[_-]|seu[_-]|preencha|troque|replace))["']?\S+/im,
    classe: 'VARIAVEL_DE_SEGREDO',
  },
];

const EXTENSAO_COMPACTADA = /\.(tar|tgz|zip|tar\.gz|tar\.bz2|tbz2)$/i;

/**
 * Arquivo cujo idioma é `CHAVE=valor`: `.env`, shell, ini, properties.
 * Em JavaScript a mesma forma é `const CHAVE = expressão`, que significa outra
 * coisa — daí a separação.
 */
const EH_ARQUIVO_DE_AMBIENTE =
  /(^|\/)\.env($|\.)|\.(ini|cfg|conf|properties|env|sh|bash|zsh|bat|cmd|ps1)$/i;

/** Extensões que merecem ter o conteúdo lido, além das já suspeitas pelo nome. */
const VALE_ABRIR = /\.(env|ini|cfg|conf|ya?ml|json|sh|bat|ps1|properties|txt|md|js|mjs|ts)$/i;

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

// ─── Leitor de TAR (formato ustar, blocos de 512 bytes) ─────────────────────

const octal = (buf) => {
  const s = buf.toString('ascii').replace(/\0.*$/, '').trim();
  return s ? parseInt(s, 8) : 0;
};

/**
 * Lê um tar já descompactado.
 * @returns {{nome: string, conteudo: Buffer}[]}
 */
export function lerTar(buffer) {
  const entradas = [];
  let pos = 0;
  let prefixoLongo = null;

  while (pos + 512 <= buffer.length) {
    const cabecalho = buffer.subarray(pos, pos + 512);
    // Dois blocos zerados marcam o fim; um só já basta para parar com segurança.
    if (cabecalho.every((b) => b === 0)) break;

    const nomeCurto = cabecalho.subarray(0, 100).toString('utf-8').replace(/\0.*$/, '');
    const tamanho = octal(cabecalho.subarray(124, 136));
    const tipo = String.fromCharCode(cabecalho[156]);
    const prefixo = cabecalho.subarray(345, 500).toString('utf-8').replace(/\0.*$/, '');

    pos += 512;
    const conteudo = buffer.subarray(pos, pos + tamanho);
    pos += Math.ceil(tamanho / 512) * 512;

    // 'L' = GNU longname: o nome real vem no corpo desta entrada e vale para a
    // PRÓXIMA. Sem tratar isto, caminhos longos entrariam truncados — e um
    // caminho truncado pode deixar de casar o padrão de `.env`.
    if (tipo === 'L') {
      prefixoLongo = conteudo.toString('utf-8').replace(/\0.*$/, '');
      continue;
    }
    // 0/'\0' = arquivo normal. Diretório ('5') e link não têm conteúdo útil.
    if (tipo !== '0' && tipo !== '\0' && tipo !== '') continue;

    const nome = prefixoLongo || (prefixo ? `${prefixo}/${nomeCurto}` : nomeCurto);
    prefixoLongo = null;
    if (!nome || nome.endsWith('/')) continue;
    entradas.push({ nome, conteudo: Buffer.from(conteudo) });
  }
  return entradas;
}

// ─── Inspeção ───────────────────────────────────────────────────────────────

/**
 * Lista as entradas de um arquivo compactado.
 * @param {string} nomeArquivo — usado só para escolher o leitor pela extensão
 * @param {Buffer} dados
 * @returns {Promise<{nome: string, conteudo: Buffer}[]>}
 */
export async function listarEntradas(nomeArquivo, dados) {
  if (/\.zip$/i.test(nomeArquivo)) {
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(dados);
    const saida = [];
    for (const [nome, entrada] of Object.entries(zip.files)) {
      if (entrada.dir) continue;
      saida.push({ nome, conteudo: await entrada.async('nodebuffer') });
    }
    return saida;
  }
  // TETO DE DESCOMPRESSÃO (Fase 8) — proteção contra bomba de gzip.
  //
  // `gunzipSync` sem `maxOutputLength` expande o que vier: alguns KB de
  // entrada podem virar gigabytes de saída e derrubar o processo por falta de
  // memória. Como este inspetor roda no portão de pre-commit, isso seria um
  // jeito barato de desligar a guarda — e um portão que morre não bloqueia.
  //
  // 256 MiB é folgado para qualquer archive legítimo deste repositório (os 28
  // tarballs do histórico ficam muito abaixo) e barato de recusar. Estourar o
  // teto lança, e `inspecionarArquivoCompactado` já converte exceção em achado
  // `ILEGIVEL` — ou seja, "não consegui abrir" NUNCA vira "está limpo".
  const TETO_DESCOMPRESSAO = 256 * 1024 * 1024;
  const cru = /\.(gz|tgz)$/i.test(nomeArquivo)
    ? gunzipSync(dados, { maxOutputLength: TETO_DESCOMPRESSAO })
    : dados;
  return lerTar(cru);
}

/**
 * Inspeciona um arquivo compactado e devolve as entradas sensíveis.
 *
 * @param {string} caminho — caminho do arquivo, só para o relatório
 * @param {Buffer} dados — bytes do arquivo compactado
 * @param {{profundidade?: number}} [opcoes] — profundidade de aninhamento restante
 * @returns {Promise<{caminho: string, entrada: string, bytes: number, sha256: string, classes: string[]}[]>}
 */
export async function inspecionarArquivoCompactado(caminho, dados, opcoes = {}) {
  const profundidade = opcoes.profundidade ?? 2;
  const achados = [];

  let entradas;
  try {
    entradas = await listarEntradas(caminho, dados);
  } catch (erro) {
    // Um arquivo ilegível é um achado próprio: se a auditoria não consegue
    // abrir, ela não pode afirmar que está limpo.
    return [{
      caminho,
      entrada: '(arquivo inteiro)',
      bytes: dados.length,
      sha256: sha256(dados),
      classes: ['ILEGIVEL: ' + (erro?.message || 'erro desconhecido')],
    }];
  }

  for (const { nome, conteudo } of entradas) {
    // Aninhado: uma caixa dentro da caixa esconde tão bem quanto a primeira.
    if (EXTENSAO_COMPACTADA.test(nome) && profundidade > 0) {
      const internos = await inspecionarArquivoCompactado(
        `${caminho}!${nome}`,
        conteudo,
        { profundidade: profundidade - 1 },
      );
      achados.push(...internos);
      continue;
    }

    const porNome = POR_NOME.filter((p) => p.re.test(nome)).map((p) => p.classe);
    const abrir = porNome.length > 0 || VALE_ABRIR.test(nome);
    let porConteudo = [];
    if (abrir && conteudo.length > 0 && conteudo.length <= 4 * 1024 * 1024) {
      const texto = conteudo.toString('utf-8');
      const ehAmbiente = EH_ARQUIVO_DE_AMBIENTE.test(nome);
      porConteudo = POR_CONTEUDO
        .filter((padrao) => (padrao.soEmAmbiente ? ehAmbiente : true))
        .filter((padrao) => padrao.re.test(texto))
        .map((padrao) => padrao.classe);
    }

    // Um `.env.example` só é achado se o CONTEÚDO denunciar — o nome sozinho
    // não basta, senão a guarda reprovaria o gabarito que queremos versionar.
    const ehGabarito = /\.(example|sample|template|dist)$/i.test(nome);
    const classes = [...new Set(ehGabarito ? porConteudo : [...porNome, ...porConteudo])];
    if (classes.length === 0) continue;

    achados.push({
      caminho,
      entrada: nome,
      bytes: conteudo.length,
      sha256: sha256(conteudo),
      classes,
    });
  }

  return achados;
}

export const _internos = { POR_NOME, POR_CONTEUDO, EXTENSAO_COMPACTADA };
