
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { ROTA_INICIAL } from '@/config/rotaInicial';
import backgroundLogin from '@/assets/branding/background-login.svg';
import { Button } from '@/design-system';
import { Input  } from '@/components/ui/input';
import LoginBrand from '@/components/branding/LoginBrand';
import { SecurityChallenge } from '@/components/security';
import { CAPTCHA_PROVIDER } from '@/config/security';
import { captchaService } from '@/services/security/captchaService';
import { classifyLoginError } from '@/pages/loginErrorMessage';
import { useAuth } from '@/contexts/AuthContext';
import { useMobileDetection } from '@/hooks/useMobileDetection';
import { PLATFORM_NAME, COMPANY_NAME } from '@/lib/branding';
import { getOrganizationSettings } from '@/services/settingsService';
// DS-021 (2026-08-01, AppShell Institucional): o teal usado no foco do
// input/glow do botão/ícone TLS era `#0F766E` copiado como literal — o
// mesmo valor de `COLORS.primary` (fonte única da cor institucional,
// espelhada de `index.css`/`--primary`), mas sem referenciá-la. Se a marca
// mudasse de cor um dia, este arquivo não acompanharia. `/login` continua
// sem acessar `PreferencesContext`/Theme Editor (fora do `ProtectedRoute`,
// decisão intencional — não há usuário autenticado ainda) — só a ORIGEM do
// valor estático muda, não o comportamento em runtime.
import { COLORS } from '@/lib/designTokens';

