/**
 * routes.jsx — Registro único de páginas
 * ============================================================================
 * Fonte única da navegação e dos testes. Uma página que existe mas não está
 * aqui não é alcançável; uma que está aqui e não renderiza quebra a suíte.
 *
 * Sem react-router: a doc app não precisa de rotas aninhadas, parâmetros nem
 * carregamento assíncrono. O estado da navegação é o hash da URL, que dá links
 * compartilháveis e histórico do navegador sem dependência nova.
 */
import { badgeSpec } from '@/pages/families/badge.jsx';
import { buttonSpec } from '@/pages/families/button.jsx';
import { cardSpec } from '@/pages/families/card.jsx';
import { fieldSpec } from '@/pages/families/field.jsx';
import { selectSpec } from '@/pages/families/select.jsx';

/** As famílias, na ordem de implementação. */
export const FAMILIAS = [
  { id: 'button', spec: buttonSpec },
  { id: 'field', spec: fieldSpec },
  { id: 'badge', spec: badgeSpec },
  { id: 'card', spec: cardSpec },
  // Fase 7. Vem depois de Campos porque é uma extensão dela — a casca e os
  // estados são os mesmos; só o painel é novo.
  { id: 'select', spec: selectSpec },
];

/**
 * @typedef {object} Pagina
 * @property {string} id     Identificador na URL (hash).
 * @property {string} titulo Rótulo na navegação.
 * @property {string} grupo  Seção da navegação.
 * @property {object} [spec] Especificação da família, quando for uma.
 */

/** @type {Pagina[]} */
export const PAGINAS = [
  { id: 'home', titulo: 'Visão geral', grupo: 'Introdução' },

  ...FAMILIAS.map(({ id, spec }) => ({
    id,
    titulo: spec.titulo,
    grupo: 'Famílias',
    spec,
  })),

  { id: 'tokens', titulo: 'Design Tokens', grupo: 'Fundação' },
  { id: 'theme-global', titulo: 'Theme Global', grupo: 'Fundação' },
  { id: 'foundation', titulo: 'Fundação e emendas', grupo: 'Fundação' },

  { id: 'contracts', titulo: 'Quality Contracts', grupo: 'Qualidade' },
  { id: 'api', titulo: 'API Reference', grupo: 'Qualidade' },
];

/** Grupos na ordem em que aparecem na navegação. */
export const GRUPOS = [...new Set(PAGINAS.map((p) => p.grupo))];

export const paginaPorId = (id) => PAGINAS.find((p) => p.id === id) ?? PAGINAS[0];
