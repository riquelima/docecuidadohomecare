/**
 * B13 · Piloto — Declaração de Prestação de Serviços (categoria
 * `declaracao`, CONVERSÃO ASSISTIDA conforme G-10.2 §6.1, via
 * `_shared/conversor-assistido.js`). Diferente dos pilotos de re-autoria,
 * aqui a árvore nasce de um PARSER que lê o HTML legado real — a saída
 * ainda passa por uma etapa de REVISÃO MANUAL obrigatória
 * (`aplicarRevisaoManual`, abaixo) antes de ser considerada publicável,
 * exatamente como determina G-10.2 §6.1 para esta estratégia.
 */
import { converterDocumentoAssistido } from '../_shared/conversor-assistido.js';
import { LEGADO_HTML } from './legado.js';

export const CODIGO = 'declaracao-prestacao-servicos'; // renomeado nesta rodada — removido o prefixo `piloto-` (nome interno do piloto B13); ver migration de renomeação e manifesto.js
export const NOME = 'Declaração de Prestação de Serviços';
export const CATEGORIA = 'declaracao';

const MAPA_EXTRA = {
  // EMPRESA.RESPONSAVEL não existe no catálogo `empresa.*` da SDP
  // (SC-FUND-01/02 — só nome/razaoSocial/cnpj/slogan/endereco/contatos).
  // Mapeado para um campo de negócio do próprio template, mesmo padrão já
  // usado nos pilotos de re-autoria (Contrato/Recibo).
  'EMPRESA.RESPONSAVEL': '{{declaracaoPrestacaoServicos.representanteEmpresa}}',
};

/**
 * Executa o parser e retorna `{ arvore, avisos }` SEM revisão manual —
 * usado pelo teste para inspecionar o que o conversor reconheceu sozinho.
 */
export function converterBruto() {
  return converterDocumentoAssistido({ codigo: CODIGO, categoria: CATEGORIA, htmlLegado: LEGADO_HTML, mapaExtra: MAPA_EXTRA });
}

/**
 * Revisão manual obrigatória (G-10.2 §6.1): o bloco de assinatura legado
 * tem 3 linhas 100% placeholder (`{{EMPRESA.RESPONSAVEL}}<br>{{EMPRESA.RAZAO_SOCIAL}}<br>CNPJ: ...`)
 * — a heurística de nome/papel do conversor (que depende de uma letra
 * minúscula seguida de maiúscula para achar a quebra) não encontra
 * fronteira porque tudo começa com `{{`. O parser sinaliza isso em
 * `avisos` (não falha silenciosamente); aqui aplicamos a correção que um
 * revisor humano faria antes de publicar.
 */
function aplicarRevisaoManual(arvore) {
  const bloco = arvore.filhos.find((n) => n.tipo === 'SignatureBlock');
  if (bloco) {
    bloco.props.signatarios = [
      { nome: '{{declaracaoPrestacaoServicos.representanteEmpresa}}', papel: 'empresa' },
    ];
  }
  return arvore;
}

export function construirArvore() {
  const { arvore } = converterBruto();
  return aplicarRevisaoManual(arvore);
}
