import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck, RefreshCw, AlertTriangle, AlertCircle, Info, ChevronDown, ChevronUp,
  ExternalLink, ClipboardList, Activity, DollarSign, CheckCircle2, ArrowRight, Clock,
} from 'lucide-react';
// Wave 2 — Button e Badge do Design System. Wave 8 — Card do estado saudável
// migrado ao Design System; a moldura colorida dos findings continua legada:
// as cores vêm de `SEVERITY`, constante de `@/lib` que carrega bg/border/
// color e está fora da camada de apresentação. Ver ERP_MIGRATION_WAVE2.md.
import { Alert, Badge, Button, Card } from '@/design-system';
import { PrimaryActionButton } from '@/components/ui/action-bar';
import {
  runHealthCheck,
  groupByCategory,
  countBySeverity,
  totalAffected,
  SEVERITY,
  CATEGORY_META,
  CATEGORY_ORDER,
} from '@/services/systemHealthService';
import PageLayout from '@/components/PageLayout';
// CORREÇÃO (2026-08-16, Padronização Global de Cards, SDP-PO-015) — os
// cards desta página (resumo por severidade, achado individual, estado
// "Sistema íntegro") pintavam a SUPERFÍCIE inteira com a cor semântica
// (bg/borderColor por hex inline) e coloriam o número de contagem por
// severidade — violando as regras 1/6/7/9 do Design System (superfície
// sempre neutra, número sempre preto, cor só no filete + tint do ícone).
// Severidade AQUI é taxonomia de negócio válida para o filete (é o próprio
// conteúdo do card — "achado de saúde do sistema"), então mapeia para as
// chaves de `CARD_ACENTO_TONS`/`CARD_TINT_TONS` já existentes em vez de
// inventar tom novo.
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO, CARD_INFORMATIVO, CARD_INTERATIVO } from '@/design-system/primitives/Card/Card.classes.js';

// Severidade do finding → tom do Design System (mesma chave usada pelo
// filete e pelo tint do ícone, nunca destoam por construção). `medio`/`baixo`
// não têm tom "grave" próprio na taxonomia — caem no genérico institucional.
const SEVERITY_TOM = {
  critico: 'critical',
  alto: 'attention',
  medio: CARD_TOM_GENERICO,
  baixo: CARD_TOM_GENERICO,
};

// ── Ícones por categoria ──────────────────────────────────────────────────────
const CATEGORY_ICONS = {
  comercial:   ClipboardList,
  operacional: Activity,
  financeiro:  DollarSign,
  geral:       ShieldCheck,
};

// ── Ícone por severidade ──────────────────────────────────────────────────────
const SEVERITY_ICONS = {
  critico: AlertCircle,
  alto:    AlertTriangle,
  medio:   Info,
  baixo:   Info,
};

// ── Formatador de data ────────────────────────────────────────────────────────
// DS-022 HOTFIX 2 (2026-08-03, mandato explícito do PO — trocar "Última
// verificação: DATA · Nenhum problema encontrado" por apenas "Verificado em
// DATA às HORA"): a formatação anterior (`toLocaleString` com todos os campos
// juntos) produz vírgula entre data e hora ("03/08/2026, 16:41"), formato
// pedido usa "às" ("03/08/2026 às 16:41") — não é possível obter isso de um
// único `toLocaleString`, então data e hora são formatadas separadamente e
// unidas com "às". Único consumidor deste formatador é `ultimaVerificacaoTexto`
// abaixo (confirmado por busca no arquivo) — nenhum outro lugar depende do
// formato antigo.
const formatDateTime = (date) =>
  `${date.toLocaleDateString('pt-BR')} às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;

// ── Card de resumo de severidade no topo ──────────────────────────────────────
const SummaryCard = ({ severity, count }) => {
  const meta = SEVERITY[severity];
  if (!meta) return null;
  const Icon = SEVERITY_ICONS[severity];
  const tom = SEVERITY_TOM[severity] ?? CARD_TOM_GENERICO;
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-ds-card border border-ds-card-border bg-ds-card-bg px-6 py-4 ${CARD_ACENTO} ${CARD_ACENTO_TONS[tom]} ${CARD_INFORMATIVO}`}
    >
      <div className="flex items-center gap-1.5 mb-1">
        <span className={`flex items-center justify-center rounded-full h-5 w-5 ${CARD_TINT_TONS[tom].bg}`}>
          <Icon className={`h-3 w-3 ${CARD_TINT_TONS[tom].fg}`} />
        </span>
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: meta.color }}>
          {meta.label}
        </span>
      </div>
      {/* Regra 6/7: número de contagem SEMPRE preto/token principal, mesmo em
          zero ou em severidade crítica — a cor do sinal vive só no filete e
          no tint do ícone acima, nunca no valor. */}
      <span className="text-3xl font-bold tabular-nums leading-none text-ds-card-title">
        {count}
      </span>
    </div>
  );
};

