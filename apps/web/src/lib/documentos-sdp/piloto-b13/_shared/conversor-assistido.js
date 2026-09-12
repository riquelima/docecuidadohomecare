/**
 * B13 · Piloto — conversor ASSISTIDO (categorias `declaracao`/`outro`, G-10.2
 * §6.1). Parser HTML TipTap → árvore semântica, com escopo DELIBERADAMENTE
 * ESTREITO: reconhece apenas os padrões de marcação já observados na família
 * de 56 templates legados (`doc-table--idbar`, `doc-section`/`band-title`,
 * `doc-table--revisoes`, `<h1>`/`<h2>` de título/seção, tabelas 2 colunas
 * `<th>rótulo</th><td>valor</td>`, `<ul>`/`<ol>`, `div.warning-box`,
 * `div.assinatura-block`). NÃO é um motor de HTML genérico — é "assistido":
 * a saída SEMPRE passa pela validação estrutural do B1 (`SDP.validate`) antes
 * de ser aceita, e o resultado é revisado manualmente antes de publicar
 * (nunca confiado cegamente — mesmo padrão descrito no G-10.2).
 *
 * Vive fora de `lib/sdp/` (SC-ARQ-02 · CT-04) — importa somente a fachada
 * pública (`criarBuilder` via `@/lib/sdp`, reexportado pelo harness).
 */
import { criarBuilder } from '@/lib/sdp';

/** Remove tags inline (`<strong>`, `<br>`, `&nbsp;` etc.) preservando o texto — Paragraph.conteudo é nó de texto opaco (decisão B12 §7.3: nenhuma sintaxe de marcas inventada). */
export function textoLimpo(html) {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?(strong|b|em|i|span)[^>]*>/gi, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Converte um placeholder legado `{{NAMESPACE.CAMPO}}` para o formato SDP `{{namespace.campo}}` (camelCase). Mapeia os pseudo-namespaces de sistema (`DATA.*`, `SISTEMA.*`) para o namespace `documento.*` do próprio template (decisão do piloto — ver relatório §"ajustes necessários"). */
export function mapearPlaceholder(token, mapaExtra = {}) {
  const m = /^\{\{\s*([A-Z_]+)\.([A-Z_]+)\s*\}\}$/.exec(token.trim());
  if (!m) return null;
  const [, nsLegado, campoLegado] = m;
  if (mapaExtra[`${nsLegado}.${campoLegado}`]) return mapaExtra[`${nsLegado}.${campoLegado}`];

  const nsMap = { EMPRESA: 'empresa', DATA: 'documento', SISTEMA: 'documento' };
  const ns = nsMap[nsLegado] ?? nsLegado.toLowerCase();

  const campoEspecial = {
    'DATA.HOJE': 'dataEmissao',
    'DATA.HOJE_EXTENSO': 'dataEmissaoExtenso',
    'SISTEMA.USUARIO_ATUAL': 'emitidoPor',
  }[`${nsLegado}.${campoLegado}`];

  const campo = campoEspecial ?? campoLegado
    .toLowerCase()
    .replace(/_([a-z])/g, (_, c) => c.toUpperCase());

  return `{{${ns}.${campo}}}`;
}

/** Reescreve TODOS os placeholders legados de um texto para o formato SDP. */
export function reescreverPlaceholders(texto, mapaExtra = {}) {
  return texto.replace(/\{\{\s*[A-Z_]+\.[A-Z_]+\s*\}\}/g, (tok) => mapearPlaceholder(tok, mapaExtra) ?? tok);
}

/** Extrai os campos {rotulo, valor} de uma tabela simples `<tr><th>..</th><td>..</td></tr>` (sem thead/tbody explícitos — padrão dos legados `outro`/`declaracao`). */
export function extrairCamposDeTabelaSimples(htmlTabela, mapaExtra = {}) {
  const linhas = [...htmlTabela.matchAll(/<tr>\s*<th[^>]*>([\s\S]*?)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/gi)];
  return linhas.map(([, th, td]) => ({
    rotulo: textoLimpo(th),
    valor: reescreverPlaceholders(textoLimpo(td), mapaExtra),
  }));
}

/**
 * Converte um documento legado do padrão "h1 + idbar + seções h2/tabela/ul/p"
 * numa árvore semântica via DocumentBuilder. Retorna `{ arvore, avisos }` —
 * `avisos` lista trechos do HTML de origem que o parser NÃO reconheceu
 * (revisão manual obrigatória antes de publicar).
 */
export function converterDocumentoAssistido({ codigo, categoria, htmlLegado, mapaExtra = {} }) {
  const avisos = [];
  const builder = criarBuilder({ template: codigo, categoria });
  builder.Header({ variante: 'padrao' });

  // Remove a tabela idbar (metadado redundante — id/versão/emissão já vivem no Registry: codigo/versaoAtual/autor/criadoEm).
  let corpo = htmlLegado.replace(/<table class="doc-table doc-table--idbar"[\s\S]*?<\/table>/i, '');

  // Remove o subtítulo de identificação logo abaixo do idbar (ex.: "OS n.º {{...}} · {{...}}") — mesma razão.
  corpo = corpo.replace(/<p style="text-align:center;color:#6b7280[^>]*>[\s\S]*?<\/p>/i, '');

  // Histórico de Revisões (padrão fixo em todos os legados) — handled à parte, extraído e removido do corpo antes da varredura genérica.
  const temRevisoes = /data-ds3="revisoes"/.test(corpo);
  corpo = corpo.replace(/<div class="doc-section" data-ds3="revisoes">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/i, '')
               .replace(/<div class="doc-section" data-ds3="revisoes">[\s\S]*$/i, ''); // fallback se o fechamento de divs não bater exatamente

  // Título h1 vira metadado do template — não é conteúdo do corpo (mesmo padrão dos sentinelas: nome vem do Registry, não de uma Section redundante).

  // Blocos h2 numerados ("N. Título") → Section.
  const blocosH2 = [...corpo.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2[^>]*>|$)/gi)];

  if (blocosH2.length > 0) {
    for (const [, tituloBruto, conteudoBloco] of blocosH2) {
      const titulo = textoLimpo(tituloBruto).replace(/^\d+\.\s*/, '');
      builder.Section(titulo, { nivel: 1, numerada: true });
      processarBlocoInterno(builder, conteudoBloco, mapaExtra, avisos);
    }
  } else {
    // Sem h2: documento curto (ex.: Declaração) — processa o corpo inteiro como um bloco só, sem Section explícita além de uma única seção-título.
    builder.Section('Conteúdo', { nivel: 1, numerada: false });
    processarBlocoInterno(builder, corpo, mapaExtra, avisos);
  }

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory(); // modo automático (materializado pela Document API) — mesmo padrão já usado por sentinelas B10/B11 quando o histórico real ainda não existe no piloto.
  if (!temRevisoes) avisos.push('bloco de histórico de revisões não encontrado no HTML de origem — assumido padrão e adicionado');

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });

  const arvore = builder.build();
  return { arvore, avisos };
}

