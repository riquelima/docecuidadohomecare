/**
 * document-studio/sdpTiptapExtensions.jsx — EPIC-021, Document Studio,
 * Estágio 2 (editor estrutural). Camada visual (TipTap/React) sobre a Edit
 * Projection já existente e testada (`lib/document-studio/projecao.js`,
 * B12) — ver `docs/architecture/document-platform/
 * EPIC-021_DOCUMENT_STUDIO_GATE_ESTAGIO2_DESIGN_REVIEW.md` (v2, aprovada).
 *
 * CONTRATO (Design Review §5, CT-STUDIO-02): estas extensões só conhecem o
 * formato de Projeção de Edição TipTap (`{type, attrs, content}`) — nenhuma
 * delas importa a Árvore Semântica, o Registry ou qualquer módulo de
 * `lib/sdp/{engine,platform}` diretamente. Só `@/lib/sdp` (fachada) para
 * catálogos/domínios usados nos formulários de propriedades (CT-04).
 *
 * Nomes de nó EXATOS exigidos por `projecao.js` (não são livres — mudar um
 * nome aqui sem mudar `TIPO_TIPTAP_DE_SDP`/`TIPO_SDP_DE_TIPTAP` quebra o
 * round-trip): doc, paragraph (genérico, só usado dentro de sdpListItem),
 * sdpSection, sdpParagraph, sdpList, sdpListItem, sdpFieldGroup,
 * sdpAtomicBlock.
 *
 * Atributos "null-as-absent": todo atributo opcional declarado abaixo usa
 * `default: null` como sentinela de "não definido" — TipTap sempre
 * materializa todo atributo declarado no JSON exportado (mesmo quando igual
 * ao default), o que `validarNo` (04 §... — domínio fechado) trataria como
 * "presente e inválido" em vez de "ausente". `limparAttrsNulos()` (exportada
 * abaixo, usada por `TemplateEditorPanel` antes de `projecaoParaArvore`)
 * remove essas sentinelas antes da conversão de volta — nenhuma mudança em
 * `projecao.js`.
 */
import React, { useState } from 'react';
import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper, NodeViewContent } from '@tiptap/react';
import { Button, Input, Select } from '@/design-system';
import { Trash2, Plus, Settings2, GripVertical } from 'lucide-react';
import { TIPOS_DE_NO } from '@/lib/sdp';

/* ═══════════════════════ metadados dos 15 tipos atômicos ═════════════════
 * Só rótulo/ícone/props-padrão para a UI de inserção e o resumo do chip —
 * NENHUMA regra de validação duplicada aqui (validação é 100% do Engine,
 * via `projecaoParaArvore`/`validar`, fail-closed — o editor não reimplementa
 * `validarNo`). */
