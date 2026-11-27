import React, { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  X, Info, Clock, PlayCircle, AlertTriangle, GitBranch, Zap,
  HelpCircle, Lightbulb, AlertCircle, Link2, Video, Image,
  CheckCircle2, BookOpen, Layers, GraduationCap,
} from 'lucide-react';
import { useHelp } from '@/contexts/HelpContext';
import { useAuth } from '@/contexts/AuthContext';
// ACADEMIA-001 — fronteira pública do módulo Academia (`lib/academy/index.js`):
// catálogo + registro de funcionalidades, tudo PURO (sem PocketBase, sem React,
// sem rede). É por isso que a ajuda contextual pode consultá-lo no render, sem
// estado de carregamento e sem custo de requisição.
import {
  featuresDaRota, aulasParaFeature, CURSOS_POR_ID, STATUS_VISIVEL_AO_ALUNO,
} from '@/lib/academy';
import { PLATFORM_NAME } from '@/lib/branding';
import { cn } from '@/lib/utils';

/**
 * HelpPanel — Painel lateral de ajuda contextual.
 *
 * Suporta conteúdo rico via schema HelpContent:
 *   - string simples  → item com bullet
 *   - { type: 'warning', content }  → callout vermelho
 *   - { type: 'tip',     content }  → callout verde
 *   - { type: 'link',    label, href } → link interno (react-router) ou externo
 *   - { type: 'video',   url, title }  → placeholder (renderização futura)
 *   - { type: 'image',   url, alt }    → placeholder (renderização futura)
 *   - { type: 'text',    content }     → item com bullet (idêntico a string)
 *
 * Seções (em ordem de exibição):
 *   1. Descrição (callout topo)
 *   2. Quando usar
 *   3. Como usar
 *   4. Fluxo recomendado
 *   5. Dependências
 *   6. Impacto nos outros módulos
 *   7. Erros comuns
 *   8. Boas práticas
 *
 * Para adicionar conteúdo a uma nova página: editar lib/helpContent.js
 */

// GO-LIVE-001 (B4-E-001): as 7 seções abaixo usavam hex próprio (`color`) só
// para se distinguirem visualmente umas das outras — nenhuma delas "significa"
// bom/ruim, é classificação de GRUPO, exatamente o caso que a escala
// categórica de 8 degraus do `Tag` (ADR-DS-003 · DS-006) resolve. Os 3 mapas
// abaixo espelham `TAG_CATEGORIAS`/`Tag.classes.js` (mesmos tokens
// `--ds-tag-N-bg`/`--ds-tag-N-fg` que alimentam o `Tag` do Design System) —
// nenhum token novo. Strings totalmente escritas (não `bg-ds-tag-${n}-bg`
// dinâmico) porque o Tailwind JIT só gera a classe se o literal aparecer no
// código-fonte (mesmo cuidado já usado em PendenciasPage.jsx/SEVERIDADE_TONE
// _CLASSES).
const CATEGORIA_BG = Object.freeze({
  1: 'bg-ds-tag-1-bg', 2: 'bg-ds-tag-2-bg', 3: 'bg-ds-tag-3-bg', 4: 'bg-ds-tag-4-bg',
  5: 'bg-ds-tag-5-bg', 6: 'bg-ds-tag-6-bg', 7: 'bg-ds-tag-7-bg', 8: 'bg-ds-tag-8-bg',
});
const CATEGORIA_FG = Object.freeze({
  1: 'text-ds-tag-1-fg', 2: 'text-ds-tag-2-fg', 3: 'text-ds-tag-3-fg', 4: 'text-ds-tag-4-fg',
  5: 'text-ds-tag-5-fg', 6: 'text-ds-tag-6-fg', 7: 'text-ds-tag-7-fg', 8: 'text-ds-tag-8-fg',
});
// Ponto/círculo sólido (bullet, círculo numerado) — a MESMA cor do degrau,
// só aplicada como fundo em vez de texto (Tailwind gera bg-* e text-* para
// qualquer cor do tema, incluindo os tokens ds-tag-*).
const CATEGORIA_DOT = Object.freeze({
  1: 'bg-ds-tag-1-fg', 2: 'bg-ds-tag-2-fg', 3: 'bg-ds-tag-3-fg', 4: 'bg-ds-tag-4-fg',
  5: 'bg-ds-tag-5-fg', 6: 'bg-ds-tag-6-fg', 7: 'bg-ds-tag-7-fg', 8: 'bg-ds-tag-8-fg',
});

