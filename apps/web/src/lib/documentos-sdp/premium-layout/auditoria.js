/**
 * premium-layout/auditoria.js — checklist do "layout premium" formalizada
 * como função pura e testável (SDP-PO-013, 13/08/2026, pedido explícito do
 * PO após a rodada de cabeçalho em 2 faixas + campos em cartão da Proposta
 * Comercial: "preciso que me oriente o caminho correto para implementarmos
 * o layout premium a todos os templates do sistema").
 *
 * NÃO é um CT-XX do harness de contratos da SDP (`__contracts__/`,
 * 02_DDS_STABILITY_CONTRACT.md §7 — lista congelada de 13 itens, cada um
 * ligado a um SC-xxx da especificação). Este módulo é um contrato de
 * PRODUTO/QUALIDADE deste projeto (Doce Cuidado Care OS), não uma regra do
 * pacote DDS em si — por isso vive em `documentos-sdp/` (camada de
 * consumidores reais), nunca em `lib/sdp/` (CT-04 — SC-ARQ-02).
 *
 * O QUE VERIFICA (2 regras — as únicas variações que ficam a cargo de cada
 * `template.js`; cabeçalho em 2 faixas e qualidade de imagem isonômica já
 * são garantidos pelo Render Engine/Export Service para QUALQUER árvore,
 * não precisam de checklist por template):
 *
 *  1. FIELDGROUP_VARIANTE_TABELA — nenhum `FieldGroup` pode usar
 *     `variante: 'tabela'` (grade com linhas visíveis); o padrão definitivo
 *     é `'padrao'` (cartão arredondado, `.doc-fieldgroup` — mesmo visual já
 *     usado pelos blocos de Cenário da Proposta e agora por Identificação/
 *     Condições Comerciais).
 *  2. CAMPOS_SOLTOS_NAO_AGRUPADOS — 2 ou mais nós `Field` consecutivos,
 *     soltos diretamente dentro de uma `Section` (ou de qualquer container
 *     com `filhos`) sem estarem dentro de um `FieldGroup`, renderizam como
 *     uma lista empilhada em largura total (`.doc-field` sem grade) — não é
 *     "errado" tecnicamente, mas foge do padrão em cartão. Um único `Field`
 *     solto (ex.: "Foro" no Contrato) não é apontado — não há grade a
 *     formar com um campo isolado.
 *
 * Uso: `auditarLayoutPremium(arvore)` retorna `{ conforme, achados }` — uma
 * função pura, sem I/O, que aceita a árvore de QUALQUER template.js da SDP
 * (o mesmo shape que `construirArvore()`/`builder.build()` produzem).
 */

function nomeContexto(no, fallback) {
  return no?.props?.titulo || no?.tipo || fallback;
}

/** Percorre um array `filhos`, reportando achados no array `achados` recebido. */
function auditarFilhos(filhos, contexto, achados) {
  if (!Array.isArray(filhos)) return;

  let corridaFields = 0;
  const flushCorrida = () => {
    if (corridaFields >= 2) {
      achados.push({
        regra: 'CAMPOS_SOLTOS_NAO_AGRUPADOS',
        contexto,
        mensagem: `${corridaFields} campos (Field) consecutivos soltos em "${contexto}" sem FieldGroup — renderiza como lista empilhada, não como cartão em grade.`,
      });
    }
    corridaFields = 0;
  };

  for (const no of filhos) {
    if (!no || typeof no !== 'object') continue;

    if (no.tipo === 'Field') {
      corridaFields += 1;
      continue;
    }
    flushCorrida();

    if (no.tipo === 'FieldGroup' && no.props?.variante === 'tabela') {
      achados.push({
        regra: 'FIELDGROUP_VARIANTE_TABELA',
        contexto,
        mensagem: `FieldGroup em "${contexto}" usa variante "tabela" (grade com linhas) — deveria ser "padrao" (cartão arredondado).`,
      });
    }

    // Recorre em qualquer nó com filhos (Section aninhada, etc.) — EXCETO
    // FieldGroup: seus filhos só podem ser `Field` (node-types.js,
    // `FieldGroup: { filhos: ['Field'] }`) e já estão corretamente
    // agrupados por definição — descer neles faria o detector de corrida
    // (pensado para `Field` soltos DIRETO numa Section) confundir "campos
    // corretamente dentro de um cartão" com "campos soltos", que é
    // exatamente o oposto do que esta regra verifica.
    if (Array.isArray(no.filhos) && no.tipo !== 'FieldGroup') {
      auditarFilhos(no.filhos, nomeContexto(no, contexto), achados);
    }
  }
  flushCorrida();
}

/**
 * @param {object} arvore — `{ tipo: 'Document', meta, filhos }` (mesmo shape
 *   de `construirArvore()`/`builder.build()` de qualquer template.js da SDP).
 * @returns {{ conforme: boolean, achados: Array<{regra: string, contexto: string, mensagem: string}> }}
 */
export function auditarLayoutPremium(arvore) {
  const achados = [];
  auditarFilhos(arvore?.filhos, arvore?.meta?.template ?? 'raiz', achados);
  return { conforme: achados.length === 0, achados };
}
