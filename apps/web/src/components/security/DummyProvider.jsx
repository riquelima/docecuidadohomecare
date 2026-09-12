import { useEffect } from 'react';

/**
 * DummyProvider — Provedor nulo para desenvolvimento e testes automatizados.
 *
 * Auto-aprova o desafio após 300ms com um token sintético.
 * Nunca utilize em produção (VITE_CAPTCHA_PROVIDER !== 'dummy').
 */
const DummyProvider = ({ onSuccess }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onSuccess?.('dummy-token-dev-only');
    }, 300);
    return () => clearTimeout(timer);
  }, [onSuccess]);

  return (
    <div
      role="status"
      aria-label="CAPTCHA desabilitado em modo desenvolvimento"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        padding: '10px 16px',
        border: '1px dashed #CBD5E1',
        borderRadius: '4px',
        fontSize: '12px',
        color: '#94A3B8',
        backgroundColor: '#F8FAFC',
        userSelect: 'none',
      }}
    >
      <span aria-hidden="true">🔓</span>
      <span>CAPTCHA desabilitado — modo desenvolvimento</span>
    </div>
  );
};

export default DummyProvider;
