/**
 * components/academia/BarraProgresso.jsx — barra de progresso da Academia.
 * ============================================================================
 * ACADEMIA-001.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. Envelopa o `Progress` de `@/components/ui/progress` em vez de desenhar
 *    outra barra: é o mesmo primitivo que o Wizard já usa, e é dele que vêm
 *    `role="progressbar"` e `aria-valuenow/min/max` de graça (Radix). O que
 *    este componente acrescenta é o que a Academia repete em toda tela —
 *    rótulo, contagem "7 de 11 aulas" e percentual — para que trilha, curso e
 *    lista de aulas leiam exatamente igual.
 *
 * 2. `aria-label` é obrigatório na prática. Uma página da Academia tem várias
 *    barras (uma por curso da trilha); sem rótulo acessível todas se anunciam
 *    como "barra de progresso, 40%" e o aluno cego não sabe de qual curso se
 *    trata. Sem `rotulo`, cai num rótulo genérico — nunca fica sem nenhum.
 *
 * 3. A CONTAGEM VEM ANTES DO PERCENTUAL. "7 de 11 aulas" é acionável ("faltam
 *    4"); "64%" é abstrato. Quando as duas informações existem, a contagem é
 *    a que ganha destaque e o percentual vira apoio.
 *
 * 4. O valor é sempre saneado (0–100, inteiro) antes de chegar ao Radix:
 *    percentual acima de 100 dispara aviso do Radix e desenha barra estourada,
 *    e `NaN` some com a barra inteira. Progresso vindo de dado real merece
 *    essa rede.
 */
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

/** Alturas por tamanho. `md` repete a altura padrão do primitivo (h-2). */
const ALTURAS = {
  sm: 'h-1',
  md: 'h-2',
  lg: 'h-3',
};

/**
 * @param {object} props
 * @param {number} props.valor — percentual 0–100.
 * @param {string} [props.rotulo] — o que está sendo medido; vira `aria-label`.
 * @param {'sm'|'md'|'lg'} [props.tamanho='md']
 * @param {boolean} [props.mostrarPercentual=true]
 * @param {number} [props.concluidas] — parte concluída (habilita "7 de 11 aulas").
 * @param {number} [props.total] — total da contagem.
 * @param {string} [props.unidade='aulas'] — substantivo da contagem.
 * @param {string} [props.className]
 */
export function BarraProgresso({
  valor,
  rotulo,
  tamanho = 'md',
  mostrarPercentual = true,
  concluidas,
  total,
  unidade = 'aulas',
  className,
}) {
  const percentual = Math.max(0, Math.min(100, Math.round(Number(valor) || 0)));

  const temContagem = Number.isFinite(Number(concluidas)) && Number.isFinite(Number(total)) && Number(total) > 0;
  const contagem = temContagem ? `${Number(concluidas)} de ${Number(total)} ${unidade}` : null;

  const temLinhaDeTexto = Boolean(rotulo) || Boolean(contagem) || mostrarPercentual;

  return (
    <div className={cn('space-y-1.5', className)}>
      {temLinhaDeTexto ? (
        <div className="flex items-baseline justify-between gap-3 text-xs">
          {rotulo ? <span className="truncate font-medium text-ds-card-title">{rotulo}</span> : <span />}
          <span className="shrink-0 whitespace-nowrap texto-secundario-academia">
            {contagem}
            {contagem && mostrarPercentual ? ' · ' : ''}
            {mostrarPercentual ? `${percentual}%` : ''}
          </span>
        </div>
      ) : null}

      {/*
        `role="progressbar"` vem do primitivo. Os `aria-value*` NÃO vêm:
        `components/ui/progress.jsx` desestrutura `value` das props e nunca o
        repassa ao `ProgressPrimitive.Root` — a barra é desenhada por um
        `transform` inline, e o Radix, sem valor, marca
        `data-state="indeterminate"` e omite `aria-valuenow`/`aria-valuetext`.
        Enquanto esse componente compartilhado não for corrigido (o conserto é
        de uma linha, mas fora do escopo da Academia e afeta também o Wizard),
        declaramos os quatro atributos aqui: eles são espalhados DEPOIS dos do
        Radix (`...progressProps`), então prevalecem. Sem isto, o leitor de
        tela anuncia "barra de progresso" e nenhum número.
      */}
      <Progress
        value={percentual}
        aria-label={rotulo || (contagem ? `Progresso: ${contagem}` : 'Progresso')}
        aria-valuenow={percentual}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={contagem ? `${percentual}% — ${contagem}` : `${percentual}%`}
        className={ALTURAS[tamanho] || ALTURAS.md}
      />
    </div>
  );
}

export default BarraProgresso;
