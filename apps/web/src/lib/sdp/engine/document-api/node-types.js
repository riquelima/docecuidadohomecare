/**
 * SDP · Catálogo dos 15 tipos de nó da árvore semântica (ADR-011 · SC-ARQ-03)
 * Fonte congelada: 05_COMPONENT_LIBRARY.md (vocabulário) + 04_DOCUMENT_API.md §2
 * (contratos por operação). Propriedades exclusivamente SEMÂNTICAS — nunca
 * visuais (SC-DS-02/04); aparência é do DDS (B4), jamais daqui.
 *
 * `validarNo(no)` centraliza as regras por tipo e é consumido tanto pelo
 * DocumentBuilder (falha imediata na operação) quanto pelo Validation
 * (varredura da árvore completa) — regra definida uma única vez.
 */
import { ERR } from './error-codes.js';

/**
 * Domínio do tipoDado (04 §2.5). Base homologada no B1: texto/data/moeda/
 * cpfCnpj/telefone (a spec já registra "…" — lista não exaustiva). Extensão
 * aditiva do B5 (autorizada por este próprio comentário desde o B1 —
 * "Extensão = catálogo do Formatting"): percentual/cep/endereco/nomeCompleto/
 * caixaAlta/caixaBaixa/capitalizado — 1:1 com o catálogo de formatadores
 * (`engine/formatting/index.js` · FORMATADORES), coerência verificada em
 * tempo de carga por aquele módulo. Aditivo — sem mudança de versão do DDS
 * (mesmo padrão de B1..B4: completude do escopo já especificado da v1.0).
 */
export const TIPOS_DADO = Object.freeze([
  'texto', 'data', 'moeda', 'cpfCnpj', 'telefone',
  'percentual', 'cep', 'endereco', 'nomeCompleto', 'caixaAlta', 'caixaBaixa', 'capitalizado',
]);
export const TIPOS_CALLOUT = Object.freeze(['info', 'atencao', 'critico', 'nota']);
export const TONS_BADGE = Object.freeze(['neutro', 'sucesso', 'atencao', 'critico', 'info']);
/**
 * DDS v1.1 (MINOR — SC-VER-02) — Biblioteca Documental Premium (Golden Layout:
 * Ata de Reunião v3.0, 2026-07-17). 4 nós novos, aditivos, catálogo 15 → 19.
 * Domínios fechados dos novos nós (mesma disciplina dos já existentes —
 * TIPOS_CALLOUT/TONS_BADGE: novo valor = MINOR do DDS).
 */
export const STATUS_APROVACAO = Object.freeze(['pendente', 'aprovado', 'rejeitado']);
export const ESTADOS_WATERMARK = Object.freeze(['rascunho', 'copia', 'cancelado', 'confidencial']);
export const NIVEIS_CONFIDENCIALIDADE = Object.freeze(['publico', 'uso-interno', 'confidencial', 'restrito']);
export const QUEBRAS = Object.freeze(['auto', 'evitar-interna', 'nova-pagina']);
export const ALINHAMENTOS_PARAGRAFO = Object.freeze(['inicio', 'centro', 'justificado']);
export const ALINHAMENTOS_COLUNA = Object.freeze(['inicio', 'centro', 'fim']);
/**
 * SDP-PO-013 (Rodada de refino "premium", 2026-08-13) — 2 extensões
 * ADITIVAS (mesmo padrão já usado por FieldGroup.variante/Callout.tipoDado
 * acima: novo valor de domínio fechado = MINOR do DDS, nenhum node type
 * novo, nenhuma quebra de compatibilidade com árvores já publicadas que
 * omitem a prop — comportamento padrão preservado):
 *  - Field.tom (reaproveita TONS_BADGE, já fechado — §2.12): permite que o
 *    VALOR de um Field isolado (ex.: "Situação: Escolhido") seja
 *    apresentado como selo colorido (mesma aparência de Badge), em vez de
 *    texto cru — achado real da auditoria visual do PO na Proposta
 *    Comercial (rótulo/valor de status sem nenhuma distinção visual).
 *  - Callout.enfase: 'padrao' (default, aparência atual — nenhuma mudança
 *    para os Callouts já publicados) ou 'destaque' (tipografia maior/mais
 *    peso — reservado para o único totalizador financeiro do documento,
 *    "Valor Total da Proposta", que hoje tem o MESMO peso visual de um
 *    aviso qualquer apesar de ser o número mais importante da página).
 */
