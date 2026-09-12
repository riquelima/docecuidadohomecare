# PocketBase — Homologação Isolada

Instância separada da de desenvolvimento (`apps/pocketbase`). **Nunca**
compartilha `pb_data`, storage ou banco com o dev. Só compartilha o
**schema** (migrations) e a **lógica de negócio** (hooks), que entram aqui
como cópia tirada de `apps/pocketbase` — a pasta do dev é lida, nunca
escrita.

| | Dev | Homologação isolada |
|---|---|---|
| Porta | 8091 | 8099 |
| Dados (`pb_data`, storage) | `apps/pocketbase/pb_data` | `apps/pocketbase-homolog/pb_data` (própria) |
| Chave de criptografia | própria (`apps/pocketbase/.env`) | própria e diferente (`.env` aqui) |
| Superusuário `_superusers` | o que já existir na base dev | criado no 1º boot via `PB_SUPERUSER_EMAIL`/`PB_SUPERUSER_PASSWORD` deste `.env` |
| Migrations / hooks | fonte original | cópia sincronizada a partir do dev |
| Login operacional (`users`) | `admin@docecuidado.com.br` — registro real do dev | mesmo e-mail (vem da mesma migration copiada), mas é um registro **separado**, em base separada — não é a mesma conta, só o mesmo endereço de e-mail no schema |

## Por que copiar o binário em vez de usar o mesmo arquivo

Esta pasta tem a sua própria cópia de `pocketbase.exe`, tirada de
`apps/pocketbase`. É o mesmo executável (ferramenta, não dado), duplicado
só para a pasta não depender de nada fora dela para subir.

O binário e o `pb_data` não são versionados: um clone novo traz apenas o
`package.json`, o `.env.example` e este README.

## Como usar

1. Copie `.env.example` para `.env` e preencha — chave de criptografia
 própria (`PB_ENCRYPTION_KEY`) e credenciais de superusuário
 (`PB_SUPERUSER_EMAIL` / `PB_SUPERUSER_PASSWORD`), lidas no primeiro boot.
 Use valores diferentes dos do dev.
2. Coloque nesta pasta uma cópia do `pocketbase.exe` de `apps/pocketbase` e
 as cópias de `pb_migrations/` e `pb_hooks/` que quiser homologar.
3. `npm run start --prefix apps/pocketbase-homolog` — sobe a instância em
 `127.0.0.1:8099` com `pb_data/`, migrations e hooks desta pasta.

## Rodando junto com o dev

As duas instâncias ficam no ar ao mesmo tempo, em portas e diretórios
diferentes. `npm run dev` (raiz) continua controlando só a instância de
desenvolvimento (8091) — nada neste ambiente altera esse fluxo.
