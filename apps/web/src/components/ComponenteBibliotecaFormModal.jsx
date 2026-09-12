/**
 * ComponenteBibliotecaFormModal.jsx — BIBLIOTECA CORPORATIVA DOCUMENTAL.
 *
 * CRUD de um componente — mesmo padrão de `TemplateFormModal.jsx` (RichTextEditor
 * para o conteúdo, categoria vinda de `categorias_documento`), mas mais
 * enxuto: sem layout/preview com dados de exemplo (componentes não são
 * documentos completos, são fragmentos reutilizáveis). Edição de conteúdo
 * sempre pede um resumo da alteração (mesmo padrão de
 * `contratoDocumentoService.salvarNovaVersao` — versionamento nunca é
 * silencioso).
 *
 * Código funcional (CLA-001, TAB-015, ...): gerado automaticamente ao
 * criar (nunca exibido como input editável nesse momento — só depois de
 * criado, na edição). Edição manual do código só é exposta para
 * `role === 'admin'` (demais papéis veem o código como somente leitura).
 */
import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
// 2026-07-30 (Migração DS — domínio Documentos, Etapa 4/4): `Label` legado
// convertido para `Field` apenas em "Tipo *" e "Biblioteca (categoria)" (1
// rótulo : 1 `Select`, cada). "Aplicável em" continua em `Label`
// DELIBERADAMENTE — GroupLabel, cabeçalho de grupo de botões de seleção
// múltipla (Tipo C, mesmo gap de EscalaPadraoForm.jsx/MotorEscalasAdmin.jsx).
// "Conteúdo *" continua em `Label` DELIBERADAMENTE — não é 1:1 nem
// GroupLabel: compartilha linha com o botão Editor/Preview e alterna entre
// dois elementos distintos (RichTextEditor editável vs. preview somente-
// leitura); `RichTextEditor` não consome o contexto do `Field`, então não
// haveria ganho de acessibilidade, só risco de alterar o layout. Classificado
// como "Layout composto" — fora do padrão 1:1/GroupLabel, sem conversão.
// Nenhuma lógica de conteúdo, preview, categoria, aplicabilidade ou
// persistência foi alterada.
import { Label } from '@/components/ui/label';
import { Badge, Button, Field, Input, Select, Checkbox } from '@/design-system';
import { Loader2, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useCategorias } from '@/hooks/useCategorias';
import RichTextEditor from '@/components/RichTextEditor';
import * as componentesDocumentaisService from '@/services/componentesDocumentaisService';
import {
  TIPOS_COMPONENTE, TIPOS_COMPONENTE_LABEL,
  TIPOS_DOCUMENTO_APLICAVEL, TIPOS_DOCUMENTO_APLICAVEL_LABEL,
} from '@/services/componentesDocumentaisService';
import { htmlSeguro } from '@/lib/sanitizarHtml';

