# Backup e recuperação do banco

O banco é o único ativo do sistema que não pode ser reconstruído. Código volta
do Git; dado de paciente, não. Este documento descreve o procedimento que já foi
executado e conferido, com os números que ele produziu.

## Nunca copie o banco a quente com `cp`

`data.db` é SQLite em modo WAL. Copiar os arquivos enquanto o PocketBase escreve
produz uma cópia que pode abrir e ainda assim estar inconsistente: o `-wal` fica
para trás e parte das transações não entra. O defeito é silencioso — você só
descobre quando precisa restaurar.

Use o mecanismo nativo. O PocketBase congela a escrita pelo tempo do snapshot e
empacota `data.db`, `auxiliary.db` e `storage/` num zip coerente.

## Tirar um backup

```bash
curl -s -X POST http://127.0.0.1:8091/api/collections/_superusers/auth-with-password \
  -H 'Content-Type: application/json' \
  -d '{"identity":"<PB_ADMIN_EMAIL>","password":"<PB_ADMIN_PASSWORD>"}'
```

Com o token devolvido:

```bash
curl -X POST http://127.0.0.1:8091/api/backups \
  -H "Authorization: <token>" -H 'Content-Type: application/json' \
  -d '{"name":"salutis-AAAAMMDD-hhmm.zip"}'
```

O nome passa por validação estrita: minúscula, dígito, hífen, sublinhado e a
extensão `.zip`. Um nome com `T` ou `:` (o formato ISO, por exemplo) é recusado
com `validation_match_invalid`.

Baixe o arquivo para **fora** da árvore do projeto e remova o snapshot do
servidor, para o `pb_data` não crescer a cada backup.

Medido em 12/09/2026, sobre o banco de produção: **2,0 s** de snapshot,
**25.830.197 bytes** de zip para um `pb_data` de 159 MB.

## Restaurar — e por que sempre testar a restauração

Ter o arquivo não é ter o backup. O que prova a recuperação é abrir a cópia num
ambiente isolado e comparar com a origem.

```bash
unzip -q salutis-AAAAMMDD-hhmm.zip -d <temp>/pb_data
```

Suba uma instância apontada para lá, em porta livre, com a chave de criptografia
no ambiente:

```bash
node --env-file=<temp>/.env apps/pocketbase/scripts/start-with-env.mjs serve \
  --http=127.0.0.1:8098 --dir=<temp>/pb_data \
  --encryptionEnv=PB_ENCRYPTION_KEY --hooksWatch=false
```

Depois compare **contagem por coleção** entre a instância viva e a restaurada.
Contagem basta e não expõe dado: se as 99 coleções existem nos dois lados com o
mesmo total, a restauração está íntegra.

Resultado da última verificação, em 12/09/2026: **99 coleções nos dois lados, 99
com contagem idêntica, 0 divergentes, 0 ilegíveis** — 8.635 registros. A
instância restaurada subiu com **0 migrations aplicadas e 0 erros**, o que
também prova que o código atual lê o banco atual sem precisar convertê-lo.

## O mesmo caminho serviu para mudar o banco de ambiente

Este procedimento não é só para desastre. Foi ele que trouxe o banco para
este checkout: snapshot nativo na instância antiga, extração no `pb_data`
daqui, e conferência.

A conferência não precisou ser por contagem. O `data.db` extraído do zip é
**bit a bit igual** ao da origem — mesmo sha256, `7e38a5ad…` — e o mesmo vale
para `auxiliary.db` e para os dois arquivos de `storage/`. Contagem prova
equivalência; hash idêntico prova identidade, que é mais forte e mais barata.

O que o snapshot **não** carrega, e é bom saber antes de precisar:

- `pb_data/backups/` — os snapshots anteriores não entram no snapshot novo
  (senão cada backup carregaria todos os anteriores). Se eles importam, são
  um arquivo à parte.
- os `.env`. A chave de criptografia viaja por fora, sempre.

E carrega tudo o mais que estiver na pasta, inclusive lixo: o `pb_data` de
origem tinha 14 arquivos `.fuse_hidden*` — restos de um mount FUSE, todos
idênticos entre si e com a assinatura de índice WAL do SQLite zerada. Entraram
no zip e foram descartados na extração. Vale olhar a lista de arquivos antes
de aceitar um restore como fiel.

## `PB_ENCRYPTION_KEY` é parte do backup

O PocketBase sobe com `--encryptionEnv=PB_ENCRYPTION_KEY` e cifra as
configurações com ela. **Um backup do `pb_data` sem essa chave é um arquivo que
não abre.** A falha é silenciosa e só aparece na hora da recuperação.

A chave não é versionada — e não deve ser. Guarde-a por um canal próprio
(gerenciador de senhas ou cofre), com a mesma disciplina de retenção do backup.
Backup e chave separados protegem contra vazamento; backup sem chave não protege
contra nada.

## Ritmo mínimo

Não há automação de backup neste repositório. Enquanto não houver, o mínimo é
tirar um backup **antes de qualquer migration**, **antes de qualquer operação em
massa** e **antes de mexer no ambiente**. Guardar fora do disco do projeto, e
testar a restauração periodicamente — um backup nunca restaurado é uma hipótese,
não uma garantia.