export const ATOMIC_TYPE_META = Object.freeze({
  DocHeader: { rotulo: 'Cabeçalho do documento', defaultProps: { variante: 'padrao' }, resumo: (p) => `variante: ${p?.variante ?? 'padrao'}` },
  DocFooter: { rotulo: 'Rodapé do documento', defaultProps: {}, resumo: () => 'padrão institucional' },
  Cover: { rotulo: 'Capa', defaultProps: { titulo: 'Capa do Documento', variante: 'institucional' }, resumo: (p) => p?.titulo || '(sem título)' },
  Divider: { rotulo: 'Divisor', defaultProps: { variante: 'padrao' }, resumo: (p) => `variante: ${p?.variante ?? 'padrao'}` },
  Field: { rotulo: 'Campo', defaultProps: { rotulo: 'Novo campo', tipoDado: 'texto' }, resumo: (p) => `${p?.rotulo || '(sem rótulo)'} · ${p?.tipoDado ?? 'texto'}` },
  Table: { rotulo: 'Tabela', defaultProps: { colunas: [{ chave: 'coluna1', rotulo: 'Coluna 1' }], linhas: [] }, resumo: (p) => `${(p?.colunas ?? []).length} coluna(s)` },
  Badge: { rotulo: 'Selo', defaultProps: { texto: 'Novo selo', tom: 'neutro' }, resumo: (p) => `"${p?.texto ?? ''}" (${p?.tom ?? 'neutro'})` },
  Callout: { rotulo: 'Aviso (Callout)', defaultProps: { tipo: 'info', conteudo: 'Texto do aviso.' }, resumo: (p) => `${p?.tipo ?? 'info'}: ${typeof p?.conteudo === 'string' ? p.conteudo.slice(0, 40) : '(conteúdo rico)'}` },
  SignatureBlock: { rotulo: 'Bloco de assinaturas', defaultProps: { signatarios: [{ nome: '', papel: '' }] }, resumo: (p) => Array.isArray(p?.signatarios) ? `${p.signatarios.length} signatário(s)` : 'via placeholder' },
  RevisionHistory: { rotulo: 'Histórico de revisão', defaultProps: {}, resumo: (p) => Array.isArray(p?.entradas) ? `${p.entradas.length} entrada(s)` : 'automático' },
  MetadataBar: { rotulo: 'Barra de metadados', defaultProps: { codigo: '', versao: '' }, resumo: (p) => `${p?.codigo || '(sem código)'} · v${p?.versao || '?'}` },
  ApprovalBlock: { rotulo: 'Bloco de aprovação', defaultProps: { aprovadores: [{ nome: '', papel: '', status: 'pendente' }] }, resumo: (p) => Array.isArray(p?.aprovadores) ? `${p.aprovadores.length} aprovador(es)` : 'via placeholder' },
  Watermark: { rotulo: "Marca d'água", defaultProps: { texto: 'rascunho' }, resumo: (p) => p?.texto ?? 'rascunho' },
  ConfidentialityBanner: { rotulo: 'Banner de confidencialidade', defaultProps: { nivel: 'uso-interno' }, resumo: (p) => p?.nivel ?? 'uso-interno' },
  PageBreak: { rotulo: 'Quebra de página', defaultProps: {}, resumo: () => 'quebra de página' },
});

const STRUCTURAL_TYPE_META = Object.freeze({
  Section: { rotulo: 'Subseção' },
  Paragraph: { rotulo: 'Parágrafo' },
  ListBlock: { rotulo: 'Lista' },
  FieldGroup: { rotulo: 'Grupo de campos' },
});

/** Tipos válidos como filho direto de uma Section — derivado do catálogo real (`TIPOS_DE_NO`), nunca hardcoded duplicado. */
export function tiposInseriveisEmSecao() {
  return TIPOS_DE_NO.Section.filhos ?? [];
}

/** Tipos válidos como filho direto do documento — qualquer tipo do catálogo, exceto os que já atingiram `maxPorDocumento`. */
export function tiposInseriveisNaRaiz(tiposJaPresentesNaRaiz) {
  return Object.keys(TIPOS_DE_NO).filter((tipo) => {
    const regra = TIPOS_DE_NO[tipo];
    if (regra.maxPorDocumento && tiposJaPresentesNaRaiz.filter((t) => t === tipo).length >= regra.maxPorDocumento) return false;
    return true;
  });
}

export function rotuloDoTipo(tipo) {
  return STRUCTURAL_TYPE_META[tipo]?.rotulo ?? ATOMIC_TYPE_META[tipo]?.rotulo ?? tipo;
}

/** Remove atributos com valor `null` (sentinela de "não definido") recursivamente — ver comentário de topo. */
export function limparAttrsNulos(no) {
  if (!no || typeof no !== 'object') return no;
  const limpo = { ...no };
  if (limpo.attrs && typeof limpo.attrs === 'object') {
    const attrs = {};
    for (const [k, v] of Object.entries(limpo.attrs)) {
      if (v !== null) attrs[k] = v;
    }
    limpo.attrs = attrs;
  }
  if (Array.isArray(limpo.content)) limpo.content = limpo.content.map(limparAttrsNulos);
  return limpo;
}

/* ═══════════════════════ doc / paragraph genérico ═════════════════════════ */

export const SdpDocument = Node.create({
  name: 'doc',
  topNode: true,
  content: 'sdpBlock+',
  addAttributes() {
    return { meta: { default: null } };
  },
});