// ── Paleta de cores por tipo (ordinal — sem significado de bom/ruim) ────────
const SECTION_CONFIG = {
  whenToUse:       { icon: Clock,         categoria: 1, label: 'Quando usar' },
  howToUse:        { icon: PlayCircle,    categoria: 2, label: 'Como usar' },
  recommendedFlow: { icon: GitBranch,     categoria: 3, label: 'Fluxo recomendado', numbered: true },
  dependencies:    { icon: Layers,        categoria: 4, label: 'Dependências' },
  moduleImpacts:   { icon: Zap,           categoria: 5, label: 'Impacto nos outros módulos' },
  commonErrors:    { icon: AlertTriangle, categoria: 6, label: 'Erros comuns' },
  bestPractices:   { icon: CheckCircle2,  categoria: 7, label: 'Boas práticas' },
};

// Ordem de exibição das seções no painel
const SECTION_ORDER = [
  'whenToUse',
  'howToUse',
  'recommendedFlow',
  'dependencies',
  'moduleImpacts',
  'commonErrors',
  'bestPractices',
];

// ── Renderizador de item rico ────────────────────────────────────────────────
const RichItem = ({ item, index, numbered, categoria }) => {
  // Forma simples: string
  if (typeof item === 'string') {
    return numbered
      ? <NumberedItem index={index} content={item} categoria={categoria} />
      : <BulletItem content={item} categoria={categoria} />;
  }

  const { type, content, label, href, url, title, alt } = item;

  switch (type) {
    case 'warning':
      return <CalloutItem icon={AlertCircle} tone="attention" content={content} />;

    case 'tip':
      return <CalloutItem icon={Lightbulb} tone="positive" content={content} />;

    case 'link':
      return <LinkItem label={label} href={href} />;

    case 'video':
      return <MediaPlaceholder icon={Video} label={title || 'Vídeo tutorial'} type="video" />;

    case 'image':
      return <MediaPlaceholder icon={Image} label={alt || 'Imagem'} type="image" />;

    case 'text':
    default:
      return numbered
        ? <NumberedItem index={index} content={content || String(item)} categoria={categoria} />
        : <BulletItem content={content || String(item)} categoria={categoria} />;
  }
};

// Item com bullet padrão — GO-LIVE-001 (B4-E-001): cor do degrau categórico
// (mesmo token que o cabeçalho da seção) em vez de hex inline via `style`.
const BulletItem = ({ content, categoria }) => (
  <li className="flex items-start gap-2 text-sm text-muted-foreground leading-snug">
    <span className={cn('mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 opacity-60', CATEGORIA_DOT[categoria])} />
    <span>{content}</span>
  </li>
);

// Item numerado (fluxo) — GO-LIVE-001 (B4-E-001): idem, círculo usa o mesmo
// token de degrau; texto passa a usar a cor "inversa" do token (fg claro
// sobre fundo saturado), já usada em Badge/Tag para o mesmo par bg/fg.
const NumberedItem = ({ index, content, categoria }) => (
  <li className="flex items-start gap-2.5 text-sm text-muted-foreground leading-snug">
    <span
      className={cn(
        'mt-0.5 flex items-center justify-center rounded-full text-[10px] font-bold shrink-0 text-white',
        CATEGORIA_DOT[categoria]
      )}
      style={{ width: 18, height: 18, minWidth: 18 }}
    >
      {index + 1}
    </span>
    <span>{content}</span>
  </li>
);

// Callout colorido (warning / tip) — DS-020G (2026-08-01): tokens do Design
// System (`ds-badge-*`/`ds-card-accent-*`, os mesmos 4 estados semânticos de
// Alert/Badge) em vez de hex inline. Mudança apenas visual.
const CALLOUT_TONES = Object.freeze({
  attention: 'bg-ds-badge-attention-bg text-ds-badge-attention-fg border-l-ds-accent border-l-ds-card-accent-attention',
  positive: 'bg-ds-badge-positive-bg text-ds-badge-positive-fg border-l-ds-accent border-l-ds-card-accent-positive',
});

