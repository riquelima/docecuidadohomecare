import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Badge, Button, Input, Select, Tag as TagCategoria, Textarea, mapaDeCategorias, Checkbox } from '@/design-system';
import BaseModal from '@/components/BaseModal';
import { useFocusModeLock } from '@/design-system/overlay/useFocusModeLock.js';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import RichTextEditor from '@/components/RichTextEditor';
import PainelBibliotecaComponentes from '@/components/PainelBibliotecaComponentes';
import {
  Loader2, X, Save, History, RotateCcw, Lock, PanelRightClose, PanelRightOpen,
  ListTree, Braces, Info, FileJson, Search, Circle, CheckCircle2,
  MessageSquare, MessageSquarePlus, Tag, AlertTriangle, Eye, EyeOff, Columns2, Trash2,
  Workflow, ShieldCheck, ArrowRight, Library,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import { usePlaceholderCatalog } from '@/hooks/usePlaceholderCatalog';
import { extrairPlaceholders } from '@/lib/placeholderResolver';
// Humanizador oficial do ERP — o mesmo do form renderer do Document Studio.
// A lógica é uma só; esta tela só a consome.
import { rotuloDoCampo } from '@/lib/documentos-sdp/publisher/form-renderer-utils.js';
import * as contratoDocumentoService from '@/services/contratoDocumentoService';
import { CHECKLIST_REVISAO_PADRAO, MARCADORES_PADRAO, obterRevisao, checklistCompleto } from '@/services/contratoDocumentoService';
import {
  ESTADOS_WORKFLOW, ESTADOS_WORKFLOW_LABEL, AREAS_APROVACAO, AREAS_APROVACAO_LABEL,
  obterAprovacoes, aprovacoesCompletas, obterHistoricoTransicoes,
} from '@/services/contratoDocumentoService';

const fmtDataHora = (d) => d ? new Date(d).toLocaleString('pt-BR') : '-';
const fmtRelativo = (d) => {
  if (!d) return null;
  try { return formatDistanceToNow(new Date(d), { locale: ptBR, addSuffix: true }); }
  catch { return null; }
};

const ABAS = [
  { id: 'estrutura', label: 'Estrutura', icon: ListTree },
  { id: 'placeholders', label: 'Placeholders', icon: Braces },
  { id: 'biblioteca', label: 'Biblioteca de Componentes', icon: Library },
  { id: 'revisao', label: 'Revisão', icon: MessageSquare },
  { id: 'fluxo', label: 'Fluxo de Aprovação', icon: Workflow },
  { id: 'informacoes', label: 'Informações', icon: Info },
  { id: 'versoes', label: 'Versões', icon: History },
  { id: 'manifesto', label: 'Manifesto', icon: FileJson },
];

const TIPO_ANOTACAO_LABEL = { comentario: 'Comentário', sugestao: 'Sugestão', marcador: 'Marcador' };
// Wave 6 Fase 1 — tipo de anotação é categoria fechada (não status de ciclo
// de vida), migrado para Tag via mapaDeCategorias (ordem = TIPO_ANOTACAO_LABEL).
const TIPO_ANOTACAO_CATEGORIA = mapaDeCategorias(Object.keys(TIPO_ANOTACAO_LABEL));

const STATUS_APROVACAO_LABEL = { pendente: 'Pendente', em_analise: 'Em análise', concluido: 'Concluído', rejeitado: 'Rejeitado' };
const TOM_STATUS_APROVACAO = {
  pendente: 'neutral',
  em_analise: 'attention',
  concluido: 'positive',
  rejeitado: 'critical',
};

// ── Aba: Estrutura (índice do contrato, navega ao clicar) ────────────────────
const AbaEstrutura = React.memo(function AbaEstrutura({ itens, onNavegar }) {
  if (itens.length === 0) {
    return <p className="p-4 text-xs text-muted-foreground">Nenhum título encontrado — use H1/H2/H3 na toolbar para estruturar o documento.</p>;
  }
  return (
    <div className="p-2">
      {itens.map((item, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onNavegar(i)}
          className="w-full text-left px-2 py-1.5 rounded text-xs hover:bg-primary/10 hover:text-primary transition-colors truncate"
          style={{ paddingLeft: `${8 + (item.nivel - 1) * 14}px` }}
          title={item.texto}
        >
          {item.texto || '(sem título)'}
        </button>
      ))}
    </div>
  );
});

