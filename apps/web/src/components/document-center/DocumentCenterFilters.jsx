import React from 'react';
// Wave 3 — campos e select do Design System. `DatePicker` migrado nesta
// mesma família (Wave 10 — Data Entry Avançado, consolidação de imports).
//
// Os sete `<label>` desta barra não tinham `htmlFor` — eram texto ao lado do
// controle. O `Field` faz o vínculo por construção.
import { Field, Input, SearchInput, Select, DatePicker } from '@/design-system';
// CORREÇÃO (2026-07-24, pós-entrega — reportado pelo usuário via erro do
// Vite: "Failed to resolve import @/services/documentEngineService"): o
// motor legado `DocumentEngine`/`documentEngineService.js` foi REMOVIDO do
// projeto na "SDP CUTOVER FINAL — Etapa 3.3" (2026-07-22, ANTES desta
// sessão) — os metadados de estado (label/cor) migraram para
// `lib/document-workflow/index.js` (`ESTADOS_METADATA`/`COR_CLASSES`).
// Import corrigido para a fonte real e atual, mesmo alias já usado em
// `useDocGerados.js` (`ESTADOS_METADATA as WORKFLOW_ESTADOS`) — nenhuma
// mudança de nome no restante deste arquivo.
import { ESTADOS_METADATA as WORKFLOW_ESTADOS } from '@/lib/document-workflow/index.js';

/**
 * DocumentCenterFilters — barra de filtros da Central de Documentos
 * (Sprint B1 · B-02, Plano Técnico de Implementação · Document Center)
 *
 * Continua um componente controlado, sem estado próprio — toda a lógica de
 * busca/filtro vive em `useDocumentCenter`/`documentCenterService` (não
 * alterados nesta revisão). Este componente só traduz interação do usuário
 * nas props recebidas.
 *
 * `busca` (título) permanece um canal separado de `filtros` — mesma divisão
 * já usada por `useDataTableController` (`search` vs. `filters`).
 *
 * REFINAMENTO VISUAL (2026-07-24, pós-entrega — pedido explícito do
 * usuário, tarefa exclusivamente de UI/organização, sem alterar
 * arquitetura/regras de negócio/serviços/hooks/fluxo de dados/permissões):
 *
 *   - UMA ÚNICA LINHA (antes 2 — filtros principais + período numa segunda
 *     linha): "Data Inicial"/"Data Final" entraram na mesma grade dos
 *     demais campos, em vez de uma linha própria.
 *   - "Categoria" REMOVIDA (pedido explícito — redundante, "Modelo" já
 *     identifica o tipo de documento suficientemente). O critério
 *     `criterios.categoria` continua existindo em
 *     `documentCenterService.montarFiltro` (não alterado) — só deixou de
 *     ter um campo nesta barra; nenhuma regressão de dado, só de UI.
 *   - "Favoritos" REMOVIDO desta barra — virou um botão-toggle no
 *     cabeçalho da página (`DocumentCenterPage.jsx`, `PageLayout.headerActions`),
 *     por ser uma ação global, não um filtro entre outros. Continua
 *     escrevendo na mesma chave `filtros.favoritos` de sempre — nenhuma
 *     mudança de contrato, só de local na tela.
 *   - "Período — de/até" renomeados para "Data Inicial"/"Data Final"
 *     (mesmas chaves `periodoInicio`/`periodoFim`, mesmo `DatePicker`).
 *     `className="px-2.5"` adicionado aos dois `DatePicker` — reduz o
 *     padding horizontal do botão-gatilho (não o componente `DatePicker`
 *     em si, que não foi alterado) só nestas duas instâncias, para garantir
 *     que o placeholder "dd/mm/aaaa" nunca trunque mesmo na coluna mais
 *     estreita da grade em 1366px de largura (pedido explícito — "nunca
 *     truncar o placeholder").
 *   - "Buscar documento" (`busca`) ganhou o dobro da largura dos demais
 *     campos (pedido explícito) via `grid-template-columns` com uma
 *     primeira trilha `2fr` e as demais `1fr` (`xl:grid-cols-[2fr_repeat(6,1fr)]`)
 *     — resultado: todos os 7 campos (Buscar, Modelo, Autor, Tags, Tipo,
 *     Data Inicial, Data Final) cabem em uma única linha, com Buscar
 *     exatamente 2x mais largo que os outros 6 (uniformes entre si).
 *   - Responsividade (1366×768 → 2560×1440, "nenhum botão poderá sair da
 *     área visível", "somente quebrar linha quando realmente necessário"):
 *     a grade de 7 trilhas só entra a partir do breakpoint `xl` (1280px),
 *     cobrindo todas as resoluções pedidas; abaixo disso (larguras não
 *     listadas no pedido, ex.: tablet) mantém um fallback de quebra em
 *     grade menor, como rede de segurança — mesmo padrão já usado em todo
 *     o resto do sistema.
 *
 * Campos mantidos sem alteração de comportamento (só de posição/rótulo):
 *
 *   - modelo / autor / tag: campos de TEXTO livre (casamento parcial no
 *     servidor, operador `~` do PocketBase) — decisão já tomada
 *     anteriormente: `documentos_gerados` não tem tabela própria de
 *     modelos/autores para popular um <Select>, e busca parcial já resolve
 *     o caso de uso.
 *   - tipo: <Select> de opções FECHADAS — reaproveita `ESTADOS_METADATA`
 *     (`lib/document-workflow/index.js`) como dicionário de rótulos;
 *     mapeia para o critério `status` já suportado por `montarFiltro`,
 *     incluindo `excluido` (documentos soft-deleted).
 */
