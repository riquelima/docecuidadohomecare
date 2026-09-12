import { CardSkeleton, EmptyCard, InfoCard, KpiCard, WarningCard } from '@ds';
import {
  CardComposto,
  CarregandoDado,
  EstadoVazio,
  FaixaDeKpi,
  MensagemInline,
  ResumoDeContrato,
} from '@/examples/card.jsx';
import { Mono } from '@/components/Doc.jsx';

export const cardSpec = {
  titulo: 'Cards',
  objetivo: 'Agrupar informação que é lida junta.',
  familia: 'Card',
  prefixosDeToken: ['--ds-card-', '--ds-kpi-', '--ds-empty-', '--ds-skeleton-', '--ds-sparkline-'],

  introducao: (
    <>
      <p>
        KPI com delta e contexto responde “e daí?” sem exigir clique — a diferença entre painel que
        informa e painel que decide.
      </p>
      <p>
        A superfície <strong>não tem sombra</strong>. Elevação estrutural vem de borda. Sombra
        existiria só para separar cards adjacentes, e se dois cards precisam de sombra para se
        distinguir, o problema é o espaçamento do container.
      </p>
    </>
  ),

  quandoUsar: [
    'Um assunto que se lê junto: um contrato, um KPI, uma mensagem.',
    'Um número que decide algo — com unidade, delta e contexto.',
    'Um estado vazio que precisa nomear o próximo passo.',
    'A forma do conteúdo enquanto o dado não chega (skeleton).',
  ],

  quandoNaoUsar: [
    'Para agrupar dois assuntos — são dois cards irmãos, nunca aninhados.',
    'Para dar margem ao conteúdo: card não define margem externa; espaçamento é do container.',
    'Para separar visualmente com sombra: use espaçamento, não elevação.',
    'Para tabela — a família 5 tem componente próprio.',
  ],

  anatomia: {
    descricao: (
      <>
        <p>
          Cabeçalho de 36 com hairline, inset de 16, borda de superfície de 1px e raio 4 — 6 quando
          o card flutua sobre o conteúdo. No máximo <strong>uma</strong> ação no cabeçalho.
        </p>
        <p>
          O cabeçalho tem <strong>duas formas</strong>, escolhidas pelo conteúdo e nunca pelo
          chamador (E-04). Sem <Mono>description</Mono>, é a faixa de 36 de sempre. Com{' '}
          <Mono>description</Mono>, empilha título e linha de apoio e passa a ter altura própria.
          As duas nunca se compõem — e é por isso que acrescentar a descrição não mexeu em nenhum
          card existente.
        </p>
      </>
    ),
    diagrama: `┌──────────────────────────────────────┐
│ Título                     [ação]    │  cabeçalho 36 · hairline embaixo
├──────────────────────────────────────┤
│  conteúdo                            │  inset 16
└──────────────────────────────────────┘  borda 1px · raio 4 · SEM SOMBRA

┌──────────────────────────────────────┐
│ Título                     [ação]    │  com description: empilha,
│ linha de apoio                       │  altura própria, mesmo hairline
├──────────────────────────────────────┤
│  conteúdo                            │
└──────────────────────────────────────┘`,
    palco: <CardComposto />,
  },

  variantes: {
    descricao: (
      <p>
        Oito componentes, todos compondo <Mono>Card</Mono> — nenhum reimplementa a superfície. Mudar
        o raio do card muda os oito de uma vez.
      </p>
    ),
    palco: (
      <div className="grid w-full gap-3 sm:grid-cols-2">
        <KpiCard label="Pacientes ativos" value="128" unit="pacientes" />
        <InfoCard title="Observações" description="Paciente acamado, mobilidade reduzida." />
        <WarningCard title="Contrato vence em 12 dias" />
        <EmptyCard
          title="Nenhum documento gerado"
          description="Escolha um modelo para gerar o primeiro."
          action={<span className="text-sm font-semibold text-teal-800">Escolher modelo</span>}
        />
      </div>
    ),
  },

  estados: {
    descricao: (
      <p>
        O card não tem estados de interação — tem <strong>situações do conteúdo</strong>: com dado,
        carregando, vazio e em alerta. O KPI acrescenta o sinal, que é um ponto junto ao rótulo e{' '}
        <strong>nunca uma barra</strong>: um alerta nunca é maior que o dado que ele qualifica.
      </p>
    ),
    palco: (
      <div className="grid w-full gap-3 sm:grid-cols-3">
        <KpiCard label="Plantões hoje" value="47" unit="plantões" />
        <KpiCard label="Plantões hoje" value="47" unit="plantões" signal="attention" context="2 sem cobertura" />
        <CardSkeleton lines={2} />
      </div>
    ),
  },

  exemplos: [
    {
      titulo: '1 · Faixa de KPI do painel',
      descricao: 'Lê-se como um instrumento único: o quê, agora, para onde.',
      render: <FaixaDeKpi />,
    },
    {
      titulo: '2 · Resumo de contrato',
      descricao: 'Cabeçalho com uma ação e pares rótulo/valor em lista de definição.',
      render: <ResumoDeContrato />,
    },
    {
      titulo: '3 · Estado vazio',
      descricao:
        'A primeira tela de todo cliente novo. O título nomeia o próximo passo, nunca a ausência.',
      render: <EstadoVazio />,
    },
    {
      titulo: 'Mensagem inline',
      descricao: 'O filete lateral qualifica o tom; o texto informa; a ação resolve.',
      render: <MensagemInline />,
    },
    {
      titulo: 'Enquanto o dado não chega',
      descricao: 'O skeleton espelha a forma final — não um retângulo genérico.',
      render: <CarregandoDado />,
    },
  ],

  boasPraticas: [
    'Um assunto por card.',
    'Cabeçalho com no máximo uma ação.',
    'KPI com valor, unidade, delta e contexto.',
    'Empty com verbo e ação obrigatória.',
    'O tom do delta é do negócio, não da direção: inadimplência que cai é positiva.',
  ],

  antiPatterns: [
    'Card dentro de card.',
    'Sombra para separar cards adjacentes.',
    'KPI sem unidade.',
    'Gradiente de fundo em card de dado.',
    '“Sem dados disponíveis” como estado vazio.',
  ],

  acessibilidade: [
    'Card é <section>; cabeçalho é <header>; rodapé é <footer>.',
    'SummaryCard usa <dl>/<dt>/<dd> — pares rótulo/valor são lista de definição.',
    'WarningCard é anunciado como role="status".',
    'Sparkline tem role="img" e rótulo acessível: gráfico sem nome não informa.',
    'CardSkeleton é aria-hidden — o texto de carregamento pertence ao container.',
    'Card com onClick vira alvo operável por Enter e Espaço.',
    'A direção do delta aparece em forma (▲ ▼ —), não só em cor.',
  ],

  codigo: `import { Card, KpiCard, EmptyCard } from '@/design-system';

// KPI: o sinal é um ponto junto ao rótulo — nunca uma barra
<KpiCard
  label="Plantões hoje"
  value="47"
  unit="plantões"
  signal="attention"
  context="2 sem cobertura"
/>

// Composição livre
<Card>
  <Card.Header title="Observações" action={<Button size="compact">Editar</Button>} />
  <Card.Body>Paciente acamado, mobilidade reduzida.</Card.Body>
</Card>

// Cabeçalho de duas linhas: basta a descrição — a altura se ajusta sozinha
<Card>
  <Card.Header
    title="Fazer Backup"
    description="Exporta todos os registros em um arquivo JSON estruturado."
    action={<Button size="compact">Baixar</Button>}
  />
  <Card.Body>…</Card.Body>
</Card>

// Estado vazio: action é obrigatório
<EmptyCard
  title="Nenhum plantão hoje"
  description="Cadastre o primeiro paciente e a escala aparece aqui."
  action={<Button variant="primary">Cadastrar paciente</Button>}
/>`,

  composicao: {
    descricao: (
      <>
        <p>
          <Mono>KpiCard</Mono> <strong>compõe</strong> o <Mono>StatusDot</Mono> da família Badges em
          vez de recriar o ponto de 6px. Um sinal, um tamanho, em todo o produto — e há teste que
          falha se alguém criar um token próprio de sinal para o KPI.
        </p>
        <p>
          Da mesma forma, todos os oito componentes compõem <Mono>Card</Mono>: nenhum redesenha
          borda, raio ou inset.
        </p>
      </>
    ),
    palco: (
      <div className="grid w-full gap-3 sm:grid-cols-2">
        <KpiCard label="Documentação vencida" value="2" unit="cuidadoras" signal="critical" />
        <KpiCard
          label="Faturamento"
          value="927.400"
          unit="R$"
          series={[812, 848, 866, 891, 903, 927]}
        />
      </div>
    ),
  },

  temaGlobal: (
    <p>
      Camada 3: <Mono>--ds-card-*</Mono>, <Mono>--ds-kpi-*</Mono>, <Mono>--ds-empty-*</Mono>,{' '}
      <Mono>--ds-sparkline-*</Mono> e <Mono>--ds-skeleton-*</Mono>. Trocar{' '}
      <Mono>--ds-card-border</Mono> repinta os cards sem tocar em <Mono>--ds-border-surface</Mono>,
      que continua servindo tabela e container. A ponte ainda não cobre a borda de card — está
      registrada como pendência P10.
    </p>
  ),
};

export default cardSpec;