function processarBlocoInterno(builder, htmlBloco, mapaExtra, avisos) {
  // Tabelas simples de 2 colunas → FieldGroup.
  const tabelas = [...htmlBloco.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/gi)];
  for (const [tabelaCompleta, tabelaInterna] of tabelas) {
    const campos = extrairCamposDeTabelaSimples(tabelaInterna, mapaExtra);
    if (campos.length > 0) {
      builder.anexar({
        tipo: 'FieldGroup',
        props: { colunas: 1 },
        filhos: campos.map((c) => ({ tipo: 'Field', props: { rotulo: c.rotulo, valor: c.valor || ' ' } })),
      });
    } else {
      avisos.push(`tabela não reconhecida pelo parser (revisão manual necessária): ${tabelaCompleta.slice(0, 80)}...`);
    }
  }

  // Listas <ul>/<ol> → ListBlock.
  for (const [, ordenada, listaInterna] of htmlBloco.matchAll(/<(ul|ol)>([\s\S]*?)<\/\1>/gi)) {
    const itens = [...listaInterna.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => reescreverPlaceholders(textoLimpo(m[1]), mapaExtra));
    if (itens.length > 0) {
      builder.anexar({ tipo: 'ListBlock', props: { ordenada: ordenada.toLowerCase() === 'ol', itens } });
    }
  }

  // Caixa de aviso (`warning-box`/`doc-callout`) → Callout('atencao', ...).
  for (const [, conteudoCaixa] of htmlBloco.matchAll(/<div class="(?:warning-box|doc-callout[^"]*)"[^>]*>([\s\S]*?)<\/div>/gi)) {
    const texto = reescreverPlaceholders(textoLimpo(conteudoCaixa), mapaExtra);
    if (texto) builder.anexar({ tipo: 'Callout', props: { tipo: 'atencao', conteudo: texto } });
  }

  // Parágrafos simples (fora de tabela/lista/callout/assinatura) → Paragraph.
  const semTabelas = htmlBloco.replace(/<table[\s\S]*?<\/table>/gi, '').replace(/<(ul|ol)>[\s\S]*?<\/\1>/gi, '').replace(/<div class="(?:warning-box|doc-callout[^"]*|assinatura-block)"[\s\S]*?<\/div>\s*(<\/div>)?/gi, '');
  for (const [, conteudoP] of semTabelas.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
    const texto = reescreverPlaceholders(textoLimpo(conteudoP), mapaExtra);
    if (texto) builder.anexar({ tipo: 'Paragraph', props: { conteudo: texto } });
  }

  // Bloco de assinatura(s) → SignatureBlock best-effort (nome/papel extraídos do texto livre; revisão manual recomendada — registrado em avisos).
  const assinaturas = [...htmlBloco.matchAll(/<div class="assinatura-item"[^>]*>([\s\S]*?)<\/div>/gi)];
  if (assinaturas.length > 0) {
    const signatarios = assinaturas.map(([, itemHtml]) => {
      const linhas = textoLimpo(itemHtml).split(/(?<=[a-zçãõáéíóú)])\s(?=[A-ZÀ-Ú])/); // heurística simples de quebra nome/papel
      const nome = reescreverPlaceholders(linhas[0] ?? textoLimpo(itemHtml), mapaExtra);
      const papel = linhas.slice(1).join(' ') || 'Assinante';
      return { nome, papel };
    });
    builder.Signature(signatarios, { layoutGrupo: 'lado-a-lado' });
    avisos.push(`${assinaturas.length} bloco(s) de assinatura convertido(s) por heurística — revisar nome/papel manualmente antes de publicar`);
  }
}