export function DocumentCenterFilters({ search, onSearchChange, filtros, onFiltrosChange }) {
  const f = filtros || {};
  const setF = (patch) => onFiltrosChange?.({ ...f, ...patch });

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-[2fr_repeat(6,1fr)] gap-3">
      {/* O ícone de lupa posicionado à mão sai: `SearchInput` é o preset que
          já o traz dentro da própria moldura do campo. */}
      <Field
        label="Buscar Documento"
        className="col-span-2 sm:col-span-3 lg:col-span-4 xl:col-span-1"
      >
        <SearchInput
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por título..."
        />
      </Field>

      <Field label="Modelo">
        <Input
          value={f.modelo || ''}
          onChange={(e) => setF({ modelo: e.target.value })}
          placeholder="Modelo..."
        />
      </Field>

      <Field label="Autor">
        <Input
          value={f.autor || ''}
          onChange={(e) => setF({ autor: e.target.value })}
          placeholder="Gerado por..."
        />
      </Field>

      <Field label="Tags">
        <Input
          value={f.tag || ''}
          onChange={(e) => setF({ tag: e.target.value })}
          placeholder="Pesquisar por tag..."
        />
      </Field>

      {/* O sentinela `__todos__` permanece: é lógica de filtro, não de
          apresentação, e trocá-la mudaria comportamento. */}
      <Field label="Tipo">
        <Select
          value={f.status || '__todos__'}
          onChange={(v) => setF({ status: v === '__todos__' ? '' : v })}
          placeholder="Todos"
        >
          <Select.Option value="__todos__">Todos</Select.Option>
          {Object.entries(WORKFLOW_ESTADOS).map(([chave, { label }]) => (
            <Select.Option key={chave} value={chave}>{label}</Select.Option>
          ))}
        </Select>
      </Field>

      {/* 2026-07-30 (a pedido do usuário — screenshot da tela "Documentos
          Gerados", desalinhamento entre "Tipo" e "Data Inicial"): esses dois
          campos eram o único par ainda no padrão legado
          (`<label className="text-[11px]...">` solto) desta grade — "Tipo" e
          os demais já usam `<Field>`. Mesma causa raiz (e mesma correção) do
          Fix 1 aplicado hoje em Contratos/Anexos/Escala/etc.: o `<label>`
          solto tem uma line-height diferente da do `<Field>`, o que empurra
          o campo ~7px mais baixo que os vizinhos na mesma linha. */}
      <Field label="Data Inicial">
        <DatePicker
          value={f.periodoInicio || ''}
          onChange={(value) => setF({ periodoInicio: value })}
          className="px-2.5"
        />
      </Field>

      <Field label="Data Final">
        <DatePicker
          value={f.periodoFim || ''}
          onChange={(value) => setF({ periodoFim: value })}
          className="px-2.5"
        />
      </Field>
    </div>
  );
}

export default DocumentCenterFilters;
