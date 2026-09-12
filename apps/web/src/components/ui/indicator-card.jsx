import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import * as Icons from 'lucide-react';
import {
  CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO, CARD_INFORMATIVO, CARD_INTERATIVO,
} from '@/design-system/primitives/Card/Card.classes.js';

/**
 * IndicatorCard — componente visual único e padronizado para indicadores
 * contextuais de qualquer módulo Comercial (Leads, Propostas e, futuramente,
 * Estudos Comerciais/Contratos quando essas telas existirem).
 *
 * Não calcula nada — recebe o valor já pronto. Cálculo de cada módulo vive em
 * `@/lib/indicadoresComercial.js`, mantendo este componente 100% reutilizável.
 *
 * CORREÇÃO (2026-08-16, Padronização Global de Cards, rodada 2): este era um
 * dos achados citados pelo PO — o número mudava de cor por `tone` (`negativo`
 * pintava o valor de vermelho, violando "o número é sempre preto/token
 * principal, mesmo quando crítico/negativo"), e o card não tinha filete nem
 * ícone tonal, nem hover. Alinhado agora ao mesmo dispositivo do
 * `AlertaSummaryCards.jsx`/`BaseKPICard`: filete + círculo do ícone usam a
 * MESMA cor (`CARD_ACENTO_TONS`/`CARD_TINT_TONS`, indexados pelo mesmo tom),
 * e o valor numérico usa sempre `text-ds-card-title` (âncora escura única),
 * nunca a cor semântica do tom. `tom` (`positivo`/`negativo`/`primario`/
 * default) mapeia para a taxonomia de severidade do Card
 * (`positive`/`critical`/`info`/genérico) — mesma paleta, chaves diferentes
 * (vocabulário em português já usado pelos chamadores desde TASK-HML-007+).
 */
const TOM_PARA_TAXONOMIA = {
  positivo: 'positive',
  negativo: 'critical',
  primario: CARD_TOM_GENERICO,
  default: CARD_TOM_GENERICO,
};

