/**
 * BibliotecaComponentesPage.jsx — BIBLIOTECA CORPORATIVA DOCUMENTAL.
 *
 * Rota: /biblioteca-componentes
 *
 * CRUD administrativo dos componentes reutilizáveis (cláusulas, blocos,
 * seções, tabelas, checklists, quadros, assinaturas, rodapés, cabeçalhos,
 * avisos, callouts, cronogramas, quadros financeiros/assistenciais,
 * componentes jurídicos) que alimentam o painel de inserção com 1 clique
 * disponível no Editor de Modelos (`TemplateFormModal`) e no Editor
 * Contratual (`ContratoDocumentoEditorModal`) — mesmo componente
 * (`PainelBibliotecaComponentes`), duas telas diferentes.
 *
 * Fonte única de componentes reutilizáveis de TODA a plataforma documental
 * (Propostas, Contratos, Aditivos, Distratos, Atas, PAD, Evoluções,
 * Relatórios, Memorandos, RH, Financeiro, Administrativo, ISA) — ver
 * ADR-008. Por isso mora fora do módulo `/contratos` e usa
 * `categorias_documento` (a mesma categorização de Templates) como eixo de
 * filtro principal, além do filtro por "Aplicável em".
 */
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import { ActionBar, PrimaryActionButton, SecondaryActionButton } from '@/components/ui/action-bar';
import { TableToolbar } from '@/components/ui/TableToolbar';
import { BaseTable } from '@/components/ui/BaseTable';
import { Badge, Button, SearchInput, Select } from '@/design-system';
import { Loader2, Plus, Library, Pencil, Power, PowerOff, History, ShieldAlert, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useCategorias } from '@/hooks/useCategorias';
import PageLayout from '@/components/PageLayout';
import ComponenteBibliotecaFormModal from '@/components/ComponenteBibliotecaFormModal';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import BaseModal from '@/components/BaseModal';
import * as componentesDocumentaisService from '@/services/componentesDocumentaisService';
import {
  TIPOS_COMPONENTE, TIPOS_COMPONENTE_LABEL,
  TIPOS_DOCUMENTO_APLICAVEL, TIPOS_DOCUMENTO_APLICAVEL_LABEL,
} from '@/services/componentesDocumentaisService';

const fmtDataHora = (d) => d ? new Date(d).toLocaleString('pt-BR') : '-';

const EmptyState = () => (
  <div className="w-full py-16 text-muted-foreground">
    <div className="flex flex-col items-center gap-1">
      <Library className="h-10 w-10 opacity-25 mb-2" />
      <span className="text-sm">Nenhum componente cadastrado.</span>
      <span className="text-xs opacity-75">Crie o primeiro componente reutilizável da Biblioteca.</span>
    </div>
  </div>
);

