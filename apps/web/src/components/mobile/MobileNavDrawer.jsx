import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, LogOut, Search, Settings2, UserCircle2, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useBadgeContext } from '@/contexts/BadgeContext';
import { COMPANY_NAME, PLATFORM_NAME, PLATFORM_SUBTITLE, PLATFORM_VERSION } from '@/lib/branding';
import { MENU_GROUPS } from '@/lib/menuConfig';
import { buildVisibleMenuGroups, isMenuItemActive } from '@/lib/menuNavigation';
import { resolveMenuIcon } from '@/lib/menuIcons';
import { podeAcessar, ROLES } from '@/lib/roles';
import MeuPerfilModal from '@/components/MeuPerfilModal';
import logoSalutisHeader from '@/assets/logo-salutis-header.png';

/**
 * MobileNavDrawer — Gaveta lateral off-canvas para navegação completa no mobile.
 * Reaproveita MENU_GROUPS, RBAC (podeAcessar) e contadores do BadgeContext.
 */
export default function MobileNavDrawer({ isOpen, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, role, logout } = useAuth();
  const { preferences, companyIdentity } = usePreferences();
  const { counts } = useBadgeContext();
  const [perfilOpen, setPerfilOpen] = useState(false);

  const visibleGroups = useMemo(
    () => buildVisibleMenuGroups({
      groups: MENU_GROUPS,
      role,
      menuOrder: preferences.menu?.order,
      canAccess: podeAcessar,
    }),
    [role, preferences.menu?.order],
  );

  // Mantém aberto por padrão o grupo da rota atual + o primeiro grupo visível.
  const [openGroups, setOpenGroups] = useState(() => {
    const initial = {};
    visibleGroups.forEach((g, idx) => {
      const hasActive = g.items.some((item) => isMenuItemActive(location.pathname, location.search, item.path));
      initial[g.id] = hasActive || idx === 0;
    });
    return initial;
  });

  // Garante o grupo da rota atual aberto quando muda de página e fecha o drawer ao navegar.
  useEffect(() => {
    const activeGroup = visibleGroups.find((g) =>
      g.items.some((item) => isMenuItemActive(location.pathname, location.search, item.path)),
    );
    if (activeGroup) {
      setOpenGroups((prev) => ({ ...prev, [activeGroup.id]: true }));
    }
    onClose?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  // Esc + bloqueio de scroll de fundo enquanto o drawer estiver aberto.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const toggleGroup = (id) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOpenSearch = () => {
    onClose?.();
    requestAnimationFrame(() => {
      window.dispatchEvent(new CustomEvent('dc_open_global_search'));
    });
  };

  const handleLogout = () => {
    onClose?.();
    logout();
    navigate('/login');
  };

  const brandName = companyIdentity?.name || COMPANY_NAME;
  const brandSub = companyIdentity?.subtitle || PLATFORM_SUBTITLE;
  const userName = currentUser?.name || currentUser?.email || 'Usuário';
  const roleLabel = ROLES[role] || 'Usuário';

  return (
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] transition-opacity duration-200 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu de navegação"
        aria-hidden={!isOpen}
        data-testid="mobile-nav-drawer"
        className={`fixed top-0 left-0 bottom-0 z-50 flex flex-col w-[min(86vw,320px)] text-white shadow-2xl transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
        }`}
        style={{
          backgroundColor: 'var(--ds-color-navy-900)',
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {/* Cabeçalho da marca + fechar (alvo 44×44) */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={logoSalutisHeader} alt={PLATFORM_NAME} className="h-8 w-8 rounded object-contain shrink-0 bg-white/95 p-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-tight truncate text-white">{brandName}</p>
              <p className="text-[11px] leading-tight truncate text-white/65">{brandSub}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 active:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Busca rápida no topo da gaveta */}
        <div className="px-3 pt-3 pb-2 shrink-0">
          <button
            type="button"
            onClick={handleOpenSearch}
            className="flex w-full min-h-[44px] items-center gap-2.5 rounded-xl border border-white/15 bg-white/5 px-3 text-left text-sm text-white/80 transition-colors hover:bg-white/10 active:bg-white/15"
          >
            <Search className="h-4 w-4 shrink-0 text-white/70" aria-hidden="true" />
            <span className="truncate">Buscar pacientes, escalas, rotas...</span>
          </button>
        </div>

        {/* Lista de grupos e módulos (alvos >= 44px para toque confortável) */}
        <nav aria-label="Módulos do sistema" className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
          {visibleGroups.map((group) => {
            const GroupIcon = resolveMenuIcon(group.icon);
            const groupOpen = Boolean(openGroups[group.id]);
            const groupActive = group.items.some((item) => isMenuItemActive(location.pathname, location.search, item.path));

            return (
              <div key={group.id} className="rounded-xl bg-white/[0.03] border border-white/[0.06] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={groupOpen}
                  className={`flex w-full min-h-[44px] items-center justify-between px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider transition-colors ${
                    groupActive ? 'text-teal-300' : 'text-white/75'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <GroupIcon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                    <span className="truncate">{group.label}</span>
                  </span>
                  {groupOpen
                    ? <ChevronDown className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
                    : <ChevronRight className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />}
                </button>

                {groupOpen && (
                  <div className="px-1.5 pb-2 space-y-1">
                    {group.items.map((item) => {
                      const ItemIcon = resolveMenuIcon(item.icon);
                      const active = isMenuItemActive(location.pathname, location.search, item.path);
                      const badge = counts?.[item.path] ?? 0;

                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          onClick={onClose}
                          className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                            active
                              ? 'bg-primary text-primary-foreground shadow-sm'
                              : 'text-white/85 hover:bg-white/10 active:bg-white/15'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <ItemIcon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {badge > 0 && (
                            <span className="shrink-0 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-semibold text-white">
                              {badge > 99 ? '99+' : badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Rodapé do usuário + ações rápidas */}
        <div className="shrink-0 border-t border-white/10 bg-black/20 px-3 py-3 space-y-2">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{userName}</p>
              <p className="text-[11px] text-white/60 truncate">{roleLabel} · {PLATFORM_VERSION}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setPerfilOpen(true)}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-white/10 px-2 text-xs font-medium text-white hover:bg-white/15"
            >
              <UserCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Perfil</span>
            </button>
            <button
              type="button"
              onClick={() => { onClose?.(); navigate('/configuracoes'); }}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-white/10 px-2 text-xs font-medium text-white hover:bg-white/15"
            >
              <Settings2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Config.</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-destructive/20 px-2 text-xs font-medium text-red-200 hover:bg-destructive/30"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </aside>

      <MeuPerfilModal isOpen={perfilOpen} onClose={() => setPerfilOpen(false)} />
    </>
  );
}
