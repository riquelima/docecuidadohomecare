/**
 * SDP · DocumentBuilder — construção fluente de árvores semânticas
 * Especificação congelada: 04_DOCUMENT_API.md §2 (9 operações) · B1.
 *
 * Contrato geral (04 §2):
 *  - fluente: cada operação retorna o próprio builder;
 *  - monta EXCLUSIVAMENTE nós semânticos tipados — nunca HTML/CSS;
 *  - propriedades semânticas (nível, tipo, quebra), jamais visuais;
 *  - não resolve placeholders, não resolve marca, não renderiza;
 *  - build() valida (04 §7) e retorna árvore IMUTÁVEL — inválida = erro,
 *    nunca árvore parcial (fail-closed).
 *
 * Nota de leitura da spec (registrada — não é decisão nova): o exemplo
 * normativo 2.10 encadeia Section → Field → … sem operação de fechamento.
 * Implementação fiel: nós de conteúdo entram na Section aberta mais recente;
 * uma nova Section de nível N fecha seções abertas de nível ≥ N (empilhamento
 * hierárquico por nível). Header/Footer são sempre nós da raiz. Árvores com
 * aninhamento arbitrário continuam plenamente expressáveis via árvore literal
 * + Validation (ERR_ANINHAMENTO).
 */
import { DDS_VERSION } from '../../version.js';
import { ERR, falhar } from './error-codes.js';
import { validarNo } from './node-types.js';
import { validarArvoreOuFalhar } from '../validation/index.js';
import { congelarProfundo } from './tree.js';

function noValidadoOuFalha(tipo, props) {
  const no = { tipo, props };
  const erros = validarNo(no);
  if (erros.length > 0) falhar(erros[0].codigo, erros[0].mensagem, { tipo, erros });
  return no;
}

class DocumentBuilder {
  constructor(meta = {}) {
    this.meta = { template: meta.template ?? null, categoria: meta.categoria ?? null, versaoDDS: DDS_VERSION };
    this.raiz = [];
    this.pilhaSecoes = [];
    this.temHeader = false;
    this.temFooter = false;
  }

  /** Anexa nó de conteúdo à Section aberta mais recente (ou à raiz). */
  anexar(no) {
    const destino = this.pilhaSecoes.length > 0 ? this.pilhaSecoes[this.pilhaSecoes.length - 1].filhos : this.raiz;
    destino.push(no);
    return this;
  }

  /** 2.1 — cabeçalho institucional (conteúdo SÓ por slots da Brand Layer). */
  Header(opcoes = {}) {
    if (this.temHeader) falhar(ERR.HEADER_DUPLICADO, 'documento já possui Header (máximo: 1)');
    // SDP-PO-012 (rodada de acabamento visual): `documento` já era um prop
    // válido de DocHeader desde a DDS v1.2 (node-types.js valida; component-
    // library.js/projetar já lê `props.documento ?? null`) — só nunca tinha
    // sido repassado por ESTA operação fluente (`opcoes.documento` era
    // descartado ao montar o nó). Nenhuma regra nova, só o fio que faltava.
    const propsNo = { variante: opcoes.variante ?? 'padrao', mostrarSlogan: opcoes.mostrarSlogan ?? false };
    if (opcoes.documento !== undefined) propsNo.documento = opcoes.documento;
    const no = noValidadoOuFalha('DocHeader', propsNo);
    this.temHeader = true;
    this.raiz.push(no);
    return this;
  }

  /** 2.2 — rodapé institucional (dados legais SÓ por slots; paginação é do Print Engine). */
  Footer(opcoes = {}) {
    if (this.temFooter) falhar(ERR.FOOTER_DUPLICADO, 'documento já possui Footer (máximo: 1)');
    const no = noValidadoOuFalha('DocFooter', { mostrarPaginacao: opcoes.mostrarPaginacao ?? true, mostrarDadosLegais: opcoes.mostrarDadosLegais ?? true });
    this.temFooter = true;
    this.raiz.push(no);
    return this;
  }

  /** 2.3 — seção numerável; numeração automática é do Render Engine (B6). */
  Section(titulo, opcoes = {}) {
    const props = { titulo, nivel: opcoes.nivel ?? 1, numerada: opcoes.numerada ?? false, quebra: opcoes.quebra ?? 'auto' };
    const no = { ...noValidadoOuFalha('Section', props), filhos: [] };
    while (this.pilhaSecoes.length > 0 && this.pilhaSecoes[this.pilhaSecoes.length - 1].props.nivel >= props.nivel) {
      this.pilhaSecoes.pop();
    }
    this.anexar(no);
    this.pilhaSecoes.push(no);
    return this;
  }