const ComponenteBibliotecaFormModal = ({ isOpen, onClose, onSuccess, initialData }) => {
  const { currentUser, role } = useAuth();
  const operadorId = currentUser?.email || 'Sistema';
  const ehAdmin = role === 'admin';
  const { categorias, loading: loadingCat } = useCategorias();

  const [saving, setSaving] = useState(false);
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState('clausula');
  const [categoriaId, setCategoriaId] = useState('');
  const [tagsTexto, setTagsTexto] = useState('');
  const [descricao, setDescricao] = useState('');
  const [descricaoFuncional, setDescricaoFuncional] = useState('');
  const [codigo, setCodigo] = useState('');
  const [aplicavelEm, setAplicavelEm] = useState([]);
  const [obrigatorio, setObrigatorio] = useState(false);
  const [versaoMinima, setVersaoMinima] = useState('');
  const [versaoMaxima, setVersaoMaxima] = useState('');
  const [conteudo, setConteudo] = useState('');
  const [conteudoOriginal, setConteudoOriginal] = useState('');
  const [resumoAlteracao, setResumoAlteracao] = useState('');
  const [previewAberto, setPreviewAberto] = useState(false);

  const isEditing = !!initialData?.id;
  const conteudoMudou = isEditing && conteudo !== conteudoOriginal;

  useEffect(() => {
    if (!isOpen) return;
    setNome(initialData?.nome || '');
    setTipo(initialData?.tipo || 'clausula');
    setCategoriaId(initialData?.categoria_id || '');
    setTagsTexto(Array.isArray(initialData?.tags) ? initialData.tags.join(', ') : '');
    setDescricao(initialData?.descricao || '');
    setDescricaoFuncional(initialData?.descricao_funcional || '');
    setCodigo(initialData?.codigo || '');
    setAplicavelEm(Array.isArray(initialData?.aplicavel_em) ? initialData.aplicavel_em : []);
    setObrigatorio(!!initialData?.obrigatorio);
    setVersaoMinima(initialData?.versao_minima_template ? String(initialData.versao_minima_template) : '');
    setVersaoMaxima(initialData?.versao_maxima_template ? String(initialData.versao_maxima_template) : '');
    setConteudo(initialData?.conteudo_html || '');
    setConteudoOriginal(initialData?.conteudo_html || '');
    setResumoAlteracao('');
    setPreviewAberto(false);
  }, [isOpen, initialData]);

  const toggleAplicavelEm = (valor) => {
    setAplicavelEm((atual) => atual.includes(valor) ? atual.filter((v) => v !== valor) : [...atual, valor]);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!nome.trim()) { toast.error('O nome do componente é obrigatório.'); return; }
    if (!conteudo.trim()) { toast.error('O conteúdo do componente é obrigatório.'); return; }
    if (isEditing && conteudoMudou && !resumoAlteracao.trim()) {
      toast.error('Descreva resumidamente a alteração de conteúdo (ex.: "Ajuste de texto").');
      return;
    }

    const tags = tagsTexto.split(',').map((t) => t.trim()).filter(Boolean);
    const metadados = {
      nome: nome.trim(), tipo, categoriaId: categoriaId || null, tags,
      descricao: descricao.trim(), descricaoFuncional: descricaoFuncional.trim(),
      aplicavelEm, obrigatorio,
      versaoMinimaTemplate: versaoMinima ? Number(versaoMinima) : null,
      versaoMaximaTemplate: versaoMaxima ? Number(versaoMaxima) : null,
    };

    setSaving(true);
    try {
      if (isEditing) {
        await componentesDocumentaisService.atualizarMetadados(initialData.id, {
          ...metadados,
          // Código só é enviado (e portanto só pode mudar) quando o próprio
          // campo estiver habilitado para edição — ou seja, admin editando.
          ...(ehAdmin && codigo !== initialData.codigo ? { codigo: codigo.trim() } : {}),
        });
        if (conteudoMudou) {
          await componentesDocumentaisService.salvarNovaVersao(initialData.id, {
            conteudoHtml: conteudo, resumoAlteracao: resumoAlteracao.trim(), operadorId,
          });
        }
        toast.success('Componente atualizado com sucesso!');
      } else {
        await componentesDocumentaisService.criar({
          ...metadados,
          conteudoHtml: conteudo, operadorId,
          codigoManual: ehAdmin && codigo.trim() ? codigo.trim() : undefined,
        });
        toast.success('Componente criado com sucesso!');
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err.message || 'Erro ao salvar componente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Editar Componente' : 'Novo Componente da Biblioteca'}
      description="Cláusulas, blocos, seções, tabelas, quadros e outros fragmentos reutilizáveis — disponíveis em qualquer editor de documento da plataforma."
      size="2xl"
      bodyClassName="p-0"
      loading={saving}
      footer={(
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-componente-biblioteca" disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditing ? (conteudoMudou ? `Salvar (v${(initialData?.versao_atual || 1) + 1})` : 'Salvar Alterações') : 'Criar Componente'}
          </Button>
        </>
      )}
    >
      <form id="form-componente-biblioteca" onSubmit={handleSubmit} className="flex flex-col">
        <div className="p-5 border-b grid grid-cols-1 sm:grid-cols-12 gap-4">
          <Field label="Nome" required className="sm:col-span-5">
            <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Cláusula de Rescisão Padrão" />
          </Field>
          <Field label="Tipo" required className="sm:col-span-3">
            <Select value={tipo} onChange={setTipo}>
                {TIPOS_COMPONENTE.map((t) => <Select.Option key={t} value={t}>{TIPOS_COMPONENTE_LABEL[t]}</Select.Option>)}
            </Select>
          </Field>
          <Field
            label={<>Código {!ehAdmin && <span className="text-[10px] text-muted-foreground">(somente admin edita)</span>}</>}
            className="sm:col-span-4"
          >
            <Input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase())}
              disabled={!ehAdmin}
              placeholder={isEditing ? '—' : 'Gerado automaticamente'}
              className="font-mono"
            />
          </Field>

          <Field label="Biblioteca (categoria)" className="sm:col-span-4">
            <Select value={categoriaId || '__none__'} onChange={(v) => setCategoriaId(v === '__none__' ? '' : v)} disabled={loadingCat} placeholder={loadingCat ? 'Carregando...' : 'Todas'}>
                <Select.Option value="__none__">Todas (sem categoria)</Select.Option>
                {categorias.map((c) => (
                  <Select.Option key={c.id} value={c.id}>
                    <span className="flex items-center gap-2">
                      <span className="inline-block w-2 h-2 rounded-full" style={{ background: c.cor || '#6B7280' }} />
                      {c.nome}
                    </span>
                  </Select.Option>
                ))}
            </Select>
          </Field>
          <Field label="Tags (separadas por vírgula)" className="sm:col-span-8">
            <Input value={tagsTexto} onChange={(e) => setTagsTexto(e.target.value)} placeholder="Ex: rescisão, LGPD, reajuste" />
          </Field>

          <Field label="Descrição" className="sm:col-span-6">
            <Input value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Quando/onde usar este componente..." />
          </Field>
          <Field
            label={<>Descrição funcional <span className="text-[10px] text-muted-foreground">(uso futuro da ISA)</span></>}
            className="sm:col-span-6"
          >
            <Input
              value={descricaoFuncional}
              onChange={(e) => setDescricaoFuncional(e.target.value)}
              placeholder='Ex: "Cláusula de reajuste anual pelo IPCA"'
            />
          </Field>

          <div className="sm:col-span-12 space-y-1.5">
            <Label>Aplicável em <span className="text-[10px] text-muted-foreground">(vazio = disponível para todos os documentos)</span></Label>
            <div className="flex flex-wrap gap-1.5">
              {TIPOS_DOCUMENTO_APLICAVEL.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleAplicavelEm(t)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    aplicavelEm.includes(t)
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-muted-foreground border-input hover:bg-muted'
                  }`}
                >
                  {TIPOS_DOCUMENTO_APLICAVEL_LABEL[t]}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-4 flex items-end pb-1.5">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={obrigatorio} onCheckedChange={(v) => setObrigatorio(!!v)} />
              Componente obrigatório
              {obrigatorio && <Badge tone="neutral" icon={<ShieldAlert className="h-3 w-3" />}>Obrigatório</Badge>}
            </label>
          </div>
          <Field label="Versão Mínima do Modelo" className="sm:col-span-4">
            <Input type="number" min={1} value={versaoMinima} onChange={(e) => setVersaoMinima(e.target.value)} placeholder="—" />
          </Field>
          <Field label="Versão Máxima do Modelo" className="sm:col-span-4">
            <Input type="number" min={1} value={versaoMaxima} onChange={(e) => setVersaoMaxima(e.target.value)} placeholder="—" />
          </Field>

          {isEditing && conteudoMudou && (
            <div className="sm:col-span-12 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3">
              <Field label="Resumo da Alteração de Conteúdo" required>
                <Input
                  value={resumoAlteracao}
                  onChange={(e) => setResumoAlteracao(e.target.value)}
                  placeholder='Ex.: "Ajuste de texto", "Correção jurídica"'
                  className="border-amber-200"
                />
              </Field>
            </div>
          )}
        </div>

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between">
            <Label>Conteúdo *</Label>
            <Button type="button" variant="outline" size="compact" className="text-xs" onClick={() => setPreviewAberto((v) => !v)}>
              {previewAberto ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              {previewAberto ? 'Editor' : 'Preview'}
            </Button>
          </div>
          {previewAberto ? (
            <div
              className="min-h-[350px] overflow-y-auto rounded-lg border bg-white dark:bg-zinc-900 p-6 text-sm prose prose-sm max-w-none dark:prose-invert"
              dangerouslySetInnerHTML={htmlSeguro(conteudo, '<p class="text-muted-foreground italic">Sem conteúdo para exibir.</p>')}
            />
          ) : (
            <RichTextEditor value={conteudo} onChange={setConteudo} placeholders={[]} showPlaceholderPanel={false} minHeight={350} />
          )}
        </div>
      </form>
    </BaseModal>
  );
};

export default ComponenteBibliotecaFormModal;