const CalloutItem = ({ icon: Icon, tone, content }) => (
  <li className="list-none">
    <div className={cn('flex items-start gap-2 rounded-md px-3 py-2 text-sm leading-snug', CALLOUT_TONES[tone])}>
      <Icon className="h-3.5 w-3.5 shrink-0 mt-0.5" />
      <span>{content}</span>
    </div>
  </li>
);

// Link interno ou externo — GO-LIVE-001 (B4-E-001): hex inline (`#0369A1`/
// `#EFF6FF`, um par azul "info" improvisado) trocado pelo par bg/fg do tom
// `info` do Badge (`ds-badge-info-*`), já usado em todo o resto do sistema
// para o mesmo significado ("link/referência").
const LinkItem = ({ label, href }) => {
  const isInternal = href && href.startsWith('/');
  const className = "inline-flex items-center gap-1.5 text-sm font-medium rounded-md px-2 py-1 transition-colors bg-ds-badge-info-bg text-ds-badge-info-fg";

  if (isInternal) {
    return (
      <li className="list-none">
        <Link to={href} className={className}>
          <Link2 className="h-3.5 w-3.5 shrink-0" />
          {label}
        </Link>
      </li>
    );
  }

  return (
    <li className="list-none">
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        <Link2 className="h-3.5 w-3.5 shrink-0" />
        {label}
      </a>
    </li>
  );
};

// Placeholder para tipos futuros (video, image)
const MediaPlaceholder = ({ icon: Icon, label, type }) => (
  <li className="list-none">
    <div
      className="flex items-center gap-2 rounded-md px-3 py-2 text-xs text-muted-foreground border border-dashed border-border"
      title={`${type === 'video' ? 'Vídeo' : 'Imagem'} disponível em breve`}
    >
      <Icon className="h-3.5 w-3.5 opacity-50 shrink-0" />
      <span className="opacity-60">{label}</span>
      <span className="ml-auto text-[10px] opacity-40 uppercase tracking-wider">Em breve</span>
    </div>
  </li>
);

// ── Seção genérica ────────────────────────────────────────────────────────────
const Section = ({ sectionKey, items }) => {
  if (!items || items.length === 0) return null;

  const cfg = SECTION_CONFIG[sectionKey];
  if (!cfg) return null;

  const { icon: Icon, categoria, label, numbered } = cfg;
  const hasTextItems = items.some(item =>
    typeof item === 'string' ||
    ['text', 'step'].includes(item?.type) ||
    (!item?.type || item?.type === 'text')
  );

  return (
    <div className="mb-5">
      {/* Cabeçalho da seção — GO-LIVE-001 (B4-E-001): `background: `${color}18`` /
          `style={{color}}` (hex por seção) trocados pelos tokens categóricos
          do Tag (mesmo par bg/fg do degrau, sem opacidade calculada em JS). */}
      <div className="flex items-center gap-2 mb-2.5">
        <div className={cn('flex items-center justify-center rounded-md shrink-0', CATEGORIA_BG[categoria])} style={{ width: 26, height: 26 }}>
          <Icon className={cn('h-3.5 w-3.5', CATEGORIA_FG[categoria])} />
        </div>
        <span className={cn('text-xs font-semibold uppercase tracking-wider', CATEGORIA_FG[categoria])}>
          {label}
        </span>
      </div>

      {/* Conteúdo */}
      <ul className="space-y-1.5 pl-1">
        {items.map((item, i) => (
          <RichItem
            key={i}
            item={item}
            index={i}
            numbered={numbered}
            categoria={categoria}
          />
        ))}
      </ul>
    </div>
  );
};

