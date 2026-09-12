/**
 * tableDefaults.js — Padrão Oficial de Tabelas do Salutis Care OS
 * (sprint "Infraestrutura Única de Tabelas", 2026-07-12).
 *
 * Ordenação inicial de cada módulo, CENTRALIZADA aqui — nunca hardcoded
 * dentro de uma página. `useDataTableController` lê este arquivo para
 * decidir o sort inicial antes de qualquer preferência salva pelo usuário
 * ser carregada (a preferência do usuário, quando existir, sempre
 * prevalece sobre este default).
 *
 * Chave = mesmo `module` passado para `useDataTableController({ module })`,
 * que também é o namespace de persistência em
 * `preferences.modules.<module>.tabela` (PreferencesContext).
 *
 * `secondary` (2026-07-13): campo de DESEMPATE aplicado automaticamente
 * sempre que a coluna ordenada tiver valores repetidos entre linhas (ex.:
 * várias linhas com a mesma Categoria) — nesses casos, em vez de manter a
 * ordem arbitrária (ordem de inserção/retorno do banco), as linhas empatadas
 * passam a aparecer em ordem alfabética pelo campo `secondary`, sempre
 * ascendente, independente da direção da coluna principal. Aplica-se a
 * QUALQUER coluna que o usuário ordene no módulo — não é um sort fixo, é um
 * desempate. Módulos sem um campo "nome/identificador" natural ficam sem
 * `secondary` (mantêm o comportamento anterior nesse caso).
 */

export const TABLE_DEFAULTS = {
  pacientes:          { field: 'nome',            dir: 'asc',  secondary: 'nome' },
  cuidadoras:         { field: 'nome',            dir: 'asc',  secondary: 'nome' },
  leads:              { field: 'nome',            dir: 'asc',  secondary: 'nome' },
  propostas:          { field: 'numero',          dir: 'asc',  secondary: 'cliente' },
  // 'cliente' aqui é a CHAVE de sort abstrata que ContratosPage já usa em
  // getSortValue (mapeia para o campo real `cliente_pagador`) — em módulos
  // `mode: 'client'`, `secondary` deve usar a mesma chave que a página já
  // reconhece, não necessariamente o nome literal do campo no PocketBase.
  contratos:          { field: 'numero',          dir: 'asc',  secondary: 'cliente' },
  modelos:            { field: 'nome',            dir: 'asc',  secondary: 'nome' },
  // Consolidação Documentos/Anexos — correção de escopo (2026-07-23): entrada
  // `documentos` (module de `DocumentosPage.jsx`, RH/cuidadoras) removida —
  // página retirada, sem leitor real restante para este `module`.
  documentos_gerados: { field: 'titulo',           dir: 'asc',  secondary: 'titulo' }, // GestaoDocumentosPage, aba "Documentos Gerados" (coleção `documentos_gerados` não tem campo `nome`, usa `titulo`)
  escalas:            { field: 'data',            dir: 'desc' },
  plano_assistencial: { field: 'created',         dir: 'desc',  secondary: 'paciente' },
  despesas:           { field: 'data',            dir: 'desc',  secondary: 'descricao' },
  adiantamentos:      { field: 'data',            dir: 'desc' },
  // RecebimentosPage não tem coluna `data_vencimento` sortável na Lista —
  // o default anterior à centralização era "Paciente asc" (preservado aqui
  // para não mudar a ordem que o usuário já via ao abrir a tela).
  recebimentos:       { field: 'paciente',          dir: 'asc',  secondary: 'paciente' },
  // Competências (2026-07-20): módulo nunca tinha sido migrado para a
  // Infraestrutura Única de Tabelas — CompetenciasPage.jsx mantinha um
  // sortField/sortDir manual próprio, por isso nunca precisou de uma entrada
  // aqui. Default preservado idêntico ao que a página já usava antes da
  // migração (período, mais recente primeiro), para não mudar a ordem que o
  // usuário já via ao abrir a tela.
  competencias:       { field: 'periodo',          dir: 'desc' },
};

/** Retorna o default de um módulo, ou um fallback seguro se o módulo ainda não estiver registrado aqui. */
export function getTableDefault(module) {
  return TABLE_DEFAULTS[module] || { field: 'created', dir: 'desc' };
}
