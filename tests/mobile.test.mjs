import test from 'node:test';
import assert from 'node:assert/strict';

import {
  detectMobileEnvironment,
  MOBILE_BREAKPOINT_PX,
  TABLET_BREAKPOINT_PX,
} from '../apps/web/src/lib/mobileDetection.js';
import {
  buildVisibleMenuGroups,
  pickMobileBottomNavItems,
  isMenuItemActive,
} from '../apps/web/src/lib/menuNavigation.js';

test('detectMobileEnvironment identifica smartphone por User-Agent e viewport estreita', () => {
  const iphone = detectMobileEnvironment({
    width: 390,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
    maxTouchPoints: 5,
    hasTouchEvent: true,
    pointerCoarse: true,
    hoverNone: true,
  });

  assert.equal(iphone.isMobile, true);
  assert.equal(iphone.isMobileBrowser, true);
  assert.equal(iphone.isMobileViewport, true);
  assert.equal(iphone.isTouchDevice, true);
  assert.equal(iphone.deviceType, 'mobile');
});

test('detectMobileEnvironment ativa layout mobile em navegador Android/iOS mesmo em paisagem (< 1024px)', () => {
  const androidLandscape = detectMobileEnvironment({
    width: 844,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36',
    maxTouchPoints: 5,
    pointerCoarse: true,
    hoverNone: true,
    userAgentDataMobile: true,
  });

  assert.equal(androidLandscape.isMobileViewport, false);
  assert.equal(androidLandscape.isMobileBrowser, true);
  assert.equal(androidLandscape.isMobile, true);
  assert.equal(androidLandscape.deviceType, 'mobile');
});

test('detectMobileEnvironment preserva desktop em telas largas sem UA mobile', () => {
  const desktop = detectMobileEnvironment({
    width: 1440,
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0 Safari/537.36',
    maxTouchPoints: 0,
    pointerCoarse: false,
    hoverNone: false,
  });

  assert.equal(desktop.isMobile, false);
  assert.equal(desktop.isMobileBrowser, false);
  assert.equal(desktop.isMobileViewport, false);
  assert.equal(desktop.deviceType, 'desktop');
  assert.equal(MOBILE_BREAKPOINT_PX, 768);
  assert.equal(TABLET_BREAKPOINT_PX, 1024);
});

test('buildVisibleMenuGroups e pickMobileBottomNavItems respeitam RBAC e priorizam 4 atalhos principais', () => {
  const sampleGroups = [
    {
      id: 'comercial',
      label: 'Comercial',
      items: [
        { path: '/leads', label: 'Leads', icon: 'Target' },
        { path: '/propostas', label: 'Propostas', icon: 'FileText' },
      ],
    },
    {
      id: 'operacao',
      label: 'Operação',
      items: [
        { path: '/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
        { path: '/pacientes', label: 'Pacientes', icon: 'UserCheck' },
        { path: '/escala', label: 'Escala', icon: 'Calendar' },
        { path: '/configuracoes', label: 'Configurações', icon: 'Settings' },
      ],
    },
  ];

  const allowed = new Set(['/dashboard', '/pacientes', '/escala', '/propostas']);
  const visible = buildVisibleMenuGroups({
    groups: sampleGroups,
    role: 'coordenacao',
    canAccess: (_role, path) => allowed.has(path),
  });

  const bottom = pickMobileBottomNavItems(visible, 4);
  assert.deepEqual(
    bottom.map((i) => i.path),
    ['/dashboard', '/pacientes', '/escala', '/propostas'],
  );
  assert.equal(bottom[0].shortLabel, 'Início');
});

test('isMenuItemActive reconhece rota exata, subrota e query string', () => {
  assert.equal(isMenuItemActive('/pacientes', '', '/pacientes'), true);
  assert.equal(isMenuItemActive('/pacientes/abc123', '', '/pacientes'), true);
  assert.equal(isMenuItemActive('/pacientes-outro', '', '/pacientes'), false);
  assert.equal(isMenuItemActive('/documentos-central', '?gerar=1', '/documentos-central?gerar=1'), true);
  assert.equal(isMenuItemActive('/documentos-central', '', '/documentos-central?gerar=1'), false);
});