export const ENFASES_CALLOUT = Object.freeze(['padrao', 'destaque']);

const semFilhos = null;
const e = (codigo, mensagem) => ({ codigo, mensagem });

const dominio = (valor, lista, nomeProp, errosAcum, codigo = ERR.PROP_INVALIDA) => {
  if (valor !== undefined && !lista.includes(valor)) {
    errosAcum.push(e(codigo, `propriedade "${nomeProp}" fora do domínio [${lista.join(', ')}]: ${JSON.stringify(valor)}`));
  }
};

const textoNaoVazio = (v) => typeof v === 'string' && v.trim().length > 0;
const ehPlaceholder = (v) => typeof v === 'string' && /^\{\{\s*[a-zA-Z_]\w*(\.\w+)+\s*\}\}$/.test(v.trim());

/* ── Regras por tipo (retornam lista de erros; vazia = válido) ─────────── */

const REGRAS = {
  DocHeader(props) {
    const erros = [];
    dominio(props.variante, ['padrao', 'compacta'], 'variante', erros);
    // DDS v1.2 — padrão definitivo de cabeçalho/rodapé (SDP Configuration
    // Fase 1): `documento` é opcional e aditivo; quando fornecido, exige nome.
    if (props.documento !== undefined && !textoNaoVazio(props.documento?.nome)) {
      erros.push(e(ERR.PROP_INVALIDA, 'DocHeader.documento, quando fornecido, exige nome'));
    }
    return erros;
  },
  DocFooter(props) {
    const erros = [];
    // mostrarPaginacao/mostrarDadosLegais: booleanos livres (padrões true — 04 §2.2).
    // DDS v1.2 — `documento`/`dataGeracao` são opcionais e aditivos (padrão
    // definitivo de rodapé, SDP Configuration Fase 1).
    if (props.documento !== undefined && !textoNaoVazio(props.documento?.nome)) {
      erros.push(e(ERR.PROP_INVALIDA, 'DocFooter.documento, quando fornecido, exige nome'));
    }
    return erros;
  },
  Section(props) {
    const erros = [];
    if (!textoNaoVazio(props.titulo)) erros.push(e(ERR.TITULO_VAZIO, 'Section exige título não vazio'));
    if (!(Number.isInteger(props.nivel) && props.nivel >= 1 && props.nivel <= 4)) {
      erros.push(e(ERR.NIVEL_INVALIDO, `nivel deve ser inteiro 1..4 (recebido: ${JSON.stringify(props.nivel)})`));
    }
    dominio(props.quebra, QUEBRAS, 'quebra', erros);
    return erros;
  },
  Paragraph(props) {
    const erros = [];
    if (!textoNaoVazio(props.conteudo)) erros.push(e(ERR.CONTEUDO_VAZIO, 'Paragraph exige conteúdo'));
    dominio(props.alinhamento, ALINHAMENTOS_PARAGRAFO, 'alinhamento', erros);
    return erros;
  },
  ListBlock(props) {
    const erros = [];
    if (!Array.isArray(props.itens) || props.itens.length === 0) {
      erros.push(e(ERR.CONTEUDO_VAZIO, 'ListBlock exige itens'));
      return erros;
    }
    const profundidade = (itens, nivel) => {
      if (nivel > 3) { erros.push(e(ERR.ANINHAMENTO, 'ListBlock: aninhamento máximo de 3 níveis (05 §2.5)')); return; }
      for (const item of itens) if (item && Array.isArray(item.itens)) profundidade(item.itens, nivel + 1);
    };
    profundidade(props.itens, 1);
    return erros;
  },
  PageBreak() { return []; },
  Cover(props) {
    const erros = [];
    if (!textoNaoVazio(props.titulo)) erros.push(e(ERR.TITULO_VAZIO, 'Cover exige título'));
    dominio(props.variante, ['comercial', 'institucional'], 'variante', erros);
    return erros;
  },
  Divider(props) {
    const erros = [];
    dominio(props.variante, ['padrao', 'sutil'], 'variante', erros);
    return erros;
  },
  Field(props) {
    const erros = [];
    if (!textoNaoVazio(props.rotulo)) erros.push(e(ERR.ROTULO_VAZIO, 'Field exige rótulo'));
    dominio(props.tipoDado, TIPOS_DADO, 'tipoDado', erros, ERR.TIPO_DADO_DESCONHECIDO);
    // Aditivo (SDP-PO-013, rodada premium 2026-08-13) — ver comentário de
    // ENFASES_CALLOUT acima. Opcional; ausente = comportamento atual.
    dominio(props.tom, TONS_BADGE, 'tom', erros);
    return erros;
  },
  FieldGroup(props) {
    const erros = [];
    if (props.colunas !== undefined && !(Number.isInteger(props.colunas) && props.colunas >= 1 && props.colunas <= 3)) {
      erros.push(e(ERR.PROP_INVALIDA, 'FieldGroup: colunas deve ser 1..3'));
    }
    // Aditivo (Fase 3 — Campanha DDS Coverage 100%, 2026-07-21): mesmo padrão
    // de domínio fechado já usado por Table.variante — novo valor = MINOR do DDS.
    dominio(props.variante, ['padrao', 'tabela'], 'variante', erros);
    return erros;
  },
  Table(props) {
    const erros = [];
    if (!Array.isArray(props.colunas) || props.colunas.length === 0) {
      erros.push(e(ERR.COLUNAS_VAZIAS, 'Table exige colunas'));
      return erros;
    }
    const chaves = [];
    for (const col of props.colunas) {
      if (!col || !textoNaoVazio(col.chave) || !textoNaoVazio(col.rotulo)) {
        erros.push(e(ERR.PROP_INVALIDA, 'Table: toda coluna exige { chave, rotulo }'));
        continue;
      }
      chaves.push(col.chave);
      dominio(col.tipoDado, TIPOS_DADO, `colunas.${col.chave}.tipoDado`, erros, ERR.TIPO_DADO_DESCONHECIDO);
      dominio(col.alinhamento, ALINHAMENTOS_COLUNA, `colunas.${col.chave}.alinhamento`, erros);
    }
    dominio(props.variante, ['padrao', 'compacta', 'zebrada'], 'variante', erros);
    if (Array.isArray(props.linhas)) {
      props.linhas.forEach((linha, i) => {
        for (const chave of Object.keys(linha ?? {})) {
          if (!chaves.includes(chave)) {
            erros.push(e(ERR.LINHA_INCOMPATIVEL, `Table: linha ${i} usa chave inexistente nas colunas: "${chave}"`));
          }
        }
      });
    } else if (!ehPlaceholder(props.linhas)) {
      // linhas: dados literais (array) OU placeholder de array {{ns.lista}} (04 §2.4)
      erros.push(e(ERR.PLACEHOLDER_NAO_ARRAY, 'Table: linhas deve ser array literal ou placeholder de array {{ns.lista}}'));
    }
    return erros;
  },
  Badge(props) {
    const erros = [];
    if (!textoNaoVazio(props.texto)) erros.push(e(ERR.CONTEUDO_VAZIO, 'Badge exige texto'));
    dominio(props.tom, TONS_BADGE, 'tom', erros);
    return erros;
  },
  Callout(props) {
    const erros = [];
    if (!TIPOS_CALLOUT.includes(props.tipo)) {
      erros.push(e(ERR.TIPO_CALLOUT_DESCONHECIDO, `Callout: tipo fora do domínio [${TIPOS_CALLOUT.join(', ')}] (tipos fechados — novo tipo = MINOR do DDS)`));
    }
    const temConteudoRico = Array.isArray(props.conteudo) && props.conteudo.length > 0;
    if (!textoNaoVazio(props.conteudo) && !temConteudoRico) {
      erros.push(e(ERR.CONTEUDO_VAZIO, 'Callout exige conteúdo'));
    }
    // Aditivo (Fase 7 — Campanha DDS Coverage 100%, 2026-07-21): mesmo padrão
    // já usado por Field.tipoDado (04 §2.5) — opcional, orienta o Formatting
    // quando `conteudo` é um valor único (ex.: um placeholder de moeda), em
    // vez de texto livre. Sem esta prop, `conteudo` sempre formata como
    // 'texto' (passthrough) — correto para a maioria dos usos (avisos/notas
    // legais), mas incorreto quando o conteúdo é, por exemplo, um valor
    // monetário isolado (achado real: Callout "Valor Total da Proposta").
    dominio(props.tipoDado, TIPOS_DADO, 'tipoDado', erros, ERR.TIPO_DADO_DESCONHECIDO);
    // Aditivo (SDP-PO-013, rodada premium 2026-08-13) — ver ENFASES_CALLOUT.
    dominio(props.enfase, ENFASES_CALLOUT, 'enfase', erros);
    return erros;
  },
  SignatureBlock(props) {
    const erros = [];
    // Extensão aditiva (B10 — divergência ADR-006, ver B10_HOMOLOGACAO.md):
    // `signatarios` também aceita um placeholder de array ÚNICO (mesmo padrão
    // já usado por Table.linhas e RevisionHistory.entradas — 04 §2.4/§2.8),
    // resolvido pelo Placeholder Engine em tempo de geração (quem assina uma
    // Ata varia por reunião; o template não pode fixar nomes reais). Nenhuma
    // cláusula SC-* alterada — apenas estende ao terceiro nó já documentado
    // no Placeholder Engine (10 §3) como "arrays {{ns.lista}}".
    if (ehPlaceholder(props.signatarios)) return erros;
    if (!Array.isArray(props.signatarios) || props.signatarios.length === 0) {
      erros.push(e(ERR.SIGNATARIOS_VAZIO, 'SignatureBlock exige ao menos um signatário'));
      return erros;
    }
    props.signatarios.forEach((s, i) => {
      if (!s || (!textoNaoVazio(s.nome) && !textoNaoVazio(s.papel))) {
        erros.push(e(ERR.SIGNATARIO_SEM_NOME_E_PAPEL, `SignatureBlock: signatário ${i} sem nome e sem papel`));
      }
    });
    dominio(props.layoutGrupo, ['empilhado', 'lado-a-lado'], 'layoutGrupo', erros);
    return erros;
  },
  RevisionHistory(props) {
    const erros = [];
    // entradas: omissa (modo automático — materializada pela Document API, DDS-0.7A/AR-07),
    // placeholder de array, ou lista completa {versao, data, autor, descricao}.
    if (props.entradas === undefined || ehPlaceholder(props.entradas)) return erros;
    if (!Array.isArray(props.entradas)) {
      erros.push(e(ERR.PROP_INVALIDA, 'RevisionHistory: entradas deve ser lista, placeholder ou omissa'));
      return erros;
    }
    props.entradas.forEach((r, i) => {
      const completa = r && ['versao', 'data', 'autor', 'descricao'].every((c) => textoNaoVazio(r[c]));
      if (!completa) erros.push(e(ERR.ENTRADA_REVISAO_INCOMPLETA, `RevisionHistory: entrada ${i} incompleta (exige versao, data, autor, descricao)`));
    });
    return erros;
  },
  /* ── DDS v1.1 — Biblioteca Documental Premium (Golden Layout, 2026-07-17) ── */
  MetadataBar(props) {
    const erros = [];
    if (!textoNaoVazio(props.codigo)) erros.push(e(ERR.METADATABAR_CODIGO_AUSENTE, 'MetadataBar exige codigo (identificador único do documento)'));
    if (!textoNaoVazio(props.versao)) erros.push(e(ERR.PROP_INVALIDA, 'MetadataBar exige versao'));
    return erros;
  },
  ApprovalBlock(props) {
    const erros = [];
    if (ehPlaceholder(props.aprovadores)) return erros;
    if (!Array.isArray(props.aprovadores) || props.aprovadores.length === 0) {
      erros.push(e(ERR.APROVADORES_VAZIO, 'ApprovalBlock exige ao menos um aprovador'));
      return erros;
    }
    props.aprovadores.forEach((a, i) => {
      if (!a || !textoNaoVazio(a.nome) || !textoNaoVazio(a.papel)) {
        erros.push(e(ERR.APROVADOR_INCOMPLETO, `ApprovalBlock: aprovador ${i} exige nome e papel`));
      }
      dominio(a?.status, STATUS_APROVACAO, `aprovadores.${i}.status`, erros);
    });
    return erros;
  },
  Watermark(props) {
    const erros = [];
    dominio(props.texto, ESTADOS_WATERMARK, 'texto', erros);
    if (props.texto === undefined) erros.push(e(ERR.PROP_INVALIDA, 'Watermark exige texto (estado fechado)'));
    return erros;
  },
  ConfidentialityBanner(props) {
    const erros = [];
    dominio(props.nivel, NIVEIS_CONFIDENCIALIDADE, 'nivel', erros);
    if (props.nivel === undefined) erros.push(e(ERR.PROP_INVALIDA, 'ConfidentialityBanner exige nivel (classificação fechada)'));
    return erros;
  },
};

