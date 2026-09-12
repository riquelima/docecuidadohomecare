/**
 * PainelBibliotecaComponentes.jsx — BIBLIOTECA CORPORATIVA DOCUMENTAL.
 *
 * Painel de INSERÇÃO reutilizável — mesmo molde de `AbaPlaceholders`
 * (busca + agrupamento + inserir com 1 clique), mas para componentes
 * (cláusula/bloco/seção/tabela/checklist/quadro/assinatura/rodapé/
 * cabeçalho/aviso/callout/cronograma/quadro financeiro/quadro
 * assistencial/componente jurídico) em vez de placeholders.
 *
 * Deliberadamente um componente próprio (fora de qualquer editor
 * específico) para ser plugado tanto no Editor Contratual
 * (`ContratoDocumentoEditorModal`) quanto no Editor de Modelos
 * (`TemplateFormModal`) — a Biblioteca serve à Plataforma inteira, não só
 * a Contratos (ver ADR-008).
 *
 * Não sabe nada sobre onde vai inserir — recebe `onInserir(html)` e chama
 * na hora do clique; quem usa decide se isso vira
 * `editorRef.current.insertComponente(html)` ou outra coisa.
 *
 * `tipoDocumento` (opcional): tipo de documento do editor que está usando
 * o painel (ex.: 'contrato', 'proposta') — filtra por `aplicavel_em` no
 * service (regra oficial: vazio/nulo = aparece para todos, nunca some).
 */
import React, { useState, useEffect, useMemo } from 'react';
// Wave 3 — Badge, Button, SearchInput e Select do Design System.
//
// As tags do componente ficam em `Badge tone="neutral"`, não em `Tag`: a
// escala categórica tem oito degraus para conjuntos FECHADOS, e estas tags
// são texto livre do usuário — sem lista oficial, não há ordem estável para
// `mapaDeCategorias` e a cor viraria aleatória. Registrado em
// ERP_MIGRATION_WAVE3.md.
import { Badge, Button, SearchInput, Select } from '@/design-system';
import { Search, Library, Loader2, Eye, EyeOff, ShieldAlert, GitBranch } from 'lucide-react';
import * as componentesDocumentaisService from '@/services/componentesDocumentaisService';
import { TIPOS_COMPONENTE, TIPOS_COMPONENTE_LABEL } from '@/services/componentesDocumentaisService';
import { htmlSeguro } from '@/lib/sanitizarHtml';

