
import React, { useEffect, useState } from 'react';
import { Card, Skeleton } from '@/design-system';
import { DollarSign, Receipt, CalendarX, Info, TrendingDown, FileWarning, CalendarClock } from 'lucide-react';
import { useAlertas } from '@/hooks/useAlertas';
import { ALERTA_TIPO_CORES } from '@/lib/statusColors';
import { cn } from '@/lib/utils';

/**
 * DS-020G (2026-08-01) — Consolidação de Alert Cards/Estados Visuais (Wave
 * 5): antes, cada um dos 7 tipos de alerta tinha sua própria paleta
 * hardcoded (red/orange/yellow/purple/sky/rose/amber — 7 cores fora dos 4
 * tokens semânticos permitidos). Decisão do PO: colapsar para os 4 tokens
 * universais (`positive`/`attention`/`critical`/`info`, os mesmos de
 * Badge/Alert) e reforçar a distinção entre os 7 tipos com ícone + título +
 * contagem em vez de cor exclusiva — nenhum tipo perde legibilidade, mas a
 * cor deixa de ser a única pista.
 *
 * (O mapeamento de severidade que existia aqui — `tone` por card — saiu na
 * 2ª rodada de 16/08/2026, descrita abaixo: a cor deixou de vir da
 * severidade e passou a vir do TIPO. Não havia outro consumidor do campo.)
 *
 * ────────────────────────────────────────────────────────────────────────
 * REFINAMENTO VISUAL (2026-08-16, decisão do PO: "melhorar as cores dos
 * cards da central de alertas — mais institucional e premium")
 * ────────────────────────────────────────────────────────────────────────
 *
 * ANTES: os 4 tons pintavam o CARD INTEIRO (`bg-ds-badge-*-bg` +
 * `text-ds-badge-*-fg` na superfície). Sete blocos de cor sólida acesos ao
 * mesmo tempo — e acesos TAMBÉM com todos os contadores em zero, ou seja,
 * com a operação sem nenhuma pendência a tela comunicava emergência. A cor
 * marcava o TIPO do alerta, não a EXISTÊNCIA dele.
 *
 * AGORA (direção escolhida pelo PO entre 4 maquetes):
 *   • superfície branca do Card + borda hairline padrão (`CARD_BASE`);
 *   • FILETE DE ACENTO lateral de 3px na cor do tipo — SEMPRE visível,
 *     inclusive zerado: é ele que mantém a identidade de cada card em
 *     repouso;
 *   • CÍRCULO DO ÍCONE na mesma família do filete SÓ quando há ocorrência;
 *     zerado, o ícone fica neutro.
 *
 * Resultado: a tela em repouso é sóbria e legível, e a cor volta a
 * significar "tem pendência aqui" em vez de pintar o card inteiro.
 *
 * SEGUNDA RODADA (16/08/2026, mesmo dia): o PO avaliou a paleta e pediu
 * "cores que conversam com os cards — recebimento verde, pagamento vermelho
 * e assim por diante". Com isso a cor deixou de ser SEVERIDADE (os 4 tons
 * semânticos do DS) e voltou a ser TAXONOMIA DO TIPO, agora com 7 matizes
 * próprias: ver `ALERTA_TIPO_CORES` em `lib/statusColors.js`, onde estão a
 * paleta, o critério de escolha e os contrastes verificados. Isto reverte,
 * NESTA TELA e só nela, a decisão de cor da DS-020G — os 4 tons semânticos
 * continuam intocados e significando severidade no resto do sistema.
 *
 * ⚠ EMENDA À FUNDAÇÃO — leia antes de "corrigir" isto:
 * `design-system/primitives/Card/Card.classes.js` restringe o filete de
 * acento a cards de MENSAGEM ("Nunca em KPI nem em card de dado: um alerta
 * nunca é maior que o dado que ele qualifica"). Este é o único ponto do
 * sistema autorizado a usá-lo num card de contagem, por decisão expressa do
 * PO em 16/08/2026, e a exceção é coerente com o PORQUÊ da regra: aqui o
 * dado É o alerta (a contagem qualifica a própria severidade, não um KPI de
 * negócio), e a mudança REDUZ o peso visual da cor — de card inteiro pintado
 * para 3px de filete. A regra continua valendo em todo o resto do sistema;
 * ver a nota correspondente em `Card.classes.js`.
 *
 * Nota: o filete usa o token de LARGURA do DS (`--ds-card-accent-width`,
 * 3px) mas NÃO os tokens de cor de acento — a cor vem da taxonomia de
 * negócio. Foi a forma de atender o pedido do PO sem inflar a Fundação com
 * 14 tokens de uso exclusivo de uma tela.
 */

