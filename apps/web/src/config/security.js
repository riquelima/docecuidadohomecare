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

export const TURNSTILE_SITE_KEY =
  import.meta.env.TURNSTILE_SITE_KEY ||
  import.meta.env.VITE_TURNSTILE_SITE_KEY ||
  '';
