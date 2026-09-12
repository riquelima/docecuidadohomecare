/**
 * components/academia/CardCurso.jsx — cartão de um curso no catálogo.
 * ============================================================================
 * ACADEMIA-001.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. O CARTÃO INTEIRO É O ALVO. `Card interactive` já instala `role="button"`,
 *    `tabIndex` e Enter/Espaço (Wave 8b do DS) — as mesmas props aparecem aqui
 *    explicitamente por contrato desta tela; quando `interactive` está em
 *    vigor o DS aplica o trio idêntico e o dele prevalece (ele é espalhado
 *    depois de `...rest`), e o nosso permanece como rede se o cartão algum dia
 *    for renderizado sem `interactive`. `abrir` é SEMPRE uma função, mesmo sem
 *    `onAbrir`: sem `onClick`, o DS renderiza um `<section>` e `role="button"`
 *    num `<section>` viola `aria-allowed-role` (achado registrado no Card.jsx).
 *
 * 2. NOME ACESSÍVEL CURTO, CONTEÚDO COMPLETO. `aria-labelledby` aponta para o
 *    título e `aria-describedby` para a linha de progresso. Sem isso, o nome
 *    do botão seria o cartão inteiro lido de uma vez ("TRAIN-FIN-02
 *    Configuração financeira Garantir que… Intermediário 48min 4 aulas 25%").
 *
 * 3. O CÓDIGO É DADO OPERACIONAL, NÃO ENFEITE. `TRAIN-FIN-02` é como o curso
 *    aparece no material auditado, no plano de treinamento e na conversa com o
 *    gestor — some do título (que é o que o aluno lê) e fica numa linha
 *    própria, em monoespaçada, junto dos metadados.
 *
 * 4. `outdated` NÃO ESCONDE O CURSO. O catálogo mantém conteúdo desatualizado
 *    visível de propósito (`STATUS_VISIVEL_AO_ALUNO`): esconder deixaria o
 *    aluno sem material nenhum sobre a funcionalidade. O que fazemos é AVISAR,
 *    com badge `attention` e `title` explicando que o produto mudou e o
 *    conteúdo está em revisão — o aluno decide se estuda agora ou espera.
 *
 * 5. Um cartão não aninha cartão (Cap. 5): a grade de `CardCurso` é
 *    responsabilidade da página (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`),
 *    e nenhum `CardCurso` deve ser renderizado dentro de outro `Card`.
 */
import { useId } from 'react';
import { BookOpen, Clock } from 'lucide-react';
import { Badge, Card } from '@/design-system';
import { NIVEL, STATUS_CONTEUDO } from '@/lib/academy';
import { cn } from '@/lib/utils';
import BarraProgresso from './BarraProgresso.jsx';

/** Rótulos de nível. O catálogo guarda o valor cru; a tela mostra português. */
const ROTULO_NIVEL = {
  [NIVEL.BASICO]: 'Básico',
  [NIVEL.INTERMEDIARIO]: 'Intermediário',
  [NIVEL.AVANCADO]: 'Avançado',
};

/**
 * Duração em minutos → "48min" / "1h 20min". Mesma regra da `AcademiaPage`,
 * repetida aqui de propósito: são duas linhas, e um utilitário compartilhado
 * só para formatar minutos criaria dependência entre tela e cartão sem
 * ganho real.
 */
const formatarDuracao = (min) => {
  const total = Number(min) || 0;
  if (total < 60) return `${total}min`;
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  return resto === 0 ? `${horas}h` : `${horas}h ${resto}min`;
};

const AVISO_DESATUALIZADO =
  'O produto mudou desde a última revisão deste curso. O conteúdo continua disponível '
  + 'porque ainda descreve o procedimento em quase tudo, mas está em revisão — confirme '
  + 'divergências com o gestor da área antes de aplicar.';

/**
 * @param {object} props
 * @param {object} props.curso — nó do catálogo (`cursoCompleto` ou `CURSOS_POR_ID`).
 * @param {{percentual:number, concluidas:number, totalAulas:number, concluido:boolean}} [props.progresso]
 *   — saída de `progressoDoCurso(cursoId)` do `useAcademia`.
 * @param {(curso:object) => void} [props.onAbrir]
 * @param {string} [props.className]
 */
export function CardCurso({ curso, progresso, onAbrir, className }) {
  const idBase = useId();
  const idTitulo = `${idBase}-titulo`;
  const idResumo = `${idBase}-resumo`;

  if (!curso) return null;

  const totalAulas = progresso?.totalAulas ?? curso.totalAulas ?? 0;
  const concluidas = progresso?.concluidas ?? 0;
  const percentual = progresso?.percentual ?? 0;
  const concluido = Boolean(progresso?.concluido);
  const desatualizado = curso.status === STATUS_CONTEUDO.OUTDATED;

  // Sempre função: ver decisão 1 do cabeçalho.
  const abrir = () => { onAbrir?.(curso); };
  const aoTeclar = (evento) => {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      abrir();
    }
  };

  return (
    <Card
      interactive
      onClick={abrir}
      onKeyDown={aoTeclar}
      tabIndex={0}
      role="button"
      aria-labelledby={idTitulo}
      aria-describedby={idResumo}
      className={cn('flex h-full flex-col', className)}
    >
      <Card.Header
        title={<span id={idTitulo}>{curso.titulo}</span>}
        description={<span className="line-clamp-2">{curso.objetivo}</span>}
      />

      <Card.Body className="flex flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold uppercase tracking-wide texto-secundario-academia">
            {curso.codigo}
          </span>
          {concluido ? <Badge tone="positive">Concluído</Badge> : null}
          {desatualizado ? (
            <Badge tone="attention" title={AVISO_DESATUALIZADO}>Revisão pendente</Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{ROTULO_NIVEL[curso.nivel] || 'Básico'}</Badge>
          <Badge tone="neutral" icon={<Clock size={10} aria-hidden="true" />}>
            {formatarDuracao(curso.duracaoMin)}
          </Badge>
          <Badge tone="neutral" icon={<BookOpen size={10} aria-hidden="true" />}>
            {`${totalAulas} ${totalAulas === 1 ? 'aula' : 'aulas'}`}
          </Badge>
        </div>

        <div id={idResumo} className="mt-auto pt-1">
          <BarraProgresso
            valor={percentual}
            rotulo="Progresso"
            tamanho="sm"
            concluidas={concluidas}
            total={totalAulas}
          />
        </div>
      </Card.Body>
    </Card>
  );
}

export default CardCurso;
