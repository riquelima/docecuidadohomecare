/**
 * document-studio/TemplateEditorPanel.jsx — EPIC-021, Document Studio,
 * Estágio 2 (editor estrutural completo — a peça que faltava do gate:
 * `docs/architecture/document-platform/
 * EPIC-021_DOCUMENT_STUDIO_GATE_ESTAGIO2_DESIGN_REVIEW.md`, v2 aprovada).
 *
 * Ciclo (ADR-004, ADR-011): abre o template (árvore → Edit Projection já
 * pronta, `abrirParaEdicao`) → monta o TipTap sobre a Projeção → usuário
 * edita → "Salvar" converte a Projeção de volta (`salvarEdicao`, que chama
 * `projecaoParaArvore` internamente — valida fail-closed, ADR-004) →
 * Publicar/Arquivar/Histórico operam sobre o template já salvo.
 *
 * CT-STUDIO-01 (proposto na Design Review): este componente é o ÚNICO ponto
 * de UI que conhece a Projeção de Edição — não importa a Árvore Semântica
 * nem o Registry diretamente; toda persistência passa pelas funções do hook
 * `useSdpTemplateRegistry` (recebidas via props, mesmo padrão de
 * `NovoTemplateModal`), que por sua vez delegam a `@/lib/document-studio`.
 * CT-STUDIO-02: o TipTap (via `editor.getJSON()`/`setContent`) só troca a
 * Projeção — nunca vê o Registry, nunca vê a árvore semântica bruta.
 *
 * `limparAttrsNulos` (sdpTiptapExtensions.jsx): TipTap sempre materializa
 * todo atributo declarado (mesmo no default); atributos opcionais usam
 * `null` como sentinela de "não definido" e são removidos aqui ANTES de
 * `salvarEdicao` — nenhuma mudança em `projecao.js`/`validation/index.js`.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
// Wave 2 — Button do Design System.
import { Button, Alert, AlertTitle, AlertDescription } from '@/design-system';
import { SecondaryActionButton, PrimaryActionButton } from '@/components/ui/action-bar';
import { Loader2, Save, Send, Archive, History, ArrowLeft, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import {
  SDP_TIPTAP_EXTENSIONS, InsertMenuButton, limparAttrsNulos,
  tiposInseriveisNaRaiz, montarConteudoInsercao,
} from './sdpTiptapExtensions.jsx';
import HistoricoTemplateDialog from './HistoricoTemplateDialog.jsx';

const STARTER_KIT_DESABILITADOS = {
  document: false, paragraph: false, text: true,
  bold: false, italic: false, strike: false, code: false, codeBlock: false,
  blockquote: false, bulletList: false, orderedList: false, listItem: false,
  heading: false, horizontalRule: false, hardBreak: false, link: false,
};

export default function TemplateEditorPanel({
  templateId, abrirParaEdicao, salvarEdicao, publicarTemplate, arquivarTemplate, historicoTemplate,
  onClose, onSaved,
}) {
  const abertura = useMemo(() => {
    try {
      return { ok: true, ...abrirParaEdicao(templateId) };
    } catch (e) {
      return { ok: false, erro: e.message || String(e) };
    }
  }, [templateId, abrirParaEdicao]);

  const [templateAtual, setTemplateAtual] = useState(abertura.ok ? abertura.template : null);
  const [salvando, setSalvando] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [arquivando, setArquivando] = useState(false);
  const [errosValidacao, setErrosValidacao] = useState(null);
  const [sujo, setSujo] = useState(false);
  const [historicoAberto, setHistoricoAberto] = useState(false);

  const editor = useEditor(
    abertura.ok
      ? {
          extensions: [StarterKit.configure(STARTER_KIT_DESABILITADOS), ...SDP_TIPTAP_EXTENSIONS],
          content: abertura.projecao,
          onUpdate: () => { setSujo(true); setErrosValidacao(null); },
        }
      : { extensions: [], editable: false },
    [templateId],
  );

  const arquivadoParaEditable = templateAtual?.estado === 'arquivado';
  // `editable` só é lido por `useEditor` na criação — reagir ao estado
  // mudando DEPOIS (ex.: usuário clica "Arquivar" com o editor já aberto)
  // exige `setEditable` explícito; `EditorContent` não aceita `editable`
  // como prop. Precisa ficar ANTES do `if (!abertura.ok) return` abaixo —
  // hooks não podem ser condicionais entre renders (Rules of Hooks).
  useEffect(() => {
    editor?.setEditable(!arquivadoParaEditable);
  }, [editor, arquivadoParaEditable]);

  if (!abertura.ok) {
    return (
      <div className="flex flex-col h-full gap-3 p-4">
        <Alert tone="critical">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Não foi possível abrir o modelo para edição</AlertTitle>
          <AlertDescription>{abertura.erro}</AlertDescription>
        </Alert>
        <Button
          variant="outline"
          onClick={onClose}
          className="self-start"
          iconStart={<ArrowLeft className="h-4 w-4" />}
        >
          Voltar
        </Button>
      </div>
    );
  }

  const tiposRaiz = tiposInseriveisNaRaiz((editor?.getJSON()?.content ?? []).map((n) => n.type === 'sdpAtomicBlock' ? n.attrs?.sdpTipo : { sdpSection: 'Section', sdpParagraph: 'Paragraph', sdpList: 'ListBlock', sdpFieldGroup: 'FieldGroup' }[n.type]));

  function inserirNaRaiz(tipo) {
    if (!editor) return;
    const conteudo = montarConteudoInsercao(tipo, 0);
    editor.chain().focus('end').insertContent(conteudo).run();
  }

  // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: os três `motivo` abaixo (salvos
  // no histórico de versões e exibidos ao usuário no dialog "Histórico",
  // `HistoricoTemplateDialog.jsx:64`) tiveram o sufixo "(Estágio 2)" removido
  // — jargão de fase de desenvolvimento do gate interno, sem sentido para
  // quem está lendo o histórico de um modelo. Nenhuma mudança de dado
  // estruturado, só o texto livre do motivo.
  async function handleSalvar() {
    if (!editor) return;
    setSalvando(true);
    setErrosValidacao(null);
    try {
      const projecaoAtual = limparAttrsNulos(editor.getJSON());
      const registro = await salvarEdicao(templateId, projecaoAtual, { motivo: 'Edição via Document Studio' });
      setTemplateAtual(registro);
      setSujo(false);
      // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: "Registry" removido do texto
      // visível ao usuário — comportamento inalterado.
      toast.success('Alterações salvas.');
      onSaved?.(registro);
    } catch (e) {
      const erros = e?.contexto?.erros;
      if (Array.isArray(erros) && erros.length > 0) {
        setErrosValidacao(erros);
        toast.error(`Edição rejeitada — ${erros.length} erro(s) de validação estrutural.`);
      } else {
        toast.error('Falha ao salvar: ' + (e.message || String(e)));
      }
    } finally {
      setSalvando(false);
    }
  }

  async function handlePublicar() {
    setPublicando(true);
    try {
      const registro = await publicarTemplate(templateId, { motivo: 'Publicação via Document Studio' });
      setTemplateAtual(registro);
      // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: "Template" trocado por "Modelo".
      toast.success(`Modelo "${registro.nome}" publicado.`);
      onSaved?.(registro);
    } catch (e) {
      toast.error('Falha ao publicar: ' + (e.message || String(e)));
    } finally {
      setPublicando(false);
    }
  }

  async function handleArquivar() {
    setArquivando(true);
    try {
      const registro = await arquivarTemplate(templateId, { motivo: 'Arquivamento via Document Studio' });
      setTemplateAtual(registro);
      // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: "Template" trocado por "Modelo".
      toast.success(`Modelo "${registro.nome}" arquivado.`);
      onSaved?.(registro);
    } catch (e) {
      toast.error('Falha ao arquivar: ' + (e.message || String(e)));
    } finally {
      setArquivando(false);
    }
  }

  const arquivado = arquivadoParaEditable;

  return (
    <div className="flex flex-col h-full gap-3 min-h-0">
      <div className="flex items-center gap-2 border-b pb-2 flex-wrap">
        <SecondaryActionButton onClick={onClose}><ArrowLeft className="h-4 w-4" /> Voltar</SecondaryActionButton>
        <div className="flex flex-col ml-1">
          <span className="text-sm font-semibold">{templateAtual?.nome}</span>
          <span className="text-[11px] text-muted-foreground">{templateAtual?.codigo} · v{templateAtual?.versaoAtual} · {templateAtual?.estado}{sujo ? ' · alterações não salvas' : ''}</span>
        </div>
        <div className="ml-auto flex items-center gap-2 flex-wrap">
          <InsertMenuButton tipos={tiposRaiz} onInserir={inserirNaRaiz} />
          <SecondaryActionButton onClick={() => setHistoricoAberto(true)}><History className="h-4 w-4" /> Histórico</SecondaryActionButton>
          <SecondaryActionButton onClick={handleArquivar} disabled={arquivando || arquivado}>
            {arquivando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />} Arquivar
          </SecondaryActionButton>
          <SecondaryActionButton onClick={handlePublicar} disabled={publicando || arquivado}>
            {publicando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Publicar
          </SecondaryActionButton>
          <PrimaryActionButton onClick={handleSalvar} disabled={salvando || arquivado}>
            {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar
          </PrimaryActionButton>
        </div>
      </div>

      {arquivado && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-xs">Modelo arquivado — somente leitura. Não é possível salvar, publicar ou editar o conteúdo.</AlertDescription>
        </Alert>
      )}

      {errosValidacao && (
        <Alert tone="critical">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Edição rejeitada — árvore estruturalmente inválida (fail-closed)</AlertTitle>
          <AlertDescription>
            <ul className="text-xs list-disc pl-4 mt-1 space-y-0.5 max-h-32 overflow-y-auto">
              {errosValidacao.map((err, i) => (
                <li key={i}><span className="font-mono">{err.caminho}</span> — {err.mensagem}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex-1 overflow-y-auto border rounded-md p-3 min-h-0">
        <EditorContent editor={editor} />
      </div>

      <HistoricoTemplateDialog
        isOpen={historicoAberto}
        onClose={() => setHistoricoAberto(false)}
        template={templateAtual}
        historicoTemplate={historicoTemplate}
      />
    </div>
  );
}
