/**
 * cenariosParaDocumento.js — SDP-PO-012 (rodada multicenário), Checkpoint C.
 *
 * Engine PURO (zero IO) — projeta cenários JÁ RESOLVIDOS (shape
 * `buildNegotiationSnapshot`/`snapshot_comercial.opcoes[]` de
 * `commercialProjectionEngine.js`, o motor de projeção comercial oficial e
 * já maduro) para as linhas da tabela "Comparativo de Cenários" da Proposta
 * Comercial (Table.linhas — vocabulário fechado da SDP, nenhum nó novo).
 *
 * NÃO busca dados, NÃO decide qual fonte usar (snapshot congelado vs.
 * cenários vivos do Estudo Comercial vs. cenário único implícito) — essa
 * decisão é do CHAMADOR (mesmo padrão de `extras.representanteEmpresa` no
 * mapper), porque envolve IO (ver `resolverCenariosDaProposta` em
 * `geracao-consumidor/index.js`).
 */

import { TIPO_ATENDIMENTO_PROPOSTA } from '@/lib/propostasShared';

// SDP-PO-013 (rodada de reconciliação com a referência visual do PO,
// 2026-08-14) — mesmo conjunto de tipos usado por `montarBlocoCenario`
// (composicaoDocumentoProposta.js) para separar "Equipe" de "Serviços
// Incluídos" dentro do bloco por cenário; reaproveitado aqui para a coluna
// "Equipe" do Comparativo — mesma classificação, uma só fonte da verdade.
const TIPOS_EQUIPE = new Set(['cuidador', 'enfermagem', 'fisioterapia', 'nutricao', 'fonoaudiologia', 'supervisao_enfermagem']);

/**
 * Rótulo humano do tipo de atendimento — documento de cliente NUNCA exibe a
 * chave crua do catálogo ('12x36_diurno'); usa o mesmo dicionário oficial da
 * interface (`TIPO_ATENDIMENTO_PROPOSTA`, catálogo unificado mig 049).
 * Valor desconhecido/legado passa como veio (nunca esconde dado).
 */
export function rotuloTipoAtendimento(chave) {
  return TIPO_ATENDIMENTO_PROPOSTA[chave] || chave || '';
}

/**
 * "Escala" resumida de um cenário para o Comparativo — mesma composição de
 * `tipoAtendimento + periodicidade` já usada no card por cenário
 * (`montarBlocoCenario`), só que compacta (sem dias/período — o Comparativo
 * é uma tabela, não tem espaço vertical para isso; quem quer o detalhe
 * completo lê o bloco "Cenários Propostos" logo acima).
 */
function montarEscalaResumida(campos = {}) {
  const partes = [];
  if (campos.tipo_atendimento) partes.push(rotuloTipoAtendimento(campos.tipo_atendimento));
  if (campos.periodicidade) partes.push(`periodicidade ${campos.periodicidade}`);
  return partes.join(' · ');
}

/**
 * SDP-PO-013 (reestruturação migration 201): a Table "Comparativo dos
 * Cenários" agora declara EXATAMENTE as colunas
 * nome/escala/plantoesMes/equipe/valorMensal (referência visual do PO,
 * doc6print.pdf) — "Tipo de Atendimento" e "Situação" saíram desta tabela
 * (o vocabulário fechado da SDP rejeita chave de linha sem coluna
 * correspondente, `ERR_LINHA_INCOMPATIVEL`, então manter esses campos no
 * objeto quebraria a geração real, não só o teste). "Situação" continua
 * disponível — só que exclusivamente no CARTÃO por cenário
 * (`montarBlocoCenario`, badge "Situação"), que é a fonte visual única
 * disso agora; nenhuma duplicação entre tabela e cartão.
 * @param {Array<{titulo?:string, codigo?:string, situacao?:string, pricingAtivo?:boolean, campos?:object, itens?:Array}>} opcoes
 * @returns {Array<{nome:string, escala:string, plantoesMes:string, equipe:string, valorMensal:number|string}>}
 */
export function montarLinhasComparativoCenarios(opcoes = []) {
  return (opcoes || []).map((opcao, indice) => {
    const campos = opcao.campos || {};
    const itens = Array.isArray(opcao.itens) ? opcao.itens.filter((it) => it && (it.descricao || it.tipo_item)) : [];
    const equipe = itens.filter((it) => TIPOS_EQUIPE.has(it.tipo_item)).map((it) => it.descricao).filter(Boolean);
    return {
      nome: opcao.titulo || opcao.codigo || `Cenário ${indice + 1}`,
      escala: montarEscalaResumida(campos),
      plantoesMes: campos.quantidade_plantoes != null ? String(campos.quantidade_plantoes) : '',
      equipe: equipe.join(' · '),
      valorMensal: campos.valor_mensal ?? 0,
    };
  });
}

/**
 * Fallback de proposta SEM negociação multicenário associada (sem
 * `estudo_comercial_id`, ou sem nenhuma opção resolvida) — 1 linha derivada
 * dos próprios campos achatados da proposta. Mesmo princípio de
 * compatibilidade já usado em `propostaComercial.*` (o mapper existente).
 */
export function montarLinhaUnicaImplicita(propostaRaw = {}) {
  // SDP-PO-013 (achado do 1º teste real do documento EM BRANCO, 13/08/2026):
  // sem NENHUM dado de proposta (emissão em branco — propostaRaw vazio), a
  // linha implícita virava uma linha FANTASMA ("Proposta · R$ 0,00 ·
  // Escolhido") no Comparativo de Cenários — dado sintético e enganoso num
  // documento para preenchimento manual (§12 do comando do PO). Sem
  // proposta, não há linha; a apresentação em branco remove a tabela/seção.
  const temDados = propostaRaw.numero_proposta || propostaRaw.tipo_atendimento
    || propostaRaw.valor_mensal != null || propostaRaw.quantidade_plantoes != null;
  if (!temDados) return [];
  return [{
    nome: 'Proposta',
    escala: montarEscalaResumida(propostaRaw),
    plantoesMes: propostaRaw.quantidade_plantoes != null ? String(propostaRaw.quantidade_plantoes) : '',
    // Sem negociação multicenário associada não há `itens` classificados
    // por tipo — "Equipe" sai vazia (degrada graciosamente, mesmo
    // princípio de "campo opcional vazio é omitido" do resto da SDP).
    equipe: '',
    valorMensal: propostaRaw.valor_mensal ?? 0,
  }];
}

/**
 * Ponto único usado pelo mapper: decide entre as opções resolvidas (se
 * houver) e o fallback de cenário único — nunca as duas coisas ao mesmo tempo.
 * @param {Array|null|undefined} opcoesResolvidas — já resolvidas pelo chamador (IO fora daqui).
 * @param {object} propostaRaw
 */
export function montarComparativoCenarios(opcoesResolvidas, propostaRaw = {}) {
  if (Array.isArray(opcoesResolvidas) && opcoesResolvidas.length > 0) {
    return montarLinhasComparativoCenarios(opcoesResolvidas);
  }
  return montarLinhaUnicaImplicita(propostaRaw);
}