// Mesma função de Sidebar.jsx (`hexToRgba`) — usada só para os 2 níveis de
// opacidade do glow institucional abaixo, que antes eram rgba() literais
// copiados manualmente do mesmo hex.
const hexToRgba = (hex, alpha) => {
  const clean = String(hex).replace('#', '');
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/**
 * Bypass do desafio de segurança em ambiente E2E.
 *
 * O Cloudflare Turnstile nunca resolve sozinho em automação headless (exige
 * verificação real contra o domínio registrado na Cloudflare) — por isso a
 * suíte Playwright precisa de um caminho que NUNCA monte o Turnstile,
 * garantindo o botão "Entrar" habilitado assim que e-mail/senha forem
 * preenchidos, sem depender de nenhum provedor externo ou timer.
 *
 * `isE2E` é true quando QUALQUER uma destas condições vale:
 *   - `import.meta.env.MODE === 'test'`     — modo Vite dedicado a testes;
 *   - `import.meta.env.VITE_E2E === 'true'` — flag explícita injetada pelo
 *     `webServer.env` do playwright.config.ts;
 *   - `CAPTCHA_PROVIDER === 'dummy'`        — provedor de desenvolvimento já
 *     selecionado via VITE_CAPTCHA_PROVIDER (mantém compatibilidade com o
 *     DummyProvider existente, usado fora do E2E também).
 *
 * IMPORTANTE: isto NÃO remove o Turnstile do sistema. Em produção nenhuma
 * das três condições é verdadeira (MODE é 'production', VITE_E2E não é
 * definida, e VITE_CAPTCHA_PROVIDER continua 'turnstile' via apps/web/.env)
 * — o fluxo real de captcha continua exatamente como está.
 */
const isE2E =
  import.meta.env.MODE === 'test' ||
  import.meta.env.VITE_E2E === 'true' ||
  CAPTCHA_PROVIDER === 'dummy';

/* ─── CSS: animações + focus + hover ────────────────────────────────────────── */
// DS-021: os 4 pontos de glow institucional abaixo (borda de foco + 3
// sombras do botão) agora derivam de COLORS.primary em vez do hex '#0F766E'
// copiado — mesmo valor renderizado, origem única.
const ANIMATIONS = `
  @keyframes lp-fade-up {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0);    }
  }
  @keyframes lp-fade {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  .lp-logo { animation: lp-fade 0.30s ease-out both; }
  .lp-card { animation: lp-fade 0.28s ease-out 0.10s both; }
  .lp-foot { animation: lp-fade 0.28s ease-out 0.20s both; }

  .lp-input:focus-visible {
    border-color: ${COLORS.primary} !important;
    box-shadow: 0 0 0 3px ${hexToRgba(COLORS.primary, 0.12)} !important;
    outline: none !important;
  }

  .lp-btn {
    transition: box-shadow 180ms ease, transform 180ms ease, opacity 180ms ease !important;
  }
  .lp-btn:disabled {
    opacity: 0.45 !important;
    cursor: not-allowed !important;
  }
  .lp-btn:hover:not(:disabled) {
    box-shadow: 0 4px 14px ${hexToRgba(COLORS.primary, 0.28)} !important;
    transform: translateY(-1px) !important;
  }
  .lp-btn:active:not(:disabled) {
    transform: translateY(0) !important;
    box-shadow: 0 2px 6px ${hexToRgba(COLORS.primary, 0.18)} !important;
  }
`;

/* ─── Estilos ────────────────────────────────────────────────────────────────── */
// GO-LIVE-001 (B4-A-001): os hex/rgba abaixo (fundo do card, textos, ícones,
// caixa de erro, rodapé, overlay) eram literais copiados, ao contrário do
// glow institucional (já migrado na DS-021 para derivar de COLORS.primary
// via hexToRgba). Mesma técnica aplicada agora ao resto do arquivo: nenhum
// hex novo é introduzido — todo valor abaixo referencia COLORS (fonte única
// já usada nesta página) ou é derivado dele via hexToRgba. Nenhum token novo
// no Design System, nenhuma alteração de layout/comportamento.
const S = {
  page: {
    height: '100vh',
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
    backgroundImage: `url(${backgroundLogin})`,
    backgroundSize: 'cover',
    backgroundPosition: '34% center',
    backgroundRepeat: 'no-repeat',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    fontFamily: "'Inter', sans-serif",
  },

  overlay: {
    position: 'absolute',
    inset: 0,
    background: `
      linear-gradient(to right,
        transparent 14%,
        ${hexToRgba(COLORS.surface, 0.52)} 50%,
        ${hexToRgba(COLORS.surface, 0.82)} 100%
      ),
      ${hexToRgba(COLORS.surface, 0.08)}
    `,
    pointerEvents: 'none',
  },

  container: {
    position: 'relative',
    width: '100%',
    maxWidth: '390px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },

  /* Logo: transform independente — não afeta card nem rodapé */
  logoWrap: {
    width: '100%',
    marginBottom: '12px',
    marginTop: '11px',
    textAlign: 'center',
    transform: 'translateY(-17px)', /* -4mm */
  },

  /* Card: transform independente — não afeta logo nem rodapé */
  card: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: '16px',
    boxShadow: `0 20px 40px ${hexToRgba(COLORS.text.primary, 0.08)}`,
    padding: '24px 36px 20px',
    transform: 'translateY(-65px)', /* -17mm */
  },

  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },

  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },

  label: {
    fontSize: '14px',
    fontWeight: '500',
    color: COLORS.text.primary,
    lineHeight: '1.4',
  },

  inputWrap: { position: 'relative' },

  inputIcon: {
    position: 'absolute',
    left: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    width: '18px',
    height: '18px',
    color: COLORS.text.muted,
    pointerEvents: 'none',
  },

  eyeBtn: {
    position: 'absolute',
    right: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: COLORS.text.muted,
    display: 'flex',
    alignItems: 'center',
    padding: '0',
    transition: 'color 150ms ease',
  },

  errorBox: {
    backgroundColor: hexToRgba(COLORS.danger, 0.08),
    border: `1px solid ${hexToRgba(COLORS.danger, 0.35)}`,
    borderRadius: '8px',
    padding: '12px 14px',
    fontSize: '14px',
    color: COLORS.danger,
    lineHeight: '1.5',
  },

  tlsText: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    fontSize: '11px',
    color: COLORS.text.muted,
    marginTop: '10px',
  },

  footer: {
    marginTop: '14px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '3px',
    transform: 'translateY(-35px)', /* -9mm */
  },

  footerClient: {
    fontSize: '12px',
    color: COLORS.text.secondary,
    opacity: 0.72,
    margin: '0',
    fontWeight: '400',
  },

  footerClientName: {
    fontWeight: '600',
    color: COLORS.neutral[700],
  },
};

/* ──────────────────────────────────────────────────────────────────────────────── */

