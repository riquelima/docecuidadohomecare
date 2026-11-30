/**
 * pages/DocumentStudioPage.jsx
 *
 * B13 - Fase 4A - Etapa 2: primeira UI React do Document Studio (o nucleo
 * do B12 - `lib/document-studio/` - era 100% headless ate esta sessao;
 * zero componentes em src/pages/src/components o consumiam - Bloqueio A do
 * B13_CUTOVER.md). Esta tela e NOVA, standalone (rota `/document-studio`) -
 * NAO substitui nem altera `GestaoDocumentosPage`/`TemplateFormModal`/
 * `RichTextEditor`/`DocumentoViewer`/`ContratoDocumentoEditorModal`
 * (proibido migrar consumidores nesta fase, ver B13_IMPLANTACAO_SDP.md
 * PROIBIDO). Existe para provar, com UI real, que o Template Registry
 * persistente + a fachada publica da SDP (`@/lib/sdp`) sao suficientes para
 * listar, visualizar, gerar, imprimir e exportar um documento - SEM tocar
 * HTML/template legado em nenhum momento.
 *
 * Import boundary (SC-ARQ-02 / CT-04): so importa `@/lib/sdp` (fachada) e
 * `@/lib/documentos-sdp/registry-persistencia` (wiring de implantacao, fora
 * de lib/sdp/) - nunca `@/lib/sdp/engine|dds|platform` diretamente, nunca
 * `@/lib/documentEngine`.
 *
 * Escopo desta entrega (MVP real, nao mockup): listar templates do Registry
 * persistente real (agrupados por categoria/estado); ver a arvore/catalogo
 * de um template; gerar um documento; preview HTML, impressao (Print
 * Engine) e exportacao HTML (Export Engine) via fachada.
 *
 * SDP CUTOVER FINAL · Etapa 3.1 (2026-07-22): o "input estruturado por
 * formulario", registrado acima como fora de escopo na entrega original,
 * foi implementado (`FormularioContextoAutomatico`, gerado a partir do
 * CATALOGO de cada template) — elimina a edicao manual do JSON do contexto
 * inteiro para o caso comum. Um toggle "JSON avancado" preserva o textarea
 * original para casos que o formulario ainda nao cobre bem.
 *
 * EPIC-021 — Reset da Baseline, Estágio 1 do gate do Document Studio
 * (`docs/architecture/document-platform/EPIC-021_DOCUMENT_STUDIO_GATE_PLANO_TECNICO.md`
 * §2): adicionado o botão "Novo Template" (`NovoTemplateModal.jsx`), que
 * cria um template SDP em `rascunho` pela interface, sem depender de script
 * ou migration — primeira operação de ESCRITA de ciclo de vida de template
 * que esta página passa a oferecer (até aqui, só listar/gerar/imprimir/
 * exportar). Continua consumindo exclusivamente a fachada pública + o hook
 * já existente (`useSdpTemplateRegistry`, agora estendido com `criarTemplate`).
 *
 * EPIC-021 — Estágio 2 do gate (2026-07-23, Design Review v2 aprovada em
 * `docs/architecture/document-platform/
 * EPIC-021_DOCUMENT_STUDIO_GATE_ESTAGIO2_DESIGN_REVIEW.md`): botão "Editar"
 * na coluna de detalhe abre `TemplateEditorPanel` (editor estrutural TipTap
 * sobre a Edit Projection, `lib/document-studio/projecao.js`) em tela cheia
 * — permite criar/editar/publicar/arquivar/consultar histórico de um
 * template inteiramente pela UI. Este componente continua sem importar
 * `lib/sdp/{engine,platform}` diretamente (CT-04) — a edição em si é
 * responsabilidade exclusiva de `TemplateEditorPanel`, que recebe as
 * operações do hook por props (mesmo padrão já usado por `NovoTemplateModal`).
 *
 * Única tela documental do sistema — não existe "Publicações" nem qualquer
 * outra tela/módulo paralelo. Os 6 perfis com acesso (`ROUTE_ROLES['/document-studio']`,
 * `lib/roles.js`) usam exatamente esta tela; o que cada um pode fazer é
 * decidido por `capacidadesModelos(role)` (mesmo arquivo) — gestão completa
 * (criar/editar/versionar/publicar/arquivar) exclusiva de admin/coordenacao/rh,
 * consulta (catálogo, versão/estado, preview) para financeiro/comercial/
 * enfermagem. Nenhum botão aparece desabilitado — o que o perfil não pode
 * usar simplesmente não é renderizado. Consolidação e homologação de RBAC
 * documental encerradas (CONSOLIDATION-003, 2026-08-02); mudanças futuras
 * aqui são evolução funcional, não migração.
 */