  /** 2.4 — tabela de dados (linhas literais ou placeholder de array). */
  Table(definicao = {}) {
    return this.anexar(noValidadoOuFalha('Table', {
      colunas: definicao.colunas, linhas: definicao.linhas,
      variante: definicao.variante ?? 'padrao',
      ...(definicao.totalizadora !== undefined ? { totalizadora: definicao.totalizadora } : {}),
    }));
  }

  /** 2.5 — par rótulo–valor. */
  Field(rotulo, valor, opcoes = {}) {
    return this.anexar(noValidadoOuFalha('Field', {
      rotulo, valor,
      ...(opcoes.tipoDado !== undefined ? { tipoDado: opcoes.tipoDado } : {}),
      ...(opcoes.obrigatorio !== undefined ? { obrigatorio: opcoes.obrigatorio } : {}),
      ...(opcoes.agrupamento !== undefined ? { agrupamento: opcoes.agrupamento } : {}),
    }));
  }

  /**
   * 2.5b — grade de campos em cartão (SDP-PO-013, rodada 20: padrão
   * definitivo de todos os documentos SDP — substitui sequências soltas de
   * `.Field()` dentro de uma Section, que renderizavam como linhas
   * empilhadas em largura total). Mesmo nó `FieldGroup`/`Field` já usado por
   * `montarBlocoCenario` (proposta-comercial) — nenhum node type novo,
   * `variante` continua sendo o domínio fechado já validado (node-types.js).
   * `campos`: array de { rotulo, valor, tipoDado?, obrigatorio? } — mesmo
   * shape de argumentos de `.Field()`, um por posição da grade.
   */
  FieldGroup(campos, opcoes = {}) {
    const filhos = (campos ?? []).map((c) => noValidadoOuFalha('Field', {
      rotulo: c.rotulo, valor: c.valor,
      ...(c.tipoDado !== undefined ? { tipoDado: c.tipoDado } : {}),
      ...(c.obrigatorio !== undefined ? { obrigatorio: c.obrigatorio } : {}),
    }));
    const no = { ...noValidadoOuFalha('FieldGroup', { colunas: opcoes.colunas ?? 3, variante: opcoes.variante ?? 'padrao' }), filhos };
    return this.anexar(no);
  }

  /** 2.6 — bloco de destaque semântico (tipos fechados). */
  Callout(tipo, conteudo, opcoes = {}) {
    return this.anexar(noValidadoOuFalha('Callout', {
      tipo, conteudo,
      ...(opcoes.titulo !== undefined ? { titulo: opcoes.titulo } : {}),
      // Aditivo (Fase 7 — Campanha DDS Coverage 100%, 2026-07-21): mesmo
      // padrão de `Field(rotulo, valor, { tipoDado })` acima — a fluente
      // ficava atrás do que o nó já suportava via `anexar()` literal
      // (usado pelos templates da SDP desde a introdução de `titulo`).
      ...(opcoes.tipoDado !== undefined ? { tipoDado: opcoes.tipoDado } : {}),
    }));
  }

  /** 2.7 — bloco de assinaturas (signatário `empresa` resolvido por slots). */
  Signature(signatarios, opcoes = {}) {
    return this.anexar(noValidadoOuFalha('SignatureBlock', {
      signatarios,
      layoutGrupo: opcoes.layoutGrupo ?? 'empilhado',
      ...(opcoes.incluirTestemunhas !== undefined ? { incluirTestemunhas: opcoes.incluirTestemunhas } : {}),
    }));
  }

  /** 2.8 — histórico de revisões (omisso = modo automático materializado pela API — B8/AR-07). */
  RevisionHistory(entradas, opcoes = {}) {
    return this.anexar(noValidadoOuFalha('RevisionHistory', {
      ...(entradas !== undefined ? { entradas } : {}),
      ...(opcoes.titulo !== undefined ? { titulo: opcoes.titulo } : {}),
    }));
  }

  /** 2.9 — quebra de página explícita; quebras consecutivas COLAPSAM (04 §2.9). */
  PageBreak() {
    const destino = this.pilhaSecoes.length > 0 ? this.pilhaSecoes[this.pilhaSecoes.length - 1].filhos : this.raiz;
    if (destino[destino.length - 1]?.tipo === 'PageBreak') return this; // colapso
    return this.anexar({ tipo: 'PageBreak' });
  }

  /** Finaliza: valida (fail-closed) e retorna a árvore semântica IMUTÁVEL. */
  build() {
    const arvore = { tipo: 'Document', meta: this.meta, filhos: this.raiz };
    validarArvoreOuFalhar(arvore);
    return congelarProfundo(arvore);
  }
}

/** Fábrica do builder (superfície interna; exposição pública via fachada no B8). */
export function criarBuilder(meta) {
  return new DocumentBuilder(meta);
}