/** Nó "paragraph" plano — usado SÓ como folha de `sdpListItem` (mesmo tipo que `noTipTapParaItem`/`itemParaNoTipTap` esperam). Não faz parte do grupo `sdpBlock` — não é inserível na raiz nem em Section. */
export const PlainParagraph = Node.create({
  name: 'paragraph',
  content: 'text*',
  parseHTML() { return [{ tag: 'p' }]; },
  renderHTML({ HTMLAttributes }) { return ['p', mergeAttributes(HTMLAttributes), 0]; },
});

/* ═══════════════════════ sdpSection ════════════════════════════════════════ */

function SectionView({ node, updateAttributes, deleteNode, editor, getPos }) {
  const { titulo, nivel } = node.attrs;
  const tiposFilhosPermitidos = tiposInseriveisEmSecao();

  function inserirFilho(tipo) {
    const pos = getPos() + node.nodeSize - 1; // final do conteúdo da própria Section
    const conteudo = montarConteudoInsercao(tipo, nivel);
    editor.chain().focus().insertContentAt(pos, conteudo).run();
  }

  return (
    <NodeViewWrapper className="sdp-section border rounded-md my-2 border-l-4 border-l-primary/40" data-nivel={nivel}>
      <div className="flex items-center gap-2 bg-muted/40 px-2 py-1.5" contentEditable={false}>
        <GripVertical className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        <div className="w-16 shrink-0">
          <Select size="sm" value={String(nivel ?? 1)} onChange={(v) => updateAttributes({ nivel: Number(v) })}>
              {[1, 2, 3, 4].map((n) => <Select.Option key={n} value={String(n)}>H{n}</Select.Option>)}
          </Select>
        </div>
        <Input
          value={titulo ?? ''}
          onChange={(e) => updateAttributes({ titulo: e.target.value })}
          placeholder="Título da seção"
          className="h-7 text-sm font-medium flex-1"
        />
        <InsertMenuButton tipos={tiposFilhosPermitidos} onInserir={inserirFilho} small />
        <Button type="button" variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => deleteNode()} title="Remover seção" aria-label="Remover seção">
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
      <NodeViewContent className="sdp-section-content px-3 py-2 space-y-2" />
    </NodeViewWrapper>
  );
}

export const SdpSection = Node.create({
  name: 'sdpSection',
  group: 'sdpBlock',
  content: 'sdpBlock*',
  addAttributes() {
    return {
      titulo: { default: '' },
      nivel: { default: 1 },
      quebra: { default: null },
    };
  },
  parseHTML() { return [{ tag: 'section[data-sdp-section]' }]; },
  renderHTML({ HTMLAttributes }) { return ['section', mergeAttributes(HTMLAttributes, { 'data-sdp-section': '' }), 0]; },
  addNodeView() { return ReactNodeViewRenderer(SectionView); },
});

/* ═══════════════════════ sdpParagraph ══════════════════════════════════════ */

export const SdpParagraph = Node.create({
  name: 'sdpParagraph',
  group: 'sdpBlock',
  content: 'text*',
  addAttributes() {
    return { alinhamento: { default: null } };
  },
  parseHTML() { return [{ tag: 'p[data-sdp-paragraph]' }]; },
  renderHTML({ HTMLAttributes }) { return ['p', mergeAttributes(HTMLAttributes, { 'data-sdp-paragraph': '', class: 'my-1' }), 0]; },
});

/* ═══════════════════════ sdpList / sdpListItem ═════════════════════════════ */

export const SdpList = Node.create({
  name: 'sdpList',
  group: 'sdpBlock',
  content: 'sdpListItem+',
  parseHTML() { return [{ tag: 'ul[data-sdp-list]' }]; },
  renderHTML({ HTMLAttributes }) { return ['ul', mergeAttributes(HTMLAttributes, { 'data-sdp-list': '', class: 'list-disc pl-5' }), 0]; },
});

