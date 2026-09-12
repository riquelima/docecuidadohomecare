/**
 * components/academia/ListaAulas.jsx — sumário navegável de um curso.
 * ============================================================================
 * ACADEMIA-001.
 *
 * Renderiza os módulos do curso com suas aulas, marcando o que já foi feito e
 * onde o aluno está. É a mesma peça usada na página do curso (sumário) e ao
 * lado do player (navegação entre aulas) — por isso recebe `aulaAtualId` em
 * vez de descobrir sozinha onde está.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. CADA AULA É UM `<button>` NATIVO dentro de um `<li>`. Foi a escolha em
 *    vez de `<div onClick>` com `role="button"`: botão nativo já entra na
 *    ordem de tabulação, já responde a Enter/Espaço e já se anuncia como
 *    acionável, sem uma linha de JavaScript. Por cima disso, Seta para
 *    cima/baixo move o foco entre aulas — o sumário de um curso é uma lista
 *    longa, e obrigar 11 Tabs para chegar na última é hostil.
 *
 * 2. `aria-current="step"` (e não `aria-selected` nem `aria-current="page"`)
 *    na aula atual: as aulas são as ETAPAS de um percurso ordenado, que é
 *    exatamente o que `step` descreve. `page` seria mentira — não são páginas
 *    irmãs de navegação, e a aula pode estar aberta na mesma rota.
 *
 * 3. O ÍCONE DE STATUS NÃO É O ÚNICO CANAL. `CheckCircle2`/`CircleDot`/
 *    `Circle` são `aria-hidden` e cada item carrega o status por extenso em
 *    texto `sr-only` ("Concluída", "Em andamento", "Não iniciada"). Cor e
 *    forma são reforço; a informação está no texto (regra do DS).
 *
 * 4. O STATUS SAI DE `statusDoConteudo`, não de leitura direta do mapa.
 *    `mapaProgresso` é um `Map` (ver `indexarProgresso`), e indexá-lo com
 *    colchetes devolveria `undefined` silenciosamente — toda aula apareceria
 *    como não iniciada. Usar a função do motor blinda contra isso e mantém a
 *    regra de "o que conta como concluído" num lugar só.
 *
 * 5. HIERARQUIA DE TÍTULOS: o módulo é `<h3>`, assumindo página com `<h1>` do
 *    `PageLayout` e `<h2>` do curso. Aula não vira título — é item de lista,
 *    e transformar 11 aulas em 11 headings polui a navegação por headings do
 *    leitor de tela sem ajudar ninguém.
 */
import { useRef } from 'react';
import { CheckCircle2, Circle, CircleDot } from 'lucide-react';
import { STATUS_PROGRESSO, statusDoConteudo } from '@/lib/academy';
import { cn } from '@/lib/utils';

/** Aparência e texto de cada status. O texto é o canal principal. */
const APARENCIA_STATUS = {
  [STATUS_PROGRESSO.CONCLUIDO]: {
    Icone: CheckCircle2,
    rotulo: 'Concluída',
    classe: 'text-ds-badge-positive-fg',
  },
  [STATUS_PROGRESSO.EM_ANDAMENTO]: {
    Icone: CircleDot,
    rotulo: 'Em andamento',
    classe: 'text-ds-badge-attention-fg',
  },
  [STATUS_PROGRESSO.NAO_INICIADO]: {
    Icone: Circle,
    rotulo: 'Não iniciada',
    classe: 'texto-secundario-academia',
  },
};

/**
 * @param {object} props
 * @param {object} props.curso — nó do catálogo com `modulos[].aulas[]`.
 * @param {Map<string,object>} props.mapaProgresso — `mapaProgresso` do `useAcademia`.
 * @param {string} [props.aulaAtualId] — aula em foco; ganha destaque e `aria-current`.
 * @param {(aulaId:string) => void} [props.onSelecionar]
 * @param {string} [props.className]
 */
export function ListaAulas({ curso, mapaProgresso, aulaAtualId, onSelecionar, className }) {
  const containerRef = useRef(null);

  if (!curso || !Array.isArray(curso.modulos) || curso.modulos.length === 0) return null;

  /**
   * Seta para cima/baixo move o foco entre as aulas; Home/End vão às pontas.
   * A consulta é feita no momento do evento (e não guardada em ref por item)
   * para não manter um array de refs em sincronia com o catálogo.
   */
  const aoTeclar = (evento) => {
    const teclas = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!teclas.includes(evento.key)) return;

    const itens = Array.from(containerRef.current?.querySelectorAll('[data-aula-item]') || []);
    if (itens.length === 0) return;

    const atual = itens.indexOf(evento.target);
    if (atual === -1) return;

    evento.preventDefault();
    const destino = {
      ArrowDown: Math.min(atual + 1, itens.length - 1),
      ArrowUp: Math.max(atual - 1, 0),
      Home: 0,
      End: itens.length - 1,
    }[evento.key];
    itens[destino]?.focus();
  };

  return (
    <nav
      ref={containerRef}
      aria-label={`Aulas do curso ${curso.titulo}`}
      onKeyDown={aoTeclar}
      className={cn('space-y-5', className)}
    >
      {curso.modulos.map((modulo) => (
        <section key={modulo.id}>
          <h3 className="text-sm font-semibold text-ds-card-title">{modulo.titulo}</h3>
          {modulo.descricao ? (
            <p className="mt-0.5 text-xs texto-secundario-academia">{modulo.descricao}</p>
          ) : null}

          <ol className="mt-2 space-y-1">
            {(modulo.aulas || []).map((aula) => {
              const status = statusDoConteudo(mapaProgresso, aula.id);
              const { Icone, rotulo, classe } = APARENCIA_STATUS[status] || APARENCIA_STATUS[STATUS_PROGRESSO.NAO_INICIADO];
              const atual = aula.id === aulaAtualId;

              return (
                <li key={aula.id}>
                  <button
                    type="button"
                    data-aula-item=""
                    onClick={() => onSelecionar?.(aula.id)}
                    aria-current={atual ? 'step' : undefined}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-ds-sm px-2 py-2 text-left transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
                      atual
                        ? 'bg-muted font-semibold text-ds-card-title ring-1 ring-inset ring-ds-brand'
                        : 'hover:bg-muted/60',
                    )}
                  >
                    <Icone size={16} aria-hidden="true" className={cn('shrink-0', classe)} />
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {aula.titulo}
                      <span className="sr-only">{` — ${rotulo}`}</span>
                    </span>
                    <span className="shrink-0 text-xs texto-secundario-academia">
                      {`${Number(aula.duracaoMin) || 0} min`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </nav>
  );
}

export default ListaAulas;
