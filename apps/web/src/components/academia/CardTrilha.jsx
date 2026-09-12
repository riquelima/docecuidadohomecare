/**
 * components/academia/CardTrilha.jsx — cartão de uma trilha do currículo.
 * ============================================================================
 * ACADEMIA-001.
 *
 * Irmão do `CardCurso`, um nível acima: a trilha é o currículo de um PERFIL
 * (financeiro, assistencial, RH…) e é a unidade que gera certificado.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. Mesma mecânica de alvo clicável do `CardCurso` — `Card interactive` com
 *    `role="button"`, `tabIndex` e Enter/Espaço; `aria-labelledby` no título e
 *    `aria-describedby` na linha de progresso para o nome do botão não virar o
 *    cartão inteiro. Ver `CardCurso.jsx` para o registro completo do porquê.
 *
 * 2. "OBRIGATÓRIA" É `critical`, NÃO `attention`. Não é um aviso de que algo
 *    pode dar errado: é uma condição institucional — ninguém faz trilha de
 *    área antes do Onboarding. `critical` é o tom que a Academia usa para
 *    regra que não admite escolha do aluno.
 *
 * 3. O CERTIFICADO APARECE PELO CÓDIGO. Quando existe certificado vigente, o
 *    badge mostra o código real emitido (`montarCertificado`), não um genérico
 *    "Certificado": é esse código que o aluno informa ao RH e que torna a
 *    conquista verificável. A validade vai no `title`, porque certificado
 *    desta Academia expira (`VALIDADE_MESES`).
 *
 * 4. O PERCENTUAL DA TRILHA É POR AULA, não por curso — decisão que já vive no
 *    `progressEngine` (um curso de 12 aulas não pode valer o mesmo que um de
 *    2). O cartão apenas exibe o que o motor calculou; a contagem que aparece
 *    ao lado da barra é de AULAS, coerente com o número que a alimenta.
 *
 * 5. A duração total é DERIVADA de `cursosResolvidos`, nunca guardada na
 *    trilha: cursos filtrados por visibilidade (status `draft`/`archived` não
 *    chegam ao aluno) mudariam o total, e um número gravado envelheceria.
 */
import { useId } from 'react';
import { Award, Clock, Layers } from 'lucide-react';
import { Badge, Card } from '@/design-system';
import { STATUS_CONTEUDO } from '@/lib/academy';
import { cn } from '@/lib/utils';
import BarraProgresso from './BarraProgresso.jsx';

/** Duração em minutos → "48min" / "1h 20min" (mesma regra da AcademiaPage). */
const formatarDuracao = (min) => {
  const total = Number(min) || 0;
  if (total < 60) return `${total}min`;
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  return resto === 0 ? `${horas}h` : `${horas}h ${resto}min`;
};

/** Data ISO → "31/08/2027". Devolve null (e o `title` some) se a data faltar. */
const formatarData = (iso) => {
  if (!iso) return null;
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return null;
  return data.toLocaleDateString('pt-BR');
};

/**
 * @param {object} props
 * @param {object} props.trilha — nó do catálogo, já com `cursosResolvidos`.
 * @param {{percentual:number, aulasConcluidas:number, totalAulas:number, totalCursos:number, concluida:boolean}} [props.progresso]
 *   — saída de `progressoDaTrilha(trilhaId)` do `useAcademia`.
 * @param {{codigo:string, valido_ate?:string}|null} [props.certificado]
 *   — saída de `certificadoVigente(trilhaId)`; null quando não há.
 * @param {(trilha:object) => void} [props.onAbrir]
 * @param {string} [props.className]
 */
export function CardTrilha({ trilha, progresso, certificado, onAbrir, className }) {
  const idBase = useId();
  const idTitulo = `${idBase}-titulo`;
  const idResumo = `${idBase}-resumo`;

  if (!trilha) return null;

  const cursos = trilha.cursosResolvidos || [];
  const totalCursos = progresso?.totalCursos ?? (cursos.length || trilha.cursos?.length || 0);
  const duracaoTotal = cursos.reduce((soma, curso) => soma + (curso?.duracaoMin || 0), 0);
  const totalAulas = progresso?.totalAulas ?? 0;
  const aulasConcluidas = progresso?.aulasConcluidas ?? 0;
  const percentual = progresso?.percentual ?? 0;

  const validoAte = formatarData(certificado?.valido_ate);

  const abrir = () => { onAbrir?.(trilha); };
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
        title={<span id={idTitulo}>{trilha.titulo}</span>}
        description={<span className="line-clamp-2">{trilha.descricao}</span>}
      />

      <Card.Body className="flex flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold uppercase tracking-wide texto-secundario-academia">
            {trilha.codigo}
          </span>
          {trilha.obrigatoria ? <Badge tone="critical">Obrigatória</Badge> : null}
          {/* Paridade com CardCurso: trilha desatualizada continua visível, mas
              declarada. Esconder o material porque o produto mudou deixaria o
              aluno sem nada; omitir o aviso o faria estudar procedimento velho. */}
          {trilha.status === STATUS_CONTEUDO.OUTDATED ? (
            <Badge tone="attention" title="O produto mudou desde a última revisão deste conteúdo. O material segue disponível, mas confira a tela real antes de executar.">
              Revisão pendente
            </Badge>
          ) : null}
          {certificado?.codigo ? (
            <Badge
              tone="positive"
              icon={<Award size={10} aria-hidden="true" />}
              title={validoAte ? `Certificado válido até ${validoAte}.` : 'Certificado vigente.'}
            >
              {certificado.codigo}
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral" icon={<Layers size={10} aria-hidden="true" />}>
            {`${totalCursos} ${totalCursos === 1 ? 'curso' : 'cursos'}`}
          </Badge>
          {duracaoTotal > 0 ? (
            <Badge tone="neutral" icon={<Clock size={10} aria-hidden="true" />}>
              {formatarDuracao(duracaoTotal)}
            </Badge>
          ) : null}
        </div>

        <div id={idResumo} className="mt-auto pt-1">
          <BarraProgresso
            valor={percentual}
            rotulo="Progresso"
            tamanho="sm"
            concluidas={aulasConcluidas}
            total={totalAulas}
          />
        </div>
      </Card.Body>
    </Card>
  );
}

export default CardTrilha;