const ItemComponente = ({ componente: c, onInserir }) => {
  const [previewAberto, setPreviewAberto] = useState(false);
  const [dependencias, setDependencias] = useState(null); // null = ainda não buscado
  const [carregandoDeps, setCarregandoDeps] = useState(false);

  const temDependencias = Array.isArray(c.depends_on) && c.depends_on.length > 0;

  const togglePreview = async () => {
    const abrindo = !previewAberto;
    setPreviewAberto(abrindo);
    if (abrindo && temDependencias && dependencias === null) {
      setCarregandoDeps(true);
      try {
        setDependencias(await componentesDocumentaisService.buscarDependencias(c));
      } catch {
        setDependencias([]);
      } finally {
        setCarregandoDeps(false);
      }
    }
  };

  return (
    <div className="rounded border mb-1.5 overflow-hidden">
      <button
        type="button"
        onClick={() => onInserir?.(c.conteudo_html)}
        title={c.descricao_funcional || c.descricao || c.nome}
        className="w-full text-left px-2 py-1.5 hover:bg-primary/10 hover:text-primary transition-colors group block"
      >
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[9px] text-muted-foreground group-hover:text-primary/70 shrink-0">{c.codigo}</span>
          <span className="truncate font-medium group-hover:text-primary">{c.nome}</span>
          {c.obrigatorio && <ShieldAlert className="h-3 w-3 text-amber-600 shrink-0" />}
        </div>
        {Array.isArray(c.tags) && c.tags.length > 0 && (
          <span className="flex flex-wrap gap-1 mt-1">
            {c.tags.slice(0, 3).map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}
          </span>
        )}
      </button>
      <div className="flex items-center gap-1 px-2 pb-1.5">
        <button type="button" onClick={togglePreview} className="text-[10px] text-muted-foreground hover:text-primary flex items-center gap-1">
          {previewAberto ? <EyeOff className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />} {previewAberto ? 'Ocultar' : 'Preview'}
        </button>
        {temDependencias && <span className="text-[10px] text-muted-foreground flex items-center gap-1"><GitBranch className="h-2.5 w-2.5" /> {c.depends_on.length} dependência(s)</span>}
      </div>
      {previewAberto && (
        <div className="border-t bg-muted/20 p-2 space-y-2">
          <div
            className="text-[11px] prose prose-sm max-w-none max-h-40 overflow-y-auto bg-background rounded border p-2"
            dangerouslySetInnerHTML={htmlSeguro(c.conteudo_html, '<p class="text-muted-foreground italic">Sem conteúdo.</p>')}
          />
          {temDependencias && (
            <div className="space-y-1">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Sugestão de componentes relacionados</p>
              {carregandoDeps ? (
                <p className="text-[10px] text-muted-foreground flex items-center gap-1"><Loader2 className="h-2.5 w-2.5 animate-spin" /> Carregando...</p>
              ) : (dependencias || []).length === 0 ? (
                <p className="text-[10px] text-muted-foreground">Nenhuma dependência encontrada (pode ter sido removida).</p>
              ) : (
                (dependencias || []).map((d) => (
                  <Button
                    key={d.id}
                    type="button"
                    variant="outline"
                    size="compact"
                    fullWidth
                    className="justify-start"
                    onClick={() => onInserir?.(d.conteudo_html)}
                  >
                    <span className="font-mono text-muted-foreground">{d.codigo}</span> {d.nome}
                  </Button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const PainelBibliotecaComponentes = ({ onInserir, categoriaId, tipoDocumento }) => {
  const [busca, setBusca] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('todos');
  const [componentes, setComponentes] = useState([]);
  const [carregando, setCarregando] = useState(false);

  // Debounced (300ms) — mesmo padrão de performance já usado no Editor
  // Contratual (Bloco D.5), evita 1 request por tecla.
  useEffect(() => {
    let ativo = true;
    const timer = setTimeout(() => {
      setCarregando(true);
      componentesDocumentaisService.listar({
        tipo: tipoFiltro === 'todos' ? undefined : tipoFiltro,
        categoriaId: categoriaId || undefined,
        aplicavelEm: tipoDocumento || undefined,
        busca,
      })
        .then((lista) => { if (ativo) setComponentes(lista); })
        .catch(() => { if (ativo) setComponentes([]); })
        .finally(() => { if (ativo) setCarregando(false); });
    }, 300);
    return () => { ativo = false; clearTimeout(timer); };
  }, [busca, tipoFiltro, categoriaId, tipoDocumento]);

  const agrupados = useMemo(() => componentes.reduce((acc, c) => {
    (acc[c.tipo] = acc[c.tipo] || []).push(c);
    return acc;
  }, {}), [componentes]);

  return (
    <div className="flex flex-col h-full">
      <div className="p-2 border-b space-y-2">
        {/* `h-8` escrito à mão era a altura compacta do sistema — agora vem
            de `size="sm"`. E a lupa posicionada por `absolute` sai: o
            `SearchInput` já a traz dentro da moldura. */}
        <SearchInput
          aria-label="Buscar componente"
          size="sm"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, código, tag, conteúdo..."
        />
        <Select
          aria-label="Filtrar por tipo de componente"
          size="sm"
          value={tipoFiltro}
          onChange={setTipoFiltro}
        >
          <Select.Option value="todos">Todos os tipos</Select.Option>
          {TIPOS_COMPONENTE.map((t) => (
            <Select.Option key={t} value={t}>{TIPOS_COMPONENTE_LABEL[t]}</Select.Option>
          ))}
        </Select>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {carregando && (
          <p className="text-xs text-muted-foreground px-1 flex items-center gap-1.5"><Loader2 className="h-3 w-3 animate-spin" /> Carregando...</p>
        )}
        {!carregando && Object.keys(agrupados).length === 0 && (
          <p className="text-xs text-muted-foreground px-1 flex items-center gap-1.5"><Library className="h-3.5 w-3.5" /> Nenhum componente encontrado nesta busca.</p>
        )}
        {Object.entries(agrupados).map(([tipo, itens]) => (
          <div key={tipo}>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1 px-1">{TIPOS_COMPONENTE_LABEL[tipo] || tipo}</p>
            {itens.map((c) => <ItemComponente key={c.id} componente={c} onInserir={onInserir} />)}
          </div>
        ))}
      </div>
    </div>
  );
};

export default PainelBibliotecaComponentes;
