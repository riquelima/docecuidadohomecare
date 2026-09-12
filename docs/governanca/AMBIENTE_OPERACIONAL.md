# Ambiente operacional

Onde o Salutis Care OS roda, em que portas, e o que precisa estar configurado
para ele subir.

## Serviços e portas

Tudo escuta em **loopback**. Nenhum serviço é publicado na rede local.

| serviço | porta | o que é |
|---|---:|---|
| `pocketbase` | 8091 | banco e hooks de servidor — o substrato de persistência |
| `web` | 3001 | front-end Vite/React, a aplicação |
| `isa` | 8095 | API conversacional do Salutis Agent OS |
| `iops-worker` | 9301 | worker do agente de operação |
| `design-docs` | 3002 | documentação navegável do Design System |
| `site` | 4180 | site institucional estático |
| `pocketbase-homolog` | 8099 | instância isolada de homologação |

A ligação é declarada em `tools/launcher/services.json`. O `healthCheck` e o
`openUrl` de cada serviço usam `127.0.0.1`.

**O bind é loopback por decisão, não por acaso.** `0.0.0.0` numa máquina de
trabalho publica o banco de pacientes — inclusive o painel `/_/` — para qualquer
dispositivo da mesma rede Wi-Fi. Depender de regra de firewall para conter isso é
frágil: no Windows a regra é indexada pelo caminho do executável e para de valer
quando a pasta muda de lugar. Se algum dia houver necessidade real de acesso
remoto, ele deve vir por proxy com TLS e autenticação, não por bind aberto.

## Configuração necessária

Nenhum `.env` real é versionado. Copie de `.env.example` e preencha.

| arquivo | o que define |
|---|---|
| `.env` (raiz) | `PB_URL`, `PB_ADMIN_EMAIL`, `PB_ADMIN_PASSWORD` — usados por `scripts/pb.mjs` |
| `apps/pocketbase/.env` | `PB_ENCRYPTION_KEY`, `PB_SUPERUSER_*`, `PB_APP_ADMIN_PASSWORD`, `TURNSTILE_SECRET_KEY`, as seis `AGENT_*_TECH_PASSWORD` |
| `apps/web/.env` | `VITE_POCKETBASE_URL`, `VITE_CAPTCHA_PROVIDER`, `VITE_TURNSTILE_SITE_KEY` |
| `apps/agent-runtime/.env` | configuração do runtime dos agentes |
| `apps/pocketbase-homolog/.env` | chave da instância de homologação |

Três guardas são **fail-closed** de propósito, e a ausência de variável
interrompe a operação em vez de gerar um valor padrão:

- o superusuário do PocketBase não nasce sem `PB_SUPERUSER_EMAIL`/`PB_SUPERUSER_PASSWORD`;
- as contas técnicas de agente não nascem sem `AGENT_*_TECH_PASSWORD`;
- `/api/captcha/validate` recusa toda validação sem `TURNSTILE_SECRET_KEY`.

`PB_ENCRYPTION_KEY` precisa ter **exatamente 32 bytes** (`openssl rand -hex 16`).

## Subir

```bash
npm install
npm run dev
```

Pelo Launcher, com health check e supervisão:

```bash
npm run salutis:start
npm run salutis:status
```

O Launcher resolve a raiz do projeto por `SALUTIS_ROOT`, depois por
`.salutis-root`, e por último pelo repositório onde ele próprio está. Numa
máquina com mais de um checkout do Salutis, **defina `SALUTIS_ROOT`** — sem isso
ele opera o checkout de onde foi lançado, que pode não ser o oficial.

## Portas ocupadas

`npm run salutis:diagnose` reporta conflito. Duas instâncias do PocketBase não
sobem na mesma porta: a segunda falha no bind, não sobrescreve a primeira.

## O que o portão verifica antes de publicar

```bash
npm run verificar   # segredo na árvore e dentro de arquivo compactado
npm run validar     # o rápido + lint e build das duas frentes
```

`npm run hooks:instalar` liga o rápido no `pre-commit` e o completo no
`pre-push`. O portão **não** roda teste automatizado — não existe suíte neste
repositório, por decisão registrada. A verificação de comportamento é manual.