/** Filhos permitidos por tipo (null = folha). Fonte: 04 §2.3 e 05. */
const CONTEUDO_DE_SECAO = ['Paragraph', 'ListBlock', 'Field', 'FieldGroup', 'Table', 'Badge', 'Callout', 'SignatureBlock', 'RevisionHistory', 'Divider', 'PageBreak', 'Section', 'ApprovalBlock'];

export const TIPOS_DE_NO = Object.freeze({
  DocHeader: { filhos: semFilhos, maxPorDocumento: 1 },
  DocFooter: { filhos: semFilhos, maxPorDocumento: 1 },
  Section: { filhos: CONTEUDO_DE_SECAO },
  Paragraph: { filhos: semFilhos },
  ListBlock: { filhos: semFilhos },
  PageBreak: { filhos: semFilhos },
  Cover: { filhos: semFilhos, maxPorDocumento: 1 },
  Divider: { filhos: semFilhos },
  Field: { filhos: semFilhos },
  FieldGroup: { filhos: ['Field'] },
  Table: { filhos: semFilhos },
  Badge: { filhos: semFilhos },
  Callout: { filhos: semFilhos },
  SignatureBlock: { filhos: semFilhos },
  RevisionHistory: { filhos: semFilhos },
  /* ── DDS v1.1 — Biblioteca Documental Premium ── */
  MetadataBar: { filhos: semFilhos, maxPorDocumento: 1 },
  ApprovalBlock: { filhos: semFilhos },
  Watermark: { filhos: semFilhos, maxPorDocumento: 1 },
  ConfidentialityBanner: { filhos: semFilhos, maxPorDocumento: 1 },
});

/** Valida um nó isolado (tipo + propriedades). Retorna lista de erros {codigo, mensagem}. */
export function validarNo(no) {
  if (!no || typeof no.tipo !== 'string' || !(no.tipo in TIPOS_DE_NO)) {
    return [e(ERR.ARVORE_NO_DESCONHECIDO, `tipo de nó desconhecido: ${JSON.stringify(no?.tipo)}`)];
  }
  return REGRAS[no.tipo](no.props ?? {});
}
