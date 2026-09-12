/**
 * apresentacaoEmBranco.js — SDP-PO-013 (campanha "pipeline documental
 * canônico em ambiente principal", 13/08/2026).
 *
 * Apresentação editorial do DOCUMENTO EM BRANCO (função PURA, sem IO).
 *
 * CAUSA RAIZ (verificada nos PDFs reais exportados pela produção nas
 * rodadas 10/11/12 de teste do PO): a emissão "em branco" materializa
 * todos os campos do catálogo como string vazia; os renderers da SDP
 * (corretamente fail-quiet para campo opcional vazio) omitem cada Field
 * sem valor e cada linha de tabela sem dados. O resultado agregado era um
 * documento com SEÇÕES NUMERADAS COMPLETAMENTE VAZIAS ("Identificação",
 * "Comparativo de Cenários", "Serviço e Precificação" reduzidas a uma
 * faixa de título sem conteúdo) — editorialmente quebrado.
 *
 * Regra do PO (comando único, §12): o documento em branco "deve omitir
 * blocos dependentes de dados ou apresentar um estado vazio editorialmente
 * adequado" — nunca seções numeradas totalmente vazias, nunca caixas
 * quebradas, nunca metadados internos.
 *
 * O que esta passada faz sobre a árvore RESOLVIDA (aplicada SOMENTE quando
 * `emBranco === true` — zero impacto em qualquer geração com dados reais):
 *
 * 1. `Field` com valor vazio → vira linha de preenchimento manual
 *    ("____________") — o em branco é um instrumento oficial de
 *    preenchimento à mão; o rótulo permanece, a linha convida à escrita.
 * 2. `Table` sem nenhuma linha de dados → removida (uma grade de
 *    comparativo sem cenários não é preenchível à mão em formato tabular).
 * 3. `Paragraph`/`Callout` cujo conteúdo resolveu para vazio → removidos.
 * 4. `Section` que, após 1–3, ficou sem NENHUM filho renderizável →
 *    removida por inteiro (elimina a "seção numerada vazia").
 *
 * `SignatureBlock` e `RevisionHistory` são preservados intactos — linhas
 * de assinatura em branco são exatamente o que uma emissão para
 * preenchimento manual deve ter, e o histórico traz a linha de emissão.
 */

const LINHA_PREENCHIMENTO = '________________';

// "Vazio" inclui os caracteres INVISÍVEIS que o Placeholder Engine usa no
// modoEmBranco para satisfazer validações de presença (zero-width space
// U+200B e afins) — visualmente é vazio, editorialmente é vazio.
const soInvisiveis = (s) => s.replace(/[\u200B\u200C\u200D\uFEFF]/g, '').trim() === '';
const vazio = (v) => v === null || v === undefined || (typeof v === 'string' && soInvisiveis(v));

function linhaSemDados(linha) {
  if (!linha || typeof linha !== 'object') return vazio(linha);
  return Object.values(linha).every((v) => vazio(typeof v === 'string' ? v : (v == null ? v : String(v))));
}

function tabelaSemDados(no) {
  // O vocabulário da SDP usa `linhas` (Table padrão), `celulasFormatadas`
  // (linhas pós-formatação do Render Engine) e `itens` (listas/arrays de
  // placeholder). "Sem dados" = todas as chaves presentes são arrays vazios
  // OU todas as linhas presentes só têm células vazias/invisíveis (caso da
  // emissão em branco: linha fixa do template com todos os campos ausentes).
  const props = no?.props || {};
  const chaves = ['celulasFormatadas', 'linhas', 'itens'].filter((c) => c in props);
  if (chaves.length === 0) return false;
  return chaves.every((c) => Array.isArray(props[c]) && (props[c].length === 0 || props[c].every(linhaSemDados)));
}

function transformarNo(no) {
  if (!no || typeof no !== 'object') return no;

  // 3. Blocos textuais vazios somem.
  if ((no.tipo === 'Paragraph' || no.tipo === 'Callout') && vazio(no.props?.conteudo)) return null;

  // 2. Tabela sem linhas some.
  if (no.tipo === 'Table' && tabelaSemDados(no)) return null;

  // 1. Campo vazio vira linha de preenchimento manual.
  if (no.tipo === 'Field' && vazio(no.props?.valor)) {
    return { ...no, props: { ...no.props, valor: LINHA_PREENCHIMENTO } };
  }

  // Recursão nos filhos (imutável).
  if (Array.isArray(no.filhos)) {
    const filhos = no.filhos.map(transformarNo).filter(Boolean);
    // 4. Section que ficou oca some por inteiro.
    if (no.tipo === 'Section' && filhos.length === 0) return null;
    return { ...no, filhos };
  }
  return no;
}

/**
 * @param {object} arvore - árvore semântica RESOLVIDA (shape Document/filhos)
 * @returns {object} nova árvore (nunca muta a original)
 */
export function aplicarApresentacaoEmBranco(arvore) {
  if (!arvore || !Array.isArray(arvore.filhos)) return arvore;
  return { ...arvore, filhos: arvore.filhos.map(transformarNo).filter(Boolean) };
}