import React, { useEffect, useState, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import { Button, Badge, SearchInput, Textarea, Checkbox, Alert, AlertTitle, AlertDescription, ExportButton } from '@/design-system';
import { SecondaryActionButton, PrimaryActionButton } from '@/components/ui/action-bar';
import { Loader2, RefreshCw, FileText, AlertTriangle, Play, Download, Plus, Pencil, Library, History } from 'lucide-react';
import { toast } from 'sonner';
import PageLayout from '@/components/PageLayout';
import { useAuth } from '@/contexts/AuthContext';
import { capacidadesModelos } from '@/lib/roles';
import { useSdpTemplateRegistry } from '@/hooks/useSdpTemplateRegistry';
import FormularioContextoAutomatico from '@/components/document-studio/FormularioContextoAutomatico.jsx';
import NovoTemplateModal from '@/components/document-studio/NovoTemplateModal.jsx';
import TemplateEditorPanel from '@/components/document-studio/TemplateEditorPanel.jsx';
import HistoricoTemplateDialog from '@/components/document-studio/HistoricoTemplateDialog.jsx';
// CORREÇÃO — ORDENAÇÃO ALFABÉTICA DEFINITIVA (2026-09-01): decisão de
// produto revista — a lista de modelos desta coluna não deve mais agrupar
// por categoria (`agruparTemplatesPorCategoria`, usado de 2026-08-26 até
// aqui). Passa a usar `ordenarModelosDocumentos` — lista ÚNICA, plana,
// alfabética por nome. Nenhuma alteração em criação/publicação/Registry/
// Matriz/permissões — só apresentação/ordenação da lista.
import { ordenarModelosDocumentos } from '@/lib/documentos-sdp/taxonomia/index.js';

// Wave 6 (Fase 1) — mapeamento mecânico cor→tone deste vocabulário LOCAL de
// 3 estados (publicado/rascunho/arquivado), distinto de ESTADOS_METADATA e
// de WORKFLOW_ESTADOS_ANEXO — fusão é Fase 2, pendente validação de negócio.
const ESTADO_BADGE = {
  publicado: 'positive',
  rascunho: 'attention',
  arquivado: 'neutral',
};

export default function DocumentStudioPage() {
  const navigate = useNavigate();
  const { role } = useAuth();
  // Única fonte de verdade de "o que
  // este perfil pode fazer em Modelos" (ver `lib/roles.js`). `gerenciar` =
  // admin/coordenacao/rh (idêntico ao que já podiam antes desta wave);
  // `verVersoes`/`preview` cobrem financeiro/comercial/enfermagem, que
  // antes só tinham a extinta tela "Publicações".
  const cap = useMemo(() => capacidadesModelos(role), [role]);
  const {
    templates, templatesAtivos, carregando, erro, hidratado, carregar, gerar, previsualizar, imprimir, exportar,
    criarTemplate, abrirParaEdicao, salvarEdicao, publicarTemplate, arquivarTemplate, historicoTemplate,
  } = useSdpTemplateRegistry();
  const [selecionado, setSelecionado] = useState(null);
  const [novoTemplateAberto, setNovoTemplateAberto] = useState(false);
  const [modoEditor, setModoEditor] = useState(false);
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [contextoJson, setContextoJson] = useState('{}');
  const [gerando, setGerando] = useState(false);
  const [resultado, setResultado] = useState(null); // { arvore, html }
  const [erroGeracao, setErroGeracao] = useState(null);
  const [busca, setBusca] = useState('');
  // SDP CUTOVER FINAL · Etapa 2 (2026-07-22) — BUG FIX: `templates` (hook)
  // lista TODOS os estados; `templatesAtivos` (hook) já vem sem "arquivado" —
  // esta tela é a ferramenta de diagnóstico para quem gerencia, então
  // oferece as duas, com toggle (padrão: oculto, e exclusivo de
  // `cap.gerenciar` — ver abaixo); quem só consulta nunca precisa ver
  // arquivados.
  const [mostrarArquivados, setMostrarArquivados] = useState(false);
  // SDP CUTOVER FINAL · Etapa 3.1 (2026-07-22) — Form Renderer genérico:
  // `modoJson` (padrão: false) alterna entre o formulário automático
  // (`contextoFormulario`/`errosFormulario`, preenchido por
  // `FormularioContextoAutomatico`) e o textarea de JSON cru original
  // (`contextoJson`), mantido como via de escape para casos que o
  // formulário ainda não cobre bem.
  const [modoJson, setModoJson] = useState(false);
  const [contextoFormulario, setContextoFormulario] = useState({});
  const [errosFormulario, setErrosFormulario] = useState([]);

  // DS-022 FASE 2 (2026-08-03): headerActions extraído para constante local
  // (antes era inline dentro da chamada de usePageHeader()) — mesmo JSX,
  // mesma lógica RBAC-condicional (cap.gerenciar), sem nenhuma mudança de
  // comportamento. `title`/`subtitle`/`icon` viram props de `<PageLayout>`
  // (ver `return` abaixo). `headerActionsVersion` continua deliberadamente
  // AUSENTE — não foi passado antes desta migração, então não é adicionado
  // agora (fora do escopo desta Wave alterar isso).
  //
  // Histórico preservado (comentários originais de 2026-07-17 a 2026-08-01):
  // rótulo de navegação é "Modelos" (não "Estúdio de Docs."/"Document
  // Studio", nomes anteriores). REORGANIZAÇÃO DE NAVEGAÇÃO (2026-07-24,
  // pedido explícito do usuário — "eliminar páginas intermediárias... NÃO
  // criar novas páginas/abas/submenus"): item de menu "Biblioteca"
  // (`/biblioteca-componentes`) removido da Sidebar (ver `lib/menuConfig.js`)
  // — a tela em si não foi tocada, só ganhou este botão de navegação aqui.
  // Ordem pedida explicitamente: Biblioteca, Atualizar, Novo Modelo (da
  // esquerda para a direita). "Biblioteca" e "Novo Modelo" só renderizam
  // para `cap.gerenciar` (admin/coordenacao/rh); "Atualizar" continua para
  // todos (ação de leitura, útil também para quem só consulta).
  const headerActionsNode = (
    <>
      {cap.gerenciar && (
        <SecondaryActionButton onClick={() => navigate('/biblioteca-componentes')}>
          <Library className="h-4 w-4" />
          Biblioteca
        </SecondaryActionButton>
      )}
      {/* BTN-STD-001 (2026-08-01): padrão definitivo de "Atualizar" passa a
          ser o Button oficial do DS (variant="outline"), igual ao usado em
          Anexos/Agenda de Eventos — não mais SecondaryActionButton com
          spinner manual. AUDITORIA DE TESTES (2026-08-03): esta migração
          estava documentada acima (comentário de 2026-07-24) mas nunca
          tinha sido de fato aplicada aqui — causa raiz de
          btnstd001.atualizarButtonPadrao.consolidation.test.js falhando
          para esta página. */}
      <Button
        variant="outline"
        onClick={() => carregar().catch((e) => toast.error(e.message))}
        loading={carregando}
        loadingLabel="Atualizando"
        iconStart={<RefreshCw className="h-4 w-4" />}
      >
        Atualizar
      </Button>
      {cap.gerenciar && (
        <PrimaryActionButton onClick={() => setNovoTemplateAberto(true)}>
          <Plus className="h-4 w-4" />
          Novo Modelo
        </PrimaryActionButton>
      )}
    </>
  );

  useEffect(() => {
    carregar().catch(() => { /* erro já fica no estado `erro` do hook */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const templatesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const visiveis = mostrarArquivados ? templates : templatesAtivos;
    if (!termo) return visiveis;
    return visiveis.filter((t) => t.codigo.toLowerCase().includes(termo) || t.nome.toLowerCase().includes(termo) || t.categoria.toLowerCase().includes(termo));
  }, [templates, templatesAtivos, busca, mostrarArquivados]);

  const totalArquivados = useMemo(() => templates.filter((t) => t.estado === 'arquivado').length, [templates]);

  // CORREÇÃO — ORDENAÇÃO ALFABÉTICA DEFINITIVA (2026-09-01): substitui o
  // agrupamento por categoria (`gruposPorCategoria`/
  // `agruparTemplatesPorCategoria`, 2026-08-26 a 2026-09-01) por uma lista
  // ÚNICA, plana, alfabética por nome — decisão de produto revista: esta
  // coluna não deve mais separar visualmente por categoria.
  const modelosOrdenados = useMemo(
    () => ordenarModelosDocumentos(templatesFiltrados),
    [templatesFiltrados],
  );

  async function handleCriarTemplate(definicao) {
    const registro = await criarTemplate(definicao);
    // Seleciona o template recém-criado — o próprio `criarTemplate` já
    // recarrega a lista (hook), então `registro` aqui é o item real do
    // Registry persistente, não um placeholder otimista.
    selecionarTemplate(registro);
    return registro;
  }

  function selecionarTemplate(t) {
    setSelecionado(t);
    setModoEditor(false);
    setResultado(null);
    setErroGeracao(null);
    setContextoJson('{}');
    setContextoFormulario({});
    setErrosFormulario([]);
  }

  /** Callback do editor (Salvar/Publicar/Arquivar) — atualiza o item selecionado com o registro real devolvido pelo Registry persistente (a lista já foi recarregada pelo hook). */
  function handleTemplateEditorSalvo(registroAtualizado) {
    setSelecionado(registroAtualizado);
  }

  async function handleGerar() {
    if (!selecionado) return;
    setGerando(true);
    setErroGeracao(null);
    setResultado(null);
    try {
      // SDP CUTOVER FINAL · Etapa 3.1 (2026-07-22): fonte do contexto depende
      // do modo ativo — `modoJson` (fallback, textarea original) ou o
      // formulário automático (`contextoFormulario`, já um objeto pronto,
      // sem necessidade de JSON.parse). Erros de parsing de campos
      // array-json do formulário (`errosFormulario`) bloqueiam a geração
      // aqui, com a mesma mensagem clara que o usuário já vê no formulário.
      if (!modoJson && errosFormulario.length > 0) {
        throw new Error(errosFormulario.map((e) => e.mensagem).join('; '));
      }
      const contexto = modoJson ? JSON.parse(contextoJson || '{}') : contextoFormulario;
      const gerado = gerar(selecionado.id, contexto);
      const { html } = previsualizar(gerado.arvore);
      setResultado({ arvore: gerado.arvore, html });
      // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: "Registry" removido do texto
      // visível ao usuário (toast) — comportamento inalterado.
      toast.success('Documento gerado com sucesso.');
    } catch (e) {
      setErroGeracao(e.message || String(e));
      toast.error('Falha ao gerar: ' + (e.message || String(e)));
    } finally {
      setGerando(false);
    }
  }

  function handleImprimir() {
    if (!resultado) return;
    try {
      const impresso = imprimir(resultado.arvore);
      toast.success('Composição de impressão gerada.');
      console.log('[document-studio] impresso:', impresso);
    } catch (e) {
      toast.error('Falha ao imprimir: ' + e.message);
    }
  }

  function handleExportar() {
    if (!resultado) return;
    try {
      const exportado = exportar(resultado.arvore, 'html');
      const blob = new Blob([exportado.conteudo || exportado.html || String(exportado)], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selecionado.codigo}.html`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Exportado (HTML autocontido).');
    } catch (e) {
      toast.error('Falha ao exportar: ' + e.message);
    }
  }

  return (
    // DS-022 FASE 2 (2026-08-03): migrado de usePageHeader() direto para
    // PageLayout — arquitetura oficial única (DS-022_HEADER_PAGE_STANDARD.md
    // §1: só "Página pública" e "Workspace" são exceções formais; esta
    // página não é nenhuma das duas, então deve usar PageLayout). `fillHeight`
    // (ver JSDoc em PageLayout.jsx): esta é uma UI de 3 colunas que precisa
    // preencher 100% da altura de <main> com padding próprio (p-4/gap-4,
    // diferente do padrão px-6 pt-4 pb-6) — o wrapper padrão de PageLayout
    // quebraria essa cadeia de altura e mudaria o padding visível. Com
    // fillHeight, PageLayout só registra o header (mesmo mecanismo oficial)
    // e devolve `children` intacto — o <div> abaixo é byte a byte o mesmo
    // que já existia como raiz desta página antes da migração.
    <>
      <Helmet>
        <title>Modelos</title>
      </Helmet>

      <PageLayout
      title="Modelos"
      icon={FileText}
      subtitle={cap.gerenciar ? 'Crie e gerencie modelos de documentos.' : 'Consulte modelos de documentos e gere um preview.'}
      headerActions={headerActionsNode}
      fillHeight
    >
    <div className="flex flex-col lg:h-full gap-4 p-4">
      {erro && (
        <Alert tone="critical">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Catálogo de Modelos indisponível</AlertTitle>
          <AlertDescription>
            {String(erro.message || erro)} — o catálogo de modelos ainda não foi carregado neste ambiente. Contate o
            administrador do sistema para configurar o catálogo de modelos.
          </AlertDescription>
        </Alert>
      )}

      {hidratado && templates.length === 0 && !erro && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Nenhum modelo cadastrado</AlertTitle>
          <AlertDescription>
            O catálogo de modelos está acessível, mas não contém nenhum modelo publicado — contate o administrador do
            sistema para configurar o catálogo de modelos no ambiente oficial.
          </AlertDescription>
        </Alert>
      )}

      {modoEditor && selecionado ? (
        <div className="flex-1 min-h-0">
          <TemplateEditorPanel
            key={selecionado.id}
            templateId={selecionado.id}
            abrirParaEdicao={abrirParaEdicao}
            salvarEdicao={salvarEdicao}
            publicarTemplate={publicarTemplate}
            arquivarTemplate={arquivarTemplate}
            historicoTemplate={historicoTemplate}
            onClose={() => setModoEditor(false)}
            onSaved={handleTemplateEditorSalvo}
          />
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
        {/* Coluna 1 — lista de templates */}
        <div className="lg:col-span-3 flex flex-col gap-2 min-h-0 max-h-[45vh] lg:max-h-none">
          {/* 2026-07-30 (a pedido do usuário — screenshot da tela "Modelos"):
              trocado de `Input` (type="text") pro preset `SearchInput`
              (type="search") já existente no DS — é o `type="search"` que dá
              o botão nativo de limpar ("x") assim que o campo tem texto, sem
              nenhum código customizado (ver comentário do preset em
              `Field/presets.jsx`). Mesmo padrão já usado em EscalaPage/
              DocumentCenterAnexosPage para campos de busca livre. */}
          <SearchInput placeholder="Buscar por código, nome ou categoria..." value={busca} onChange={(e) => setBusca(e.target.value)} />
          {/* Auditar arquivados é uma
              ação de gestão — quem só consulta nunca precisa dela (a antiga
              "Publicações" também nunca mostrava arquivados). */}
          {cap.gerenciar && totalArquivados > 0 && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground px-1 cursor-pointer select-none">
              <Checkbox checked={mostrarArquivados} onCheckedChange={(v) => setMostrarArquivados(Boolean(v))} />
              Mostrar arquivados ({totalArquivados})
            </label>
          )}
          <div className="flex-1 overflow-y-auto border rounded-md divide-y">
            {modelosOrdenados.map((t) => (
              <button
                key={t.id}
                onClick={() => selecionarTemplate(t)}
                className={`w-full text-left px-3 py-2 hover:bg-muted/60 transition-colors ${selecionado?.id === t.id ? 'bg-muted' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium truncate">{t.nome}</span>
                  <Badge tone={ESTADO_BADGE[t.estado] || 'neutral'}>{t.estado}</Badge>
                </div>
                <div className="text-xs text-muted-foreground truncate">{t.codigo} · v{t.versaoAtual}</div>
              </button>
            ))}
            {!carregando && templatesFiltrados.length === 0 && (
              <div className="p-4 text-sm text-muted-foreground text-center">Nenhum modelo encontrado.</div>
            )}
          </div>
        </div>

        {/* Coluna 2 — detalhe + geração */}
        <div className="lg:col-span-4 flex flex-col gap-3 min-h-0 overflow-y-auto border rounded-md p-3">
          {!selecionado ? (
            <div className="text-sm text-muted-foreground">Selecione um modelo à esquerda.</div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">{selecionado.nome}</div>
                  <div className="text-xs text-muted-foreground">{selecionado.codigo} · {selecionado.categoria} · versão {selecionado.versaoAtual} · DDS {selecionado.versaoDDS}</div>
                </div>
                {/* "Editar" (abre o
                    editor completo — criar/versionar/publicar/arquivar) é
                    exclusivo de quem gerencia. Quem só consulta e tem
                    `verVersoes` (financeiro/comercial) ganha "Ver histórico"
                    — o MESMO diálogo somente-leitura que o editor usa
                    internamente (`HistoricoTemplateDialog`), sem abrir o
                    editor. Enfermagem (só `preview`) não vê nenhum dos dois —
                    nenhuma ação nova além do que já tinha em Publicações. */}
                {cap.gerenciar ? (
                  <Button variant="outline" size="compact" onClick={() => setModoEditor(true)}>
                    <Pencil className="h-3.5 w-3.5 mr-1" /> Editar
                  </Button>
                ) : cap.verVersoes ? (
                  <Button variant="outline" size="compact" onClick={() => setHistoricoAberto(true)}>
                    <History className="h-3.5 w-3.5 mr-1" /> Ver histórico
                  </Button>
                ) : null}
              </div>
              <div>
                <div className="text-xs font-medium mb-1">Placeholders do catálogo ({selecionado.placeholders?.length ?? 0})</div>
                <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                  {(selecionado.placeholders ?? []).map((p) => (
                    <Badge key={p.chave || p} tone="neutral">{p.chave || p}</Badge>
                  ))}
                </div>
              </div>
              <div className="flex-1 flex flex-col gap-1 min-h-[160px] overflow-y-auto">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-medium">Contexto — namespaces de negócio (sem "empresa", resolvido pela marca)</div>
                  <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer select-none">
                    <Checkbox checked={modoJson} onCheckedChange={(v) => setModoJson(Boolean(v))} />
                    JSON avançado
                  </label>
                </div>
                {modoJson ? (
                  <Textarea
                    className="font-mono text-xs flex-1"
                    value={contextoJson}
                    onChange={(e) => setContextoJson(e.target.value)}
                    rows={10}
                  />
                ) : (
                  <FormularioContextoAutomatico
                    codigo={selecionado.codigo}
                    placeholdersRegistry={selecionado.placeholders}
                    value={contextoFormulario}
                    onChange={(contexto, erros) => { setContextoFormulario(contexto); setErrosFormulario(erros); }}
                  />
                )}
                {!modoJson && errosFormulario.length > 0 && (
                  <Alert tone="critical">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      {errosFormulario.map((e) => e.mensagem).join('; ')}
                    </AlertDescription>
                  </Alert>
                )}
              </div>
              {erroGeracao && (
                <Alert tone="critical">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription className="text-xs break-all">{erroGeracao}</AlertDescription>
                </Alert>
              )}
              {/* SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: rótulo "Gerar (SDP.generate)"
                  (vazava o nome da função interna) trocado por "Gerar Documento" —
                  mesmo botão, mesma chamada a `handleGerar()`. */}
              <Button variant="primary" onClick={handleGerar} disabled={gerando}>
                {gerando ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Play className="h-4 w-4 mr-2" />}
                Gerar Documento
              </Button>
              {resultado && (
                <div className="flex gap-2">
                  {/* PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO
                      (2026-08-01): só "Imprimir" migrou — "Exportar HTML"
                      fica fora do escopo (HTML não é um dos 5 formatos da
                      especificação: excel/pdf/word/csv/print). */}
                  <ExportButton type="print" label="Imprimir" variant="outline" size="compact" onClick={handleImprimir} />
                  <Button variant="outline" size="compact" onClick={handleExportar}><Download className="h-4 w-4 mr-1" /> Exportar HTML</Button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Coluna 3 — preview */}
        <div className="lg:col-span-5 border rounded-md overflow-hidden min-h-[420px] lg:min-h-0">
          {resultado?.html ? (
            <iframe title="Preview do documento gerado" srcDoc={resultado.html} className="w-full h-full bg-white" />
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              O preview aparece aqui depois de gerar um documento.
            </div>
          )}
        </div>
      </div>
      )}

      <NovoTemplateModal
        isOpen={novoTemplateAberto}
        onClose={() => setNovoTemplateAberto(false)}
        onCriar={handleCriarTemplate}
      />

      {/* Mesmo diálogo somente-leitura
          que `TemplateEditorPanel.jsx` já usa internamente para "Histórico"
          — reaproveitado aqui, sem duplicar, para quem tem `verVersoes` mas
          não `gerenciar` (financeiro/comercial). */}
      <HistoricoTemplateDialog
        isOpen={historicoAberto}
        onClose={() => setHistoricoAberto(false)}
        template={selecionado}
        historicoTemplate={historicoTemplate}
      />
    </div>
    </PageLayout>
    </>
  );
}
