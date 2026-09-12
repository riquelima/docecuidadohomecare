# PocketBase — Homologação Isolada

Instância separada da de desenvolvimento (`apps/pocketbase`). **Nunca**
compartilha `pb_data`, storage ou banco com o dev. Só compartilha o
**schema** (migrations) e a **lógica de negócio** (hooks) — copiados a
partir de `apps/pocketbase` toda vez que `iniciar-homologacao.ps1` roda
(somente leitura no dev, nunca escreve lá).

| | Dev | Homologação isolada |
|---|---|---|
| Porta | 8091 | 8099 |
| Dados (`pb_data`, storage) | `apps/pocketbase/pb_data` | `apps/pocketbase-homolog/pb_data` (própria) |
| Chave de criptografia | própria (`apps/pocketbase/.env`) | própria e diferente (`.env` aqui) |
| Superusuário `_superusers` | o que já existir na base dev | criado no 1º boot via `PB_SUPERUSER_EMAIL`/`PB_SUPERUSER_PASSWORD` deste `.env` |
| Migrations / hooks | fonte original | cópia sincronizada a partir do dev a cada `iniciar-homologacao.ps1` |
| Login operacional (`users`) | `admin@docecuidado.com.br` — registro real do dev | mesmo e-mail (vem da mesma migration copiada), mas é um registro **separado**, em base separada — não é a mesma conta, só o mesmo endereço de e-mail no schema |

## Por que copiar o binário em vez de usar o mesmo arquivo

O script copia
`apps/pocketbase/pocketbase.exe` para dentro desta pasta na primeira
execução. É o mesmo executável (ferramenta, não dado), mantido como cópia
própria só para esta pasta não depender de nada fora dela para subir.

## Como usar

Os scripts de ciclo de vida ficam em `homologacao/isolada/` (junto dos
outros scripts de homologação já existentes no projeto), não aqui.

1. Confira/ajuste `apps/pocketbase-homolog/.env` (já vem preenchido com uma
 chave e senha geradas; troque se quiser).
2. `PowerShell -ExecutionPolicy Bypass -File homologacao\isolada\iniciar-homologacao.ps1`
3. `PowerShell -ExecutionPolicy Bypass -File homologacao\isolada\resetar-homologacao.ps1`
4. `PowerShell -ExecutionPolicy Bypass -File homologacao\isolada\semear-homologacao.ps1`

Detalhes de cada script em.

## Rodando junto com o dev

As duas instâncias ficam no ar ao mesmo tempo, em portas e diretórios
diferentes. `npm run dev` (raiz) continua controlando só a instância de
desenvolvimento (8091) — nada neste ambiente altera esse fluxo.
