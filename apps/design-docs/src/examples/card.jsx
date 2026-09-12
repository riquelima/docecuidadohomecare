/**
 * examples/card.jsx — Exemplos reais da família Cards
 * ============================================================================
 * Faixa de KPI do painel, resumo de contrato e estado vazio — os três usos
 * que o Cap. 5 e o Cap. 11 descrevem.
 */
import {
  Button,
  Card,
  CardSkeleton,
  EmptyCard,
  KpiCard,
  StatisticCard,
  SummaryCard,
  WarningCard,
} from '@ds';

/** 1 · Faixa de KPI do painel — lê-se como um instrumento único. */
export function FaixaDeKpi() {
  return (
    <div className="grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        label="Pacientes ativos"
        value="128"
        unit="pacientes"
        delta={{ value: '6 no mês', direction: 'up', tone: 'positive' }}
      />
      <KpiCard
        label="Plantões hoje"
        value="47"
        unit="plantões"
        signal="attention"
        context="2 sem cobertura"
      />
      <KpiCard
        label="Faturamento"
        value="927.400"
        unit="R$"
        series={[812, 848, 866, 891, 903, 927]}
        delta={{ value: '2,7% vs junho', direction: 'up', tone: 'positive' }}
      />
      <KpiCard
        label="Inadimplência"
        value="3,2"
        unit="%"
        context="R$ 18.400 · 4 títulos"
        delta={{ value: '0,4 p.p.', direction: 'down', tone: 'positive' }}
      />
    </div>
  );
}

/** 2 · Resumo de contrato — cabeçalho com uma ação, pares rótulo/valor. */
export function ResumoDeContrato() {
  return (
    <div className="w-full max-w-md">
      <SummaryCard
        title="Contrato vigente"
        action={<Button size="compact">Abrir</Button>}
        items={[
          { label: 'Número', value: 'CT-0412' },
          { label: 'Vigência', value: '01/03/26 – 28/02/27' },
          { label: 'Modalidade', value: '12h diurno' },
          { label: 'Mensal', value: 'R$ 8.400,00' },
        ]}
      />
    </div>
  );
}

/** 3 · Estado vazio — a primeira tela de todo cliente novo. */
export function EstadoVazio() {
  return (
    <div className="w-full max-w-md">
      <EmptyCard
        title="Nenhum plantão hoje"
        description="Cadastre o primeiro paciente e a escala aparece aqui automaticamente."
        action={
          <Button variant="primary" size="compact">
            Cadastrar paciente
          </Button>
        }
      />
    </div>
  );
}

/** Mensagem inline — o filete lateral qualifica, o texto informa. */
export function MensagemInline() {
  return (
    <div className="grid w-full max-w-lg gap-3">
      <WarningCard
        title="Contrato vence em 12 dias"
        description="Gerar aditivo de renovação antes de 07/08 para não interromper o atendimento."
        action={<Button size="compact">Gerar aditivo</Button>}
      />
      <WarningCard
        tone="critical"
        title="3 pacientes em admissão sem PAD"
        description="A cobrança do primeiro mês não pode ser emitida sem o plano de atendimento domiciliar."
        action={<Button size="compact">Ver lista</Button>}
      />
    </div>
  );
}

/** Composição livre — cabeçalho, corpo e rodapé. */
export function CardComposto() {
  return (
    <div className="grid w-full max-w-md gap-3">
      <Card>
        <Card.Header title="Observações" action={<Button size="compact">Editar</Button>} />
        <Card.Body>
          Paciente acamado, mobilidade reduzida. Prefere cuidadora com experiência em curativos.
        </Card.Body>
        <Card.Footer>
          <Button size="compact" variant="primary">
            Salvar
          </Button>
        </Card.Footer>
      </Card>

      {/* A segunda forma do cabeçalho (E-04), lado a lado com a primeira: é
          assim que se vê que a faixa de 36 não mudou — ela só deixa de ser a
          única opção quando existe linha de apoio. */}
      <Card>
        <Card.Header
          title="Fazer Backup"
          description="Exporta todos os registros do banco em um arquivo JSON estruturado."
          action={<Button size="compact">Baixar</Button>}
        />
        <Card.Body>40 coleções · última exportação há 3 dias.</Card.Body>
      </Card>
    </div>
  );
}

/** Enquanto o dado não chega — a forma final, não um retângulo genérico. */
export function CarregandoDado() {
  return (
    <div className="grid w-full max-w-lg gap-3 sm:grid-cols-2">
      <CardSkeleton />
      <StatisticCard
        title="Faturamento · últimos 6 meses"
        value="927.400"
        unit="R$"
        series={[812, 848, 866, 891, 903, 927]}
      />
    </div>
  );
}
