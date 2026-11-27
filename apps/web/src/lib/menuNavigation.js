/**
 * menuNavigation.js — Helpers puros de filtragem RBAC e seleção da navegação mobile.
 *
 * Mantém uma fonte única de verdade para Sidebar desktop, Drawer mobile e
 * Barra Inferior (Thumb Zone) sem duplicar regras de permissão ou ordenação.
 */

const SHORT_LABELS_BY_PATH = Object.freeze({
  '/dashboard': 'Início',
  '/leads': 'Leads',
  '/propostas': 'Propostas',
  '/contratos': 'Contratos',
  '/pacientes': 'Pacientes',
  '/cuidadoras': 'Equipe',
  '/plano-assistencial': 'PAD',
  '/eventos-assistenciais': 'Reab.',
  '/escala': 'Escala',
  '/recebimentos': 'Receber',
  '/pagamentos': 'Pagar',
  '/adiantamentos': 'Adiant.',
  '/despesas': 'Despesas',
  '/fluxo-caixa': 'Caixa',
  '/competencias': 'Compet.',
  '/conferencia-competencia': 'Confer.',
  '/documentos-central?gerar=1': 'Novo Doc',
  '/document-studio': 'Modelos',
  '/documentos-central/todos': 'Docs',
  '/documentos-central/anexos': 'Anexos',
  '/academia': 'Academia',
  '/alertas': 'Alertas',
  '/relatorios': 'Relat.',
  '/configuracoes': 'Config.',
});

const MOBILE_PRIORITY_PATHS = [
  '/dashboard',
  '/leads',
  '/pacientes',
  '/escala',
  '/propostas',
  '/contratos',
  '/plano-assistencial',
  '/recebimentos',
  '/pagamentos',
  '/fluxo-caixa',
  '/academia',
  '/documentos-central/todos',
  '/alertas',
];

/**
 * Filtra os grupos de menu conforme permissões do perfil e aplica a ordenação
 * personalizada do usuário dentro de cada grupo.
 */
export function buildVisibleMenuGroups({ groups = [], role, menuOrder, canAccess }) {
  const allow = typeof canAccess === 'function' ? canAccess : () => true;

  return groups
    .map((group) => {
      const items = (group.items || [])
        .filter((item) => allow(role, item.path))
        .filter((item) => !(item.hiddenWhenAlsoHas && allow(role, item.hiddenWhenAlsoHas)))
        .map((item) => {
          const variant = item.roleVariants?.[role];
          return variant ? { ...item, ...variant } : item;
        });

      const itemsOrdenados = (Array.isArray(menuOrder) && menuOrder.length > 0)
        ? [...items].sort((a, b) => {
            const ia = menuOrder.indexOf(a.path);
            const ib = menuOrder.indexOf(b.path);
            if (ia === -1 && ib === -1) return 0;
            if (ia === -1) return 1;
            if (ib === -1) return -1;
            return ia - ib;
          })
        : items;

      return { ...group, items: itemsOrdenados };
    })
    .filter((g) => g.items.length > 0);
}

/**
 * Seleciona até `maxItems` (padrão 4 + botão "Menu" = 5 abas na bottom bar)
 * estritamente entre os itens visíveis ao perfil atual.
 */
export function pickMobileBottomNavItems(visibleGroups = [], maxItems = 4) {
  const allItems = visibleGroups.flatMap((g) => g.items || []);
  if (!allItems.length || maxItems <= 0) return [];

  const byPath = new Map();
  for (const item of allItems) {
    if (!byPath.has(item.path)) byPath.set(item.path, item);
  }

  const chosen = [];
  const usedPaths = new Set();

  const pushItem = (item) => {
    if (!item || usedPaths.has(item.path) || chosen.length >= maxItems) return;
    usedPaths.add(item.path);
    chosen.push({
      ...item,
      shortLabel: SHORT_LABELS_BY_PATH[item.path] || item.label,
    });
  };

  for (const priorityPath of MOBILE_PRIORITY_PATHS) {
    if (byPath.has(priorityPath)) {
      pushItem(byPath.get(priorityPath));
    }
    if (chosen.length >= maxItems) break;
  }

  if (chosen.length < maxItems) {
    for (const item of allItems) {
      pushItem(item);
      if (chosen.length >= maxItems) break;
    }
  }

  return chosen;
}

/** Verifica se o item de menu corresponde à rota atual (inclui subrotas e query). */
export function isMenuItemActive(pathname = '', search = '', itemPath = '') {
  if (!itemPath) return false;
  const [targetPath, targetQuery] = String(itemPath).split('?');
  if (targetQuery) {
    return pathname === targetPath && String(search || '').includes(targetQuery);
  }
  return pathname === targetPath || (targetPath !== '/' && pathname.startsWith(`${targetPath}/`));
}