export const SdpListItem = Node.create({
  name: 'sdpListItem',
  content: '(paragraph|sdpList)',
  addAttributes() {
    return {
      aninhado: { default: false },
      extras: { default: {} },
    };
  },
  parseHTML() { return [{ tag: 'li[data-sdp-list-item]' }]; },
  renderHTML({ HTMLAttributes }) { return ['li', mergeAttributes(HTMLAttributes, { 'data-sdp-list-item': '' }), 0]; },
  addKeyboardShortcuts() {
    return {
      Enter: () => this.editor.commands.splitListItem(this.name),
      Tab: () => this.editor.commands.sinkListItem(this.name),
      'Shift-Tab': () => this.editor.commands.liftListItem(this.name),
    };
  },
});

/* ═══════════════════════ sdpFieldGroup ═════════════════════════════════════ */

function FieldGroupView({ node, updateAttributes, deleteNode, editor, getPos }) {
  const { colunas } = node.attrs;

  function adicionarCampo() {
    const pos = getPos() + node.nodeSize - 1;
    editor.chain().focus().insertContentAt(pos, {
      type: 'sdpAtomicBlock',
      attrs: { sdpTipo: 'Field', sdpProps: { ...ATOMIC_TYPE_META.Field.defaultProps } },
    }).run();
  }

  return (
    <NodeViewWrapper className="sdp-fieldgroup border rounded-md my-2 border-dashed">
      <div className="flex items-center gap-2 bg-muted/30 px-2 py-1.5" contentEditable={false}>
        <span className="text-xs font-medium text-muted-foreground">Grupo de campos</span>
        <div className="w-24">
          <Select size="sm" value={String(colunas ?? 1)} onChange={(v) => updateAttributes({ colunas: Number(v) })}>
              {[1, 2, 3].map((n) => <Select.Option key={n} value={String(n)}>{n} coluna(s)</Select.Option>)}
          </Select>
        </div>
        <Button type="button" variant="outline" size="compact" className="text-xs ml-auto" onClick={adicionarCampo}>
          <Plus className="h-3 w-3 mr-1" /> Campo
        </Button>
        <Button type="button" variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => deleteNode()} title="Remover grupo" aria-label="Remover grupo">
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
      <NodeViewContent className="sdp-fieldgroup-content px-3 py-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${colunas ?? 1}, minmax(0, 1fr))` }} />
    </NodeViewWrapper>
  );
}

export const SdpFieldGroup = Node.create({
  name: 'sdpFieldGroup',
  group: 'sdpBlock',
  content: 'sdpAtomicBlock*',
  addAttributes() {
    return {
      colunas: { default: 1 },
      variante: { default: null },
    };
  },
  parseHTML() { return [{ tag: 'div[data-sdp-fieldgroup]' }]; },
  renderHTML({ HTMLAttributes }) { return ['div', mergeAttributes(HTMLAttributes, { 'data-sdp-fieldgroup': '' }), 0]; },
  addNodeView() { return ReactNodeViewRenderer(FieldGroupView); },
});

/* ═══════════════════════ sdpAtomicBlock ════════════════════════════════════
 * Os 15 tipos SEM correspondência de edição (ADR-004) — payload opaco
 * `{ sdpTipo, sdpProps }`, clone verbatim das `props` originais (04 §2.9).
 * Editável só via o painel de propriedades (JSON, guiado por tipo) — nunca
 * por edição livre de texto, decisão deliberada da Edit Projection (evita
 * corromper dado tipado/normativo — ver comentário de topo de `projecao.js`). */

