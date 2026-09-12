import * as React from "react"

import { cn } from "@/lib/utils"

const Table = React.forwardRef(({ className, ...props }, ref) => (
  <div className="relative w-full overflow-auto">
    <table
      ref={ref}
      className={cn("w-full caption-bottom text-sm", className)}
      {...props} />
  </div>
))
Table.displayName = "Table"

// BRAND-003 (Fase 2, H6 — decisão do PO: migração completa): `--table-header-bg`
// (Tema Global 2.0, sem ponte em bridge.js) removido — thead passa a ser
// transparente por anatomia, mesmo princípio já documentado para
// Card.Header/Card.Footer ("no Design System o cabeçalho é transparente,
// o que separa é o hairline — não é configurável", bridge.js). O campo
// "Fundo do cabeçalho da tabela" do Tema Global deixa de ter efeito nas
// telas que usam este componente diretamente ou via BaseTable — decisão
// explícita do PO (ver BRAND-003_INVENTARIO_PRE_IMPLEMENTACAO.md, item H6).
const TableHeader = React.forwardRef(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn("[&_tr]:border-b", className)}
    {...props} />
))
TableHeader.displayName = "TableHeader"

const TableBody = React.forwardRef(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("[&_tr:last-child]:border-0", className)}
    {...props} />
))
TableBody.displayName = "TableBody"

const TableFooter = React.forwardRef(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn("border-t bg-muted/50 font-medium [&>tr]:last:border-b-0", className)}
    {...props} />
))
TableFooter.displayName = "TableFooter"

// BRAND-003 (Fase 2, H6 — decisão do PO: migração completa): `--table-row-*`
// (Tema Global 2.0, sem ponte em bridge.js) removidos. Fundo/texto base
// seguem transparente/herdado (mesmo comportamento visual de fábrica de
// sempre); hover/selected passam a usar a escala de marca já congelada
// (`--ds-color-teal-50`/`-100`, tokens.css §2 — nenhum token novo, mesmo
// tom que `--ds-button-outline-hover`/`-active` já usam para "superfície
// interativa sutil"). O campo "Linhas da tabela" do Tema Global deixa de
// ter efeito — decisão explícita do PO (ver
// BRAND-003_INVENTARIO_PRE_IMPLEMENTACAO.md, item H6).
const TableRow = React.forwardRef(({ className, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      "border-b transition-colors hover:bg-ds-teal-50 data-[state=selected]:bg-ds-teal-100",
      className
    )}
    {...props} />
))
TableRow.displayName = "TableRow"

// BRAND-003 (Fase 2, H6): `--table-header-text` (sem ponte) → `--ds-text-color-muted`
// (Camada 1, já existente — mesmo papel semântico de "muted foreground").
// `h-10` (literal) → `--ds-size-row-header` (tokens.css §15, criado
// especificamente para este caso).
const TableHead = React.forwardRef(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "h-[var(--ds-size-row-header)] px-2 text-left align-middle font-medium text-ds-text-color-muted [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
      className
    )}
    {...props} />
))
TableHead.displayName = "TableHead"

const TableCell = React.forwardRef(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      "p-2 align-middle [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
      className
    )}
    {...props} />
))
TableCell.displayName = "TableCell"

const TableCaption = React.forwardRef(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn("mt-4 text-sm text-muted-foreground", className)}
    {...props} />
))
TableCaption.displayName = "TableCaption"

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}