// `compact` (TASK-HML-007+ — pedido do usuário: reduzir ~70% o tamanho dos
// cards de Leads/Propostas/Contratos): variante opt-in, usada apenas via
// `IndicadoresModulo` — Dashboard/GestaoFinanceiraPage continuam chamando
// `IndicatorCard` direto, sem o prop, e ficam 100% inalterados.
// React.memo: componente puro renderizado em grade (várias instâncias por
// página); evita recálculo de JSX quando `indicadores` (memoizado no chamador
// via useMemo) não muda, mesmo que a página re-renderize por outro motivo
// (ex.: digitação num filtro que não afeta os indicadores).
//
// CLIQUE-PARA-FILTRAR (2026-08-23, pedido do usuário — "padronizar em todos
// os cards que façam sentido", mesmo mecanismo de `PendenciasPage.jsx`/
// `AlertaSummaryCards.jsx`): `onClick` é OPCIONAL — cards sem mapeamento
// 1:1 pra um valor de filtro (ex. "Total de Leads", "Taxa de Conversão",
// "Valor Total") continuam sem `onClick`, iguais a antes (`CARD_INFORMATIVO`,
// nunca clicável). Só quando `onClick` é passado o card vira interativo:
// `CARD_ACENTO_INTERATIVO` (hover real) + `cursor-pointer` + anel quando
// `active` — mesmo anel (`ring-ds-card-interactive-ring`) do resto do
// sistema, nunca um novo token.
// `tooltip` (2026-08-23, pedido do usuário — "em taxa de conversão, mostrar
// a conta que calcula o valor"): string opcional com a fórmula já resolvida
// (ex. "5 ganhos ÷ 48 leads × 100 = 10,4%"), calculada por quem monta o
// descritor (`lib/indicadoresComercial.js` — este componente não calcula
// nada, só exibe). Sem `tooltip`, comportamento idêntico a antes (sem
// wrapper extra no DOM).
// CORREÇÃO (2026-08-23, mesmo dia, 2ª volta — pedido explícito do usuário):
// nem hover (1ª versão, Tooltip) nem clique-abre-Popover-ao-lado (2ª versão)
// eram o que o usuário queria. Pedido: "quero que quando eu clicar no card
// ele GIRE o resultado e mostre o cálculo DENTRO DO PRÓPRIO CARD, e quando eu
// SAIR dele retorne ao estado inicial". Implementado como um flip-card 3D
// (CSS puro, sem lib nova).
// CORREÇÃO (2026-08-24, mesmo mecanismo, 3ª volta — pedido explícito do
// usuário, com vídeo: "eu quero que apenas a INFORMAÇÃO rotacione e não o
// card"): a 1ª versão do flip girava o `Card` INTEIRO (moldura + cabeçalho
// com ícone/label + conteúdo) — visualmente o cabeçalho "Taxa de Conversão"
// e o ícone também saíam de vista e voltavam, o que ficou estranho (o vídeo
// mostra o card inteiro virando uma lâmina fina no meio do giro). Reescrito
// para o giro acontecer SÓ na área de conteúdo (o valor grande ↔ o texto do
// cálculo) — a moldura do card (`Card`/filete/hover) e o cabeçalho
// (ícone+label) agora são renderizados UMA ÚNICA VEZ, fora do mecanismo de
// rotação, e ficam completamente parados durante o giro.
export const IndicatorCard = React.memo(({ label, value, icon, tone = 'default', compact = false, onClick, active = false, tooltip }) => {
  // eslint-disable-next-line import/namespace -- acesso computado ao namespace do lucide-react (nome do ícone chega por prop em runtime)
  const Icon = icon ? Icons[icon] : null;
  const taxonomia = TOM_PARA_TAXONOMIA[tone] || CARD_TOM_GENERICO;
  const tint = CARD_TINT_TONS[taxonomia];
  const clicavel = typeof onClick === 'function';
  // Card só com `tooltip` (sem `onClick`, ex. "Taxa de Conversão") também
  // precisa parecer/se comportar como clicável — é o giro que abre no
  // clique, não uma ação de filtro, mas visualmente é a mesma affordance.
  const temCalculo = !!tooltip;
  const interativo = clicavel || temCalculo;
  const [girado, setGirado] = useState(false);
  const alternarGiro = () => setGirado((g) => !g);
  // SEGURAR AO TIRAR O MOUSE (2026-08-24 — usuário corrigiu o pedido: o "70%
  // a mais" NÃO era a velocidade do giro de abertura, e sim manter a fórmula
  // visível por mais tempo depois que o mouse sai do card, antes de começar
  // a virar de volta; ajustado depois pra 4000ms fixos). `HOLD_AO_SAIR_MS` —
  // um atraso puro, sem transição, antes de disparar `voltarAoInicio`.
  // Cancelado se o mouse voltar pro card (ou se o usuário clicar) antes do
  // atraso terminar, e limpo no unmount.
  const HOLD_AO_SAIR_MS = 4000;
  const timeoutSaidaRef = useRef(null);
  const cancelarSaidaAgendada = () => {
    if (timeoutSaidaRef.current) {
      clearTimeout(timeoutSaidaRef.current);
      timeoutSaidaRef.current = null;
    }
  };
  const agendarVoltaAoSair = () => {
    cancelarSaidaAgendada();
    timeoutSaidaRef.current = setTimeout(() => {
      setGirado(false);
      timeoutSaidaRef.current = null;
    }, HOLD_AO_SAIR_MS);
  };
  useEffect(() => () => cancelarSaidaAgendada(), []);

  // DS-020D: `shadow-sm` daqui foi removido — `Card` (components/ui/card.jsx)
  // parou de aplicar sombra por decreto (padrão institucional único).
  // Filete (`CARD_ACENTO` + tom) — cards sem `onClick`/`tooltip` usam hover
  // informativo (`CARD_INFORMATIVO`, comportamento original, inalterado);
  // cards com `onClick` OU `tooltip` usam hover interativo (anel só quando
  // `active`, que só faz sentido pro caso `onClick`/filtro).
  const classesBase = `${CARD_ACENTO} ${CARD_ACENTO_TONS[taxonomia]} ${interativo ? CARD_INTERATIVO : CARD_INFORMATIVO} ${active ? 'ring-2 ring-ds-card-interactive-ring' : ''}`;

  const cabecalho = (
    <CardHeader className={compact ? 'p-2.5 pb-1 flex flex-row items-center justify-between space-y-0' : 'pb-2 flex flex-row items-center justify-between'}>
      <CardTitle className={compact ? 'text-xs font-medium text-muted-foreground leading-tight truncate' : 'text-sm font-medium text-muted-foreground'}>{label}</CardTitle>
      {Icon && (
        <span className={`flex items-center justify-center rounded-full ${tint.bg} ${compact ? 'h-5 w-5' : 'h-6 w-6'} shrink-0`}>
          <Icon className={`${tint.fg} ${compact ? 'h-3 w-3' : 'h-3.5 w-3.5'}`} />
        </span>
      )}
    </CardHeader>
  );

  if (!temCalculo) {
    return (
      <Card
        className={classesBase}
        onClick={clicavel ? onClick : undefined}
        role={interativo ? 'button' : undefined}
        tabIndex={interativo ? 0 : undefined}
        onKeyDown={interativo ? (e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          if (clicavel) onClick(e);
        } : undefined}
      >
        {cabecalho}
        <CardContent className={compact ? 'p-2.5 pt-0' : undefined}>
          <div className={`${compact ? 'text-xl' : 'text-2xl'} font-bold text-ds-card-title`}>{value}</div>
        </CardContent>
      </Card>
    );
  }

  // 2026-08-24 — moldura (Card + cabeçalho) fica ESTÁTICA, fora do giro. Só a
  // área de conteúdo (abaixo do cabeçalho) tem `perspective`/rotação: a FACE
  // DA FRENTE (valor) fica em fluxo normal (define a altura da área, mesma
  // técnica de antes) e a FACE DE TRÁS (cálculo) fica `absolute inset-0`,
  // pré-rotacionada 180° + `backface-hidden` — invisível até o giro.
  // CORREÇÃO (2026-08-24, 4ª volta — usuário reportou "ficou sobreposto as
  // informações"): `backface-visibility: hidden` sozinho depende de suporte
  // consistente do navegador/GPU pro cull de 3D transform; testado ao vivo
  // aqui sem reproduzir a sobreposição, mas é um mecanismo conhecido por ter
  // inconsistência entre navegadores/drivers. Em vez de confiar só nisso,
  // cada face agora também recebe `invisible` (visibility:hidden) amarrado
  // diretamente ao estado `girado` — garante deterministicamente que só uma
  // face é visível a qualquer momento (fora da transição), não importa como
  // o navegador do usuário trata o cull da face de trás.
  const faceFrente = (
    <div className={`${compact ? 'text-xl' : 'text-2xl'} font-bold text-ds-card-title [backface-visibility:hidden] ${girado ? 'invisible' : ''}`}>{value}</div>
  );
  // FONTE DA FÓRMULA (2026-08-24, 3ª volta — pedido "aumentar 0,5 nível" em
  // cima do ajuste anterior de -1 nível): meio degrau não existe como classe
  // Tailwind (a escala pula de 2px em 2px: xs=12→sm=14→base=16), então +0,5
  // nível = +1px sobre o tamanho anterior (compact 12px→13px; padrão
  // 14px→15px). Aplicado via `style.fontSize` — arbitrárias `text-[Npx]`
  // têm o mesmo risco já confirmado com `duration-[Nms]` (ver comentário
  // abaixo) de não gerar CSS neste projeto.
  const faceVerso = (
    <div
      className={`absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] flex items-center font-semibold text-ds-card-title leading-snug ${girado ? '' : 'invisible'}`}
      style={{ fontSize: compact ? '13px' : '15px' }}
    >
      {tooltip}
    </div>
  );

  return (
    <Card
      className={classesBase}
      onClick={clicavel ? onClick : (e) => { cancelarSaidaAgendada(); alternarGiro(e); }}
      onMouseEnter={cancelarSaidaAgendada}
      onMouseLeave={agendarVoltaAoSair}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        if (clicavel) onClick(e);
        else { cancelarSaidaAgendada(); alternarGiro(); }
      }}
    >
      {cabecalho}
      <CardContent className={compact ? 'p-2.5 pt-0' : undefined}>
        <div className="relative [perspective:1000px]">
          {/* Transição do giro (2026-08-24, 6ª volta — usuário corrigiu o
              pedido anterior): abrir (clique no resultado → mostra a
              fórmula) volta a 500ms — o "70% a mais" NÃO era a velocidade
              dessa transição. Fechar (sair do card / tirar o mouse → volta
              ao resultado) continua com transição de 1500ms, mas agora só
              COMEÇA depois do atraso `HOLD_AO_SAIR_MS` (ver `useState`
              acima) — é ali, no tempo que a fórmula fica parada e visível
              antes de virar, que entram os 70% a mais pedidos.
              `transition-duration` é lido do valor vigente no MOMENTO em que
              a propriedade (`transform`) muda — como o `style` é recalculado
              a cada render junto com `girado`, o valor já reflete a direção
              que está prestes a acontecer.
              `duration-[Nms]` (classe arbitrária do Tailwind) não gerava CSS
              neste projeto (nenhuma regra correspondente no stylesheet,
              confirmado ao vivo) — duração aplicada via `style` inline, que
              não depende do JIT reconhecer essa combinação específica. */}
          <div
            className={`relative [transform-style:preserve-3d] transition-transform ease-in-out ${girado ? '[transform:rotateY(180deg)]' : ''}`}
            style={{ transitionDuration: girado ? '500ms' : '1500ms' }}
          >
            {faceFrente}
            {faceVerso}
          </div>
        </div>
      </CardContent>
    </Card>
  );
});
IndicatorCard.displayName = 'IndicatorCard';

export default IndicatorCard;