// ── Cabeçalho do painel ───────────────────────────────────────────────────────
// GO-LIVE-001 (B4-E-001): `#0F766E15`/`#0F766E` (a cor "primary" escrita à
// mão + opacidade calculada em hex) trocados pelo idioma `bg-primary/10
// text-primary` já usado em Sidebar.jsx/ConfiguracoesPage.jsx e outras 6
// telas para o mesmo padrão "ícone de destaque sobre fundo suave".
const PanelHeader = ({ title, onClose }) => (
  <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
    <div className="flex items-center gap-2">
      <div className="flex items-center justify-center rounded-lg bg-primary/10" style={{ width: 32, height: 32 }}>
        <BookOpen className="h-4 w-4 text-primary" />
      </div>
      <div>
        <p className="text-sm font-semibold leading-tight">{title ?? 'Ajuda'}</p>
        <p className="text-[11px] text-muted-foreground leading-tight">
          Guia completo desta tela
        </p>
      </div>
    </div>
    <button
      onClick={onClose}
      className="flex items-center justify-center h-7 w-7 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
      aria-label="Fechar ajuda"
    >
      <X className="h-4 w-4" />
    </button>
  </div>
);

// ── Estado vazio (página sem conteúdo mapeado) ────────────────────────────────
const EmptyState = () => (
  <div className="flex flex-col items-center justify-center h-full text-center gap-3 py-12">
    <HelpCircle className="h-10 w-10 text-muted-foreground opacity-30" />
    <p className="text-sm text-muted-foreground">
      Não há ajuda configurada para esta tela.
    </p>
    <p className="text-xs text-muted-foreground opacity-70">
      Adicione o conteúdo em <code className="text-xs font-mono">lib/helpContent.js</code>
    </p>
  </div>
);

// ── "Aprender esta funcionalidade" (ACADEMIA-001) ─────────────────────────────
// Fecha o ciclo entre ajuda e treinamento: a ajuda explica a tela em que o
// usuário está; a Academia ENSINA aquela tela. O elo é o Feature ID — o mesmo
// identificador que o catálogo usa para amarrar cada aula à funcionalidade
// real (`lib/academy/featureRegistry.js`), e que `featuresDaRota()` resolve a
// partir do pathname (do mais específico ao mais genérico, para não oferecer
// a aula errada em `/pacientes/:id`).
//
// Três filtros, nesta ordem, e cada um por um motivo:
//   • PERFIL     — `aulasParaFeature(featureId, role)` descarta aula de curso
//                  que o perfil do usuário não cursa. Sugerir material de uma
//                  trilha que ele não tem seria ruído.
//   • VISIBILIDADE — `STATUS_VISIVEL_AO_ALUNO` (published/outdated) barra
//                  rascunho e arquivado. `outdated` PASSA de propósito: o
//                  catálogo mantém conteúdo desatualizado visível (com aviso)
//                  porque escondê-lo deixaria o aluno sem material nenhum.
//   • DUPLICATA  — uma rota pode resolver várias features e a mesma aula
//                  ensinar mais de uma; o aluno não deve ver o item repetido.
//
// Seção ADITIVA: não substitui nem reordena nada do conteúdo de
// `lib/helpContent.js`, e some por completo quando a rota não tem aula
// (`return null`) — nunca um cabeçalho vazio.
const MAX_AULAS_SUGERIDAS = 6;

const aulasDaRota = (pathname, perfil) => {
  const vistas = new Set();
  const encontradas = [];
  featuresDaRota(pathname).forEach((featureId) => {
    aulasParaFeature(featureId, perfil).forEach((aula) => {
      if (vistas.has(aula.id)) return;
      if (!STATUS_VISIVEL_AO_ALUNO.includes(aula.status)) return;
      vistas.add(aula.id);
      encontradas.push(aula);
    });
  });
  return encontradas.slice(0, MAX_AULAS_SUGERIDAS);
};

// Degrau categórico 8 — os 7 primeiros já são usados por SECTION_CONFIG, e
// este é o único livre: mesma linguagem visual das outras seções (ícone em
// caixa arredondada + rótulo em versalete), sem token novo.
const CATEGORIA_ACADEMIA = 8;