const BibliotecaComponentesPage = () => {
  const navigate = useNavigate();
  const { categorias, porId: categoriasPorId } = useCategorias();

  const [componentes, setComponentes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('todos');
  const [categoriaFiltro, setCategoriaFiltro] = useState('todas');
  const [aplicavelFiltro, setAplicavelFiltro] = useState('todos');

  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [alternarAlvo, setAlternarAlvo] = useState(null); // componente a ativar/desativar
  const [alternando, setAlternando] = useState(false);
  const [versoesAberto, setVersoesAberto] = useState(null); // componente cujas versões estão sendo vistas
  const [versoes, setVersoes] = useState([]);
  const [carregandoVersoes, setCarregandoVersoes] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const lista = await componentesDocumentaisService.listar({
        tipo: tipoFiltro === 'todos' ? undefined : tipoFiltro,
        categoriaId: categoriaFiltro === 'todas' ? undefined : categoriaFiltro,
        aplicavelEm: aplicavelFiltro === 'todos' ? undefined : aplicavelFiltro,
        busca,
        apenasAtivos: false,
      });
      setComponentes(lista);
    } catch (e) {
      toast.error('Falha ao carregar a Biblioteca Corporativa Documental.');
      setComponentes([]);
    } finally {
      setCarregando(false);
    }
  }, [tipoFiltro, categoriaFiltro, aplicavelFiltro, busca]);

  useEffect(() => { const t = setTimeout(carregar, 250); return () => clearTimeout(t); }, [carregar]);

  // DS-022 FASE 2 (2026-08-03): headerActions extraído para constante local
  // (antes era inline dentro da chamada de usePageHeader()) — mesmo JSX,
  // sem nenhuma mudança de comportamento. `title`/`subtitle`/`icon` viram
  // props de `<PageLayout>` (ver `return` abaixo). Sem `headerActionsVersion`
  // — conteúdo estático, já confirmado desnecessário na auditoria da FASE 1.
  //
  // BOTÃO "VOLTAR" (2026-07-24, pedido explícito do usuário, reorganização
  // de navegação): "Biblioteca" saiu do menu lateral (`lib/menuConfig.js`)
  // — o único ponto de entrada agora é o botão homônimo no cabeçalho de
  // "Modelos" (`DocumentStudioPage.jsx`). Sem uma entrada própria na
  // Sidebar, não havia como voltar sem depender do botão "Voltar" do
  // navegador — adicionado este `SecondaryActionButton` que navega de
  // volta para `/document-studio`, mesmo padrão (`useNavigate`) já usado
  // no botão "Biblioteca" que trouxe o usuário até aqui.
  const headerActionsNode = (
    <ActionBar
      secondary={
        <SecondaryActionButton onClick={() => navigate('/document-studio')}>
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </SecondaryActionButton>
      }
      primary={
        <PrimaryActionButton icon={Plus} onClick={() => { setEditando(null); setFormAberto(true); }}>
          Novo Componente
        </PrimaryActionButton>
      }
    />
  );

  const abrirVersoes = async (componente) => {
    setVersoesAberto(componente);
    setCarregandoVersoes(true);
    try {
      setVersoes(await componentesDocumentaisService.buscarVersoes(componente.id));
    } catch {
      setVersoes([]);
    } finally {
      setCarregandoVersoes(false);
    }
  };

  const confirmarAlternarAtivo = async () => {
    if (!alternarAlvo) return;
    setAlternando(true);
    try {
      await componentesDocumentaisService.alternarAtivo(alternarAlvo.id, !alternarAlvo.ativo);
      toast.success(`Componente ${alternarAlvo.ativo ? 'desativado' : 'ativado'}.`);
      setAlternarAlvo(null);
      carregar();
    } catch (e) {
      toast.error(e.message || 'Falha ao alterar o status do componente.');
    } finally {
      setAlternando(false);
    }
  };

  return (
    // DS-022 FASE 2 (2026-08-03): migrado de usePageHeader() direto para
    // PageLayout — arquitetura oficial única. `p-6` removido (redundante —
    // PageLayout já aplica `px-6 pt-4 pb-6`); `space-y-4` preservado.
    <>
      <Helmet>
        <title>Biblioteca de Componentes</title>
      </Helmet>

      <PageLayout
      // EPIC-022 Fase 2 (conclusão) — rótulo alinhado ao item de menu
      // "Biblioteca" da Central de Documentos (só nomenclatura/navegação).
      title="Biblioteca"
      icon={Library}
      subtitle="Componentes e recursos reutilizáveis dos documentos."
      headerActions={headerActionsNode}
    >
    <div className="space-y-4">
      {/* 2026-07-30 (a pedido do usuário — screenshot da tela "Biblioteca"):
          era um `flex` com um `<Input>`+ícone manual (`flex-1 max-w-sm`) ao
          lado de 3 `<Select>` de largura fixa (`w-56`) — sem grade, o espaço
          sobrando era distribuído de forma desigual entre os 4 campos,
          produzindo vãos grandes e irregulares. Mesma correção já aplicada
          hoje em Contratos/Anexos/Escala/Modelos: `SearchInput` (ganha o "x"
          nativo de limpar) + grade fixa de 4 colunas, todos do mesmo
          tamanho. */}
      <TableToolbar columns={4}>
        <SearchInput value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar componente..." />
        <Select value={tipoFiltro} onChange={setTipoFiltro}>
            <Select.Option value="todos">Todos os tipos</Select.Option>
            {TIPOS_COMPONENTE.map((t) => <Select.Option key={t} value={t}>{TIPOS_COMPONENTE_LABEL[t]}</Select.Option>)}
        </Select>
        <Select value={categoriaFiltro} onChange={setCategoriaFiltro}>
            <Select.Option value="todas">Todas as categorias</Select.Option>
            {categorias.map((c) => <Select.Option key={c.id} value={c.id}>{c.nome}</Select.Option>)}
        </Select>
        <Select value={aplicavelFiltro} onChange={setAplicavelFiltro}>
            <Select.Option value="todos">Aplicável em: todos</Select.Option>
            {TIPOS_DOCUMENTO_APLICAVEL.map((t) => <Select.Option key={t} value={t}>{TIPOS_DOCUMENTO_APLICAVEL_LABEL[t]}</Select.Option>)}
        </Select>
      </TableToolbar>

      {carregando ? (
        <div className="w-full py-16 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : componentes.length === 0 ? (
        <EmptyState />
      ) : (
        // DS-017: `<table>` nativa e wrapper manual (`rounded-lg border`,
        // sem tokens do DS Card) substituídos por `BaseTable` não-`bare` —
        // este bloco só renderiza quando já há dados (loading/empty são
        // tratados acima, fora da tabela), então o wrapper próprio do
        // BaseTable (`rounded-ds-card border border-ds-card-border
        // bg-ds-card-bg overflow-x-auto`) pode substituir o `<div>` manual
        // sem mudança estrutural (nenhum outro conteúdo divide a caixa).
        <BaseTable>
          <BaseTable.Header>
            <BaseTable.Row className="bg-muted/40">
              <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Código</BaseTable.Head>
              <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Nome</BaseTable.Head>
              <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Tipo</BaseTable.Head>
              <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Categoria</BaseTable.Head>
              <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Tags</BaseTable.Head>
              <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Versão</BaseTable.Head>
              <BaseTable.Head className="text-left py-2.5 px-4 font-medium text-muted-foreground text-xs">Status</BaseTable.Head>
              <BaseTable.Head className="text-right py-2.5 px-4 font-medium text-muted-foreground text-xs">Ações</BaseTable.Head>
            </BaseTable.Row>
          </BaseTable.Header>
          <BaseTable.Body>
            {componentes.map((c) => (
              <BaseTable.Row key={c.id} className="hover:bg-muted/40 transition-colors">
                <BaseTable.Cell className="py-3 px-4 font-mono text-xs text-muted-foreground">{c.codigo || '—'}</BaseTable.Cell>
                <BaseTable.Cell className="py-3 px-4">
                  <div className="flex items-center gap-1.5">
                    <p className="font-medium">{c.nome}</p>
                    {c.obrigatorio && <Badge tone="neutral" icon={<ShieldAlert className="h-3 w-3" />}>Obrigatório</Badge>}
                  </div>
                  {c.descricao && <p className="text-xs text-muted-foreground truncate max-w-xs">{c.descricao}</p>}
                </BaseTable.Cell>
                <BaseTable.Cell className="py-3 px-4"><Badge tone="neutral">{TIPOS_COMPONENTE_LABEL[c.tipo] || c.tipo}</Badge></BaseTable.Cell>
                <BaseTable.Cell className="py-3 px-4 text-muted-foreground">{categoriasPorId[c.categoria_id]?.nome || '—'}</BaseTable.Cell>
                <BaseTable.Cell className="py-3 px-4">
                  <div className="flex flex-wrap gap-1">
                    {(c.tags || []).slice(0, 3).map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}
                  </div>
                </BaseTable.Cell>
                <BaseTable.Cell className="py-3 px-4 text-muted-foreground">
                  <button type="button" className="flex items-center gap-1 hover:text-primary hover:underline" onClick={() => abrirVersoes(c)}>
                    <History className="h-3 w-3" /> v{c.versao_atual || 1}
                  </button>
                </BaseTable.Cell>
                <BaseTable.Cell className="py-3 px-4">
                  <Badge tone={c.ativo ? 'positive' : 'neutral'}>
                    {c.ativo ? 'Ativo' : 'Inativo'}
                  </Badge>
                </BaseTable.Cell>
                <BaseTable.Cell className="py-3 px-4">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" title="Editar" aria-label="Editar" onClick={() => { setEditando(c); setFormAberto(true); }}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" title={c.ativo ? 'Desativar' : 'Ativar'} aria-label={c.ativo ? 'Desativar' : 'Ativar'} onClick={() => setAlternarAlvo(c)}>
                      {c.ativo ? <PowerOff className="h-4 w-4 text-muted-foreground" /> : <Power className="h-4 w-4 text-emerald-600" />}
                    </Button>
                  </div>
                </BaseTable.Cell>
              </BaseTable.Row>
            ))}
          </BaseTable.Body>
        </BaseTable>
      )}

      <ComponenteBibliotecaFormModal
        isOpen={formAberto}
        onClose={() => setFormAberto(false)}
        onSuccess={carregar}
        initialData={editando}
      />

      <BaseConfirmDialog
        isOpen={!!alternarAlvo}
        onClose={() => !alternando && setAlternarAlvo(null)}
        onConfirm={confirmarAlternarAtivo}
        title={alternarAlvo?.ativo
          ? (alternarAlvo?.obrigatorio ? 'Desativar componente OBRIGATÓRIO?' : 'Desativar componente?')
          : 'Ativar componente?'}
        description={alternarAlvo?.ativo
          ? (alternarAlvo?.obrigatorio
              ? 'Este componente está marcado como OBRIGATÓRIO (ex.: LGPD, cláusula legal, rodapé institucional). Confirme que você tem autorização administrativa antes de desativá-lo — documentos que já o usaram não são afetados.'
              : 'O componente deixa de aparecer no painel de inserção dos editores — documentos que já o usaram não são afetados.')
          : 'O componente volta a aparecer no painel de inserção dos editores.'}
        confirmLabel={alternarAlvo?.ativo ? 'Desativar' : 'Ativar'}
        loadingLabel="Salvando..."
        loading={alternando}
        variant={alternarAlvo?.ativo ? 'destructive' : 'default'}
      />

      <BaseModal
        isOpen={!!versoesAberto}
        onClose={() => setVersoesAberto(null)}
        title={`Histórico de Versões — ${versoesAberto?.nome}`}
        description="Cada edição de conteúdo cria uma nova versão — o histórico nunca é sobrescrito."
        hideFooter
      >
        {carregandoVersoes ? (
          <div className="py-8 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : versoes.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">Nenhuma versão registrada ainda.</p>
        ) : (
          <div className="divide-y">
            {versoes.map((v) => (
              <div key={v.id} className="py-2.5">
                <p className="text-sm font-medium">Versão {v.versao}</p>
                <p className="text-xs text-muted-foreground">{v.resumo_alteracao || '—'}</p>
                <p className="text-[11px] text-muted-foreground">{v.autor || v.executado_por || '-'} · {fmtDataHora(v.created)}</p>
              </div>
            ))}
          </div>
        )}
      </BaseModal>
    </div>
    </PageLayout>
    </>
  );
};

export default BibliotecaComponentesPage;
