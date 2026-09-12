import {
  Badge,
  Chip,
  Counter,
  StatusBadge,
  StatusDot,
  Tag,
  BADGE_VOCABULARY,
  DS_CATEGORIES,
} from '@ds';
import {
  ColunaSituacao,
  ContadoresDoMenu,
  FiltrosAplicados,
  GruposDeColecao,
} from '@/examples/badge.jsx';
import { Mono } from '@/components/Doc.jsx';

const TONS = ['positive', 'attention', 'critical', 'info', 'neutral'];

export const badgeSpec = {
  titulo: 'Badges',
  objetivo:
    'Comunicar o estado de uma entidade de forma escaneável — badge sempre tem texto; cor é reforço, nunca informação.',
  familia: 'Badge',
  prefixosDeToken: [
    '--ds-badge-',
    '--ds-tag-',
    '--ds-chip-',
    '--ds-counter-',
    '--ds-dot-',
    '--ds-categorical-',
  ],

  introducao: (
    <>
      <p>
        Com vocabulário fechado, a coluna Situação passa a ser escaneada por forma e posição — o
        usuário para de ler badge e começa a ver padrão. É isso que a família entrega; a cor é o
        último canal, não o primeiro.
      </p>
      <p>
        <strong>Cinco formas, cinco significados, nunca trocados.</strong> Trocar a forma troca o
        significado, e é assim que um sistema perde legibilidade sem que ninguém saiba explicar por
        quê.
      </p>
      <p>
        As quatro primeiras <strong>qualificam</strong> — dizem o que o dado significa. <Mono>Tag</Mono>,
        a quinta, <strong>classifica</strong>: diz a que grupo o dado pertence, e não afirma nada
        sobre ele. Daí ela usar uma escala de cor própria, sem carga semântica (E-03).
      </p>
    </>
  ),

  quandoUsar: [
    'Badge: o estado de uma entidade — ativo, vencido, assinado, coberto.',
    'Chip: um filtro aplicado, que o usuário pode remover.',
    'Counter: uma contagem em navegação — quantos itens, quantas pendências.',
    'StatusDot: presença, risco ou status de sistema, sempre acompanhado de rótulo.',
    'Tag: a categoria a que o item pertence — Financeiro, Clínico, Cadastros.',
  ],

  quandoNaoUsar: [
    'Para ação — badge não é clicável. O que é clicável é Chip (removível) ou Button.',
    'Dois badges na mesma célula: um badge por linha. Risco e prioridade viram StatusDot ou coluna própria.',
    'Frase inteira dentro do badge — o rótulo é curto e vem do vocabulário fechado.',
    'Cor sem texto: nenhum estado é comunicado só por cor (Cap. 14).',
    'Tag para dizer estado, ou Badge para dizer categoria — são vocabulários separados, e trocá-los faz o produto afirmar o que não quis dizer.',
  ],

  anatomia: {
    descricao: (
      <p>
        Caixa de 20, padding 2/7, raio 2, mono 10 em caixa alta. As medidas 2 e 7 não são paradas da
        régua de sete degraus — são medidas de caixa especificadas em texto no Cap. 7 e nomeadas em
        token (D32).
      </p>
    ),
    diagrama: `Badge     caixa 20 · padding 2/7 · raio 2 · mono 10 caixa alta
Tag       altura 20 · raio 4 · sans 12 · caixa normal
Chip      altura 24 · raio 4 · sans 12 · removível
Counter   pílula · mono tabular
StatusDot círculo 6px + rótulo obrigatório`,
    palco: (
      <>
        <Badge tone="positive">ATIVO</Badge>
        <Tag category={3}>Financeiro</Tag>
        <Chip onRemove={() => {}}>Bairro: Boa Viagem</Chip>
        <Counter value={128} />
        <StatusDot tone="critical" label="Alto" />
      </>
    ),
  },

  variantes: {
    descricao: (
      <p>
        Os cinco papéis semânticos da Fundação, com o par fundo/tinta <strong>sempre fixo</strong>.
        Todos verificados em ≥ 4,5:1 por teste automatizado.
      </p>
    ),
    palco: TONS.map((tone) => (
      <Badge key={tone} tone={tone}>
        {tone.toUpperCase()}
      </Badge>
    )),
  },

  /* DS-006 — o bloco que explica por que existem dois sistemas de cor. */
  categorias: {
    descricao: (
      <>
        <p>
          A escala categórica responde a uma pergunta <strong>diferente</strong> da do tom:
          não <em>o que este dado significa</em>, mas <em>a que grupo ele pertence</em>. Por isso
          não reaproveita nenhum dos cinco papéis semânticos — pintar o grupo “Financeiro” de
          <Mono>critical</Mono> afirmaria que o grupo está em estado crítico, e ele não está.
        </p>
        <p>
          Os oito degraus são <strong>ordinais</strong>: <Mono>4</Mono> não é pior nem maior que
          <Mono>2</Mono>. O número é só a posição na escala — é o que mantém o nome verdadeiro
          depois de o token ser repintado. Todos passam AA (≥ 4,5:1), verificado por contrato.
        </p>
        <p>
          Oito é <strong>teto, não meta</strong>. Acima disso o olho deixa de separar os grupos, e a
          resposta certa é agrupar categorias — nunca inventar o nono degrau. Use{' '}
          <Mono>mapaDeCategorias</Mono> para que a mesma chave caia no mesmo degrau em todas as
          telas; escolher o número à mão é como a deriva começa.
        </p>
      </>
    ),
    palco: DS_CATEGORIES.map((n) => (
      <Tag key={n} category={n}>
        Categoria {n}
      </Tag>
    )),
  },

  estados: {
    descricao: (
      <p>
        Badge não tem estado de interação — não é clicável, não tem hover nem foco. O que varia é o
        <strong> tom</strong>, e o tom vem do vocabulário do domínio, não do chamador.
      </p>
    ),
    palco: (
      <div className="grid gap-3">
        {Object.entries(BADGE_VOCABULARY).map(([dominio, estados]) => (
          <div key={dominio} className="flex flex-wrap items-center gap-2">
            <span className="w-24 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              {dominio}
            </span>
            {Object.keys(estados).map((estado) => (
              <StatusBadge key={estado} domain={dominio} status={estado} />
            ))}
          </div>
        ))}
      </div>
    ),
  },

  exemplos: [
    {
      titulo: '1 · Coluna Situação',
      descricao:
        'O tom vem do vocabulário. Note que risco não é um segundo badge: é StatusDot com rótulo.',
      render: <ColunaSituacao />,
    },
    {
      titulo: '2 · Filtros aplicados',
      descricao: 'Chip é conteúdo removível. Clique no × — o botão tem rótulo acessível derivado do texto.',
      render: <FiltrosAplicados />,
    },
    {
      titulo: '3 · Contadores do menu',
      descricao: 'Âmbar só onde exige ação; cinza onde dá dimensão de acervo. No máximo três por menu.',
      render: <ContadoresDoMenu />,
    },
    {
      titulo: '4 · Grupos de coleção',
      descricao:
        'O caso real que originou a escala (Wave 1). O grupo não tem estado — "Financeiro" não está bom nem ruim, ele apenas é Financeiro. O degrau vem de mapaDeCategorias, nunca escolhido à mão.',
      render: <GruposDeColecao />,
    },
  ],

  boasPraticas: [
    'Vocabulário fechado por domínio, via StatusBadge.',
    'Caixa alta curta, sempre com texto.',
    'O mesmo estado com a mesma cor em todos os módulos.',
    'Contador âmbar apenas quando exige ação.',
    'StatusDot sempre com rótulo visível.',
    'Degrau da Tag resolvido por mapaDeCategorias, para a mesma chave cair no mesmo degrau em toda tela.',
    'Acima de oito categorias, agrupar — nunca inventar o nono degrau.',
  ],

  antiPatterns: [
    'Badge clicável — isso é chip ou botão.',
    'Dois badges na mesma célula.',
    'Badge só colorido, sem texto.',
    'Frase inteira dentro do badge.',
    'Verde para “pago” e teal para “ativo” no mesmo produto.',
    'Tom semântico para rotular categoria — dizer “crítico” onde só se quis dizer “Financeiro”.',
    'Número de categoria escolhido à mão em cada tela: é assim que a mesma categoria muda de cor entre módulos.',
  ],

  acessibilidade: [
    'Badge e chip são <span> — sem papel interativo e sem foco.',
    'O botão de remover do chip é <button> real, com rótulo derivado do texto ("Remover Bairro: Boa Viagem") e alcançável por teclado.',
    'O ponto do StatusDot é aria-hidden; o rótulo é obrigatório e sempre renderizado.',
    'Contraste ≥ 4,5:1 nos cinco tons e nos oito degraus categóricos, verificado com implementação WCAG 2.1 no próprio teste.',
    'Nenhum estado é comunicado só por cor — a regra vale para daltonismo e para leitor de tela.',
    'Tag sempre tem texto: a cor agrupa, mas quem nomeia o grupo é o rótulo. Oito matizes não são distinguíveis por todo mundo.',
    'O ícone opcional do Badge é aria-hidden e nunca substitui o texto — acelera o reconhecimento de quem já conhece a tela, e some para quem usa leitor.',
  ],

  codigo: `import { StatusBadge, Chip, Counter, StatusDot } from '@/design-system';

// Forma recomendada: o tom vem do domínio, não do chamador
<StatusBadge domain="paciente" status="SUSPENSO" />

// Filtro removível
<Chip onRemove={() => removerFiltro('bairro')}>Bairro: Boa Viagem</Chip>

// Contagem em navegação — âmbar só quando exige ação
<Counter value={4} tone="attention" />

// Risco: ponto + rótulo, nunca um segundo badge
<StatusDot tone="critical" label="Alto" />

// Categoria: escala ordinal, sem carga semântica. O degrau vem do mapa,
// para a mesma chave cair no mesmo degrau em todas as telas.
const degrau = mapaDeCategorias(['Financeiro', 'Clínico', 'Cadastros']);
<Tag category={degrau.Financeiro}>Financeiro</Tag>`,

  composicao: {
    descricao: (
      <>
        <p>
          <Mono>StatusBadge</Mono> é a implementação de referência de D33: o componente resolve a
          aparência <strong>pelo domínio</strong>, consultando <Mono>badgeVocabulary.js</Mono>. O
          módulo do ERP nunca escolhe o tom.
        </p>
        <p>
          Estado fora do vocabulário renderiza como <Mono>neutral</Mono> e avisa em desenvolvimento —
          nunca derruba a tela: um estado novo no banco não pode quebrar a lista.
        </p>
      </>
    ),
    palco: (
      <>
        <StatusBadge domain="contrato" status="VIGENTE" />
        <StatusBadge domain="pagamento" status="A VENCER" />
        <StatusBadge domain="contrato" status="A VENCER" />
        <StatusBadge domain="escala" status="FALTA" />
      </>
    ),
  },

  temaGlobal: (
    <>
      <p>
        O par de cada tom <strong>é</strong> o par semântico da Fundação — verificado por contrato.
        Isso dá dois níveis de controle: trocar <Mono>--ds-semantic-critical-bg</Mono> repinta badge,
        campo em erro e alerta juntos; trocar <Mono>--ds-badge-critical-bg</Mono> repinta só o badge.
      </p>
      <p>
        A <strong>escala categórica é a exceção</strong>: fica fora do alcance do editor e não muda
        entre tenants. Não é esquecimento — oito matizes distinguíveis não podem ser derivados de
        uma única cor de marca sem colapsar justamente a distinção que a escala existe para dar.
        Quem precisar sobrescreve <Mono>--ds-categorical-1-bg</Mono> e seus pares diretamente.
      </p>
    </>
  ),
};

export default badgeSpec;