function AtomicBlockView({ node, updateAttributes, deleteNode }) {
  const { sdpTipo, sdpProps } = node.attrs;
  const [editorAberto, setEditorAberto] = useState(false);
  const meta = ATOMIC_TYPE_META[sdpTipo];
  const resumo = meta?.resumo?.(sdpProps) ?? JSON.stringify(sdpProps ?? {});

  return (
    <NodeViewWrapper as="div" className="sdp-atomic-block my-1" contentEditable={false}>
      <div className="flex items-center gap-2 border rounded-md bg-zinc-50 px-2.5 py-1.5 text-xs">
        <span className="font-medium shrink-0">{meta?.rotulo ?? sdpTipo}</span>
        <span className="text-muted-foreground truncate flex-1">{resumo}</span>
        <Button type="button" variant="ghost" size="icon" onClick={() => setEditorAberto(true)} title="Editar propriedades" aria-label="Editar propriedades">
          <Settings2 className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => deleteNode()} title="Remover bloco" aria-label="Remover bloco">
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
      {editorAberto && (
        <AtomicBlockPropertiesDialogLazy
          sdpTipo={sdpTipo}
          sdpProps={sdpProps}
          onClose={() => setEditorAberto(false)}
          onSalvar={(novasProps) => { updateAttributes({ sdpProps: novasProps }); setEditorAberto(false); }}
        />
      )}
    </NodeViewWrapper>
  );
}

// Import tardio (dentro do arquivo, não circular) — mantém o dialog em
// arquivo próprio (testável isoladamente) sem duplicar a definição aqui.
import AtomicBlockPropertiesDialogLazy from './AtomicBlockPropertiesDialog.jsx';

export const SdpAtomicBlock = Node.create({
  name: 'sdpAtomicBlock',
  group: 'sdpBlock',
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      sdpTipo: { default: null },
      sdpProps: { default: {} },
    };
  },
  parseHTML() { return [{ tag: 'div[data-sdp-atomic]' }]; },
  renderHTML({ HTMLAttributes }) { return ['div', mergeAttributes(HTMLAttributes, { 'data-sdp-atomic': '' })]; },
  addNodeView() { return ReactNodeViewRenderer(AtomicBlockView); },
});

export const SDP_TIPTAP_EXTENSIONS = [
  SdpDocument, PlainParagraph, SdpSection, SdpParagraph, SdpList, SdpListItem, SdpFieldGroup, SdpAtomicBlock,
];

/* ═══════════════════════ inserção — conteúdo inicial por tipo ═════════════ */

/** Monta o nó de projeção inicial para inserir um tipo novo (estrutural ou atômico). `nivelPai` só é relevante para `Section` (subseção deve nascer com nível > pai). */
export function montarConteudoInsercao(tipo, nivelPai) {
  switch (tipo) {
    case 'Section':
      return { type: 'sdpSection', attrs: { titulo: 'Nova Seção', nivel: Math.min((nivelPai ?? 0) + 1, 4) }, content: [] };
    case 'Paragraph':
      return { type: 'sdpParagraph', attrs: {}, content: [{ type: 'text', text: '' }] };
    case 'ListBlock':
      return { type: 'sdpList', attrs: {}, content: [{ type: 'sdpListItem', attrs: { aninhado: false }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }] }] };
    case 'FieldGroup':
      return { type: 'sdpFieldGroup', attrs: { colunas: 1 }, content: [] };
    default: {
      const meta = ATOMIC_TYPE_META[tipo];
      return { type: 'sdpAtomicBlock', attrs: { sdpTipo: tipo, sdpProps: { ...(meta?.defaultProps ?? {}) } } };
    }
  }
}

/* ═══════════════════════ menu de inserção reutilizável ═════════════════════ */

export function InsertMenuButton({ tipos, onInserir, small }) {
  const [aberto, setAberto] = useState(false);
  if (!tipos || tipos.length === 0) return null;
  return (
    <div className="relative" contentEditable={false}>
      <Button type="button" variant="outline" size={small ? 'icon' : 'compact'} className={small ? 'h-7 w-7 shrink-0' : ''} onClick={() => setAberto((v) => !v)} title="Inserir bloco">
        <Plus className={small ? 'h-3.5 w-3.5' : 'h-4 w-4 mr-1'} />
        {!small && 'Inserir'}
      </Button>
      {aberto && (
        <div className="absolute z-20 mt-1 right-0 w-56 max-h-72 overflow-y-auto border rounded-md bg-popover shadow-md py-1">
          {tipos.map((tipo) => (
            <button
              key={tipo}
              type="button"
              className="w-full text-left px-3 py-1.5 text-xs hover:bg-muted"
              onClick={() => { onInserir(tipo); setAberto(false); }}
            >
              {rotuloDoTipo(tipo)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
