/**
 * RichTextEditor.jsx — Document Studio Editor
 * Sprint Document Studio — Editor WYSIWYG baseado em TipTap
 * EPIC-CTR-001, Bloco D.5 (Experiência do Editor Contratual) — toolbar
 * enriquecida (link, checklist, citação, copiar/limpar formatação) + API
 * imperativa (insertPlaceholder/getContainer) para o painel lateral do
 * Editor Contratual. Nenhuma mudança de arquitetura — mesmo componente,
 * mesmo uso em Templates.
 *
 * Dependências (já declaradas em `apps/web/package.json`): `@tiptap/react`,
 * `@tiptap/pm`, `@tiptap/starter-kit` e as extensões `extension-table`,
 * `-image`, `-placeholder`, `-text-align`, `-underline`, `-text-style`,
 * `-link`, `-list`.
 *
 * `Table`, `TableRow`, `TableCell` e `TableHeader` saem TODOS de
 * `@tiptap/extension-table` (ver import abaixo). Os pacotes separados
 * `@tiptap/extension-table-{row,cell,header}` que esta nota mandava
 * instalar são da API antiga do TipTap: ficaram declarados sem nenhum
 * import e foram removidos na reestruturação de 2026-09.
 *
 * Features:
 *   - Negrito, itálico, sublinhado, tachado
 *   - Títulos H1/H2/H3
 *   - Listas ordenadas, não-ordenadas e checklist
 *   - Bloco de citação
 *   - Tabelas (inserir, adicionar/remover colunas e linhas)
 *   - Alinhamento de texto
 *   - Imagens e links via URL
 *   - Copiar/colar formatação (pincel), limpar formatação
 *   - Inserção de placeholders com um clique
 *   - Quebra de página
 *   - Preview de impressão
 *   - HTML semântico limpo (compatível com geração de PDF)
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Table, TableRow, TableCell, TableHeader } from '@tiptap/extension-table';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import { TextStyle } from '@tiptap/extension-text-style';
import Link from '@tiptap/extension-link';
import { TaskList, TaskItem } from '@tiptap/extension-list';
import {
  Bold, Italic, UnderlineIcon, Strikethrough,
  Heading1, Heading2, Heading3,
  List, ListOrdered, ListChecks, Quote,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Table as TableIcon, ImageIcon, Link as LinkIcon,
  Undo2, Redo2, Paintbrush, Eraser,
  Scissors, // quebra de página
  Braces,   // placeholder
  Eye,      // preview
} from 'lucide-react';

// ── Extensão customizada: Quebra de Página ────────────────────────────────────
import { Node, Mark, mergeAttributes } from '@tiptap/core';

const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  parseHTML() { return [{ tag: 'div.page-break' }]; },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, {
      class: 'page-break',
      style: 'page-break-after: always; border-top: 2px dashed #d1d5db; margin: 24px 0; position: relative;',
      'data-label': '— quebra de página —',
    })];
  },
  addCommands() {
    return {
      setPageBreak: () => ({ commands }) => commands.insertContent({ type: this.name }),
    };
  },
});

// ── Extensão customizada: Anotações de Revisão (Bloco D.6) ───────────────────
// Comentário/Sugestão/Marcador são a MESMA mark (`revisao`), diferenciados só
// pelo atributo `tipo` — evita 3 extensões quase idênticas. Nunca entram no
// documento final (PDF/Word): são só destaque visual no editor, removidos
// (desembrulhados, texto preservado) por `limparAnotacoesRevisao()` antes de
// qualquer preview/exportação. Nenhum pacote novo — Mark nativo do TipTap
// Core, mesmo padrão já usado em `PageBreak` acima.
const RevisaoMark = Mark.create({
  name: 'revisao',
  addAttributes() {
    return {
      id: { default: null },
      tipo: { default: 'comentario' },     // comentario | sugestao | marcador
      status: { default: 'aberto' },       // aberto | resolvido
    };
  },
  parseHTML() {
    return [{ tag: 'span[data-revisao-id]' }];
  },
  renderHTML({ HTMLAttributes }) {
    const classes = [
      'revisao-mark',
      `revisao-${HTMLAttributes.tipo || 'comentario'}`,
      HTMLAttributes.status === 'resolvido' ? 'revisao-resolvido' : '',
    ].filter(Boolean).join(' ');
    return ['span', mergeAttributes(HTMLAttributes, { 'data-revisao-id': HTMLAttributes.id, class: classes }), 0];
  },
});

// ── Componente Toolbar ────────────────────────────────────────────────────────
const ToolbarButton = ({ onClick, active, disabled, title, children }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={title}
    className={[
      'p-1.5 rounded transition-colors text-sm',
      active
        ? 'bg-primary text-primary-foreground'
        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      disabled ? 'opacity-40 cursor-not-allowed' : '',
    ].join(' ')}
  >
    {children}
  </button>
);

const Separator = () => <div className="w-px h-5 bg-border mx-0.5" />;

// ── Componente Principal ──────────────────────────────────────────────────────
const RichTextEditor = React.forwardRef(function RichTextEditor({
  value,
  onChange,
  placeholders = [],      // array de { chave, nome, namespace, exemplo }
  readOnly = false,
  minHeight = 400,
  showPreview = false,
  onPreviewToggle,
  className = '',
  // Bloco D.5: quando o consumidor tem seu próprio painel de placeholders
  // (ex.: aba "Placeholders" do Editor Contratual), esconde o painel interno
  // e usa só a inserção via `ref.current.insertPlaceholder(chave)`.
  showPlaceholderPanel = true,
}, ref) {
  const wrapperRef = useRef(null);
  // Pincel de formatação (item 7 do Bloco D.5) — guarda as marks copiadas
  // até o próximo clique em texto selecionado.
  const [formatoCopiado, setFormatoCopiado] = useState(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        bulletList: { keepMarks: true, keepAttributes: false },
        orderedList: { keepMarks: true, keepAttributes: false },
      }),
      Underline,
      TextStyle,
      Link.configure({ openOnClick: false, autolink: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Image.configure({ inline: false, allowBase64: true }),
      PageBreak,
      RevisaoMark,
      Placeholder.configure({
        placeholder: 'Comece a escrever o documento... Use os botões da barra para formatar ou insira placeholders como {{PACIENTE.NOME}}.',
      }),
    ],
    content: value || '',
    editable: !readOnly,
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },
  });

  // Sincronizar valor externo (ex: ao carregar template existente)
  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    if (value !== undefined && value !== current) {
      editor.commands.setContent(value || '', false);
    }
  }, [value, editor]);

  // ── Inserir placeholder no cursor ──────────────────────────────────────────
  const insertPlaceholder = useCallback((chave) => {
    if (!editor) return;
    editor.chain().focus().insertContent(`{{${chave}}}`).run();
  }, [editor]);

  // ── Inserir componente da Biblioteca Corporativa (Plataforma Documental) ───
  // Mesma família de `insertPlaceholder`, mas insere HTML (cláusula/bloco/
  // tabela/quadro/etc.) em vez de texto — os `{{PLACEHOLDERS}}` que o
  // componente eventualmente contiver são resolvidos depois, normalmente,
  // pelo mesmo passe único de `placeholderResolver.js` (nenhuma lógica nova
  // de resolução, o motor já é agnóstico a como o HTML final foi montado).
  const insertComponente = useCallback((html) => {
    if (!editor || !html) return;
    editor.chain().focus().insertContent(html, { parseOptions: { preserveWhitespace: 'full' } }).run();
  }, [editor]);

  // ── Inserir imagem via URL ─────────────────────────────────────────────────
  const insertImage = useCallback(() => {
    const url = window.prompt('URL da imagem:');
    if (url) editor?.chain().focus().setImage({ src: url }).run();
  }, [editor]);

  // ── Inserir/editar link ────────────────────────────────────────────────────
  const insertLink = useCallback(() => {
    if (!editor) return;
    const linkAtual = editor.getAttributes('link')?.href || '';
    const url = window.prompt('URL do link:', linkAtual);
    if (url === null) return; // cancelado
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }, [editor]);

  // ── Inserir tabela ─────────────────────────────────────────────────────────
  const insertTable = useCallback(() => {
    editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  }, [editor]);

  // ── Pincel de formatação: copiar marks da seleção atual, aplicar na próxima ─
  const MARKS_PINTAVEIS = ['bold', 'italic', 'underline', 'strike', 'textStyle', 'link'];
  const copiarFormatacao = useCallback(() => {
    if (!editor) return;
    const marks = MARKS_PINTAVEIS.filter((m) => editor.isActive(m));
    setFormatoCopiado(marks.length > 0 ? marks : []);
  }, [editor]);
  const aplicarFormatacaoCopiada = useCallback(() => {
    if (!editor || formatoCopiado === null) return;
    const chain = editor.chain().focus();
    MARKS_PINTAVEIS.forEach((m) => chain.unsetMark(m));
    formatoCopiado.forEach((m) => {
      if (m === 'bold') chain.setBold();
      else if (m === 'italic') chain.setItalic();
      else if (m === 'underline') chain.setUnderline();
      else if (m === 'strike') chain.setStrike();
    });
    chain.run();
    setFormatoCopiado(null);
  }, [editor, formatoCopiado]);
  const handlePincel = useCallback(() => {
    if (formatoCopiado === null) copiarFormatacao();
    else aplicarFormatacaoCopiada();
  }, [formatoCopiado, copiarFormatacao, aplicarFormatacaoCopiada]);

  const limparFormatacao = useCallback(() => {
    editor?.chain().focus().clearNodes().unsetAllMarks().run();
  }, [editor]);

  // ── Anotações de Revisão (Bloco D.6) — comentário/sugestão/marcador ────────
  const hasSelection = useCallback(() => {
    if (!editor) return false;
    const { from, to } = editor.state.selection;
    return from !== to;
  }, [editor]);

  const getSelectionText = useCallback(() => {
    if (!editor) return '';
    const { from, to } = editor.state.selection;
    return editor.state.doc.textBetween(from, to, ' ');
  }, [editor]);

  // Aplica a mark `revisao` na seleção atual. Retorna o trecho marcado (para
  // o chamador guardar como contexto do comentário/sugestão/marcador) ou
  // `null` se não houver seleção.
  const applyRevisaoMark = useCallback((attrs) => {
    if (!editor || !hasSelection()) return null;
    const trecho = getSelectionText();
    editor.chain().focus().setMark('revisao', attrs).run();
    return trecho;
  }, [editor, hasSelection, getSelectionText]);

  // Localiza o range coberto por uma mark `revisao` de um `id` específico —
  // percorre os nós de texto do documento (a mark pode estar espalhada por
  // vários nós numa seleção de várias palavras).
  const encontrarRevisaoRange = useCallback((id) => {
    if (!editor) return null;
    let from = null, to = null, attrs = null;
    editor.state.doc.descendants((node, pos) => {
      const mark = node.marks?.find((m) => m.type.name === 'revisao' && m.attrs.id === id);
      if (mark) {
        if (from === null) from = pos;
        to = pos + node.nodeSize;
        attrs = mark.attrs;
      }
    });
    return from !== null ? { from, to, attrs } : null;
  }, [editor]);

  const updateRevisaoStatus = useCallback((id, status) => {
    const range = encontrarRevisaoRange(id);
    if (!range) return false;
    editor.chain().setTextSelection({ from: range.from, to: range.to }).setMark('revisao', { ...range.attrs, status }).run();
    return true;
  }, [editor, encontrarRevisaoRange]);

  const removeRevisaoMark = useCallback((id) => {
    const range = encontrarRevisaoRange(id);
    if (!range) return false;
    editor.chain().setTextSelection({ from: range.from, to: range.to }).unsetMark('revisao').run();
    return true;
  }, [editor, encontrarRevisaoRange]);

  // ── API imperativa para o painel lateral dos editores (Blocos D.5/D.6, e
  // agora a Biblioteca Corporativa de Componentes Documentais) ──────────────
  React.useImperativeHandle(ref, () => ({
    insertPlaceholder,
    insertComponente,
    focus: () => editor?.chain().focus().run(),
    getContainer: () => wrapperRef.current,
    hasSelection,
    getSelectionText,
    applyRevisaoMark,
    updateRevisaoStatus,
    removeRevisaoMark,
  }), [insertPlaceholder, insertComponente, editor, hasSelection, getSelectionText, applyRevisaoMark, updateRevisaoStatus, removeRevisaoMark]);

  if (!editor) return null;

  // ── Agrupar placeholders por namespace ────────────────────────────────────
  const phByNamespace = placeholders.reduce((acc, ph) => {
    const ns = ph.namespace || 'OUTROS';
    if (!acc[ns]) acc[ns] = [];
    acc[ns].push(ph);
    return acc;
  }, {});

  return (
    <div ref={wrapperRef} className={`border rounded-lg overflow-hidden bg-background ${className}`}>

      {/* ── Toolbar ──────────────────────────────────────────────────────── */}
      {!readOnly && (
        <div className="border-b bg-muted/30 p-1.5 flex flex-wrap items-center gap-0.5">
          {/* Undo / Redo */}
          <ToolbarButton title="Desfazer (Ctrl+Z)" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>
            <Undo2 className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Refazer (Ctrl+Y)" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>
            <Redo2 className="h-3.5 w-3.5" />
          </ToolbarButton>

          <Separator />

          {/* Headings */}
          <ToolbarButton title="Título 1" active={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>
            <Heading1 className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Título 2" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
            <Heading2 className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Título 3" active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
            <Heading3 className="h-3.5 w-3.5" />
          </ToolbarButton>

          <Separator />

          {/* Formatação inline */}
          <ToolbarButton title="Negrito (Ctrl+B)" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
            <Bold className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Itálico (Ctrl+I)" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
            <Italic className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Sublinhado (Ctrl+U)" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
            <UnderlineIcon className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Tachado" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
            <Strikethrough className="h-3.5 w-3.5" />
          </ToolbarButton>

          <Separator />

          {/* Pincel de formatação / limpar */}
          <ToolbarButton
            title={formatoCopiado === null ? 'Copiar formatação' : 'Aplicar formatação copiada (selecione o texto de destino)'}
            active={formatoCopiado !== null}
            onClick={handlePincel}
          >
            <Paintbrush className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Limpar formatação" onClick={limparFormatacao}>
            <Eraser className="h-3.5 w-3.5" />
          </ToolbarButton>

          <Separator />

          {/* Listas */}
          <ToolbarButton title="Lista com marcadores" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
            <List className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Lista numerada" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
            <ListOrdered className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Checklist" active={editor.isActive('taskList')} onClick={() => editor.chain().focus().toggleTaskList().run()}>
            <ListChecks className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Bloco de citação" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
            <Quote className="h-3.5 w-3.5" />
          </ToolbarButton>

          <Separator />

          {/* Alinhamento */}
          <ToolbarButton title="Alinhar à esquerda" active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()}>
            <AlignLeft className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Centralizar" active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()}>
            <AlignCenter className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Alinhar à direita" active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()}>
            <AlignRight className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton title="Justificar" active={editor.isActive({ textAlign: 'justify' })} onClick={() => editor.chain().focus().setTextAlign('justify').run()}>
            <AlignJustify className="h-3.5 w-3.5" />
          </ToolbarButton>

          <Separator />

          {/* Tabela */}
          <ToolbarButton title="Inserir tabela" onClick={insertTable}>
            <TableIcon className="h-3.5 w-3.5" />
          </ToolbarButton>

          {/* Imagem */}
          <ToolbarButton title="Inserir imagem via URL" onClick={insertImage}>
            <ImageIcon className="h-3.5 w-3.5" />
          </ToolbarButton>

          {/* Link */}
          <ToolbarButton title="Inserir/editar link" active={editor.isActive('link')} onClick={insertLink}>
            <LinkIcon className="h-3.5 w-3.5" />
          </ToolbarButton>

          {/* Quebra de página */}
          <ToolbarButton title="Quebra de página" onClick={() => editor.chain().focus().setPageBreak().run()}>
            <Scissors className="h-3.5 w-3.5" />
          </ToolbarButton>

          <Separator />

          {/* Preview */}
          {onPreviewToggle && (
            <ToolbarButton title={showPreview ? 'Fechar preview' : 'Preview de impressão'} active={showPreview} onClick={onPreviewToggle}>
              <Eye className="h-3.5 w-3.5" />
            </ToolbarButton>
          )}
        </div>
      )}

      {/* ── Área de edição ───────────────────────────────────────────────── */}
      <div className="flex">

        {/* Editor */}
        <div className="flex-1 overflow-auto">
          <EditorContent
            editor={editor}
            className="prose prose-sm max-w-none p-6 focus:outline-none"
            style={{ minHeight: `${minHeight}px` }}
          />
        </div>

        {/* Painel de Placeholders (se fornecidos) */}
        {!readOnly && showPlaceholderPanel && placeholders.length > 0 && (
          <div className="w-56 border-l bg-muted/20 overflow-y-auto" style={{ maxHeight: `${minHeight + 44}px` }}>
            <div className="p-2 border-b bg-muted/40">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Braces className="h-3 w-3" />
                Placeholders
              </div>
            </div>
            <div className="p-2 space-y-3">
              {Object.entries(phByNamespace).map(([ns, phs]) => (
                <div key={ns}>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1 px-1">{ns}</p>
                  {phs.map(ph => (
                    <button
                      key={ph.chave}
                      type="button"
                      onClick={() => insertPlaceholder(ph.chave)}
                      title={`${ph.descricao || ph.nome}\nExemplo: ${ph.exemplo || ''}`}
                      className="w-full text-left px-2 py-1 rounded text-xs hover:bg-primary/10 hover:text-primary transition-colors group"
                    >
                      <span className="font-mono text-[10px] text-muted-foreground group-hover:text-primary/70 block truncate">
                        {`{{${ph.chave}}}`}
                      </span>
                      <span className="text-[10px] text-muted-foreground/70 truncate block">{ph.nome}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>


      {/* ── Estilos TipTap ───────────────────────────────────────────────── */}
      <style>{`
        .ProseMirror { outline: none; }
        .ProseMirror p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: hsl(var(--muted-foreground));
          pointer-events: none;
          height: 0;
          font-style: italic;
        }
        .ProseMirror table { border-collapse: collapse; table-layout: fixed; width: 100%; margin: 0; overflow: hidden; }
        .ProseMirror td, .ProseMirror th { min-width: 1em; border: 1px solid hsl(var(--border)); padding: 6px 10px; vertical-align: top; box-sizing: border-box; position: relative; }
        .ProseMirror th { background-color: hsl(var(--muted)); font-weight: 600; }
        .ProseMirror .selectedCell:after { z-index: 2; position: absolute; content: ""; left: 0; right: 0; top: 0; bottom: 0; background: hsla(var(--primary), 0.1); pointer-events: none; }
        .ProseMirror .column-resize-handle { position: absolute; right: -2px; top: 0; bottom: -2px; width: 4px; background-color: hsl(var(--primary)); pointer-events: none; }
        .ProseMirror div.page-break::after { content: attr(data-label); position: absolute; left: 50%; transform: translateX(-50%); top: -10px; background: hsl(var(--background)); padding: 0 8px; font-size: 10px; color: hsl(var(--muted-foreground)); font-style: italic; }
        .ProseMirror a { color: hsl(var(--primary)); text-decoration: underline; }
        .ProseMirror blockquote { border-left: 3px solid hsl(var(--border)); margin-left: 0; padding-left: 1rem; color: hsl(var(--muted-foreground)); }
        .ProseMirror ul[data-type="taskList"] { list-style: none; padding-left: 0; }
        .ProseMirror ul[data-type="taskList"] li { display: flex; align-items: flex-start; gap: 0.5rem; }
        .ProseMirror ul[data-type="taskList"] li > label { margin-top: 0.2rem; }
        .revisao-mark { border-radius: 2px; padding: 0 1px; cursor: default; }
        .revisao-comentario { background-color: rgba(250, 204, 21, 0.35); border-bottom: 2px solid rgb(202, 138, 4); }
        .revisao-sugestao { background-color: rgba(59, 130, 246, 0.2); border-bottom: 2px dashed rgb(37, 99, 235); }
        .revisao-marcador { background-color: rgba(249, 115, 22, 0.2); border-bottom: 2px solid rgb(234, 88, 12); }
        .revisao-mark.revisao-resolvido { background-color: rgba(148, 163, 184, 0.15); border-bottom-color: rgb(148, 163, 184); opacity: 0.7; text-decoration: line-through; text-decoration-color: rgba(148,163,184,0.6); }
        @media print { .ProseMirror div.page-break { page-break-after: always; border: none; } }
      `}</style>
    </div>
  );
});

export default RichTextEditor;
