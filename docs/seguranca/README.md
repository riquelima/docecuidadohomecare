# Segurança

Autorização, proteção do login e tratamento de credencial no Salutis Care OS.

## Autorização em duas camadas

A matriz de permissão vive em um lugar só: `apps/web/src/lib/permissions.js`.
Tudo o mais deriva dela.

| camada | onde | o que decide |
|---|---|---|
| Módulo funcional | `apps/web/src/lib/permissions.js` | o que cada papel pode fazer dentro de um módulo |
| Rota | `apps/web/src/lib/roles.js` (`ROUTE_ROLES`) + `components/RoleGuard.jsx` | quais rotas cada papel alcança |
| API | regras de coleção nas migrations do PocketBase | o que a API devolve, independentemente da interface |

As três precisam concordar. A camada de API é a única que vale contra um
cliente que não seja a aplicação — as duas primeiras são conveniência de
interface e não substituem a regra de coleção.

## Guardas no servidor

Hooks em `apps/pocketbase/pb_hooks/`:

- `seguranca-role-guard.pb.js` — impede escalonamento de privilégio pela API.
 A `updateRule` de `users` decide sobre o registro, nunca sobre o delta; sem
 este guarda, qualquer usuário autenticado poderia mandar
 `PATCH /api/collections/users/records/{próprio id} {"role":"admin"}`. O hook
 compara o valor anterior com o novo e só age quando `role` de fato muda.
- `captcha-validate.pb.js` — expõe `POST /api/captcha/validate` e valida o
 token contra a API oficial do Cloudflare Turnstile.

Ambos são **fail-closed**: quando não conseguem determinar com certeza que a
operação é autorizada, negam. Um guarda que falha aberto não é um guarda.

## Desafio de segurança no login

O front-end usa Cloudflare Turnstile. A secret nunca entra no bundle — só a
site key, que é pública; a verificação acontece no hook do servidor, que exige
`TURNSTILE_SECRET_KEY` no ambiente e recusa toda validação se ela faltar.

O build de produção não sai sem isso configurado: com
`SALUTIS_AMBIENTE=producao`, `exigirCaptchaRealEmProducao()` em
`apps/web/vite.config.js` **falha o build** quando o provedor não é o Turnstile
real ou a site key está vazia, em vez de gerar um artefato que aceita qualquer
um.

## Credenciais

Nenhum `.env` real é versionado — só `.env.example`, sem valor de verdade
nenhum. A credencial de superusuário do PocketBase vem sempre do ambiente
(`PB_ADMIN_EMAIL` / `PB_ADMIN_PASSWORD`); a ausência da variável interrompe a
operação em vez de gerar um valor padrão.

A varredura roda como comando:

```bash
npm run verificar
```

`tools/seguranca/varredorDeSegredos.mjs` procura **forma** de credencial, não
uma lista de valores conhecidos: chamada posicional de `authWithPassword`,
atribuição direta a nome sensível e padrão de falha-aberta. Ele reconhece como
legítimos os nomes de variável de ambiente, `$(...)`, `${...}`, `process.env`,
prefixos de placeholder e tokens de design. Uma ocorrência que o varredor
aponta e que comprovadamente não é segredo recebe o marcador `NAO-E-SEGREDO`
na própria linha.

`tools/seguranca/` traz também o inspetor que abre `tar`/`tar.gz`/`tgz`/`zip` —
um `.env` dentro de um arquivo compactado é invisível para qualquer varredura
que só olhe nomes de caminho.

## Pendência aberta

- [PROPOSTA_AGENTOS_CACHE_ANTES_DA_POLICY.md](PROPOSTA_AGENTOS_CACHE_ANTES_DA_POLICY.md)
 — o cache de idempotência de `salutisAgentAdapter.js` devolve resultado sem
 passar pela Policy Layer. Aguarda decisão registrada em
 [`docs/governanca/DECISIONS.md`](../governanca/DECISIONS.md), porque o módulo
 tem governança congelada.
