/**
 * SDP · Validation — Validação estrutural da árvore semântica
 * Especificação congelada: 04_DOCUMENT_API.md §7 · Cláusulas: SC-ARQ-03,
 * fail-closed · Implementado no B1 (DDS1_IMPLEMENTATION_PLAN.md).
 *
 * Executada em build(), no registro de template (B8) e antes de todo render (B6):
 *  1. árvore bem formada — um Header/Footer/Cover no máximo, filhos permitidos,
 *     aninhamento de Section estritamente crescente, Cover como primeiro nó;
 *  2. propriedades semânticas dentro do domínio (validarNo — regra única);
 *  3. placeholders sintaticamente válidos; existência no catálogo é do
 *     Placeholder Engine (B5);
 *  4. ausência de conteúdo proibido — HTML/CSS/padrões de empresa (CT-01..03);
 *  5. `obrigatorio` coberto pelo contexto é validação DE GERAÇÃO (B5/B8).
 *
 * FRONTEIRA: módulo interno do Engine — consumo externo somente via Document
 * API (SC-ARQ-02 · CT-04).
 */
import { ERR, SdpError } from '../document-api/error-codes.js';
import { TIPOS_DE_NO, validarNo } from '../document-api/node-types.js';
import { violacoesEm } from './conteudo-proibido.js';

export const SDP_MODULE = Object.freeze({
  nome: 'Validation',
  camada: 'engine',
  especificacao: '04_DOCUMENT_API.md §7',
  implementadoEm: 'B1',
  implementado: true,
});

