"use client"

import * as React from "react"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react"
import { DayPicker, getDefaultClassNames } from "react-day-picker";

import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  buttonVariant = "ghost",
  formatters,
  components,
  // fixedWeeks: padrão do sistema (2026-07-11) — sem isso, meses com 5
  // semanas (ex.: julho/2026) e meses com 6 semanas (ex.: agosto/2026) geram
  // alturas diferentes de calendário, o que faz qualquer popover que o
  // contenha "pular" de posição ao trocar de mês (recálculo de colisão do
  // Radix). Sempre renderizar 6 semanas mantém a altura constante. Qualquer
  // tela pode sobrescrever passando fixedWeeks={false} explicitamente.
  fixedWeeks = true,
  ...props
}) {
  const defaultClassNames = getDefaultClassNames()

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      fixedWeeks={fixedWeeks}
      className={cn(
        // --cell-size: 1.7rem (era 2rem) — padrão do sistema (2026-07-11),
        // ~15% menor. Reduzir aqui redimensiona o calendário inteiro (célula,
        // texto do dia, ícones), já que praticamente todo o dimensionamento
        // do react-day-picker é derivado dessa variável.
        "bg-background group/calendar p-3 [--cell-size:1.7rem] [[data-slot=card-content]_&]:bg-transparent [[data-slot=popover-content]_&]:bg-transparent",
        String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
        String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
        className
      )}
      captionLayout={captionLayout}
      formatters={{
        formatMonthDropdown: (date) =>
          date.toLocaleString("default", { month: "short" }),
        ...formatters,
      }}
      classNames={{
        root: cn("w-full", defaultClassNames.root),
        months: cn("relative flex flex-col gap-4 md:flex-row", defaultClassNames.months),
        month: cn("flex w-full flex-col gap-4", defaultClassNames.month),
        nav: cn(
          "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
          defaultClassNames.nav
        ),
        button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          "h-[--cell-size] w-[--cell-size] select-none p-0 aria-disabled:opacity-50",
          defaultClassNames.button_previous
        ),
        button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          "h-[--cell-size] w-[--cell-size] select-none p-0 aria-disabled:opacity-50",
          defaultClassNames.button_next
        ),
        month_caption: cn(
          "flex h-[--cell-size] w-full items-center justify-center px-[--cell-size]",
          defaultClassNames.month_caption
        ),
        dropdowns: cn(
          "flex h-[--cell-size] w-full items-center justify-center gap-1.5 text-sm font-medium",
          defaultClassNames.dropdowns
        ),
        dropdown_root: cn(
          "has-focus:border-ring border-input shadow-xs has-focus:ring-ring/50 has-focus:ring-[3px] relative rounded-md border",
          defaultClassNames.dropdown_root
        ),
        dropdown: cn("bg-popover absolute inset-0 opacity-0", defaultClassNames.dropdown),
        caption_label: cn("select-none font-medium", captionLayout === "label"
          ? "text-xs"
          : "[&>svg]:text-muted-foreground flex h-8 items-center gap-1 rounded-md pl-2 pr-1 text-xs [&>svg]:size-3.5", defaultClassNames.caption_label),
        table: "w-full border-collapse",
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "text-muted-foreground flex-1 select-none rounded-md text-[0.6rem] font-medium",
          defaultClassNames.weekday
        ),
        week: cn("mt-1 flex w-full", defaultClassNames.week),
        week_number_header: cn("w-[--cell-size] select-none", defaultClassNames.week_number_header),
        week_number: cn(
          "text-muted-foreground select-none text-[0.8rem]",
          defaultClassNames.week_number
        ),
        // Sem as variantes de canto arredondado que o template original aplica ao
        // primeiro e ao último dia da linha. (Os nomes dessas classes não são
        // escritos aqui de propósito: o scanner do Tailwind varre comentários, e
        // citá-las geraria CSS morto — duas regras que nada casa, e dois avisos do
        // minificador a cada build.) Elas só fazem sentido em seleção de
        // intervalo (mode="range"), onde o primeiro/último dia de uma linha
        // que "corta" o range visualmente não deve ter o canto externo
        // arredondado. Em mode="single" (único uso deste Calendar hoje, via
        // DatePicker) elas quebravam o círculo do dia selecionado sempre que
        // ele cai no domingo (primeira coluna) ou sábado (última coluna) da
        // semana — ficava um formato "meio arredondado" em vez do círculo
        // completo. Bug relatado: dia 18/07/2026 (sábado) desconfigurado.
        day: cn(
          "group/day relative aspect-square h-full w-full select-none p-0 text-center",
          defaultClassNames.day
        ),
        range_start: cn("bg-accent rounded-l-md", defaultClassNames.range_start),
        range_middle: cn("rounded-none", defaultClassNames.range_middle),
        range_end: cn("bg-accent rounded-r-md", defaultClassNames.range_end),
        today: cn(
          "data-[selected=true]:rounded-none",
          defaultClassNames.today
        ),
        outside: cn(
          "text-muted-foreground aria-selected:text-muted-foreground",
          defaultClassNames.outside
        ),
        disabled: cn("text-muted-foreground opacity-50", defaultClassNames.disabled),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Root: ({ className, rootRef, ...props }) => {
          return (<div data-slot="calendar" ref={rootRef} className={cn(className)} {...props} />);
        },
        Chevron: ({ className, orientation, ...props }) => {
          if (orientation === "left") {
            return (<ChevronLeftIcon className={cn("size-4", className)} {...props} />);
          }

          if (orientation === "right") {
            return (<ChevronRightIcon className={cn("size-4", className)} {...props} />);
          }

          return (<ChevronDownIcon className={cn("size-4", className)} {...props} />);
        },
        DayButton: CalendarDayButton,
        WeekNumber: ({ children, ...props }) => {
          return (
            <td {...props}>
              <div
                className="flex size-[--cell-size] items-center justify-center text-center">
                {children}
              </div>
            </td>
          );
        },
        ...components,
      }}
      {...props} />
  );
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  ...props
}) {
  const defaultClassNames = getDefaultClassNames()

  const ref = React.useRef(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  const isSelectedSingle =
    modifiers.selected &&
    !modifiers.range_start &&
    !modifiers.range_end &&
    !modifiers.range_middle
  const isToday = !!modifiers.today

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString()}
      data-selected-single={isSelectedSingle}
      data-today={isToday}
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        // Base: círculo perfeitamente centralizado dentro da célula quadrada;
        // hover neutro (cinza institucional) — nunca o mesmo tom do
        // preenchimento de "selecionado", para não gerar ambiguidade visual.
        // text-[0.75rem]: número do dia (era text-sm=0.875rem herdado do
        // Button base) — padrão do sistema (2026-07-11), ~15% menor, em
        // linha com o --cell-size reduzido acima.
        "data-[range-middle=true]:bg-accent data-[range-middle=true]:text-accent-foreground data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground group-data-[focused=true]/day:border-ring group-data-[focused=true]/day:ring-ring/50 flex aspect-square h-auto w-full min-w-[--cell-size] flex-col items-center justify-center gap-0 rounded-full text-[0.75rem] font-normal leading-none transition-colors duration-150 hover:bg-muted data-[range-end=true]:rounded-full data-[range-middle=true]:rounded-none data-[range-start=true]:rounded-full group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:ring-[3px] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent [&>span]:text-[0.55rem] [&>span]:opacity-70",
        // Hoje (não selecionado): apenas contorno — nunca preenchimento, para
        // não se confundir com hover/selecionado.
        isToday && !isSelectedSingle && "font-semibold text-primary ring-1 ring-inset ring-primary/50 hover:bg-accent/40",
        // Selecionado (não hoje): preenchimento verde muito suave + borda fina elegante.
        isSelectedSingle && !isToday && "border border-primary/40 bg-accent font-medium text-primary hover:bg-accent",
        // Hoje + selecionado: mesmo preenchimento suave, borda mais forte para destacar a combinação.
        isSelectedSingle && isToday && "border-2 border-primary bg-accent font-semibold text-primary hover:bg-accent",
        defaultClassNames.day,
        className
      )}
      {...props} />
  );
}

export { Calendar, CalendarDayButton }