/**
 * LARGURA do filete — 3px, token do Design System (`--ds-card-accent-width`).
 * A largura é sistema e continua no sistema; a COR é vocabulário de negócio
 * e vem de `ALERTA_TIPO_CORES` (ver `lib/statusColors.js`), aplicada por
 * `style` porque não existe — nem deve existir — uma classe Tailwind por
 * tipo de alerta.
 *
 * Efeito colateral bem-vindo desta separação: como sobrou UMA só classe
 * `border-l-*`, sumiu a armadilha do tailwind-merge que existia na versão
 * anterior (ele colapsava largura e cor por verem o mesmo prefixo).
 */
const ACENTO_LARGURA = 'border-l-ds-accent';

/** Círculo do ícone SEM ocorrência — silencioso, no neutro do DS. */
const ICONE_NEUTRO = 'bg-ds-badge-neutral-bg text-ds-badge-neutral-fg';

const AlertaSummaryCards = ({ onSelectType, activeType }) => {
  const { getAlertasCount } = useAlertas();
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);

  // BUGFIX (2026-08-23, achado do usuário em vídeo): `activeType` estava na
  // lista de dependências, mas `getAlertasCount()` é chamado sem nenhum
  // argumento — a contagem é sempre global, independente de qual card está
  // selecionado. Isso disparava um refetch completo (com o skeleton dos 7
  // cards piscando por cima) a cada clique de card, em vez do toggle
  // instantâneo que `PendenciasPage.jsx` já tem. Cliques rápidos em sequência
  // (vários fetches assíncronos sobrepostos) também explicavam o anel de
  // seleção aparecendo no card errado no vídeo — sem o refetch por clique,
  // o problema desaparece junto. `getAlertasCount` é estável (`useCallback`
  // com deps `[]` em `useAlertas.js`), então o efeito agora roda só no mount.
  useEffect(() => {
    const fetchCounts = async () => {
      setLoading(true);
      const result = await getAlertasCount();
      setCounts(result);
      setLoading(false);
    };
    fetchCounts();
  }, [getAlertasCount]);

  const cards = [
    {
      id: 'pagamento_cuidadora',
      title: 'Pagamento Profissional',
      icon: DollarSign,
    },
    {
      id: 'recebimento_cliente',
      title: 'Recebimento Cliente',
      icon: Receipt,
    },
    {
      id: 'adiantamento',
      title: 'Adiantamentos',
      icon: Info,
    },
    {
      id: 'margem_baixa',
      title: 'Margens Baixas',
      icon: TrendingDown,
    },
    {
      id: 'documento_cuidadora',
      title: 'Documentos dos Profissionais',
      icon: FileWarning,
    },
    // BUG-006c: tipos gerados por `pb_hooks/alerta-escala.pb.js`.
    // NOTA DE LAYOUT: a grade continua `xl:grid-cols-5` de propósito. O
    // requisito documentado no comentário abaixo ("5 cards sempre na mesma
    // linha em telas ≥1366px") permanece atendido — os 5 cards originais
    // seguem ocupando a primeira linha, com as mesmas medidas. Estes
    // dois novos fluem para uma segunda linha. Aumentar a grade para 7
    // colunas espremeria os cards a ~145px em 1366px e quebraria a legibilidade
    // que aquele ajuste conquistou. Se o PO preferir outro arranjo, é decisão
    // de layout — não de mapeamento de tipo.
    {
      id: 'escala_sem_cobertura',
      title: 'Escala Sem Cobertura',
      icon: CalendarX,
    },
    {
      id: 'escala_conflito_cuidadora',
      title: 'Conflito de Profissional',
      icon: CalendarClock,
    }
  ];

  // Ajuste 2026-07-24 (a pedido do usuário — "reduzir o tamanho dos
  // retângulos para caber em apenas uma linha"), 3ª rodada — REQUISITO
  // FUNCIONAL CORRIGIDO: o objetivo não é uma grade adaptativa (rodada
  // anterior, `auto-fit`/`minmax`) — é GARANTIR 5 cards sempre na mesma
  // linha em telas desktop comuns (1366px, 1600px+), sem depender de
  // quanto espaço sobra.
  //
  // Grade: `xl:grid-cols-5` (fixo, não `auto-fit`) — 5 colunas garantidas
  // a partir de 1280px de viewport. Contas feitas com base na Sidebar real
  // (`Sidebar.jsx`, `calc(15rem - 0.4mm)` ≈ 240px) e no padding real desta
  // página (`AlertasPage.jsx`, `p-6` = 24px cada lado):
  //   1366px → área útil ≈ 1366-240-48 = 1078px → 5 cards de ~203px cada
  //   1600px → área útil ≈ 1600-240-48 = 1312px → 5 cards de ~250px cada
  // Nos dois casos (e em qualquer resolução ≥1366px), 5 colunas cabem sem
  // quebrar linha. Passos intermediários preservados para telas menores:
  // 1 coluna (mobile) → 2 (`md`, tablet) → 3 (`lg`, notebook pequeno,
  // 1024-1279px) → 5 (`xl`, desktop, 1280px+) — nenhuma resolução comum
  // pula direto de 2 para 5 cards espremidos.
  //
  // Tamanho dos cards — reduzido o MÍNIMO necessário para caber em ~203px
  // (pior caso, 1366px), não ao ponto de ficar ilegível: padding p-5→p-2
  // (40px→16px), título text-sm→text-xs, número text-3xl→text-2xl, círculo
  // do ícone p-3→p-2 (ícone h-6/w-6→h-5/w-5, círculo 48px→36px). Com essas
  // medidas, o texto mais longo ("Documentos Cuidadoras") cabe numa linha
  // só a partir de ~1366px; em telas mais estreitas que ainda mostrem 5
  // colunas por algum motivo (não deveria acontecer com os breakpoints
  // acima), o título quebra para 2 linhas em vez de vazar do card —
  // `min-w-0` no bloco de texto e `shrink-0` no círculo do ícone garantem
  // que quem cede espaço é o texto (quebra de linha), nunca o ícone
  // (nunca fica ovalado/espremido) nem o card (nunca ultrapassa a coluna).
  //
  // Título, cores, comportamento de clique/seleção e toda a lógica de
  // contagem continuam exatamente como estavam — só medidas visuais
  // (grade, padding, tipografia, ícone) mudaram.
  if (loading) {
    // BUGFIX (2026-08-23, "sombra" ao abrir Alertas, achado do usuário em
    // vídeo): `Skeleton` tem seu PRÓPRIO debounce de 200ms antes de aparecer
    // (`Skeleton.jsx`, BUG-024 — evita o "véu" cinza em fetches rápidos
    // quando NINGUÉM mais decidiu que já estamos carregando). Aqui esse
    // debounce era redundante e nocivo: este bloco já só renderiza quando o
    // PRÓPRIO componente decidiu `loading === true` — um gate externo, exatamente
    // o caso que a doc do Skeleton descreve como "usar `delay={0}`" (mesmo
    // padrão já usado em `BaseKPICardSkeleton`, `kpi/BaseKPICard.jsx`). Sem
    // isso, por ~200ms a navegação para /alertas renderizava 7 `Skeleton`
    // ainda invisíveis (retornam `null` até o timer) dentro do grid — a
    // seção inteira colapsava (sem altura), o layout pulava, e reaparecia de
    // repente quando o timer vencia: o "flash"/"sombra" relatado no vídeo.
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        {cards.map(c => <Skeleton key={c.id} delay={0} className="h-16 w-full rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
      {cards.map(card => {
        const Icon = card.icon;
        const isActive = activeType === card.id;
        // A contagem decide o "acender" do ícone (decisão do PO, 16/08/2026).
        const total = counts?.[card.id] || 0;
        const temOcorrencia = total > 0;

        // Cor do TIPO (ver ALERTA_TIPO_CORES em lib/statusColors.js). O
        // fallback existe porque `pb_hooks/alerta-escala.pb.js` pode, no
        // futuro, gerar um tipo ainda não mapeado aqui: melhor um card sem
        // filete colorido do que uma tela quebrada.
        const cor = ALERTA_TIPO_CORES[card.id] || null;

        return (
          <Card
            key={card.id}
            className={cn(
              'cursor-pointer transition-all duration-200 hover:-translate-y-1',
              ACENTO_LARGURA,
              // Seleção: anel na cor de interação do próprio DS. Antes era
              // `ring-current`, que só funcionava porque o card inteiro herdava
              // a tinta do tom — sem o fundo pintado, `current` viraria a cor do
              // texto e o estado selecionado praticamente sumiria.
              isActive && 'ring-2 ring-ds-card-interactive-ring',
            )}
            style={cor ? { borderLeftColor: cor.acento } : undefined}
            onClick={() => onSelectType(isActive ? 'todos' : card.id)}
          >
            <Card.Body className="p-2 flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold mb-1 truncate text-ds-kpi-label">{card.title}</p>
                <p className="text-2xl font-bold text-ds-kpi-value">
                  {total}
                </p>
              </div>
              {/* Com ocorrência, o círculo assume a família do tipo (fundo
                  `tinta` + traço `acento`); zerado, fica no neutro do DS —
                  por isso os dois caminhos são excludentes: `style` venceria
                  a classe de fundo se coexistissem. */}
              <div
                className={cn('p-2 rounded-full shrink-0', !(temOcorrencia && cor) && ICONE_NEUTRO)}
                style={temOcorrencia && cor ? { backgroundColor: cor.tinta, color: cor.acento } : undefined}
              >
                <Icon className="h-5 w-5" />
              </div>
            </Card.Body>
          </Card>
        );
      })}
    </div>
  );
};

export default AlertaSummaryCards;
