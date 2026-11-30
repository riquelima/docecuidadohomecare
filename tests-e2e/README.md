# Suíte E2E — Salutis Care OS

Testes de ponta a ponta do front, com navegador de verdade, contra a
aplicação rodando de verdade.

## Rodar

```bash
E2E_EMAIL=admin@docecuidado.com.br E2E_SENHA=<senha> npm run test:e2e
```

O runner (`rodar.mjs`) sobe o próprio front na porta 3011, roda a suíte e
derruba o servidor. Não precisa ter o ambiente aberto, nem mexer no `.env`.

Variáveis aceitas:

| variável | padrão | para quê |
|---|---|---|
| `E2E_EMAIL` | — | e-mail de login (obrigatório) |
| `E2E_SENHA` | — | senha de login (obrigatório) |
| `E2E_BASE_URL` | `http://127.0.0.1:3011` | base da aplicação |
| `E2E_PORTA` | `3011` | porta do front que o runner sobe |

## Por que `CAPTCHA_PROVIDER=dummy`

O Cloudflare Turnstile recusa navegador automatizado — testado com Chromium
headless, com Chromium headless-shell e com o Chrome de verdade aberto com
`--disable-blink-features=AutomationControlled`. Nenhum dos três resolve o
desafio.

O caminho do projeto para automação é o provedor `dummy`, que aprova sozinho
em 300 ms e nem chama o endpoint de validação (ver
`docs/governanca/AMBIENTE_OPERACIONAL.md`). O runner injeta essa variável no
ambiente do Vite, que tem precedência sobre o `.env`.

O CAPTCHA real é verificado fora da automação, contra produção: o widget
resolve token, e a Edge Function responde `{"valid": true}`. Esse caminho
está no roteiro manual (`docs/qa/ROTEIRO_TESTE_MANUAL.md`, bloco 1).

## Arquivos

| arquivo | o que prova |
|---|---|
| `autenticacao.test.mjs` | login, senha errada, e-mail inexistente, sessão, rota protegida, rota inexistente, logout |
| `navegacao.test.mjs` | as 31 rotas: título, conteúdo e erros de console |
| `modulos.test.mjs` | listas, títulos, busca e filtro de cada módulo |
| `responsivo.test.mjs` | 390 × 844 sem rolagem horizontal |
| `integridade.test.mjs` | headers de segurança, robots.txt, captcha falha fechado, secret fora do bundle |
| `lib/ambiente.mjs` | base comum: rotas, login, coleta de erros de console |

## Regras do repositório que esta suíte segue

- Runner `node --test`, o mesmo de `npm test`. Nenhuma dependência nova
  além de `playwright`.
- A suíte fica fora de `tests/` de propósito: `npm test` é hermético e
  roda em qualquer máquina, e o E2E precisa de navegador, de rede e de
  credenciais. São comandos separados.
- Todo teste prova uma coisa concreta e diz na asserção o que era
  esperado. Bug conhecido fica registrado no topo do arquivo.
