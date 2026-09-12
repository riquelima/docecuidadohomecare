import * as React from 'react';
import { ptBR } from 'date-fns/locale';
import { CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

// Conversões locais 'YYYY-MM-DD' <-> Date, com meio-dia fixo (T12:00:00) para
// evitar off-by-one por fuso horário — mesma convenção já usada em todo o
// projeto (ver escalaShared/pricingEngine/formatters).
const toDate = (isoStr) => {
  if (!isoStr) return undefined;
  const d = new Date(`${String(isoStr).slice(0, 10)}T12:00:00`);
  return isNaN(d.getTime()) ? undefined : d;
};
const toIso = (date) => {
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

/**
 * DatePicker — substitui o `<input type="date">` nativo (calendário do
 * navegador, com rolagem de anos pouco funcional para datas antigas, ex.:
 * data de nascimento) por um calendário próprio (Popover + Calendar do
 * design system, react-day-picker).
 *
 * Navegação de mês/ano por Select estilizado do próprio design system (em
 * vez do `<select>` nativo do react-day-picker, que renderiza um combo sem
 * estilo — a lista suspensa "crua" do navegador, destoando do resto do
 * modal). Pula direto para qualquer ano, sem rolar lista.
 *
 * Interface de valor idêntica ao `<input type="date">` que substitui: recebe
 * e emite string 'YYYY-MM-DD' — troca é 1:1 em qualquer form existente.
 *
 * @param {string} value — 'YYYY-MM-DD' ou ''
 * @param {(e: { target: { value: string } }) => void} onChange — mesmo formato de evento do input nativo
 * @param {number} [fromYear] — ano mínimo selecionável (default: 100 anos atrás)
 * @param {number} [toYear] — ano máximo selecionável (default: ano atual + 5)
 */
export function DatePicker({ value, onChange, placeholder = 'dd/mm/aaaa', className, disabled, fromYear, toYear, id, name }) {
  const [open, setOpen] = React.useState(false);
  const selected = toDate(value);
  const anoAtual = new Date().getFullYear();
  const anoMin = fromYear ?? anoAtual - 100;
  const anoMax = toYear ?? anoAtual + 5;
  const anos = React.useMemo(() => {
    const lista = [];
    for (let a = anoMax; a >= anoMin; a--) lista.push(a);
    return lista;
  }, [anoMin, anoMax]);

  const [month, setMonth] = React.useState(selected || new Date());
  // Sempre reabre no mês da data selecionada — ou, se não houver data ainda,
  // no mês atual (hoje), nunca em uma navegação anterior deixada "presa".
  React.useEffect(() => { if (open) setMonth(selected || new Date()); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelect = (date) => {
    onChange?.({ target: { name, value: toIso(date) } });
    setOpen(false);
  };

  // Navegação de mês própria (setas circulares no cabeçalho), substituindo a
  // navegação nativa do react-day-picker — que fica absolutamente posicionada
  // sobre a área do caption e, com o caption oculto (substituído pelos
  // Selects abaixo), acabava sobrepondo os seletores de mês/ano. A navegação
  // interna do Calendar é ocultada via classNames={{ nav: 'hidden' }}.
  const noAnoMin = month.getFullYear() <= anoMin && month.getMonth() === 0;
  const noAnoMax = month.getFullYear() >= anoMax && month.getMonth() === 11;
  const goPrevMonth = () => setMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1));
  const goNextMonth = () => setMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            // 2026-07-18 (correção de bug — Dashboard): overflow-hidden é
            // uma proteção defensiva para quando este botão fica dentro de
            // uma coluna de grid muito estreita (ex.: grids com muitas
            // colunas) — sem isso, o texto (que não quebra linha) podia
            // vazar visualmente para fora do próprio botão. truncate no
            // span do texto garante reticências (...) em vez de corte
            // abrupto. Não muda nada onde já havia espaço suficiente.
            'w-full justify-start overflow-hidden text-left font-normal',
            !selected && 'text-muted-foreground',
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
          <span className="truncate">{selected ? selected.toLocaleDateString('pt-BR') : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-auto min-w-[12.6rem] overflow-hidden rounded-md p-0 shadow-md"
        align="start"
        side="bottom"
        // Sem isso, o Radix vira o popover pra cima (side="top") sempre que
        // achar que não há espaço suficiente abaixo do campo na viewport —
        // é o que fazia o calendário abrir pra cima em vez de para baixo.
        // Trava sempre embaixo do campo, como um datepicker convencional.
        avoidCollisions={false}
      >
        {/* Cabeçalho: setas circulares (24x24px), alinhadas na mesma altura
            dos Selects (h-6) e próximas deles — a navegação nativa do
            Calendar fica oculta (classNames.nav: 'hidden'), então não há
            risco de sobreposição. Mês e ano usam exatamente a mesma largura
            fixa (w-[4.8rem]), para nunca mais um parecer menor/mais redondo
            que o outro e invadir a área da seta. Tamanhos ~15% menores que o
            padrão anterior (h-7/w-[5.6rem]) — padrão do sistema (2026-07-11). */}
        <div className="flex items-center justify-between gap-1 px-1.5 pb-1 pt-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Mês anterior"
            disabled={noAnoMin}
            onClick={goPrevMonth}
            className="h-6 w-6 shrink-0 rounded-full transition-colors duration-150 hover:bg-muted"
          >
            <ChevronLeft className="h-3 w-3" />
          </Button>
          <div className="flex flex-1 items-center justify-center gap-1">
            <Select value={String(month.getMonth())} onValueChange={v => setMonth(m => new Date(m.getFullYear(), Number(v), 1))}>
              <SelectTrigger className="h-6 w-[4.8rem] px-1.5 text-[0.7rem]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {MESES.map((nome, idx) => <SelectItem key={nome} value={String(idx)}>{nome}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={String(month.getFullYear())} onValueChange={v => setMonth(m => new Date(Number(v), m.getMonth(), 1))}>
              <SelectTrigger className="h-6 w-[4.8rem] px-1.5 text-[0.7rem]"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-64">
                {anos.map(ano => <SelectItem key={ano} value={String(ano)}>{ano}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Próximo mês"
            disabled={noAnoMax}
            onClick={goNextMonth}
            className="h-6 w-6 shrink-0 rounded-full transition-colors duration-150 hover:bg-muted"
          >
            <ChevronRight className="h-3 w-3" />
          </Button>
        </div>
        {/* fixedWeeks e --cell-size: padrão do sistema (2026-07-11), definidos
            em components/ui/calendar.jsx — não repetir aqui. */}
        <Calendar
          mode="single"
          locale={ptBR}
          selected={selected}
          onSelect={handleSelect}
          month={month}
          onMonthChange={setMonth}
          captionLayout="label"
          className="px-1.5 pb-1 pt-0 [--cell-size:1.45rem]"
          classNames={{ month_caption: 'hidden', nav: 'hidden' }}
        />
        {/* Rodapé compacto — sem "Fechar" (o popover já fecha ao clicar fora,
            ESC ou ao selecionar uma data): apenas Limpar/Hoje, nas extremidades. */}
        <div className="flex items-center justify-between border-t px-1.5 py-1">
          <Button type="button" variant="ghost" size="sm" className="h-5 px-1.5 text-[0.7rem] font-normal text-muted-foreground hover:text-foreground" onClick={() => { onChange?.({ target: { name, value: '' } }); setOpen(false); }}>
            Limpar
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-5 px-1.5 text-[0.7rem] font-medium text-primary hover:text-primary" onClick={() => handleSelect(new Date())}>
            Hoje
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default DatePicker;
