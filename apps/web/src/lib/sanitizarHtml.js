/**
 * sanitizarHtml.js — fronteira de renderizacao de HTML nao confiavel.
 *
 * POR QUE ESTE ARQUIVO EXISTE
 * ---------------------------
 * `conteudo_html` (biblioteca corporativa de componentes documentais) chega do
 * PocketBase e ia direto para `dangerouslySetInnerHTML` nos dois paineis de
 * preview. Quem consegue gravar um componente — qualquer usuario com acesso de
 * escrita a colecao — conseguia executar script no navegador de quem abrisse o
 * preview. E XSS armazenado, e nao depende de versao de biblioteca nenhuma:
 * depende so de o HTML chegar cru ao DOM.
 *
 * POR QUE NAO REUSAR `escaparHtml` DE placeholderResolver.js
 * ----------------------------------------------------------
 * Aquele escape resolve um problema diferente e resolve bem: la o que se
 * interpola e o VALOR de um campo (nome, endereco, observacao), que nunca deve
 * virar marcacao — entao `<` vira `&lt;` e acabou. Aqui o conteudo E marcacao e
 * precisa renderizar: negrito, tabela, lista, imagem. Escapar transformaria o
 * preview em codigo-fonte na tela. O instrumento certo e sanitizar: manter a
 * marcacao de formatacao, remover o que executa.
 *
 * O QUE FICA
 * ----------
 * A configuracao padrao do DOMPurify e deliberada, nao preguica. Medido contra
 * a saida real do editor: `h2`, `strong`, `em`, `u`, `ul`/`li`, `table`, `img`,
 * `a href`, `class` e `style` atravessam byte a byte — inclusive o
 * `style="text-align:center"` de que o alinhamento do TipTap depende. Uma lista
 * propria mais apertada quebraria conteudo legitimo; uma mais frouxa nao
 * protegeria.
 *
 * O QUE SAI
 * ---------
 * Verificado no runtime, nao presumido: `<script>` some, `onerror`/`onload` sao
 * removidos do elemento que fica, `href="javascript:..."` perde o href,
 * `<iframe>` some.
 *
 * `FORBID_TAGS` existe porque o padrao do DOMPurify **mantem** `<form
 * action="https://...">` com os campos dentro. Num preview de documento isso e
 * um formulario de phishing funcional dentro da aplicacao — pede a senha, envia
 * para fora. Componente documental e fragmento imprimivel: nao tem uso legitimo
 * para controle de formulario. Conferido antes de restringir: nenhum registro
 * das quatro colecoes com `conteudo_html` usa qualquer uma dessas tags.
 *
 * SOBRE `target` E REVERSE TABNABBING
 * -----------------------------------
 * Nao ha gancho para forcar `rel="noopener"`. Nao porque o risco nao exista,
 * mas porque a configuracao padrao ja **remove** o atributo `target` — medido:
 * `<a href="..." target="_blank">` sai como `<a href="...">`. Sem `target` nao
 * ha janela filha, e sem janela filha nao ha `window.opener` para reescrever a
 * aba de origem. Um gancho aqui seria codigo que nunca executa.
 */
import DOMPurify from 'dompurify';

/** Controles de formulario: sem uso em documento, e uteis para phishing. */
const TAGS_PROIBIDAS = ['form', 'input', 'textarea', 'select', 'option', 'button'];

/**
 * Devolve o HTML pronto para `dangerouslySetInnerHTML`.
 *
 * @param {string} html conteudo vindo do banco ou do editor
 * @param {string} [alternativa] HTML usado quando `html` e vazio. E texto do
 *   proprio produto, nao entrada de usuario, mas passa pela mesma sanitizacao —
 *   uma excecao "confiavel" e exatamente o buraco por onde um dia entra algo
 *   que deixou de ser.
 * @returns {string}
 */
export function sanitizarHtml(html, alternativa = '') {
  const bruto = html && String(html).trim() ? String(html) : alternativa;
  if (!bruto) return '';
  return DOMPurify.sanitize(bruto, { FORBID_TAGS: TAGS_PROIBIDAS });
}

/** Acucar para o padrao `dangerouslySetInnerHTML={htmlSeguro(x, y)}`. */
export function htmlSeguro(html, alternativa = '') {
  return { __html: sanitizarHtml(html, alternativa) };
}
