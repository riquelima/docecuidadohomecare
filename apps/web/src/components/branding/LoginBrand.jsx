/**
 * LoginBrand.jsx
 *
 * Componente reutilizável de branding para a tela de login.
 * Responsável apenas por exibir o logo oficial do Salutis Care OS.
 *
 * USO:
 *   import LoginBrand from '@/components/branding/LoginBrand';
 *   <LoginBrand style={{ marginBottom: '12px' }} />
 *
 * REGRAS:
 *   - Nunca deformar o SVG.
 *   - Nunca alterar cores diretamente aqui.
 *   - Sempre usar objectFit: contain.
 */

import React from 'react';
import logoLogin from '@/assets/branding/logo-login.svg';
import { PLATFORM_NAME } from '@/lib/branding';

const S = {
  wrap: {
    width: '100%',
    textAlign: 'center',
  },
  logo: {
    maxWidth: '506px',
    maxHeight: '304px',
    width: '100%',
    height: 'auto',
    objectFit: 'contain',
    display: 'block',
    margin: '0 auto',
  },
};

/**
 * @param {object}      [style]     — estilos adicionais para o wrapper
 * @param {string}      [className] — classes adicionais para o wrapper
 */
const LoginBrand = ({ style, className }) => (
  <div style={{ ...S.wrap, ...style }} className={className}>
    <img
      src={logoLogin}
      alt={PLATFORM_NAME}
      style={S.logo}
      draggable={false}
    />
  </div>
);

export default LoginBrand;