const LoginPage = () => {
  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');
  const [orgName,      setOrgName]      = useState('');
  // Em E2E o token nunca vem de um provedor real — já nasce "resolvido" e
  // nunca precisa ser recalculado (challengeKey não afeta este caminho).
  const [captchaToken, setCaptchaToken] = useState(isE2E ? 'e2e-bypass-token' : null);
  const [challengeKey, setChallengeKey] = useState(0);

  // captchaOk é a única fonte de verdade que o botão consulta: em E2E é
  // sempre true (Turnstile nem é montado); fora de E2E depende do token
  // real emitido pelo provedor ativo via SecurityChallenge.
  const captchaOk = isE2E ? true : !!captchaToken;

  const { login, isAuthenticated } = useAuth();
  const { isMobile } = useMobileDetection();
  const navigate  = useNavigate();
  const location  = useLocation();

  // Para onde ir quando nao ha um endereco pedido guardado. A regra saiu
  // desta tela para `@/config/rotaInicial` (Fase 6, 2026-09-11): o destino
  // padrao e decisao da APLICACAO, nao da tela de login, e quando existir
  // preferencia por usuario/perfil e la que ela entra — sem tocar aqui.
  const DESTINO_PADRAO = ROTA_INICIAL;

  // Sessao ja valida nao fica presa no formulario de login.
  //
  // Sem isto, quem ja estava autenticado voltava a ver o login a cada
  // abertura: a rota "/" manda para "/login" e esta tela nao verificava se ja
  // havia sessao. A sessao estava intacta — o AuthProvider validava no
  // servidor (auth-refresh 200) e ate rotacionava o token — e a aplicacao
  // abria no formulario assim mesmo. E o espelho do ProtectedRoute: ele manda
  // o nao-autenticado para ca, esta guarda manda o autenticado de volta.
  //
  // Devolve o usuario ao endereco que ele tentou abrir (guardado pelo
  // ProtectedRoute em `state.from`) e, na falta dele, ao destino padrao.
  //
  // Nao ha piscada: o AuthProvider so renderiza os filhos depois de
  // `initialLoading`, entao quando esta tela monta `isAuthenticated` ja e
  // definitivo. `replace` mantem o historico limpo.
  useEffect(() => {
    if (!isAuthenticated) return;
    navigate(location.state?.from?.pathname || DESTINO_PADRAO, { replace: true });
  }, [isAuthenticated, navigate, location.state]);

  useEffect(() => {
    getOrganizationSettings('main')
      .then(org => setOrgName(org?.trade_name || org?.name || ''))
      .catch(() => {});
  }, []);

  const displayOrgName = orgName || COMPANY_NAME;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      // BUGFIX-001 (CLEAN-002, achado #5): captchaService.validate() era
      // código morto — o token do desafio nunca era submetido a nenhuma
      // verificação, nem mesmo a simulada. Chamá-lo aqui: (a) torna o
      // serviço parte real do fluxo (não mais órfão); (b) registra
      // explicitamente, via _registrarCondicaoSimulada, que a validação
      // segue sem verificação server-side até o endpoint PocketBase existir
      // (ver captchaService.js). Não altera o comportamento de login em
      // produção (permanece funcional) nem introduz nova infraestrutura.
      const captchaResult = isE2E
        ? { valid: true, token: captchaToken, simulated: false }
        : await captchaService.validate(captchaToken);
      if (!captchaResult.valid) {
        throw new Error('captcha-invalido');
      }
      await login(email, password);
      // Mesma regra da guarda acima: volta para onde o usuario queria ir e,
      // na falta disso, para o destino padrao.
      navigate(location.state?.from?.pathname || DESTINO_PADRAO, { replace: true });
    } catch (err) {
      console.error('Login error:', err);
      // S-005-FINAL-001: mensagem diferenciada por categoria (credencial /
      // captcha / conexão-servidor / desconhecido) — nunca mais um único
      // "Email ou senha incorretos" para qualquer falha. Ver
      // loginErrorMessage.js para o contrato de erro do SDK PocketBase.
      setError(classifyLoginError(err));
      /* Força novo desafio de segurança após erro — não se aplica ao
         bypass de E2E, onde captchaOk é sempre true independente do token. */
      if (!isE2E) {
        setChallengeKey(k => k + 1);
        setCaptchaToken(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const pageStyle = isMobile
    ? {
        ...S.page,
        height: 'auto',
        minHeight: '100dvh',
        overflowX: 'hidden',
        overflowY: 'auto',
        backgroundPosition: 'center center',
        padding: 'calc(20px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom))',
      }
    : S.page;

  const overlayStyle = isMobile
    ? {
        ...S.overlay,
        background: `linear-gradient(to bottom, ${hexToRgba(COLORS.surface, 0.72)} 0%, ${hexToRgba(COLORS.surface, 0.88)} 55%, ${hexToRgba(COLORS.surface, 0.94)} 100%)`,
      }
    : S.overlay;

  const logoWrapStyle = isMobile
    ? { ...S.logoWrap, marginTop: '0', marginBottom: '12px', transform: 'none' }
    : S.logoWrap;

  const cardStyle = isMobile
    ? { ...S.card, padding: '22px 20px 18px', borderRadius: '18px', transform: 'none' }
    : S.card;

  const footerStyle = isMobile
    ? { ...S.footer, marginTop: '16px', transform: 'none' }
    : S.footer;

  const eyeBtnStyle = isMobile
    ? { ...S.eyeBtn, right: '2px', width: '44px', height: '44px', justifyContent: 'center' }
    : S.eyeBtn;

  return (
    <>
      <Helmet>
        <title>Login</title>
      </Helmet>

      <style>{ANIMATIONS}</style>

      <div style={pageStyle} data-testid="login-page" data-mobile-layout={isMobile ? 'true' : 'false'}>
        <div style={overlayStyle} aria-hidden="true" />

        <div style={S.container}>

          <LoginBrand className="lp-logo" style={logoWrapStyle} />

          <div className="lp-card" style={cardStyle}>
            <form onSubmit={handleSubmit} style={S.form}>

              {/* E-mail */}
              <div style={S.fieldGroup}>
                <label htmlFor="email" style={S.label}>E-mail</label>
                <div style={S.inputWrap}>
                  <Mail style={S.inputIcon} aria-hidden="true" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className={`lp-input h-12 pl-10 ${isMobile ? 'text-base' : ''}`}
                    required
                    autoComplete="email"
                    data-testid="login-email-input"
                  />
                </div>
              </div>

              {/* Senha */}
              <div style={S.fieldGroup}>
                <label htmlFor="password" style={S.label}>Senha</label>
                <div style={S.inputWrap}>
                  <Lock style={S.inputIcon} aria-hidden="true" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`lp-input h-12 pl-10 ${isMobile ? 'pr-12 text-base' : 'pr-10'}`}
                    required
                    autoComplete="current-password"
                    data-testid="login-password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    style={eyeBtnStyle}
                    tabIndex={-1}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword
                      ? <EyeOff style={{ width: '16px', height: '16px' }} />
                      : <Eye    style={{ width: '16px', height: '16px' }} />}
                  </button>
                </div>
              </div>

              {/* Desafio de segurança — provedor definido por VITE_CAPTCHA_PROVIDER.
                  Em E2E o componente nem é montado: nada de Turnstile na
                  árvore, nada para o Playwright esperar resolver. */}
              {!isE2E && (
                <div className={isMobile ? 'flex justify-center overflow-x-auto' : undefined}>
                  <SecurityChallenge
                    key={challengeKey}
                    onSuccess={(token) => setCaptchaToken(token)}
                    onError={() => setCaptchaToken(null)}
                    onExpire={() => setCaptchaToken(null)}
                    theme="light"
                  />
                </div>
              )}

              {/* Erro de autenticação */}
              {error && (
                <div role="alert" style={S.errorBox}>
                  {error}
                </div>
              )}

              {/* Botão — depende só de email/senha preenchidos + captchaOk
                  (captchaOk é sempre true em E2E, nunca espera Turnstile). */}
              <div
                title={!captchaOk && !loading ? 'Confirme o desafio de segurança para continuar.' : undefined}
                style={{ marginTop: '4px', cursor: !captchaOk ? 'not-allowed' : 'default' }}
              >
                <Button variant="primary"
                  type="submit"
                  className="lp-btn w-full text-sm font-semibold"
                  disabled={loading || !email || !password || !captchaOk}
                  style={{ height: '52px', pointerEvents: !captchaOk ? 'none' : 'auto' }}
                  data-testid="login-submit-button"
                >
                  {loading ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Loader2 style={{ width: '16px', height: '16px' }} className="animate-spin" />
                      Entrando...
                    </span>
                  ) : 'Entrar'}
                </Button>
              </div>

              {/* TLS */}
              <div style={S.tlsText}>
                <ShieldCheck style={{ width: '12px', height: '12px', color: COLORS.primary }} />
                Conexão protegida por criptografia TLS 1.3
              </div>

            </form>
          </div>

          <div className="lp-foot" style={footerStyle}>
            <p style={S.footerClient}>
              2026 · Licenciado para{' '}
              <strong style={S.footerClientName}>{displayOrgName}&#174;</strong>
            </p>
            <a
              href="/"
              style={{
                fontSize: '12px',
                color: COLORS.primary,
                textDecoration: 'none',
                marginTop: '4px',
                fontWeight: 500,
              }}
            >
              ← Voltar para a página inicial
            </a>
          </div>

        </div>
      </div>
    </>
  );
};

export default LoginPage;
