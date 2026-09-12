/**
 * documentos-sdp/context-builder/mappers/cobranca.js
 *
 * B13 - Fase 4A - Etapa 3: MAPPER de referencia (prova de padrao) que projeta
 * o contexto RAW multi-dominio do Context Builder (`montarContextoDocumental`)
 * para o namespace especifico esperado pelo template SDP `cobranca`
 * (`migracao-b13/recibo/cobranca/contexto.js` - ver CATALOGO la definido).
 *
 * ACHADO DOCUMENTADO (B13_IMPLANTACAO_SDP.md): o Context Builder monta
 * dominios de negocio GENERICOS (paciente/contrato/lead/proposta/financeiro/
 * usuario) mas cada um dos 56 templates re-autorados nos Batches 0-4 tem seu
 * PROPRIO namespace de placeholders (`{{cobranca.*}}`, `{{contratoPrestador.*}}`
 * etc, nomes de campo especificos por template). Ligar o contexto generico a
 * cada um desses 56 namespaces exige 1 mapper por template - trabalho
 * mecanico mas NAO generico (nenhuma regra do Context Builder pode "adivinhar"
 * esse mapeamento). Este arquivo e a prova do padrao para 1 template
 * (categoria `recibo`); os 55 restantes NAO foram mapeados nesta sessao -
 * ver pendencia registrada no relatorio final.
 *
 * Campos que nao existem em nenhum dominio generico (ex.: lista de valores
 * em aberto de uma cobranca especifica, texto institucional do
 * representante) sao recebidos como parametro explicito do chamador -
 * nunca inventados/hardcoded aqui.
 *
 * CORRECAO (B13 Fase 4B): `totalAPagar` e calculado somando
 * `valoresEmAberto[].totalAtualizado` - esse campo, por viver dentro de uma
 * linha de tabela, e uma STRING de exibicao ja formatada (ex.: "R$
 * 4.284,00"), nao um numero puro (mesma convencao de todos os 56 templates -
 * ver nota de arquitetura nos demais mappers). Somar com `Number(...)`
 * direto produzia `NaN` -> `ERR_PLACEHOLDER_TIPO` no campo escalar
 * `totalAPagar` (`tipoDado: 'moeda'`, que exige numero puro). Corrigido
 * usando `paraNumeroMonetario` (`_shared.js`), que aceita tanto numero
 * quanto string BRL formatada.
 */
import { paraNumeroMonetario } from './_shared.js';

/**
 * @param {object} contextoRaw - saida de `montarContextoDocumental` (deve
 *   incluir paciente/responsavel via pacienteId, e contrato via contratoId).
 * @param {object} extras
 * @param {Array<{referencia:string, vencimento:string, valorOriginal:string, correcaoJuros:string, totalAtualizado:string}>} extras.valoresEmAberto
 * @param {string} extras.representanteEmpresa - texto institucional (ex.: "Financeiro Doce Cuidado").
 * @param {string} [extras.dataEmissao] - DD/MM/AAAA; default: hoje.
 */
export function mapearContextoCobranca(contextoRaw, extras = {}) {
  const { paciente = {}, responsavel = {}, contrato = {} } = contextoRaw;
  const { valoresEmAberto = [], representanteEmpresa, dataEmissao } = extras;

  // "Documento em Branco" (2026-07-24): checagem alinhada à convenção de
  // PRESENÇA de `exigirExtras` (`== null`), usada pelos outros 55 mappers —
  // string vazia é um valor INTENCIONAL na emissão em branco (assinatura do
  // Financeiro sai com linha em branco, para preencher à mão). A proteção
  // contra chave esquecida (undefined/null) permanece intacta.
  if (representanteEmpresa == null) {
    throw new Error('mapearContextoCobranca: extras.representanteEmpresa é obrigatório (campo institucional, não deduzível de nenhum domínio genérico)');
  }
  // "Documento em Branco" (2026-07-24): o `.length === 0` foi removido do
  // check pela mesma razão acima — lista VAZIA é intencional na emissão em
  // branco (tabela de valores sai só com o cabeçalho, para preenchimento
  // manual; `totalAPagar` soma 0). A proteção contra chave esquecida ou de
  // tipo errado (não-array) permanece intacta — no fluxo real do Financeiro
  // a lista continua vindo preenchida pelo chamador, como sempre.
  if (!Array.isArray(valoresEmAberto)) {
    throw new Error('mapearContextoCobranca: extras.valoresEmAberto é obrigatório (array de valores em aberto)');
  }

  const totalAPagar = valoresEmAberto.reduce((soma, v) => soma + paraNumeroMonetario(v.totalAtualizado), 0);

  return {
    cobranca: {
      responsavelNome: responsavel.nome || '',
      pacienteNome: paciente.nome || '',
      contratoNumero: contrato.numero || '',
      dataEmissao: dataEmissao || new Date().toLocaleDateString('pt-BR'),
      valoresEmAberto,
      totalAPagar,
      telefoneContato: responsavel.telefone || '',
      representanteEmpresa,
      signatarios: [{ nome: representanteEmpresa, papel: 'Financeiro' }],
    },
  };
}