// ── Aba: Placeholders (catálogo existente, busca + inserir com 1 clique) ─────
const AbaPlaceholders = React.memo(function AbaPlaceholders({ placeholders, busca, onBusca, onInserir }) {
  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const lista = termo
      ? placeholders.filter((p) =>
          p.chave?.toLowerCase().includes(termo) ||
          p.nome?.toLowerCase().includes(termo) ||
          p.namespace?.toLowerCase().includes(termo))
      : placeholders;
    return lista.reduce((acc, ph) => {
      const ns = ph.namespace || 'OUTROS';
      (acc[ns] = acc[ns] || []).push(ph);
      return acc;
    }, {});
  }, [placeholders, busca]);

  return (
    <div className="flex flex-col h-full">
      <div className="p-2 border-b">
        <div className="relative">
          <Search className="h-3.5 w-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={busca} onChange={(e) => onBusca(e.target.value)} placeholder="Buscar placeholder..." className="h-8 pl-7 text-xs" />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {Object.keys(filtrados).length === 0 && <p className="text-xs text-muted-foreground px-1">Nenhum placeholder encontrado.</p>}
        {Object.entries(filtrados).map(([ns, phs]) => (
          <div key={ns}>
            {/* Namespace é identificador de template: humanizado e em caixa
                natural, pelo MESMO formatador do form renderer — a lógica de
                humanização é uma só no ERP. */}
            <p className="text-[11px] font-semibold text-muted-foreground mb-1 px-1">{rotuloDoCampo(ns)}</p>
            {phs.map((ph) => (
              <button
                key={ph.chave}
                type="button"
                onClick={() => onInserir(ph.chave)}
                title={`${ph.descricao || ph.nome}\nExemplo: ${ph.exemplo || ''}`}
                className="w-full text-left px-2 py-1 rounded text-xs hover:bg-primary/10 hover:text-primary transition-colors group"
              >
                <span className="font-mono text-[10px] text-muted-foreground group-hover:text-primary/70 block truncate">{`{{${ph.chave}}}`}</span>
                <span className="text-[10px] text-muted-foreground/70 truncate block">{ph.nome}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
});

// ── Aba: Revisão (comentários/sugestões/marcadores + checklist + pendências) ──
const AbaRevisao = React.memo(function AbaRevisao({
  revisao, readOnly, onNovaAnotacao, onToggleStatus, onRemover, onToggleChecklist, pendencias,
}) {
  const [novaAberta, setNovaAberta] = useState(false);
  const [novoTipo, setNovoTipo] = useState('comentario');
  const [novoTexto, setNovoTexto] = useState('');
  const [novoMarcador, setNovoMarcador] = useState(MARCADORES_PADRAO[0]);

  const abrirNova = (tipo) => { setNovoTipo(tipo); setNovoTexto(''); setNovoMarcador(MARCADORES_PADRAO[0]); setNovaAberta(true); };
  const confirmarNova = () => {
    if (novoTipo !== 'marcador' && !novoTexto.trim()) { toast.error('Descreva o comentário/sugestão.'); return; }
    onNovaAnotacao(novoTipo, novoTexto.trim(), novoMarcador);
    setNovaAberta(false);
  };

  const totalPendenciasChecklist = Object.keys(CHECKLIST_REVISAO_PADRAO).length - Object.values(revisao.checklist).filter(Boolean).length;

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {!readOnly && (
        <div className="p-2 border-b flex gap-1.5 flex-wrap">
          <Button variant="outline" size="compact" className="text-xs" onClick={() => abrirNova('comentario')}>
            <MessageSquarePlus className="h-3 w-3" /> Comentar seleção
          </Button>
          <Button variant="outline" size="compact" className="text-xs" onClick={() => abrirNova('sugestao')}>
            <MessageSquare className="h-3 w-3" /> Sugerir alteração
          </Button>
          <Button variant="outline" size="compact" className="text-xs" onClick={() => abrirNova('marcador')}>
            <Tag className="h-3 w-3" /> Marcador
          </Button>
        </div>
      )}

      {/* Checklist de Revisão (item 4) */}
      <div className="p-3 border-b">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">
          Checklist de Revisão {totalPendenciasChecklist === 0 ? <span className="text-emerald-600">· completo</span> : <span>· {totalPendenciasChecklist} pendente(s)</span>}
        </p>
        <div className="space-y-1.5">
          {Object.entries(CHECKLIST_REVISAO_PADRAO).map(([chave, label]) => (
            <label key={chave} className="flex items-center gap-2 text-xs cursor-pointer">
              <Checkbox checked={!!revisao.checklist[chave]} disabled={readOnly} onCheckedChange={() => onToggleChecklist(chave)} />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* Relatório de Pendências (item 5) */}
      <div className="p-3 border-b">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Relatório de Pendências</p>
        {pendencias.placeholders.length === 0 && pendencias.links === 0 && pendencias.imagens === 0 ? (
          <p className="text-xs text-emerald-600 flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> Nenhuma pendência técnica encontrada.</p>
        ) : (
          <div className="space-y-1 text-xs text-amber-700">
            {pendencias.placeholders.length > 0 && (
              <p className="flex items-start gap-1.5"><AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" /> {pendencias.placeholders.length} placeholder(s) não resolvido(s): <span className="font-mono">{pendencias.placeholders.slice(0, 5).join(', ')}{pendencias.placeholders.length > 5 ? '...' : ''}</span></p>
            )}
            {pendencias.links > 0 && <p className="flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {pendencias.links} link(s) quebrado(s) ou vazio(s)</p>}
            {pendencias.imagens > 0 && <p className="flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {pendencias.imagens} imagem(ns) sem origem</p>}
          </div>
        )}
      </div>

      {/* Lista de anotações */}
      <div className="flex-1">
        {revisao.comentarios.length === 0 ? (
          <p className="p-4 text-xs text-muted-foreground">Nenhuma anotação de revisão ainda. Selecione um trecho do texto e use os botões acima.</p>
        ) : (
          <div className="divide-y">
            {revisao.comentarios.map((c) => (
              <div key={c.id} className={`p-3 space-y-1 ${c.status === 'resolvido' ? 'opacity-60' : ''}`}>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <TagCategoria category={TIPO_ANOTACAO_CATEGORIA[c.tipo] || 1}>{TIPO_ANOTACAO_LABEL[c.tipo] || c.tipo}</TagCategoria>
                  {c.status === 'resolvido' && <Badge tone="positive">resolvido</Badge>}
                </div>
                {c.trecho && <p className="text-[11px] text-muted-foreground italic truncate" title={c.trecho}>"{c.trecho}"</p>}
                {c.texto && <p className="text-xs">{c.texto}</p>}
                <p className="text-[10px] text-muted-foreground">{c.autor} · {fmtRelativo(c.data) || fmtDataHora(c.data)}</p>
                {!readOnly && (
                  <div className="flex items-center gap-1.5 pt-1">
                    {c.tipo !== 'marcador' && (
                      <Button variant="outline" size="compact" className="text-[11px]" onClick={() => onToggleStatus(c.id)}>
                        {c.status === 'resolvido' ? 'Reabrir' : 'Marcar como resolvido'}
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" title="Remover" aria-label="Remover" onClick={() => onRemover(c.id)}>
                      <Trash2 className="h-3 w-3 text-muted-foreground" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <BaseModal
        isOpen={novaAberta}
        onClose={() => setNovaAberta(false)}
        title={novoTipo === 'marcador' ? 'Novo Marcador' : novoTipo === 'sugestao' ? 'Nova Sugestão' : 'Novo Comentário'}
        description="Aplicado sobre o trecho selecionado no documento — selecione o texto antes de confirmar."
        footer={(
          <>
            <Button variant="outline" onClick={() => setNovaAberta(false)}>Cancelar</Button>
            <Button variant="primary" onClick={confirmarNova}>Aplicar na seleção</Button>
          </>
        )}
      >
        {novoTipo === 'marcador' ? (
          <Select value={novoMarcador} onChange={setNovoMarcador}>
              {MARCADORES_PADRAO.map((m) => <Select.Option key={m} value={m}>{m}</Select.Option>)}
          </Select>
        ) : (
          <Textarea rows={3} placeholder="Descreva..." value={novoTexto} onChange={(e) => setNovoTexto(e.target.value)} autoFocus />
        )}
      </BaseModal>
    </div>
  );
});

// ── Aba: Fluxo de Aprovação (Bloco D.7 — Workflow Jurídico) ──────────────────
const AbaFluxo = React.memo(function AbaFluxo({
  estadoAtual, historico, aprovacoes, readOnly, onTransicionar, onAtualizarAprovacao,
}) {
  const [obsTransicao, setObsTransicao] = useState('');
  const [alvoTransicao, setAlvoTransicao] = useState('');
  const indiceAtual = ESTADOS_WORKFLOW.indexOf(estadoAtual);
  const proximoEstado = ESTADOS_WORKFLOW[indiceAtual + 1];

  const [editandoArea, setEditandoArea] = useState(null); // area em edição, ou null
  const [statusArea, setStatusArea] = useState('pendente');
  const [responsavelArea, setResponsavelArea] = useState('');
  const [obsArea, setObsArea] = useState('');

  const abrirEdicaoArea = (a) => {
    setEditandoArea(a.area);
    setStatusArea(a.status);
    setResponsavelArea(a.responsavel || '');
    setObsArea(a.observacao || '');
  };
  const confirmarArea = () => {
    onAtualizarAprovacao(editandoArea, { status: statusArea, responsavel: responsavelArea.trim(), observacao: obsArea.trim() });
    setEditandoArea(null);
  };

  const confirmarAvancar = () => {
    if (!proximoEstado) return;
    onTransicionar(proximoEstado, obsTransicao.trim());
    setObsTransicao('');
  };
  const confirmarCorrecao = () => {
    if (!alvoTransicao) { toast.error('Escolha o estado de destino.'); return; }
    onTransicionar(alvoTransicao, obsTransicao.trim());
    setAlvoTransicao('');
    setObsTransicao('');
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Linha do tempo dos 8 estados */}
      <div className="p-3 border-b">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Jornada do Documento</p>
        <div className="space-y-0.5">
          {ESTADOS_WORKFLOW.map((estado, i) => {
            const passado = i < indiceAtual;
            const atual = i === indiceAtual;
            return (
              <div key={estado} className="flex items-center gap-2 text-xs">
                <div className={[
                  'h-2 w-2 rounded-full shrink-0',
                  atual ? 'bg-primary ring-2 ring-primary/30' : passado ? 'bg-emerald-500' : 'bg-muted-foreground/30',
                ].join(' ')} />
                <span className={atual ? 'font-semibold text-primary' : passado ? 'text-muted-foreground' : 'text-muted-foreground/60'}>
                  {ESTADOS_WORKFLOW_LABEL[estado]}
                </span>
                {atual && <Badge tone="neutral" className="ml-auto">atual</Badge>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Transição de estado */}
      {!readOnly && (
        <div className="p-3 border-b space-y-2">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Avançar Estado</p>
          {proximoEstado ? (
            <>
              <Textarea rows={2} placeholder="Observações da transição (opcional)..." value={obsTransicao} onChange={(e) => setObsTransicao(e.target.value)} className="text-xs" />
              <Button variant="primary" size="compact" className="w-full" onClick={confirmarAvancar}>
                <ArrowRight className="h-3.5 w-3.5" /> Avançar para "{ESTADOS_WORKFLOW_LABEL[proximoEstado]}"
              </Button>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">Documento já está no último estado do fluxo.</p>
          )}
          <details className="text-xs">
            <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Corrigir / voltar estado</summary>
            <div className="mt-2 space-y-2">
              <Select value={alvoTransicao} onChange={setAlvoTransicao} placeholder="Escolha o estado...">
                  {ESTADOS_WORKFLOW.map((e) => <Select.Option key={e} value={e}>{ESTADOS_WORKFLOW_LABEL[e]}</Select.Option>)}
              </Select>
              <Button variant="outline" size="compact" className="w-full" onClick={confirmarCorrecao}>Registrar transição</Button>
            </div>
          </details>
        </div>
      )}

      {/* Aprovações internas */}
      <div className="p-3 border-b">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> Aprovações Internas</p>
        <div className="space-y-2">
          {aprovacoes.map((a) => (
            <div key={a.area} className="border rounded p-2 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium">{AREAS_APROVACAO_LABEL[a.area]}</span>
                <Badge tone={TOM_STATUS_APROVACAO[a.status] || 'neutral'}>{STATUS_APROVACAO_LABEL[a.status] || a.status}</Badge>
              </div>
              {a.responsavel && <p className="text-[11px] text-muted-foreground">Responsável: {a.responsavel}</p>}
              {a.observacao && <p className="text-[11px] text-muted-foreground italic">"{a.observacao}"</p>}
              {a.data && <p className="text-[10px] text-muted-foreground">{fmtRelativo(a.data) || fmtDataHora(a.data)}</p>}
              {!readOnly && (
                <Button variant="outline" size="compact" className="text-[11px] mt-1" onClick={() => abrirEdicaoArea(a)}>
                  Atualizar
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Histórico de transições */}
      <div className="flex-1">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide px-3 pt-3">Histórico de Transições</p>
        {historico.length === 0 ? (
          <p className="p-3 text-xs text-muted-foreground">Nenhuma transição registrada ainda.</p>
        ) : (
          <div className="divide-y">
            {[...historico].reverse().map((h, i) => (
              <div key={i} className="px-3 py-2">
                <p className="text-xs">
                  <span className="text-muted-foreground">{ESTADOS_WORKFLOW_LABEL[h.de] || h.de || '—'}</span>
                  {' → '}
                  <span className="font-medium">{ESTADOS_WORKFLOW_LABEL[h.para] || h.para}</span>
                </p>
                <p className="text-[10px] text-muted-foreground">{h.usuario} · {fmtRelativo(h.data_hora) || fmtDataHora(h.data_hora)} · {h.origem}</p>
                {h.observacoes && <p className="text-[11px] text-muted-foreground italic">"{h.observacoes}"</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      <BaseModal
        isOpen={editandoArea != null}
        onClose={() => setEditandoArea(null)}
        title={`Aprovação — ${AREAS_APROVACAO_LABEL[editandoArea]}`}
        description="Status, responsável e observação desta área."
        footer={(
          <>
            <Button variant="outline" onClick={() => setEditandoArea(null)}>Cancelar</Button>
            <Button variant="primary" onClick={confirmarArea}>Salvar</Button>
          </>
        )}
      >
        <div className="space-y-3">
          <Select value={statusArea} onChange={setStatusArea}>
              {Object.entries(STATUS_APROVACAO_LABEL).map(([v, l]) => <Select.Option key={v} value={v}>{l}</Select.Option>)}
          </Select>
          <Input placeholder="Responsável" value={responsavelArea} onChange={(e) => setResponsavelArea(e.target.value)} />
          <Textarea rows={3} placeholder="Observação (opcional)..." value={obsArea} onChange={(e) => setObsArea(e.target.value)} />
        </div>
      </BaseModal>
    </div>
  );
});

// ── Aba: Informações (metadados de origem do documento) ──────────────────────
const CampoInfo = ({ label, valor }) => (
  <div className="px-3 py-2 border-b last:border-b-0">
    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
    <p className="text-xs font-medium mt-0.5">{valor ?? '—'}</p>
  </div>
);

const AbaInformacoes = React.memo(function AbaInformacoes({ documento }) {
  const m = documento?.manifesto_documento || {};
  return (
    <div className="overflow-y-auto">
      <CampoInfo label="Modelo Utilizado" valor={m.template?.nome || documento?.categoria_modelo} />
      <CampoInfo label="Versão do Modelo" valor={m.template?.versao} />
      <CampoInfo label="Versão do Documento" valor={documento?.versao_atual} />
      <CampoInfo label="Theme / Layout" valor={m.theme?.layout_nome} />
      <CampoInfo label="Workflow" valor={m.workflow?.workflow_id || '—'} />
      <CampoInfo label="Origem da Execução" valor={m.workflow?.origem_execucao} />
      <CampoInfo label="Data de Criação" valor={fmtDataHora(documento?.created)} />
      <CampoInfo label="Última Alteração" valor={fmtDataHora(m.documento?.atualizado_em || documento?.updated)} />
      <CampoInfo label="Autor" valor={m.usuario?.executado_por || documento?.executado_por} />
      <CampoInfo label="Status" valor={documento?.status === 'congelado' ? 'Congelado' : 'Rascunho'} />
    </div>
  );
});

// ── Aba: Versões (histórico + restaurar) ──────────────────────────────────────
const AbaVersoes = React.memo(function AbaVersoes({ versoes, carregando, versaoAtual, readOnly, onRestaurar }) {
  if (carregando) return <div className="p-4 flex justify-center"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>;
  if (versoes.length === 0) return <p className="p-4 text-xs text-muted-foreground">Nenhuma versão registrada ainda.</p>;
  return (
    <div className="divide-y">
      {versoes.map((v) => {
        const ehAtual = v.versao === versaoAtual;
        return (
          <div key={v.id} className={`p-3 space-y-1 ${ehAtual ? 'bg-primary/5' : ''}`}>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Versão {v.versao}</span>
              {ehAtual && <Badge tone="neutral">atual</Badge>}
            </div>
            <p className="text-xs text-muted-foreground">{v.resumo_alteracao || '—'}</p>
            <p className="text-[10px] text-muted-foreground">{v.autor || v.executado_por || '-'} · {fmtRelativo(v.created) || fmtDataHora(v.created)}</p>
            {!ehAtual && !readOnly && (
              <Button variant="outline" size="compact" className="mt-1" onClick={() => onRestaurar(v.versao)}>
                <RotateCcw className="h-3 w-3" /> Restaurar
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
});

// ── Aba: Manifesto (manifesto_documento em formato amigável, nunca JSON bruto) ─
const AbaManifesto = React.memo(function AbaManifesto({ documento }) {
  const m = documento?.manifesto_documento;
  if (!m) return <p className="p-4 text-xs text-muted-foreground">Manifesto ainda não disponível para este documento.</p>;
  const namespacesResolvidos = m.placeholders_resolvidos ? Object.keys(m.placeholders_resolvidos) : [];
  return (
    <div className="overflow-y-auto text-xs">
      <div className="p-3 border-b">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Modelo Jurídico</p>
        <CampoInfo label="Nome" valor={m.template?.nome} />
        <CampoInfo label="Versão" valor={m.template?.versao} />
        <CampoInfo label="Hash de Integridade" valor={m.template?.hash} />
      </div>
      <div className="p-3 border-b">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Theme</p>
        <CampoInfo label="Layout Aplicado" valor={m.theme?.layout_nome} />
        <CampoInfo label="Atualizado em" valor={fmtDataHora(m.theme?.atualizado_em)} />
      </div>
      <div className="p-3 border-b">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Documento</p>
        <CampoInfo label="Versão Atual" valor={m.documento?.versao} />
        <CampoInfo label="Gerado em" valor={fmtDataHora(m.documento?.gerado_em)} />
        <CampoInfo label="Última Alteração" valor={fmtDataHora(m.documento?.atualizado_em)} />
        <CampoInfo label="Último Resumo" valor={m.documento?.ultimo_resumo} />
      </div>
      <div className="p-3 border-b">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Workflow &amp; Usuário</p>
        <CampoInfo label="Workflow" valor={m.workflow?.workflow_id || '—'} />
        <CampoInfo label="Origem da Execução" valor={m.workflow?.origem_execucao} />
        <CampoInfo label="Executado por" valor={m.usuario?.executado_por} />
      </div>
      {namespacesResolvidos.length > 0 && (
        <div className="p-3">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Placeholders resolvidos (namespaces)</p>
          <div className="flex flex-wrap gap-1">
            {namespacesResolvidos.map((ns) => <Badge key={ns} tone="neutral">{ns}</Badge>)}
          </div>
        </div>
      )}
    </div>
  );
});

/**
 * ContratoDocumentoEditorModal — EPIC-CTR-001 (Sistema de Gestão Contratual),
 * Bloco D + D.5: editor contratual de verdade, com painel lateral do
 * documento (Estrutura/Placeholders/Informações/Versões/Manifesto). Mesmo
 * padrão de tela cheia do `VisitaTecnicaWizard.jsx`.
 *
 * Bloco D.5 é exclusivamente UX — nenhuma mudança de schema, DocumentEngine
 * ou versionamento; só a experiência de edição em cima do que já existe.
 *
 * Reaproveita 100%:
 *   - `RichTextEditor.jsx` (TipTap, agora com ref imperativa) — mesmo
 *     componente usado em Templates.
 *   - `usePlaceholderCatalog` — mesmo catálogo de placeholders dos Templates.
 *   - `contratoDocumentoService` (Bloco C.2) — nenhuma função nova aqui.
 *
 * Congelamento/Biblioteca de Cláusulas/Comparação de versões: fora de
 * escopo (próximos blocos da sprint).
 */
const ContratoDocumentoEditorModal = ({ isOpen, onClose, documentoVivo, contrato, onAlterado }) => {
  const { currentUser } = useAuth();
  const operadorId = currentUser?.email || 'Sistema';
  const { placeholders } = usePlaceholderCatalog();
  const editorRef = useRef(null);

  const [documento, setDocumento] = useState(null);
  const [conteudoEditado, setConteudoEditado] = useState('');
  const [versoes, setVersoes] = useState([]);
  const [carregandoVersoes, setCarregandoVersoes] = useState(false);

  const [painelAberto, setPainelAberto] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState('estrutura');
  const [buscaPlaceholder, setBuscaPlaceholder] = useState('');
  const [estrutura, setEstrutura] = useState([]);

  const [resumoDialogOpen, setResumoDialogOpen] = useState(false);
  const [resumoTexto, setResumoTexto] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [ultimaSalvaEm, setUltimaSalvaEm] = useState(null);
  const [, forcarTick] = useState(0); // reagenda o texto "há X min" periodicamente

  const [restaurarAlvo, setRestaurarAlvo] = useState(null); // número da versão, ou null
  const [restaurando, setRestaurando] = useState(false);

  // Bloco D.6 — Revisão e Colaboração
  const [pendencias, setPendencias] = useState({ placeholders: [], links: 0, imagens: 0 });
  const [previewHtml, setPreviewHtml] = useState('');
  const [modoVisualizacao, setModoVisualizacao] = useState('editor'); // editor | preview | split

  const readOnly = documento?.status === 'congelado';
  const sujo = documento && conteudoEditado !== documento.conteudo_html;
  const revisao = documento ? obterRevisao(documento) : { comentarios: [], checklist: {} };
  const aprovacoes = documento ? obterAprovacoes(documento) : [];
  const historicoTransicoes = documento ? obterHistoricoTransicoes(documento) : [];

  // BUGFIX (2026-08-17) — mesma correção de VisitaTecnicaWizard.jsx /
  // WizardLayout.jsx: este editor é `fixed inset-0 z-50` (linha ~783), fora
  // do WizardLayout, então não ganhava o `dc_focus_mode` automaticamente —
  // o chrome institucional (AppShell.jsx) ficava com "resíduo" visível por
  // trás do cabeçalho, mesmo achado do usuário em Visita Técnica.
  // Contador (`useFocusModeLock`), não dispatch cru — mesmo motivo das
  // demais telas (2ª rodada, 2026-08-17): evita que a trava de um consumidor
  // desligue o modo foco enquanto outro ainda depende dele.
  useFocusModeLock(isOpen);

  const carregarVersoes = useCallback(async (contratoDocumentoId) => {
    setCarregandoVersoes(true);
    try {
      setVersoes(await contratoDocumentoService.buscarVersoes(contratoDocumentoId));
    } catch {
      setVersoes([]);
    } finally {
      setCarregandoVersoes(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !documentoVivo?.id) return;
    setDocumento(documentoVivo);
    setConteudoEditado(documentoVivo.conteudo_html || '');
    setUltimaSalvaEm(documentoVivo.updated || documentoVivo.created || null);
    carregarVersoes(documentoVivo.id);
  }, [isOpen, documentoVivo?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Performance (item 10): recalcula Estrutura, Pendências e o HTML de Preview
  // de forma "debounced" (300ms) — um único parse do HTML reaproveitado pelas
  // 3 saídas, não a cada tecla, só quando o usuário pausa de digitar.
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      try {
        const doc = new DOMParser().parseFromString(conteudoEditado || '', 'text/html');

        // Estrutura (item 2 do Bloco D.5)
        const headings = Array.from(doc.querySelectorAll('h1, h2, h3'));
        setEstrutura(headings.map((h) => ({ nivel: Number(h.tagName[1]), texto: h.textContent })));

        // Relatório de Pendências (item 5 do Bloco D.6)
        const links = Array.from(doc.querySelectorAll('a')).filter((a) => {
          const href = a.getAttribute('href');
          return !href || href === '#';
        }).length;
        const imagens = Array.from(doc.querySelectorAll('img')).filter((img) => !img.getAttribute('src')).length;
        setPendencias({ placeholders: extrairPlaceholders(conteudoEditado), links, imagens });

        // Preview / Modo Dividido (itens 6 e 7) — remove anotações de revisão
        // (comentário/sugestão/marcador), preservando o texto por baixo.
        doc.querySelectorAll('span[data-revisao-id]').forEach((span) => {
          const parent = span.parentNode;
          while (span.firstChild) parent.insertBefore(span.firstChild, span);
          parent.removeChild(span);
        });
        setPreviewHtml(doc.body.innerHTML);
      } catch {
        setEstrutura([]);
        setPendencias({ placeholders: [], links: 0, imagens: 0 });
        setPreviewHtml(conteudoEditado);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [conteudoEditado, isOpen]);

  // Indicador de salvamento (item 8): reagenda o texto relativo ("há X min") a cada 30s.
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => forcarTick((n) => n + 1), 30000);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen || !documento) return null;

  const handleFechar = () => {
    if (sujo && !readOnly) {
      const confirmar = window.confirm('Existem alterações não salvas. Fechar mesmo assim?');
      if (!confirmar) return;
    }
    onClose?.();
  };

  const handleAbrirSalvar = () => {
    if (!sujo) { toast.info('Nenhuma alteração para salvar.'); return; }
    setResumoTexto('');
    setResumoDialogOpen(true);
  };

  const handleConfirmarSalvar = async () => {
    if (!resumoTexto.trim()) { toast.error('Descreva resumidamente a alteração (ex.: "Alterado valor").'); return; }
    setSalvando(true);
    try {
      const atualizado = await contratoDocumentoService.salvarNovaVersao(documento.id, {
        conteudoHtml: conteudoEditado,
        clausulasIds: documento.clausulas_ids,
        resumoAlteracao: resumoTexto,
        operadorId,
      });
      setDocumento(atualizado);
      setUltimaSalvaEm(atualizado.executado_em || new Date().toISOString());
      await carregarVersoes(documento.id);
      setResumoDialogOpen(false);
      toast.success(`Versão ${atualizado.versao_atual} salva.`);
      onAlterado?.(atualizado);
    } catch (e) {
      toast.error(e.message || 'Falha ao salvar o documento.');
    } finally {
      setSalvando(false);
    }
  };

  const handleConfirmarRestaurar = async () => {
    if (restaurarAlvo == null) return;
    setRestaurando(true);
    try {
      const atualizado = await contratoDocumentoService.restaurarVersao(documento.id, restaurarAlvo, operadorId);
      setDocumento(atualizado);
      setConteudoEditado(atualizado.conteudo_html || '');
      setUltimaSalvaEm(atualizado.executado_em || new Date().toISOString());
      await carregarVersoes(documento.id);
      toast.success(`Versão ${restaurarAlvo} restaurada como Versão ${atualizado.versao_atual}.`);
      onAlterado?.(atualizado);
    } catch (e) {
      toast.error(e.message || 'Falha ao restaurar a versão.');
    } finally {
      setRestaurando(false);
      setRestaurarAlvo(null);
    }
  };

  const handleNavegarEstrutura = (indice) => {
    const container = editorRef.current?.getContainer();
    if (!container) return;
    const headings = container.querySelectorAll('.ProseMirror h1, .ProseMirror h2, .ProseMirror h3');
    headings[indice]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // ── Revisão e Colaboração (Bloco D.6) — comentário/sugestão/marcador ─────
  // Persistência leve: nunca cria versão nova (comentário/checklist são
  // metadados de revisão, não conteúdo do contrato — ver contratoDocumentoService.js).
  const gerarIdAnotacao = () => (window.crypto?.randomUUID ? window.crypto.randomUUID() : `rev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const persistirRevisao = async (revisaoAtualizada) => {
    setDocumento((d) => ({ ...d, manifesto_documento: { ...(d.manifesto_documento || {}), revisao: revisaoAtualizada } }));
    try {
      await contratoDocumentoService.atualizarRevisao(documento.id, revisaoAtualizada);
    } catch (e) {
      toast.error(e.message || 'Falha ao salvar a revisão.');
    }
  };

  const handleNovaAnotacao = (tipo, texto, marcador) => {
    if (!editorRef.current?.hasSelection()) {
      toast.error('Selecione um trecho do texto antes de anotar.');
      return;
    }
    const id = gerarIdAnotacao();
    const trecho = editorRef.current.applyRevisaoMark({ id, tipo, status: 'aberto' });
    if (trecho == null) { toast.error('Não foi possível aplicar a anotação.'); return; }
    const novaAnotacao = {
      id, tipo, status: 'aberto', trecho,
      texto: tipo === 'marcador' ? marcador : texto,
      autor: operadorId, data: new Date().toISOString(),
    };
    persistirRevisao({ ...revisao, comentarios: [novaAnotacao, ...revisao.comentarios] });
    toast.success(`${TIPO_ANOTACAO_LABEL[tipo]} adicionado(a).`);
  };

  const handleToggleStatusAnotacao = (id) => {
    const atual = revisao.comentarios.find((c) => c.id === id);
    if (!atual) return;
    const novoStatus = atual.status === 'resolvido' ? 'aberto' : 'resolvido';
    editorRef.current?.updateRevisaoStatus(id, novoStatus);
    persistirRevisao({ ...revisao, comentarios: revisao.comentarios.map((c) => c.id === id ? { ...c, status: novoStatus } : c) });
  };

  const handleRemoverAnotacao = (id) => {
    editorRef.current?.removeRevisaoMark(id);
    persistirRevisao({ ...revisao, comentarios: revisao.comentarios.filter((c) => c.id !== id) });
  };

  const handleToggleChecklist = (chave) => {
    const novoChecklist = { ...revisao.checklist, [chave]: !revisao.checklist[chave] };
    persistirRevisao({ ...revisao, checklist: novoChecklist });
  };

  // ── Fluxo de Aprovação / Workflow Jurídico (Bloco D.6.../D.7) ────────────
  const handleTransicionarStatus = async (novoStatus, observacoes) => {
    try {
      const atualizado = await contratoDocumentoService.transicionarStatus(documento.id, novoStatus, {
        usuario: operadorId,
        origem: 'manual',
        observacoes,
      });
      setDocumento(atualizado);
      toast.success(`Documento avançou para "${ESTADOS_WORKFLOW_LABEL[novoStatus]}".`);
      onAlterado?.(atualizado);
    } catch (e) {
      toast.error(e.message || 'Falha ao transicionar o estado do documento.');
    }
  };

  const handleAtualizarAprovacaoArea = async (area, dados) => {
    try {
      const atualizado = await contratoDocumentoService.atualizarAprovacao(documento.id, area, dados);
      setDocumento(atualizado);
      toast.success(`Aprovação de ${AREAS_APROVACAO_LABEL[area]} atualizada.`);
      onAlterado?.(atualizado);
    } catch (e) {
      toast.error(e.message || 'Falha ao atualizar a aprovação.');
    }
  };

  // ── Indicador de salvamento (item 8) ────────────────────────────────────
  let statusSalvamento;
  if (salvando) {
    statusSalvamento = <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" /> Salvando...</span>;
  } else if (sujo) {
    statusSalvamento = <span className="flex items-center gap-1.5 text-xs text-amber-600"><Circle className="h-2.5 w-2.5 fill-current" /> Alterações não salvas</span>;
  } else if (ultimaSalvaEm) {
    statusSalvamento = <span className="flex items-center gap-1.5 text-xs text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5" /> Salvo{fmtRelativo(ultimaSalvaEm) ? ` · ${fmtRelativo(ultimaSalvaEm)}` : ''}</span>;
  } else {
    statusSalvamento = null;
  }

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-hidden flex flex-col">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="shrink-0 bg-background/95 backdrop-blur border-b px-4 sm:px-8 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-sm font-semibold">Editor Contratual — {contrato?.numero || 'Contrato'}</p>
          <p className="text-xs text-muted-foreground">Documento vivo · Versão {documento.versao_atual || 1}</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {statusSalvamento}
          <Badge
            tone={readOnly ? 'neutral' : 'positive'}
            icon={readOnly ? <Lock className="h-2.5 w-2.5" /> : <Workflow className="h-2.5 w-2.5" />}
          >
            {readOnly ? 'Congelado' : `${ESTADOS_WORKFLOW_LABEL[documento.status] || 'Rascunho'} — editável`}
          </Badge>
          <Button
            variant="outline" size="compact"
            onClick={() => setModoVisualizacao((m) => m === 'preview' ? 'editor' : 'preview')}
            title="Renderiza o documento sem as anotações de revisão — somente leitura"
          >
            {modoVisualizacao === 'preview' ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} Visualizar Documento Final
          </Button>
          <Button
            variant="outline" size="compact"
            onClick={() => setModoVisualizacao((m) => m === 'split' ? 'editor' : 'split')}
            title="Editor e Preview lado a lado"
          >
            <Columns2 className="h-3.5 w-3.5" /> Modo Dividido
          </Button>
          <Button variant="outline" size="compact" onClick={() => setPainelAberto((v) => !v)}>
            {painelAberto ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />} Painel do Documento
          </Button>
          {!readOnly && (
            <Button variant="primary" size="compact" onClick={handleAbrirSalvar} disabled={!sujo || salvando}>
              <Save className="h-3.5 w-3.5" /> Salvar
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={handleFechar} title="Fechar" aria-label="Fechar"><X className="h-4 w-4" /></Button>
        </div>
      </div>

      {/* ── Corpo: editor + painel lateral recolhível ────────────────────── */}
      <div className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 overflow-auto p-4 sm:p-8">
          {modoVisualizacao === 'preview' && (
            <div className="max-w-4xl mx-auto">
              <p className="text-[11px] text-muted-foreground mb-2 flex items-center gap-1.5"><Eye className="h-3 w-3" /> Documento Final — somente leitura, sem anotações de revisão.</p>
              <RichTextEditor value={previewHtml} readOnly minHeight={600} />
            </div>
          )}
          {modoVisualizacao === 'split' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-full">
              <div>
                <p className="text-[11px] text-muted-foreground mb-2">Editor</p>
                <RichTextEditor ref={editorRef} value={conteudoEditado} onChange={setConteudoEditado} placeholders={[]} showPlaceholderPanel={false} readOnly={readOnly} minHeight={560} />
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground mb-2 flex items-center gap-1.5"><Eye className="h-3 w-3" /> Preview (Documento Final)</p>
                <RichTextEditor value={previewHtml} readOnly minHeight={560} />
              </div>
            </div>
          )}
          {modoVisualizacao === 'editor' && (
            <div className="max-w-4xl mx-auto">
              <RichTextEditor
                ref={editorRef}
                value={conteudoEditado}
                onChange={setConteudoEditado}
                placeholders={[]}
                showPlaceholderPanel={false}
                readOnly={readOnly}
                minHeight={600}
              />
            </div>
          )}
        </div>

        {/* Responsividade (item 9): coluna fixa em telas largas, drawer sobreposto em telas estreitas */}
        {painelAberto && (
          <div className="w-full sm:w-96 shrink-0 border-l bg-background flex overflow-hidden fixed sm:static inset-0 sm:inset-auto z-20 sm:z-auto">
            {/* Rail de abas */}
            <div className="w-12 shrink-0 border-r bg-muted/20 flex flex-col items-center py-2 gap-1">
              {ABAS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => setAbaAtiva(id)}
                  className={`p-2 rounded ${abaAtiva === id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
              {/* Fechar drawer em telas estreitas */}
              <button type="button" className="sm:hidden mt-auto p-2 rounded text-muted-foreground hover:bg-muted" onClick={() => setPainelAberto(false)} title="Fechar painel">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Conteúdo da aba */}
            <div className="flex-1 overflow-hidden flex flex-col">
              <div className="p-2 border-b bg-muted/30 shrink-0">
                <p className="text-xs font-semibold text-muted-foreground">{ABAS.find((a) => a.id === abaAtiva)?.label}</p>
              </div>
              <div className="flex-1 overflow-y-auto">
                {abaAtiva === 'estrutura' && <AbaEstrutura itens={estrutura} onNavegar={handleNavegarEstrutura} />}
                {abaAtiva === 'placeholders' && (
                  <AbaPlaceholders placeholders={placeholders} busca={buscaPlaceholder} onBusca={setBuscaPlaceholder} onInserir={(chave) => editorRef.current?.insertPlaceholder(chave)} />
                )}
                {abaAtiva === 'biblioteca' && (
                  <PainelBibliotecaComponentes tipoDocumento="contrato" onInserir={(html) => editorRef.current?.insertComponente(html)} />
                )}
                {abaAtiva === 'revisao' && (
                  <AbaRevisao
                    revisao={revisao}
                    readOnly={readOnly}
                    pendencias={pendencias}
                    onNovaAnotacao={handleNovaAnotacao}
                    onToggleStatus={handleToggleStatusAnotacao}
                    onRemover={handleRemoverAnotacao}
                    onToggleChecklist={handleToggleChecklist}
                  />
                )}
                {abaAtiva === 'fluxo' && (
                  <AbaFluxo
                    estadoAtual={documento.status}
                    historico={historicoTransicoes}
                    aprovacoes={aprovacoes}
                    readOnly={readOnly}
                    onTransicionar={handleTransicionarStatus}
                    onAtualizarAprovacao={handleAtualizarAprovacaoArea}
                  />
                )}
                {abaAtiva === 'informacoes' && <AbaInformacoes documento={documento} />}
                {abaAtiva === 'versoes' && (
                  <AbaVersoes versoes={versoes} carregando={carregandoVersoes} versaoAtual={documento.versao_atual} readOnly={readOnly} onRestaurar={setRestaurarAlvo} />
                )}
                {abaAtiva === 'manifesto' && <AbaManifesto documento={documento} />}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Dialog: resumo da alteração (obrigatório ao salvar) ──────────── */}
      <BaseModal
        isOpen={resumoDialogOpen}
        onClose={() => !salvando && setResumoDialogOpen(false)}
        title="Resumo da Alteração"
        description="Descreva em poucas palavras o que mudou nesta versão — fica registrado no histórico."
        footer={(
          <>
            <Button variant="outline" onClick={() => setResumoDialogOpen(false)} disabled={salvando}>Cancelar</Button>
            <Button variant="primary" onClick={handleConfirmarSalvar} disabled={salvando || !resumoTexto.trim()}>
              {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar Versão
            </Button>
          </>
        )}
      >
        <Textarea
          rows={3}
          placeholder='Ex.: "Alterado valor", "Removida cláusula", "Inserida cláusula de enfermagem", "Correção jurídica"...'
          value={resumoTexto}
          onChange={(e) => setResumoTexto(e.target.value)}
          autoFocus
        />
      </BaseModal>

      {/* ── Confirmação: restaurar versão anterior ───────────────────────── */}
      <BaseConfirmDialog
        isOpen={restaurarAlvo != null}
        onClose={() => !restaurando && setRestaurarAlvo(null)}
        onConfirm={handleConfirmarRestaurar}
        title={`Restaurar Versão ${restaurarAlvo}?`}
        description={`O conteúdo da Versão ${restaurarAlvo} vira a Versão ${(documento.versao_atual || 1) + 1} — o histórico atual (1 a ${documento.versao_atual || 1}) é preservado, nada é sobrescrito.`}
        confirmLabel="Restaurar"
        loadingLabel="Restaurando..."
        loading={restaurando}
        variant="default"
      />
    </div>
  );
};

export default ContratoDocumentoEditorModal;
