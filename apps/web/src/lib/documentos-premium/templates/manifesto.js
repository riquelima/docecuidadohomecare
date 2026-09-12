/**
 * documentos-premium/templates/manifesto.js — SDP-PO-014.
 *
 * ARQUIVO-FONTE CANÔNICO dos templates premium publicados. O que vai para o
 * banco (`sdp_templates.arvore`) é gerado a partir daqui — e daqui apenas.
 *
 * A INVERSÃO EM RELAÇÃO AO ARRANJO ANTERIOR (e a razão de ela existir):
 *
 *   No pipeline legado, a árvore do `proposta-comercial` existia SOMENTE no
 *   banco. O `template.js` correspondente em disco estava morto — editar o
 *   arquivo não mudava documento nenhum — e o publisher precisou de uma
 *   trava (`preservado-publicado`) para impedir que uma republicação
 *   revertesse silenciosamente 17 migrations de ajuste. Consequência
 *   prática: nenhum ambiente podia ser reconstruído a partir do código, e o
 *   ambiente real e o de nuvem divergiram (foi o que a migration 200 teve de
 *   reconciliar).
 *
 *   Aqui o banco guarda um MANIFESTO — o contrato publicado da composição:
 *   modalidade, ordem canônica dos blocos, regras de ocultação e as versões
 *   de tokens/folha/view-model. Ele é derivado do catálogo em código, não
 *   digitado. Republicar é idempotente e nunca perde nada, porque não há
 *   nada no banco que não venha do código.
 *
 *   O manifesto NÃO contém HTML, CSS nem árvore de componentes. A
 *   apresentação vive em `render/`, versionada em diff e revisável. É por
 *   isso que ajustar uma frase deixou de ser uma migration.
 */
import {
  BLOCOS, MODALIDADE, CODIGO_TEMPLATE, NOME_TEMPLATE, TITULO_DOCUMENTO,
  blocosDaModalidade,
} from '../blocos.js';
import { VERSAO_CATALOGO, VERSAO_TOKENS, VERSAO_FOLHA, VERSAO_VIEW_MODEL } from '../versoes.js';

export const CATEGORIA = 'proposta';

/** Caminhos do view-model que o documento consome — publicados para auditoria. */
function placeholdersDaModalidade(modalidade) {
  const caminhos = new Set(['documento.titulo', 'documento.numero', 'documento.versao', 'documento.emissao', 'documento.validade', 'documento.dataGeracao']);
  for (const b of blocosDaModalidade(modalidade)) {
    for (const requisito of b.requer) caminhos.add(requisito);
  }
  for (const chave of ['marca.logo', 'marca.nomeFantasia', 'marca.razaoSocial', 'marca.cnpj', 'marca.endereco', 'marca.canal']) {
    caminhos.add(chave);
  }
  return [...caminhos].sort().map((caminho) => ({ chave: caminho, namespace: caminho.split('.')[0] }));
}

/**
 * Manifesto publicável de uma modalidade. Determinístico: mesma entrada,
 * mesmo JSON, byte a byte — condição para a migration ser idempotente e
 * para o teste de contrato conseguir comparar disco × migration.
 */
export function construirManifesto(modalidade) {
  const blocos = blocosDaModalidade(modalidade).map((b) => ({
    id: b.id,
    titulo: b.titulo,
    numerado: b.numerado,
    requer: [...b.requer],
    emBranco: b.emBranco,
    quebravel: b.quebravel,
  }));

  return {
    tipo: 'manifesto-documental-premium',
    modalidade,
    codigo: CODIGO_TEMPLATE[modalidade],
    nome: NOME_TEMPLATE[modalidade],
    categoria: CATEGORIA,
    titulo: TITULO_DOCUMENTO,
    versoes: {
      catalogo: VERSAO_CATALOGO,
      tokens: VERSAO_TOKENS,
      folha: VERSAO_FOLHA,
      viewModel: VERSAO_VIEW_MODEL,
    },
    renderizadores: {
      html: 'documentos-premium/render/html.js',
      docx: 'documentos-premium/render/docx.js',
      pdf: 'documentos-premium/exportacao/pdf.js',
      impressao: 'documentos-premium/exportacao/imprimir.js',
    },
    blocos,
  };
}

/** Componentes declarados — identidade do renderer, não vocabulário SDP legado. */
export function componentesDoManifesto() {
  return [
    { nome: 'PremiumHeader', versao: '1.0' },
    { nome: 'PremiumFooter', versao: '1.0' },
    { nome: 'PremiumSection', versao: '1.0' },
    { nome: 'PremiumFieldGrid', versao: '1.0' },
    { nome: 'PremiumTable', versao: '1.0' },
    { nome: 'PremiumScenarioCard', versao: '1.0' },
    { nome: 'PremiumInvestment', versao: '1.0' },
    { nome: 'PremiumNotice', versao: '1.0' },
    { nome: 'PremiumSignature', versao: '1.0' },
  ];
}

/** Registro completo pronto para gravar em `sdp_templates`. */
export function registroPublicavel(modalidade) {
  return {
    codigo: CODIGO_TEMPLATE[modalidade],
    nome: NOME_TEMPLATE[modalidade],
    categoria: CATEGORIA,
    estado: 'publicado',
    // 4 — decisões do PO de 16/08/2026, 7ª e 8ª rodadas, publicadas juntas
    // porque a migration 210 ainda NÃO havia sido aplicada quando a 8ª
    // chegou (atualizar um arquivo que nunca rodou não reescreve história;
    // criar uma 211 para o mesmo estado, sim, poluiria o histórico):
    //   7ª — Apresentação e Solução reescritas (esta com lista de dez
    //        atividades), Cobertura reescrita, "Investimento" → "Valores",
    //        "Validação Institucional" → "Assinaturas Institucionais",
    //        vão cabeçalho/corpo pela metade, valor a 11pt, respiros de
    //        assinatura;
    //   8ª — bloco "Validade, Reajuste e Observações" RETIRADO e a regra de
    //        reajuste (agora IPCA/IBGE) movida para a nota do cartão de
    //        Valores, no lugar da linha de escala/plantões.
    //
    // A §14 pede publicar nova versão do template, não remendar a anterior:
    // a 210 faz a transição e guarda a v3 no histórico, como a 208 guardou a
    // v2 e a 204 guardou a v1.
    versao_atual: 4,
    versao_dds: '2.0',
    autor: 'sdp-po-014-premium',
    arvore: construirManifesto(modalidade),
    componentes: componentesDoManifesto(),
    placeholders: placeholdersDaModalidade(modalidade),
    permissoes: { editar: [], gerar: [], publicar: [], visualizar: [] },
  };
}

export function todosOsRegistrosPublicaveis() {
  return [MODALIDADE.COMPLETA, MODALIDADE.SIMPLIFICADA].map((m) => registroPublicavel(m));
}

export { MODALIDADE, CODIGO_TEMPLATE, BLOCOS };
