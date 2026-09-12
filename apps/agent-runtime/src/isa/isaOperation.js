// isaOperation.js — Missao 020 (Intent -> Tool Routing + ISA Orchestration).
//
// Classificacao de OPERACAO puramente lexical — mesmo desenho de
// `isaIntent.js`/`isaEntity.js`: dado, nao logica; nenhum LLM; o
// classificador nao decide nada, so reconhece palavras. `operation` e o
// terceiro eixo do Tool Capability Model (`agent-os-core::registrarTool`,
// Missao 020, secao 2) — necessario porque MAIS DE UMA tool do MESMO
// agente pode compartilhar a MESMA entidade (ex.: `consultarLead` e
// `localizarLead` compartilham `entity: 'LEAD'`) e so se distinguem pelo
// VERBO/aspecto da pergunta.
//
// `CONSULTAR` (a operacao padrao/implicita) NUNCA aparece no catalogo
// abaixo — ela e a ausencia de qualquer operacao mais especifica
// detectada (ver `isaToolSelection.js`, que trata "nenhuma operacao
// especifica encontrada" como "prefira a tool cuja `operation` e
// 'CONSULTAR'"), exatamente como `intent` generico ja funciona em
// `isaIntent.js` (a maioria das mensagens de consulta usa um verbo simples
// sem nenhum aspecto adicional).
//
// Retorna TODAS as operacoes encontradas (nunca so a primeira) — mesmo
// racional de `isaEntity.js::classificarEntidades`: uma mensagem pode, em
// tese, mencionar mais de um aspecto (`isaToolSelection.js` decide o que
// fazer com mais de uma correspondencia).
export const OPERACOES = Object.freeze({
  CONSULTAR: 'CONSULTAR',
  LOCALIZAR: 'LOCALIZAR',
  STATUS: 'STATUS',
  VIGENCIA: 'VIGENCIA',
  PENDENCIAS_DOCUMENTAIS: 'PENDENCIAS_DOCUMENTAIS',
  PENDENCIAS: 'PENDENCIAS',
  DADOS_AUTORIZADOS: 'DADOS_AUTORIZADOS',
  // Missao 045 (ISA Conversational Write Enablement, Frente A) — primeira
  // operacao de ESCRITA do catalogo (todas as anteriores sao de leitura).
  // Usada por `icrmTools.js::atualizarObservacoesLead`. Nao substitui nem
  // reduz `isaIntent.js::INTENCOES.ALTERAR` (eixo de INTENT, mais amplo) —
  // e o terceiro eixo do Tool Capability Model (OPERATION, mais especifico
  // que intent, mesmo racional ja usado para CONSULTAR/LOCALIZAR/STATUS).
  ATUALIZAR: 'ATUALIZAR',
});

export const CATALOGO_OPERACOES = Object.freeze([
  { operation: OPERACOES.LOCALIZAR, palavrasChave: ['localizar', 'encontrar', 'procurar'] },
  { operation: OPERACOES.PENDENCIAS_DOCUMENTAIS, palavrasChave: ['pendencia documental', 'pendencias documentais', 'documento pendente', 'documentos pendentes'] },
  { operation: OPERACOES.DADOS_AUTORIZADOS, palavrasChave: ['dados autorizados', 'dados cadastrais completos'] },
  { operation: OPERACOES.VIGENCIA, palavrasChave: ['vigencia', 'vigente', 'validade'] },
  { operation: OPERACOES.STATUS, palavrasChave: ['status', 'situacao'] },
  { operation: OPERACOES.PENDENCIAS, palavrasChave: ['pendencia', 'pendencias'] },
  // Missao 045, Frente A — mesmo vocabulario ja usado por
  // `isaIntent.js::INTENCOES.ALTERAR` (eixo INTENT); aqui e o eixo
  // OPERATION, consultado apenas para desambiguar candidatas que
  // compartilhem entity+intent (`isaToolSelection.js`). Hoje nenhuma
  // ambiguidade real depende disto (unica tool com intent ALTERAR), mas o
  // catalogo fica completo/consistente com o padrao das demais operacoes.
  { operation: OPERACOES.ATUALIZAR, palavrasChave: ['atualizar', 'atualize', 'mudar', 'mude', 'alterar', 'altere', 'corrigir', 'corrija', 'trocar'] },
]);

function normalizarTexto(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Classifica TODAS as operacoes mencionadas na mensagem. Retorna sempre um
 * array (vazio se nenhuma operacao especifica for reconhecida — o que e
 * o caso comum e esperado; nao e um erro). Nunca lanca.
 */
export function classificarOperacoes(envelope) {
  const texto = normalizarTexto(envelope && envelope.message);
  if (!texto) return Object.freeze([]);

  const encontradas = [];
  for (const { operation, palavrasChave } of CATALOGO_OPERACOES) {
    for (const palavra of palavrasChave) {
      if (texto.includes(normalizarTexto(palavra))) {
        encontradas.push(operation);
        break;
      }
    }
  }
  return Object.freeze(encontradas);
}
