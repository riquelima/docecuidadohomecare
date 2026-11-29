/**
 * security.js — Configuração central da camada de segurança / CAPTCHA
 *
 * Como trocar de provedor:
 *   1. Crie um novo Provider em src/components/security/
 *   2. Registre-o no mapa PROVIDERS em SecurityChallenge.jsx
 *   3. Altere VITE_CAPTCHA_PROVIDER no .env
 *   Nenhuma tela da aplicação precisa ser alterada.
 *
 * Provedores disponíveis:
 *   turnstile  → Cloudflare Turnstile (padrão produção)
 *   dummy      → Sem desafio, auto-aprovado (desenvolvimento / testes)
 */

export const CAPTCHA_PROVIDER =
  import.meta.env.VITE_CAPTCHA_PROVIDER || 'turnstile';

// A site key e publica e vem do ambiente. Nenhum valor padrao fica aqui:
// a secret key nunca entra no bundle, e uma site key embutida no codigo
// sobrevive a rotacao no Cloudflare. Sem a variavel, o widget nao monta e
// o build de producao e barrado por exigirCaptchaRealEmProducao().
export const TURNSTILE_SITE_KEY =
  import.meta.env.TURNSTILE_SITE_KEY ||
  import.meta.env.VITE_TURNSTILE_SITE_KEY ||
  '';
