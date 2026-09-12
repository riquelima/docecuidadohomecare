# Assets de Branding — Salutis Care OS

| Arquivo | Uso | Consumidor |
|---|---|---|
| `logo-login.svg` | logotipo **oficial**, usado na tela de login | `components/branding/LoginBrand.jsx` |
| `background-login.svg` | fundo da tela de login | `pages/LoginPage.jsx` |
| `login-spec.png` | especificação visual da tela de login | referência de design, não entra no build |

> Nunca distorcer, esticar ou alterar a proporção dos assets.
> Sempre usar `object-fit: contain`.

## Ícone do sistema

O ícone da aba do navegador não mora aqui: é `apps/web/public/favicon.ico` e
`apps/web/public/favicon-256.png`, servidos pela raiz e declarados em
`apps/web/index.html`. Os dois são cópias byte a byte de
`tools/launcher/assets/salutis.ico` e `salutis-256.png`, que
`tools/launcher/install/make-icon.ps1 -Forcar` gera recortando o símbolo de
`logo-login.svg` — por isso o mesmo ícone identifica a aba do navegador, a
janela e a barra de tarefas quando o sistema é aberto pelo Salutis Launcher em
modo aplicativo.
