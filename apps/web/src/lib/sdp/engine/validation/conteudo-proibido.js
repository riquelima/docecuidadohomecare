/**
 * SDP · Varredura de conteúdo proibido em árvores semânticas
 * Espelha CT-01..03 na validação estrutural (04_DOCUMENT_API.md §7).
 *
 * NOTA DE ESTEIRA: este arquivo é O GUARDA — contém, por necessidade, os
 * padrões de violação derivados da DDS-0 §8. O scanner de fonte do CT-03
 * exclui exatamente este arquivo e __contracts__/ da varredura (exclusão
 * documentada em ct-03-sem-empresa.test.js).
 */

/** Padrões de marcação/estilo (CT-01/02): árvore semântica jamais porta HTML/CSS. */
export const PADROES_MARCACAO = Object.freeze([
  { nome: 'tag HTML', regex: /<\s*[a-z][a-z0-9-]*(\s[^>]*)?>/i },
  { nome: 'bloco <style>', regex: /<\s*style\b/i },
  { nome: 'estilo inline style=', regex: /\bstyle\s*=\s*["']/i },
  { nome: 'imagem embutida data-URI', regex: /data:image\//i },
]);

/** Padrões de empresa (CT-03) — lista de referência das violações da DDS-0 §8. */
export const PADROES_EMPRESA = Object.freeze([
  { nome: 'nome fantasia da implantação', regex: /doce\s*cuidado/i },
  { nome: 'razão social da implantação', regex: /\bGWF\b/ },
  { nome: 'CNPJ literal', regex: /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/ },
  { nome: 'import de branding legado', regex: /branding\.js|COMPANY_NAME/ },
]);

/**
 * Varre um valor string. Retorna lista de {nome} dos padrões violados.
 * Placeholders {{ns.campo}} são dados dinâmicos e não disparam padrões.
 */
export function violacoesEm(texto) {
  if (typeof texto !== 'string' || texto.length === 0) return [];
  const achadas = [];
  for (const p of [...PADROES_MARCACAO, ...PADROES_EMPRESA]) {
    if (p.regex.test(texto)) achadas.push(p.nome);
  }
  return achadas;
}
