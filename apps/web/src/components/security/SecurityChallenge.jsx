import { useState, useCallback } from 'react';
import { CAPTCHA_PROVIDER } from '@/config/security';
import TurnstileProvider from './TurnstileProvider';
import DummyProvider from './DummyProvider';

/**
 * Estados do ciclo de vida do desafio de segurança.
 */
export const CHALLENGE_STATUS = {
  IDLE:     'idle',     // aguardando interação do usuário
  VERIFIED: 'verified', // desafio superado, token válido
  EXPIRED:  'expired',  // token expirou, nova verificação necessária
  ERROR:    'error',    // falha no provedor
};

/**
 * Mapa de provedores disponíveis.
 * Para adicionar um novo provedor:
 *   1. Crie SeuProvider.jsx em src/components/security/
 *   2. Importe e registre aqui
 *   3. Defina VITE_CAPTCHA_PROVIDER=seu-provedor no .env
 */
const PROVIDERS = {
  turnstile: TurnstileProvider,
  dummy:     DummyProvider,
};

/**
 * SecurityChallenge — Componente de desafio de segurança desacoplado de fornecedor.
 *
 * A tela de Login não conhece Cloudflare, Google, nem qualquer outro provedor.
 * O provedor ativo é determinado exclusivamente por VITE_CAPTCHA_PROVIDER no .env.
 *
 * Uso:
 *   <SecurityChallenge
 *     onSuccess={(token) => setToken(token)}
 *     onError={() => setToken(null)}
 *     onExpire={() => setToken(null)}
 *   />
 *
 * @param {(token: string) => void} onSuccess
 * @param {() => void}             onError
 * @param {() => void}             onExpire
 * @param {'light'|'dark'|'auto'}  theme
 */
const SecurityChallenge = ({
  onSuccess,
  onError,
  onExpire,
  theme = 'light',
}) => {
  const [status, setStatus] = useState(CHALLENGE_STATUS.IDLE);

  const handleSuccess = useCallback((token) => {
    setStatus(CHALLENGE_STATUS.VERIFIED);
    onSuccess?.(token);
  }, [onSuccess]);

  const handleError = useCallback(() => {
    setStatus(CHALLENGE_STATUS.ERROR);
    onError?.();
  }, [onError]);

  const handleExpire = useCallback(() => {
    setStatus(CHALLENGE_STATUS.EXPIRED);
    onExpire?.();
  }, [onExpire]);

  const Provider = PROVIDERS[CAPTCHA_PROVIDER] ?? PROVIDERS.dummy;

  return (
    <div style={{ display: 'flex', justifyContent: 'center' }} data-challenge-status={status}>
      <Provider
        onSuccess={handleSuccess}
        onError={handleError}
        onExpire={handleExpire}
        theme={theme}
      />
    </div>
  );
};

export default SecurityChallenge;