// ── Item individual de finding (expandível) ────────────────────────────────────
const FindingCard = ({ finding, navigate }) => {
  const [expanded, setExpanded] = useState(false);
  const meta = SEVERITY[finding.severity] ?? SEVERITY.baixo;
  const Icon = SEVERITY_ICONS[finding.severity] ?? Info;
  const tom = SEVERITY_TOM[finding.severity] ?? CARD_TOM_GENERICO;

  return (
    <div
      className={`rounded-lg border border-ds-card-border bg-ds-card-bg overflow-hidden transition-all ${CARD_ACENTO} ${CARD_ACENTO_TONS[tom]} ${CARD_INTERATIVO}`}
    >
      {/* Cabeçalho do finding.

          `div` com papel de botão, e não `<button>`: o cabeçalho inteiro
          alterna a expansão, mas contém o botão "Corrigir" — e um botão
          dentro de outro é HTML inválido. O React avisava a cada render
          (`validateDOMNesting`), e o navegador resolvia a ambiguidade por
          conta própria: o parser fecha o primeiro botão ao encontrar o
          segundo, então a árvore renderizada nunca foi a que o JSX descreve.

          `role`, `tabIndex` e o tratamento de Enter/Espaço devolvem à mão o
          que o elemento nativo dava de graça; sem eles a troca corrigiria a
          marcação e quebraria o teclado. `aria-expanded` passa a existir —
          o `<button>` original também não o tinha. */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/30 cursor-pointer"
        onClick={() => setExpanded(v => !v)}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setExpanded(v => !v);
          }
        }}
      >
        <Icon className={`h-4 w-4 shrink-0 ${CARD_TINT_TONS[tom].fg}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-foreground truncate">{finding.title}</span>
            <Badge
              className="text-[10px] font-bold shrink-0"
              style={{ background: meta.bg, color: meta.color, border: `1px solid ${meta.border}` }}
            >
              {finding.count} {finding.count === 1 ? 'registro' : 'registros'}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{finding.description}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-2">
          {/* `h-7` era 28px escrito à mão sobre o `sm` de 32 — exatamente a
              altura que o `compact` do DS já define. A sobrescrita some. */}
          <Button
            variant="outline"
            size="compact"
            onClick={e => { e.stopPropagation(); navigate(finding.route); }}
            iconStart={<ExternalLink className="h-3 w-3" />}
          >
            {finding.routeLabel || 'Corrigir'}
          </Button>
          {expanded
            ? <ChevronUp className="h-4 w-4 text-muted-foreground" />
            : <ChevronDown className="h-4 w-4 text-muted-foreground" />
          }
        </div>
      </div>

      {/* Lista de registros afetados (expandível) */}
      {expanded && finding.items?.length > 0 && (
        <div className="border-t" style={{ borderColor: meta.border }}>
          <div className="px-4 py-2 bg-muted/20">
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2">
              Registros afetados ({finding.items.length}{finding.count > finding.items.length ? ` de ${finding.count}` : ''})
            </p>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {finding.items.map((item, i) => (
                <div key={i} className="flex items-center gap-2 text-xs py-1 border-b border-border/40 last:border-0">
                  <span className="text-muted-foreground shrink-0 tabular-nums w-6 text-right">{i + 1}.</span>
                  <span className="font-medium text-foreground truncate flex-1">{item.label}</span>
                  <span className="text-muted-foreground shrink-0 text-right">{item.detail}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ── Seção por categoria ───────────────────────────────────────────────────────
const CategorySection = ({ categoryKey, findings, navigate }) => {
  const meta = CATEGORY_META[categoryKey];
  const Icon = CATEGORY_ICONS[categoryKey] ?? ShieldCheck;
  const counts = countBySeverity(findings);
  const hasCritical = counts.critico > 0;
  const hasHigh = counts.alto > 0;

  return (
    <div className="mb-8">
      {/* Cabeçalho da categoria */}
      <div className="flex items-center gap-3 mb-4">
        <div
          className="flex items-center justify-center rounded-lg"
          style={{
            width: 36, height: 36,
            background: hasCritical ? '#FEF2F2' : hasHigh ? '#FFFBEB' : '#F0F9FF',
          }}
        >
          <Icon
            className="h-5 w-5"
            style={{ color: hasCritical ? '#DC2626' : hasHigh ? '#D97706' : '#0369A1' }}
          />
        </div>
        <div>
          <h3 className="text-base font-semibold text-foreground">{meta?.label ?? categoryKey}</h3>
          <p className="text-xs text-muted-foreground">{findings.length} problema(s) encontrado(s)</p>
        </div>
        {/* Severidade é papel SEMÂNTICO, não categoria: o tom vem da
            Fundação e some junto com as classes de cor cruas. */}
        <div className="ml-auto flex items-center gap-1.5">
          {counts.critico > 0 && <Badge tone="critical">{counts.critico} crítico</Badge>}
          {counts.alto > 0 && <Badge tone="attention">{counts.alto} alto</Badge>}
          {counts.medio > 0 && <Badge tone="info">{counts.medio} médio</Badge>}
          {counts.baixo > 0 && <Badge tone="neutral">{counts.baixo} baixo</Badge>}
        </div>
      </div>

      {/* Findings da categoria */}
      <div className="space-y-2 pl-0">
        {findings.map(f => (
          <FindingCard key={f.id} finding={f} navigate={navigate} />
        ))}
      </div>
    </div>
  );
};

// ── Skeleton de loading ───────────────────────────────────────────────────────
const HealthSkeleton = () => (
  <div className="space-y-4 animate-pulse">
    {[1, 2, 3].map(i => (
      <div key={i} className="h-16 rounded-lg bg-muted" />
    ))}
  </div>
);

// ── Estado saudável (sem findings) ────────────────────────────────────────────
// DS-022 FASE 4, Item 1 (2026-08-03, mandato explícito do PO): o texto
// "Última verificação: ..." vivia no cabeçalho da página (prop `fluxo` de
// `PageLayout`, ver `SystemHealthPage` abaixo) — removido de lá e movido
// para cá, no canto inferior esquerdo deste card ("Sistema íntegro"), como
// pedido. Conteúdo preservado exatamente (mesma string `ultimaVerificacaoTexto`,
// montada do mesmo jeito que antes em `SystemHealthPage`) — só a POSIÇÃO
// mudou: era centralizado com ícone `Clock` e rótulo "Verificado em ..."
// (texto ligeiramente diferente do cabeçalho); agora é a MESMA string do
// cabeçalho ("Última verificação: ..."), alinhada à esquerda no rodapé do
// card, em vez de centralizada. Nenhuma regra de negócio nem lógica de
// atualização de `lastRun` foi tocada — só onde/como o texto já existente
// é exibido.
//
// DS-022 HOTFIX 2 (2026-08-03, mandato explícito do PO — "substituir por
// algo extremamente discreto... parecer um timestamp de auditoria, não um
// conteúdo principal"): cor trocada de `text-ds-badge-positive-fg opacity-80`
// (o mesmo verde do card, só com opacidade) para `text-muted-foreground` —
// a cor neutra padrão do sistema para metadado secundário (mesma usada no
// branch de achados, abaixo), em vez de uma variação do tom do próprio card.
// Tamanho (`text-xs`) e ícone (`Clock`, `h-3 w-3`) mantidos — já eram
// pequenos; o pedido era de cor/conteúdo, não de tamanho.
//
// DS-022 HOTFIX 2.1 (2026-08-03, mandato explícito do PO, com print real da
// homologação): 2 ajustes finais neste card.
// 1) A frase "A cadeia Proposta → Contrato → Plano → Escala → Financeiro
//    está íntegra." foi removida — o pedido explícito foi "excluir a cadeia
//    ... até a palavra íntegra". Fica só "Nenhuma inconsistência
//    encontrada." — nenhuma informação de negócio se perde (a integridade
//    da cadeia já é a própria garantia representada pelo card "Sistema
//    íntegro"; o texto era redundante com o título/ícone/cor do card).
// 2) `ultimaVerificacaoTexto` deixou de ficar `self-start`/`mt-6` (alinhado
//    à esquerda, empurrado para o rodapé do card) e passou a fluir
//    normalmente logo abaixo da frase "Nenhuma inconsistência encontrada"
//    — mesmo `gap-3` do Card.Body, centralizado como o resto do card,
//    exatamente onde o PO pediu ("colocar logo abaixo de 'Nenhuma
//    inconsistência encontrada'"). Cor/tamanho/ícone (`text-xs
//    text-muted-foreground`, `Clock h-3 w-3`) preservados do HOTFIX 2.
// CORREÇÃO (2026-08-16, SDP-PO-015): pintava a superfície inteira do Card
// de verde (`bg-ds-badge-positive-bg`) — regra 1/9 ("superfície sempre
// neutra; cor só no filete + tint do ícone"). Superfície volta a ser neutra
// (padrão do `Card`); o sinal de sucesso passa a viver só no filete
// (`positive`) e no círculo tonal do ícone, mesmo par `bg`/`fg` de
// `CARD_TINT_TONS.positive` usado no resto do sistema.
const HealthyState = ({ ultimaVerificacaoTexto }) => (
  <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS.positive}`}>
    <Card.Body className="flex flex-col items-center py-12 gap-3">
      <div className={`flex items-center justify-center rounded-full h-16 w-16 ${CARD_TINT_TONS.positive.bg}`}>
        <CheckCircle2 className={`h-8 w-8 ${CARD_TINT_TONS.positive.fg}`} />
      </div>
      <p className="text-lg font-semibold text-ds-card-title">Sistema íntegro</p>
      <p className="text-sm text-muted-foreground text-center max-w-md">
        Nenhuma inconsistência encontrada.
      </p>
      {ultimaVerificacaoTexto && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <Clock className="h-3 w-3" /> {ultimaVerificacaoTexto}
        </p>
      )}
    </Card.Body>
  </Card>
);

// ══════════════════════════════════════════════════════════════════════════════
// PÁGINA PRINCIPAL
// ══════════════════════════════════════════════════════════════════════════════
const SystemHealthPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [findings, setFindings] = useState([]);
  const [lastRun, setLastRun] = useState(null);
  const [hasRun, setHasRun] = useState(false);

  const runCheck = useCallback(async () => {
    setLoading(true);
    try {
      const results = await runHealthCheck();
      setFindings(results);
      setLastRun(new Date());
      setHasRun(true);
    } catch (e) {
      console.error('[SystemHealthPage] runHealthCheck error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Executa automaticamente ao montar
  useEffect(() => { runCheck(); }, [runCheck]);

  const counts = countBySeverity(findings);
  const grouped = groupByCategory(findings);
  const total = totalAffected(findings);

  // DS-020E: a "Linha de ação" que vivia solta no corpo da página (abaixo do
  // PageHeader, mas fora dele) foi para o slot oficial `headerActions` — o
  // mesmo mecanismo que as outras 26 páginas já usam. O texto "Última
  // verificação" que ficava ao lado do botão passou a usar `fluxo` (campo já
  // existente no PageHeader, mesma classe visual "text-xs text-muted-
  // foreground" de antes). `headerActionsVersion: loading ? 1 : 0` é o mesmo
  // padrão já usado por ConferenciaCompetenciaPage/PendenciasPage/
  // AgendaEventosPage — sem ele, o spinner de `loading` no botão do header
  // persistente nunca apareceria (headerActions só resincroniza quando algo
  // no array de deps muda; loading sozinho não está nesse array).
  //
  // DS-022 FASE 4, Item 1 (2026-08-03, mandato explícito do PO): esse texto
  // deixou de ir para o cabeçalho (prop `fluxo`, removida do `PageLayout`
  // abaixo) e passou a ser renderizado dentro do resultado da verificação —
  // mesma string, mesmo cálculo, só o LOCAL de exibição mudou. Variável
  // renomeada de `fluxoNode` para `ultimaVerificacaoTexto` (não é mais um nó
  // do cabeçalho); conteúdo e lógica de atualização de `lastRun` intocados.
  //
  // DS-022 HOTFIX 2 (2026-08-03, mandato explícito do PO — "a informação
  // continua visualmente pesada... trocar por algo extremamente discreto"):
  // texto simplificado de "Última verificação: DATA · Nenhum problema
  // encontrado" para apenas "Verificado em DATA às HORA" — remove o rótulo
  // "Última verificação" (redundante com o ícone de relógio ao lado) e o
  // sufixo condicional "· Nenhum problema encontrado" (redundante com o
  // próprio título "Sistema íntegro" do card acima, e com os contadores de
  // severidade no branch com achados) — mantém só o timestamp, que é a
  // informação de auditoria que este texto existe para comunicar. Nenhuma
  // mudança na condição que decide QUANDO mostrar (`lastRun`) nem na lógica
  // de atualização de `lastRun`/`hasRun`/`findings` em si.
  const ultimaVerificacaoTexto = lastRun
    ? `Verificado em ${formatDateTime(lastRun)}`
    : null;
  const headerActionsNode = (
    <PrimaryActionButton
      icon={RefreshCw}
      onClick={runCheck}
      loading={loading}
      loadingLabel="Verificando"
    >
      Re-verificar
    </PrimaryActionButton>
  );

  return (
    <>
      <Helmet><title>Saúde do Sistema</title></Helmet>
      {/* DS-022 FASE 2 (2026-08-03): wrapper próprio (`p-6 max-w-4xl
          mx-auto`) migrado para PageLayout — mesmo padrão oficial já usado
          nas demais páginas. `fluxo` usado de forma não-convencional
          (status da última verificação, não etapas de um fluxo
          operacional) — preservado exatamente como estava (achado 3.5 da
          auditoria). Já tinha ActionBar + headerActionsVersion corretos —
          só o wrapper mudou.
          DS-022 FASE 3 (2026-08-03): a FASE 3 removeu os fluxos
          horizontais de etapas (`fluxo`/`WorkflowStepper` usados como
          navegação por estágios) de Leads/Propostas/Contratos/Plano
          Assistencial/Competências. O `fluxo` desta página NÃO foi tocado
          — não é uma cadeia de etapas, é um texto de status ("Última
          verificação: ..."), fora do escopo da remoção (auditado e listado
          explicitamente em DS022_PHASE3_IMPLEMENTATION_REPORT.md).
          DS-022 FASE 4, Item 1 (2026-08-03, mandato explícito do PO): esse
          mesmo texto de status, preservado pela FASE 3, foi agora removido
          do cabeçalho por completo (prop `fluxo` não é mais passada aqui) e
          passou a ser exibido dentro do resultado da verificação — ver
          `ultimaVerificacaoTexto` acima e `HealthyState`/bloco de achados
          abaixo. Motivo: o cabeçalho deve mostrar só título/subtítulo/ações
          — informação de resultado pertence ao card de resultado.
          CORREÇÃO 1 (mesma Wave, achado do screenshot QA): `p-6` e
          `max-w-4xl` estavam no MESMO elemento — com `box-sizing:
          border-box`, `max-w-4xl` limita a largura TOTAL do box incluindo
          o padding. Ter removido o `p-6` inteiro (por parecer redundante
          com o `px-6` de PageLayout) deixou os cards ~48px mais largos que
          antes — regressão real, distinta da padronização de espaçamento
          vertical já aprovada pelo PO.
          CORREÇÃO 2 (mesma Wave, achado do re-screenshot em viewport
          Tablet): a correção 1 (`px-6` de volta neste elemento) só produz
          posição pixel-idêntica quando `max-w-4xl` está de fato ativo
          (largura do container > 896px, caso do Desktop) — a centralização
          via `mx-auto` absorve simetricamente o padding duplicado (o `px-6`
          de PageLayout + o `px-6` próprio) só quando há espaço sobrando
          para centralizar. Em Tablet (container < 896px) `max-w-4xl` não
          limita nada, o box já ocupa 100% da largura disponível e
          `mx-auto` vira no-op — nesse caso o `px-6` próprio voltou a somar
          com o `px-6` de PageLayout, recuando o conteúdo 24px A MAIS do
          que antes. Fix definitivo: em vez de padding próprio, usar
          `max-w-[848px]` (= 896-48, a largura útil exata de antes) SEM
          padding extra — o `px-6` de PageLayout já fornece sozinho o
          recuo de 24px que o `p-6` original fornecia, e a álgebra da
          centralização com `mx-auto` fecha exatamente tanto com quanto
          sem `max-w-4xl` ativo, reproduzindo posição E largura idênticas
          a antes em Desktop e Tablet — confirmado via screenshot pixel a
          pixel nos dois viewports. */}
      <PageLayout
        title="Saúde do Sistema"
        icon={ShieldCheck}
        // DS-022 HOTFIX 2.1 (2026-08-03, mandato explícito do PO, com print
        // real da homologação): removida a frase "Auditoria de integridade
        // operacional." do início do subtítulo — ela quebrava em 2 linhas
        // (o texto era longo demais para a largura do header) e era
        // redundante com o próprio título "Saúde do Sistema" + ícone
        // `ShieldCheck`. Fica só a segunda frase, cabendo em 1 linha.
        // `PageHeader.jsx` não tem altura fixa dependente do nº de linhas do
        // subtítulo (é um <p> comum dentro de um flex column) — encurtar o
        // texto já ajusta o resto do cabeçalho automaticamente, sem
        // nenhuma outra mudança de código necessária.
        subtitle="Verifica a cadeia completa da operação Home Care."
        headerActionsVersion={loading ? 1 : 0}
        headerActions={headerActionsNode}
      >
      <div className="max-w-[848px] mx-auto">

      {/* ── Cards de resumo por severidade ── */}
      {hasRun && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          {(['critico', 'alto', 'medio', 'baixo']).map(sev => (
            <SummaryCard key={sev} severity={sev} count={counts[sev]} />
          ))}
        </div>
      )}

      {/* ── Totalizador geral ── */}
      {/* DS-020G (2026-08-01): antes calculava background/borderLeft/cor do
          ícone em hex inline (3 valores por severidade). Agora é o `Alert`
          oficial do Design System com `tone` dinâmico — mesma prioridade de
          severidade (crítico > alto > info), zero hex. */}
      {hasRun && findings.length > 0 && (
        <Alert
          tone={counts.critico > 0 ? 'critical' : counts.alto > 0 ? 'attention' : 'info'}
          className="mb-6"
        >
          <div className="flex items-center gap-3 text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span className="font-medium">
              {findings.length} problema(s) encontrado(s) afetando {total} registro(s) ao total.
            </span>
            {counts.critico > 0 && (
              <span className="text-xs ml-auto shrink-0 font-semibold">
                {counts.critico} crítico(s) requerem ação imediata
              </span>
            )}
          </div>
        </Alert>
      )}

      {/* ── Conteúdo principal ── */}
      {loading && !hasRun ? (
        <HealthSkeleton />
      ) : !hasRun ? null
      : findings.length === 0 ? (
        <HealthyState ultimaVerificacaoTexto={ultimaVerificacaoTexto} />
      ) : (
        <>
          {CATEGORY_ORDER
            .filter(cat => grouped[cat]?.length > 0)
            .map(cat => (
              <CategorySection
                key={cat}
                categoryKey={cat}
                findings={grouped[cat]}
                navigate={navigate}
              />
            ))
          }
          {/* DS-022 FASE 4, Item 1 (2026-08-03): o mandato pede a "Última
              verificação" no canto inferior esquerdo do card principal
              ("Sistema íntegro") — que só existe no estado SEM achados (ver
              `HealthyState` acima). Quando HÁ achados não existe um único
              "card principal" equivalente (é uma lista de categorias); para
              não fazer o texto desaparecer por completo neste estado
              (mandato também pede para "preservar exatamente o mesmo
              conteúdo"), a mesma linha é repetida aqui, no rodapé da lista,
              com o mesmo estilo/alinhamento à esquerda. Decisão autônoma de
              pequeno refactor visual — documentada no
              DS022_PHASE4_IMPLEMENTATION_REPORT.md; reversível se o PO
              preferir removê-la deste estado. */}
          {ultimaVerificacaoTexto && (
            <p className="mt-4 text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" /> {ultimaVerificacaoTexto}
            </p>
          )}
        </>
      )}

      {/* ── Nota de rodapé — grupos futuros ── */}
      {hasRun && (
        <div className="mt-8 rounded-lg border border-dashed border-border px-5 py-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Verificações planejadas para versões futuras
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              'RH — férias e competências',
              'Documentos — vencimentos por profissional',
              'IA — qualidade de dados para agentes',
              'Compliance — LGPD e retenção',
            ].map(label => (
              <span
                key={label}
                className="text-[11px] rounded-full px-3 py-1 bg-muted text-muted-foreground border border-border"
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      )}
      </div>
      </PageLayout>
    </>
  );
};

export default SystemHealthPage;
