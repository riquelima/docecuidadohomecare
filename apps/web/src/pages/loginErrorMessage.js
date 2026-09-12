/**
 * loginErrorMessage.js — classificação de erros do fluxo de login
 *
 * S-005-FINAL-001 (2026-08-08): `LoginPage.jsx` capturava QUALQUER erro do
 * fluxo (credencial inválida, CAPTCHA recusado, PocketBase fora do ar,
 * timeout de rede) e sempre exibia "Email ou senha incorretos." — mascarando
 * a causa real. Foi exatamente o que aconteceu no incidente S-005: o login
 * falhava porque `TURNSTILE_SECRET_KEY` não estava configurada no backend
 * (captcha fail-closed, ver `captcha-validate.pb.js`), e o usuário só via
 * "senha incorreta", sem nenhuma pista de que o problema era de
 * configuração/infraestrutura.
 *
 * Esta função classifica o erro em categorias amplas, sem nunca expor
 * detalhes técnicos (stack trace, exception, mensagem de baixo nível) ao
 * usuário final — preserva a regra de voz já documentada em
 * `docs/autenticacao/ARCHITECTURE.md` ("nunca exibir mensagem técnica").
 *
 * Contrato de erro observado no SDK `pocketbase` (ClientResponseError,
 * v0.27, usado por `AuthContext.login()` → `pb.collection('users')
 * .authWithPassword(...)`):
 *   - falha de rede / servidor inalcançável → `status === 0` (ou
 *     `isAbort === true` em caso de abort/timeout do fetch);
 *   - credencial inválida (`authWithPassword` recusado)  → `status` 400
 *     (também cobre 401/403, caso a API mude a resposta no futuro);
 *   - erro inesperado do servidor → `status >= 500`.
 * O erro de CAPTCHA é local a `LoginPage.jsx` — um `Error('captcha-invalido')`
 * lançado explicitamente antes de chamar `login()`, nunca chega ao SDK.
 */

export const LOGIN_ERROR_MESSAGES = Object.freeze({
  CAPTCHA: 'Não foi possível confirmar o desafio de segurança. Atualize a página e tente novamente.',
  CREDENTIALS: 'Email ou senha incorretos. Tente novamente.',
  CONNECTION: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
  SERVER: 'O servidor está indisponível no momento. Tente novamente em instantes.',
  UNKNOWN: 'Não foi possível entrar. Tente novamente.',
});

/**
 * @param {unknown} err - erro capturado no handleSubmit de LoginPage
 * @returns {string} mensagem segura para exibir ao usuário (nunca técnica)
 */
export function classifyLoginError(err) {
  if (err && err.message === 'captcha-invalido') {
    return LOGIN_ERROR_MESSAGES.CAPTCHA;
  }

  const status = err && typeof err === 'object' ? err.status : undefined;
  const isAbort = !!(err && err.isAbort);
  const isNetworkTypeError = !!(err && err.name === 'TypeError' && status === undefined);

  if (isAbort || status === 0 || isNetworkTypeError) {
    return LOGIN_ERROR_MESSAGES.CONNECTION;
  }

  if (status === 400 || status === 401 || status === 403) {
    return LOGIN_ERROR_MESSAGES.CREDENTIALS;
  }

  if (typeof status === 'number' && status >= 500) {
    return LOGIN_ERROR_MESSAGES.SERVER;
  }

  return LOGIN_ERROR_MESSAGES.UNKNOWN;
}
