/**
 * documentos-premium/viewModel/compatibilidade.js — SDP-PO-014.
 *
 * PROMOÇÃO DE SNAPSHOT ANTIGO PARA A FORMA ATUAL DO VIEW-MODEL.
 *
 * O view-model é o que fica persistido em `dados_snapshot.viewModel`, e a
 * Central reexporta documentos emitidos meses antes. Quando a forma do
 * view-model evolui — como na decisão do PO de 15/08/2026, que criou
 * `vm.cabecalho` — os snapshots já gravados não têm o campo novo.
 *
 * Havia três saídas, e duas são armadilhas:
 *
 *   · deixar o renderizador tratar o campo ausente com `?.` e valores
 *     padrão: é exatamente o "fallback silencioso" que a §4 proíbe. O
 *     documento sairia com o cabeçalho pela metade e ninguém saberia por quê
 *     — foi assim que a reexportação apareceu sem os chips na primeira
 *     tentativa;
 *   · reescrever os snapshots gravados numa migração: perde a fidelidade
 *     histórica que a §5 manda preservar, e um documento reexportado
 *     deixaria de ser o documento emitido;
 *   · promover NA LEITURA, de forma explícita, determinística e testada —
 *     que é o que este módulo faz. O registro persistido não é tocado; o
 *     que muda é a forma entregue ao renderizador.
 *
 * A promoção é conservadora: reconstrói o que é derivável do próprio
 * snapshot e não inventa o que não é. O endereço resumido, por exemplo, só
 * existe se o snapshot guardou o endereço estruturado; senão o rodapé usa o
 * endereço como foi gravado, em vez de um recorte adivinhado da string.
 */
import { VERSAO_VIEW_MODEL } from '../versoes.js';
import { MODALIDADE, TITULO_DOCUMENTO } from '../blocos.js';

export const CODIGO_DOCUMENTAL = Object.freeze({
  [MODALIDADE.COMPLETA]: 'COM-PRO-001',
  [MODALIDADE.SIMPLIFICADA]: 'COM-PRO-002',
});

export const CATEGORIA = Object.freeze({
  [MODALIDADE.COMPLETA]: 'Comercial · Proposta Completa',
  [MODALIDADE.SIMPLIFICADA]: 'Comercial · Proposta Simplificada',
});

/** Cabeçalho reconstruído a partir de um snapshot que não o tem. */
function cabecalhoDeSnapshot(vm) {
  const doc = vm.documento || {};
  return {
    categoria: CATEGORIA[vm.modalidade] || '',
    instituicao: (vm.marca && vm.marca.nomeFantasia) || '',
    tipoDocumento: doc.titulo || TITULO_DOCUMENTO,
    chips: [
      { rotulo: 'Código', valor: CODIGO_DOCUMENTAL[vm.modalidade] || '' },
      { rotulo: 'Número', valor: doc.numero || '' },
      { rotulo: 'Versão', valor: doc.versao || '' },
      { rotulo: 'Emissão', valor: doc.emissao || '' },
    ],
  };
}

/**
 * Devolve o view-model na forma ATUAL. Um view-model já atual é devolvido
 * como está (mesma referência), para que a promoção não custe nada no
 * caminho quente da emissão nova.
 *
 * @param {object} vm
 * @returns {object}
 */
export function normalizarViewModel(vm) {
  if (!vm || typeof vm !== 'object') return vm;
  if (vm.cabecalho && Array.isArray(vm.cabecalho.chips)) return vm;

  const rodape = { ...(vm.rodape || {}) };
  if (!rodape.enderecoResumido) rodape.enderecoResumido = rodape.endereco || '';
  // Os quatro campos migraram para os chips; mantê-los no rodapé faria o
  // documento reexportado repetir a informação que o cabeçalho já mostra.
  delete rodape.numeroProposta;
  delete rodape.versao;
  delete rodape.emissao;
  delete rodape.validade;

  return {
    ...vm,
    versao: VERSAO_VIEW_MODEL,
    versaoOriginal: vm.versao || null,
    cabecalho: cabecalhoDeSnapshot(vm),
    rodape,
  };
}
