/**
 * apps/site/tools/selar-assets.mjs — selo de conteúdo em CSS e JS.
 * ============================================================================
 * POR QUE ESTE ARQUIVO EXISTE
 * --------------------------
 * Diagnóstico de 04/09/2026. Depois de publicar a versão com o botão flutuante
 * de WhatsApp, o botão não aparecia em produção. O HTML servido era o NOVO
 * (continha a âncora), mas o `assets/site.css` que o navegador recebia era o
 * ANTIGO — sem nenhuma regra `.whatsapp-flutuante`. Resultado: a âncora existia
 * no DOM sem estilo, caía no fluxo normal no fim da página e não virava botão.
 *
 * A origem servia o arquivo certo. Quem servia o errado era a borda da
 * Hostinger, e por um motivo específico: ela guarda uma entrada de cache POR
 * CODIFICAÇÃO. A variante Brotli — a que todo navegador pede — continuava em
 * `HIT`, com `age` de ~9h e `Cache-Control: public, max-age=604800`. Ou seja:
 * qualquer mudança em CSS ou JS ficava invisível por até SETE DIAS, sem que
 * nada no pacote estivesse errado.
 *
 * A defesa é não depender da borda: se a URL muda quando o conteúdo muda, não
 * existe entrada velha a acertar. Este script carimba `?v=<8 hex do sha256>` em
 * `assets/site.css` e `assets/site.js` dentro do `index.html`. O HTML em si não
 * é cacheado pela borda (`x-hcdn-cache-status: DYNAMIC`), então ele sempre
 * chega novo e sempre aponta para a URL certa.
 *
 * Imagens ficam de fora de propósito: têm nome estável, mudam junto com uma
 * recaptura inteira e não carregam comportamento — uma versão velha delas
 * degrada, não quebra.
 *
 * O selo é conferido por teste (`tests/site.test.mjs`): se o CSS mudar e este
 * script não for rodado, a suíte falha antes de o pacote existir.
 *
 * USO
 * ---
 *     node apps/site/tools/selar-assets.mjs
 * ============================================================================
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RAIZ_SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTML = path.join(RAIZ_SITE, 'index.html');

/** Ativos com comportamento: uma versão velha destes quebra a página. */
export const SELADOS = ['assets/site.css', 'assets/site.js'];

/**
 * 8 hex do sha256 — colisão irrelevante para dois arquivos de um site.
 *
 * O hash é do CONTEÚDO, não dos bytes crus: `\r\n` vira `\n` antes de medir.
 * Sem isso o mesmo CSS produz selos diferentes conforme o checkout tenha
 * chegado com CRLF (Windows) ou LF (Linux), e um clone novo passa a reescrever
 * o `index.html` versionado só por ter nascido em outro sistema operacional.
 * O `.gitattributes` já fixa LF nestes arquivos; esta normalização é a segunda
 * barreira, para o caso de o arquivo chegar por fora do git.
 *
 * Cache-busting não exige que o hash descreva o byte servido — exige que ele
 * MUDE quando o conteúdo muda. Normalizar preserva exatamente essa propriedade.
 */
export const selo = (bytes) =>
	createHash('sha256')
		.update(bytes.toString('utf8').replace(/\r\n/g, '\n'), 'utf8')
		.digest('hex')
		.slice(0, 8);

const html = readFileSync(HTML, 'utf8');
let saida = html;
const relatorio = [];

for (const ativo of SELADOS) {
	const v = selo(readFileSync(path.join(RAIZ_SITE, ativo)));
	// Casa o ativo com ou sem selo anterior, preservando o resto do atributo.
	const alvo = new RegExp(`(href|src)="${ativo.replace('.', '\\.')}(?:\\?v=[0-9a-f]+)?"`, 'g');
	// A verificação é sobre a EXISTÊNCIA da referência, não sobre o texto ter
	// mudado: rodar duas vezes seguidas com o mesmo conteúdo produz a mesma
	// saída, e isso é sucesso, não referência ausente.
	if (!alvo.test(saida)) {
		console.error(`[selo] ERRO: referência a ${ativo} não encontrada no index.html`);
		process.exit(1);
	}
	alvo.lastIndex = 0;
	saida = saida.replace(alvo, `$1="${ativo}?v=${v}"`);
	relatorio.push([ativo, v]);
}

if (saida !== html) writeFileSync(HTML, saida);
for (const [ativo, v] of relatorio) console.log(`[selo] ${ativo.padEnd(16)} ?v=${v}`);
console.log(saida === html ? '[selo] index.html já estava atualizado' : '[selo] index.html atualizado');
