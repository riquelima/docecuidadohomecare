/**
 * BaseTable.jsx — Família Table (C7), Etapa 2.2 (2026-07-30).
 *
 * Formaliza `components/ui/table.jsx` como a composição RECOMENDADA para
 * tabelas novas — sem substituir os primitivos individuais (`Table`,
 * `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`,
 * `TableFooter`, `TableCaption`), que continuam existindo e exportáveis
 * separadamente. Nenhuma mudança em `table.jsx` — este arquivo só compõe
 * sobre ele.
 *
 * Decisão do Product Owner (Etapa 2.2): "BaseTable deve permanecer um
 * componente extremamente fino. Não transformar BaseTable em uma biblioteca
 * de tabela." Por isso este arquivo resolve exclusivamente duas coisas que
 * hoje são copiadas manualmente em cada consumidor (ver
 * docs/design/FAMILIA_TABLE_AUDITORIA.md §3 e §4):
 *
 *   1. O wrapper de container (borda, raio, fundo, `overflow-x-auto`) —
 *      presente e correto na maioria dos 32 arquivos auditados, mas ausente
 *      em `PacientesTable.jsx` (risco real de overflow sem scroll) e usando
 *      `overflow-hidden` em vez de `overflow-x-auto` em
 *      `PropostaViewModal.jsx` (risco de corte de conteúdo).
 *   2. O padrão de cabeçalho fixo (`stickyHeader`) — hoje artesanal e único
 *      em `EscalaPage.jsx` (`rounded-xl border bg-card shadow-sm
 *      overflow-hidden` + `overflow-auto` com `maxHeight` + `sticky top-0
 *      z-10` no `TableHeader`). `BaseTable` formaliza o mecanismo de
 *      container/scroll; `BaseTable.Header` formaliza a classe sticky em si
 *      via a prop explícita `sticky` — sem acoplamento implícito (sem
 *      Context) entre os dois, para manter cada peça independentemente
 *      legível e testável.
 *
 * Não define nenhuma API de colunas, ordenação, seleção ou paginação — isso
 * continua vindo de `useDataTableController`, `SortIcon`, `TableSelection` e
 * `TablePagination`, cada um no seu próprio arquivo.
 *
 * Escape hatch: `bare` renderiza só o `<table>`, sem nenhum wrapper — para
 * os poucos casos que não devem adotar o container (ex.:
 * `RelatorioPreview.jsx`, documento de impressão de largura fixa, que NÃO
 * deve adotar `BaseTable` — ver auditoria §1.2, item 31).
 *
 * DS-015B (2026-07-31, hardening): o container passa a usar os tokens
 * oficiais do `Card` (`rounded-ds-card`, `border-ds-card-border`,
 * `bg-ds-card-bg`) em vez de `rounded-md`/`border-border`/`bg-card`
 * (utilitários Tailwind/legado, sem relação com o Design System). Resolve
 * TAB-05 (raio divergente do token oficial) da forma recomendada pelo
 * `UI_POLISH_CORRECTIONS_BACKLOG.md`. Nenhuma sombra era aplicada aqui antes
 * desta mudança — TAB-04 não se aplicava a este arquivo, só aos 20
 * consumidores não migrados que hardcodam `shadow-sm` por conta própria.
 */
import * as React from 'react';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableFooter,
  TableCaption,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

/**
 * `BaseTable` — composição recomendada. Props próprias:
 * - `stickyHeader` (bool, padrão `false`): envolve a tabela num scroller
 *   vertical (`overflow-auto`, altura limitada por `maxHeight`) — use junto
 *   com `<BaseTable.Header sticky>` para o cabeçalho fixo de fato.
 * - `maxHeight` (string, padrão `'calc(100vh - 380px)'`, mesmo valor já
 *   usado artesanalmente em `EscalaPage.jsx`): altura do scroller quando
 *   `stickyHeader` está ativo.
 * - `bare` (bool, padrão `false`): pula o wrapper de container inteiro.
 * - `containerClassName`: classes extras no wrapper (div externo).
 * - `className`: classes extras no `<table>` (repassado para `Table`).
 *
 * Todo o resto (`children`, `...props`) é repassado para `Table` como já
 * era antes.
 */
const BaseTable = React.forwardRef(function BaseTable(
  {
    children,
    className,
    containerClassName,
    stickyHeader = false,
    maxHeight = 'calc(100vh - 380px)',
    bare = false,
    ...props
  },
  ref,
) {
  const table = (
    <Table ref={ref} className={className} {...props}>
      {children}
    </Table>
  );

  if (bare) return table;

  if (stickyHeader) {
    return (
      <div className={cn('rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden', containerClassName)}>
        <div className="overflow-auto" style={{ maxHeight }}>
          {table}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-x-auto', containerClassName)}>
      {table}
    </div>
  );
});
BaseTable.displayName = 'BaseTable';

/**
 * `BaseTable.Header` — mesmo `TableHeader`, com uma prop `sticky` opcional
 * que aplica a classe de fixação (`sticky top-0 z-10`) mais um fundo opaco —
 * necessário porque o fundo padrão de `TableHeader` é transparente por
 * anatomia (Cap. 5), o que deixaria o conteúdo por baixo visível ao rolar
 * se nada opaco fosse aplicado aqui.
 *
 * BRAND-003 (Fase 2, H6 — decisão do PO: migração completa): o fundo opaco
 * usava `var(--table-header-bg, hsl(var(--card)))` (Tema Global 2.0, sem
 * ponte em bridge.js) — trocado por `bg-ds-card-bg` (Camada 3, mesmo token
 * que já pinta o contêiner do próprio BaseTable, ver acima). Resultado
 * visual idêntico para quem nunca customizou o campo (o valor de fábrica
 * de `--card` e de `--ds-card-bg` é o mesmo branco); quem customizava
 * "Fundo do cabeçalho da tabela" no Tema Global perde esse efeito — mesma
 * decisão registrada para o `TableHeader` não-sticky.
 */
const BaseTableHeader = React.forwardRef(function BaseTableHeader({ className, sticky = false, ...props }, ref) {
  return <TableHeader ref={ref} className={cn(sticky && 'sticky top-0 z-10 bg-ds-card-bg', className)} {...props} />;
});
BaseTableHeader.displayName = 'BaseTable.Header';

BaseTable.Header = BaseTableHeader;
BaseTable.Body = TableBody;
BaseTable.Row = TableRow;
BaseTable.Head = TableHead;
BaseTable.Cell = TableCell;
BaseTable.Footer = TableFooter;
BaseTable.Caption = TableCaption;

export { BaseTable };
export default BaseTable;