const RE_PLACEHOLDER_BEM_FORMADO = /^\{\{\s*[a-zA-Z_]\w*(\.\w+)+\s*\}\}$/;
const RE_CANDIDATO_PLACEHOLDER = /\{\{[^}]*\}\}|\{\{[^}]*$/g;

function validarPlaceholdersDoTexto(texto, caminho, erros) {
  if (typeof texto !== 'string') return;
  for (const candidato of texto.match(RE_CANDIDATO_PLACEHOLDER) ?? []) {
    if (!RE_PLACEHOLDER_BEM_FORMADO.test(candidato)) {
      erros.push({ codigo: ERR.PLACEHOLDER_SINTAXE, caminho, mensagem: `placeholder malformado: "${candidato}" (sintaxe: {{namespace.campo}})` });
    }
  }
}

function varrerStrings(valor, caminho, visitar) {
  if (typeof valor === 'string') { visitar(valor, caminho); return; }
  if (Array.isArray(valor)) { valor.forEach((v, i) => varrerStrings(v, `${caminho}[${i}]`, visitar)); return; }
  if (valor && typeof valor === 'object') {
    for (const [k, v] of Object.entries(valor)) varrerStrings(v, `${caminho}.${k}`, visitar);
  }
}

/**
 * Valida a árvore completa. Retorna { valida, erros: [{codigo, mensagem, caminho}] }.
 * Nunca lança — quem aborta é o chamador (build/registro/render), fail-closed.
 */
export function validarArvore(arvore) {
  const erros = [];
  if (!arvore || arvore.tipo !== 'Document' || !Array.isArray(arvore.filhos)) {
    return { valida: false, erros: [{ codigo: ERR.ARVORE_INVALIDA, caminho: '$', mensagem: 'raiz deve ser { tipo: "Document", filhos: [...] }' }] };
  }

  const contagem = { DocHeader: 0, DocFooter: 0, Cover: 0, MetadataBar: 0, Watermark: 0, ConfidentialityBanner: 0 };

  const visitarNo = (no, caminho, tipoPai, nivelPaiSection) => {
    const errosNo = validarNo(no);
    for (const err of errosNo) erros.push({ ...err, caminho });
    if (!no || !(no.tipo in TIPOS_DE_NO)) return;

    if (no.tipo in contagem) contagem[no.tipo] += 1;

    if (no.tipo === 'Section' && tipoPai === 'Section') {
      const nivel = no.props?.nivel;
      if (Number.isInteger(nivel) && Number.isInteger(nivelPaiSection) && nivel <= nivelPaiSection) {
        erros.push({ codigo: ERR.ANINHAMENTO, caminho, mensagem: `subseção nível ${nivel} dentro de seção nível ${nivelPaiSection} (exigido: nível > pai)` });
      }
    }

    varrerStrings(no.props ?? {}, `${caminho}.props`, (texto, onde) => {
      validarPlaceholdersDoTexto(texto, onde, erros);
      for (const violacao of violacoesEm(texto)) {
        erros.push({ codigo: ERR.ARVORE_CONTEUDO_PROIBIDO, caminho: onde, mensagem: `conteúdo proibido (${violacao}) — CT-01..03` });
      }
    });

    const regra = TIPOS_DE_NO[no.tipo];
    const filhos = no.filhos ?? [];
    if (regra.filhos === null && filhos.length > 0) {
      erros.push({ codigo: ERR.ARVORE_FILHO_INVALIDO, caminho, mensagem: `${no.tipo} é nó folha e não aceita filhos` });
      return;
    }
    filhos.forEach((filho, i) => {
      const caminhoFilho = `${caminho}.filhos[${i}]`;
      if (regra.filhos && filho?.tipo && !regra.filhos.includes(filho.tipo)) {
        erros.push({ codigo: ERR.ARVORE_FILHO_INVALIDO, caminho: caminhoFilho, mensagem: `${no.tipo} não aceita filho do tipo ${filho.tipo}` });
      }
      visitarNo(filho, caminhoFilho, no.tipo, no.tipo === 'Section' ? no.props?.nivel : nivelPaiSection);
    });
  };

  arvore.filhos.forEach((no, i) => visitarNo(no, `$.filhos[${i}]`, 'Document', undefined));

  if (contagem.DocHeader > 1) erros.push({ codigo: ERR.HEADER_DUPLICADO, caminho: '$', mensagem: `documento com ${contagem.DocHeader} DocHeader (máximo: 1)` });
  if (contagem.DocFooter > 1) erros.push({ codigo: ERR.FOOTER_DUPLICADO, caminho: '$', mensagem: `documento com ${contagem.DocFooter} DocFooter (máximo: 1)` });
  if (contagem.Cover > 1) erros.push({ codigo: ERR.ARVORE_COVER_DUPLICADA, caminho: '$', mensagem: 'Cover deve ser única por documento (05 §2.7)' });

  // DDS v1.1 — nós de documento único (maxPorDocumento: 1), mesma disciplina
  // genérica aplicada a Header/Footer/Cover acima, sem duplicar a lógica por tipo.
  for (const tipo of ['MetadataBar', 'Watermark', 'ConfidentialityBanner']) {
    if (contagem[tipo] > 1) {
      erros.push({ codigo: ERR.NO_UNICO_DUPLICADO, caminho: '$', mensagem: `documento com ${contagem[tipo]} ${tipo} (máximo: 1)` });
    }
  }

  if (contagem.Cover === 1) {
    const conteudo = arvore.filhos.filter((n) => n?.tipo !== 'DocHeader' && n?.tipo !== 'DocFooter');
    if (conteudo[0]?.tipo !== 'Cover') {
      erros.push({ codigo: ERR.ARVORE_COVER_POSICAO, caminho: '$', mensagem: 'Cover deve ser a primeira página/nó de conteúdo do documento' });
    }
  }

  return { valida: erros.length === 0, erros };
}

/** Fail-closed: lança SdpError(ERR_ARVORE_INVALIDA) com todos os erros no contexto. */
export function validarArvoreOuFalhar(arvore) {
  const resultado = validarArvore(arvore);
  if (!resultado.valida) {
    throw new SdpError(ERR.ARVORE_INVALIDA, `árvore inválida: ${resultado.erros.length} erro(s)`, { erros: resultado.erros });
  }
  return arvore;
}