const AprenderFuncionalidade = ({ onNavigate }) => {
  const location = useLocation();
  const { role } = useAuth();

  const aulas = useMemo(
    () => aulasDaRota(location.pathname, role),
    [location.pathname, role],
  );

  if (aulas.length === 0) return null;

  return (
    <div className="mb-5 pt-4 border-t border-border">
      <div className="flex items-center gap-2 mb-2.5">
        <div
          className={cn('flex items-center justify-center rounded-md shrink-0', CATEGORIA_BG[CATEGORIA_ACADEMIA])}
          style={{ width: 26, height: 26 }}
        >
          <GraduationCap className={cn('h-3.5 w-3.5', CATEGORIA_FG[CATEGORIA_ACADEMIA])} />
        </div>
        <span className={cn('text-xs font-semibold uppercase tracking-wider', CATEGORIA_FG[CATEGORIA_ACADEMIA])}>
          Aprender esta funcionalidade
        </span>
      </div>

      <ul className="space-y-1 pl-1">
        {aulas.map((aula) => {
          const curso = CURSOS_POR_ID[aula.cursoId];
          return (
            <li key={aula.id} className="list-none">
              {/* O painel é `position: fixed` e sobrevive à navegação — sem
                  fechá-lo, o usuário cairia na aula com a ajuda por cima. */}
              <Link
                to={`/academia/aula/${aula.id}`}
                onClick={onNavigate}
                className="flex items-start gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-muted"
              >
                <PlayCircle className={cn('h-3.5 w-3.5 shrink-0 mt-0.5', CATEGORIA_FG[CATEGORIA_ACADEMIA])} />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-foreground leading-snug">
                    {aula.titulo}
                  </span>
                  <span className="block text-xs text-muted-foreground leading-snug">
                    {curso?.titulo ?? 'Academia'}
                    {aula.duracaoMin ? ` \u00b7 ${aula.duracaoMin} min` : ''}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

// ── HelpPanel principal ───────────────────────────────────────────────────────
const HelpPanel = () => {
  const { isOpen, closeHelp, currentHelp } = useHelp();

  return (
    <>
      {/* Overlay (não bloqueia sidebar — z-index intencional) — GO-LIVE-001
          (B4-E-001): opacidade preta inline trocada pelo mesmo véu/overlay
          do Dialog do Design System (ds-dialog-backdrop), já usado em todo
          modal do sistema para o mesmo papel (fundo ao abrir um painel). */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-ds-dialog-backdrop opacity-ds-dialog-backdrop"
          onClick={closeHelp}
          aria-hidden="true"
        />
      )}

      {/* Painel lateral */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Painel de ajuda contextual"
        data-testid="help-panel"
        className="fixed top-0 right-0 bottom-0 z-50 flex flex-col bg-background border-l border-border shadow-2xl"
        style={{
          width: 'min(400px, 100vw)',
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.25s ease',
        }}
      >
        <PanelHeader title={currentHelp?.title} onClose={closeHelp} />

        {/* Corpo com scroll */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!currentHelp ? (
            <EmptyState />
          ) : (
            <>
              {/* Descrição da tela — GO-LIVE-001 (B4-E-001): 3 hex inline
                  (fundo/texto/borda-esquerda "verde institucional" à mão)
                  trocados pelo mesmo callout `positive` já definido acima em
                  CALLOUT_TONES (usado pelo tipo `tip`) — é o mesmo padrão
                  visual (destaque verde com barra à esquerda), sem token novo. */}
              <div className={cn('rounded-lg px-4 py-3 mb-5 text-sm leading-relaxed', CALLOUT_TONES.positive)}>
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{currentHelp.description}</span>
                </div>
              </div>

              {/* Seções na ordem definida */}
              {SECTION_ORDER.map(key => (
                <Section
                  key={key}
                  sectionKey={key}
                  items={currentHelp[key]}
                />
              ))}
            </>
          )}

          {/* ACADEMIA-001 — ADITIVO: fora do ternário acima de propósito, para
              aparecer tanto em tela COM ajuda mapeada quanto em tela sem ela
              (uma rota pode não ter verbete em `helpContent.js` e mesmo assim
              ter aula que a ensine). Renderiza `null` sozinho quando não há
              aula para a rota/perfil — nenhuma seção vazia. */}
          <AprenderFuncionalidade onNavigate={closeHelp} />
        </div>

        {/* Rodapé */}
        <div className="px-5 py-3 border-t border-border shrink-0">
          <p className="text-[11px] text-muted-foreground text-center">
            {PLATFORM_NAME} — Ajuda Contextual
          </p>
        </div>
      </div>
    </>
  );
};

export default HelpPanel;
