import React, { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useBadgeContext } from '@/contexts/BadgeContext';
import { MENU_GROUPS } from '@/lib/menuConfig';
import { buildVisibleMenuGroups, isMenuItemActive, pickMobileBottomNavItems } from '@/lib/menuNavigation';
import { resolveMenuIcon } from '@/lib/menuIcons';
import { podeAcessar } from '@/lib/roles';

/**
 * MobileBottomNav — Barra inferior na thumb-zone (até 4 destinos principais
 * permitidos pelo RBAC + botão "Menu" que abre o MobileNavDrawer completo).
 * Posicionada como item flex shrink-0 no rodapé do AppShell para nunca cobrir conteúdo.
 */
export default function MobileBottomNav({ isMenuOpen = false, onOpenMenu }) {
  const location = useLocation();
  const { role } = useAuth();
  const { preferences } = usePreferences();
  const { counts } = useBadgeContext();

  const items = useMemo(() => {
    const visibleGroups = buildVisibleMenuGroups({
      groups: MENU_GROUPS,
      role,
      menuOrder: preferences.menu?.order,
      canAccess: podeAcessar,
    });
    return pickMobileBottomNavItems(visibleGroups, 4);
  }, [role, preferences.menu?.order]);

  const anyBottomItemActive = items.some((item) =>
    isMenuItemActive(location.pathname, location.search, item.path),
  );
  const menuHighlighted = isMenuOpen || !anyBottomItemActive;

  return (
    <nav
      aria-label="Navegação rápida mobile"
      data-testid="mobile-bottom-nav"
      className="shrink-0 z-30 border-t border-border bg-card/95 backdrop-blur-md"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-stretch justify-around px-1">
        {items.map((item) => {
          const Icon = resolveMenuIcon(item.icon);
          const active = isMenuItemActive(location.pathname, location.search, item.path);
          const badge = counts?.[item.path] ?? 0;

          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-1 min-w-0 min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 transition-colors ${
                active
                  ? 'text-primary font-semibold'
                  : 'text-muted-foreground hover:text-foreground active:text-foreground'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[3px] w-8 rounded-b-full bg-primary"
                />
              )}
              <span className="relative flex items-center justify-center">
                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                {badge > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-destructive ring-2 ring-card"
                  />
                )}
              </span>
              <span className="max-w-full truncate text-[11px] leading-tight">
                {item.shortLabel}
              </span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onOpenMenu}
          aria-expanded={isMenuOpen}
          aria-label="Abrir menu completo"
          data-testid="mobile-bottom-nav-menu"
          className={`relative flex flex-1 min-w-0 min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 transition-colors ${
            menuHighlighted
              ? 'text-primary font-semibold'
              : 'text-muted-foreground hover:text-foreground active:text-foreground'
          }`}
        >
          {menuHighlighted && !isMenuOpen && (
            <span
              aria-hidden="true"
              className="absolute top-0 h-[3px] w-8 rounded-b-full bg-primary/70"
            />
          )}
          <Menu className="h-5 w-5" strokeWidth={menuHighlighted ? 2.25 : 1.75} aria-hidden="true" />
          <span className="max-w-full truncate text-[11px] leading-tight">Menu</span>
        </button>
      </div>
    </nav>
  );
}
