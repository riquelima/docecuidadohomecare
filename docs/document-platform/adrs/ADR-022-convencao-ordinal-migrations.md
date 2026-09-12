# ADR-022 — Convenção de Nomenclatura de Migrations PocketBase: Timestamp Ordena, Ordinal Só Rotula

> 2026-08-31 · Status: **Aceita** (achado técnico da reconciliação SDP-PO-014A §2, registrado como convenção para não se repetir sem explicação). Série oficial da SDP (`13_ADR/`). Numeração seguinte a **ADR-021 — Roadmap Pós-Cutover**. **Cláusulas afetadas: nenhuma.** Esta ADR não altera nenhum contrato `SC-*`, nenhuma migration existente e nenhum dado publicado — apenas documenta um comportamento do PocketBase que já era verdadeiro antes desta ADR e fixa a convenção a seguir daqui em diante.

---

## Contexto

Toda migration do PocketBase neste projeto segue o padrão de nome
`{timestamp}_{ordinal}_{descrição}.js` — por exemplo,
`1786900000_210_publica_catalogo_texto_editorial_v4.js`. O `timestamp`
(prefixo numérico, segundos Unix aproximados no momento em que o arquivo
foi criado) é gerado automaticamente pela ferramenta de scaffold do
PocketBase; o `ordinal` (`210` no exemplo) é um rótulo sequencial mantido
manualmente por quem cria a migration, como referência humana rápida em
conversas, ADRs e commits ("a migration 208", "a 210").

A auditoria de reconciliação SDP-PO-014A §1 encontrou dois arquivos com o
mesmo ordinal **210** em `apps/pocketbase/pb_migrations/`:

- `1786700100_210_cenarios_negociacao_desconto_impostos.js` — domínio de
 precificação/cenários comerciais, aplicada primeiro (timestamp menor).
- `1786900000_210_publica_catalogo_texto_editorial_v4.js` — domínio da
 publicação dos templates Premium (SDP-PO-014), aplicada depois
 (timestamp maior).

## Problema

a leitura apressada do nome do arquivo sugere ambiguidade — "qual dos dois
é a migration 210 de verdade?" — e levanta a pergunta de saber se algo
precisa ser renomeado para desfazer a colisão. Sem uma decisão registrada,
uma sessão futura poderia:

1. Presumir que a colisão é um bug e tentar renumerar um dos dois
 arquivos — o que reescreveria o nome de uma migration **já aplicada**
 em produção, quebrando a garantia (documentada no cabeçalho de
 `gerar-migration-publicacao.mjs` e nas migrations 185→201) de que uma
 migration aplicada nunca é editada nem renomeada.
2. Presumir, incorretamente, que o PocketBase usa o ordinal embutido no
 nome como chave de ordenação, e tentar "corrigir" a ordem de execução
 manipulando esse número.

Nenhuma das duas é necessária: o PocketBase nunca leu o ordinal. Ele
enumera o diretório `pb_migrations/` e aplica os arquivos em **ordem
alfabética/lexicográfica do nome do arquivo inteiro** — o que, dado que
todo nome começa pelo timestamp (mesma quantidade de dígitos, sempre),
equivale a ordenar por timestamp crescente. O ordinal é decoração textual
para humanos; nunca foi, e não é hoje, entrada de nenhuma lógica de
execução.

## Decisão

**D-01 — A ordem de aplicação de uma migration é sempre o timestamp
(prefixo do nome do arquivo), nunca o ordinal.** Os dois arquivos "210"
não são ambíguos para o PocketBase: `1786700100_210_...`
(cenários/negociação) aplicou-se antes de `1786900000_210_...`
(publicação Premium) — a diferença de ~2.300.000 segundos entre os
prefixos é a única informação que importa para a ordem real.

**D-02 — Nenhuma migration já aplicada é renomeada para desfazer uma
colisão de ordinal.** Os dois arquivos "210" permanecem exatamente como
estão. Renumerar romperia a regra mais básica deste projeto para
migrations (nunca alterar nome, timestamp ou conteúdo de uma migration já
aplicada — ver também o commit de reconciliação de
SDP-PO-014A §1, que reverteu exatamente esse tipo de mutação acidental em
202/204/208).

**D-03 — O ordinal continua sendo mantido manualmente, e colisões
esporádicas entre frentes de trabalho paralelas são aceitáveis.** Não se
cria aqui nenhuma trava automática (lint/CI) contra colisão de ordinal —
ela não tem efeito sobre correção de execução, apenas sobre legibilidade.
Recomenda-se (não se exige) que, ao criar uma nova migration, quem a criar
confira o maior ordinal já existente em `pb_migrations/` no momento do
commit (não no momento em que a branch foi aberta) para reduzir a chance
de colisão — mas se uma colisão ocorrer mesmo assim, ela é aceitável e
deve ser documentada (como aqui), nunca corrigida por renumeração.

**D-04 — Uma migration aplicada é imutável por definição, e a ferramenta
que gera migrations deve respeitar isso.** Achado relacionado, corrigido
no mesmo commit de reconciliação (SDP-PO-014A §1): o gerador
 reescrevia, sem
querer, migrations antigas já aplicadas (`202`/`204`/`208`) toda vez que
era executado para publicar uma nova rodada, porque comparava/escrevia
**todas** as entradas de `PUBLICACOES` contra o catálogo atual, e não só a
mais recente. Foi corrigido para operar exclusivamente sobre a última
entrada. Esta ADR e aquela correção expressam o mesmo princípio em duas
camadas diferentes (nome de arquivo vs. conteúdo gerado): uma migration
aplicada nunca muda, nem de nome nem de conteúdo.

## Consequências

- **Reprodutibilidade preservada.** Um ambiente novo que rode todas as
 migrations em `pb_migrations/` chega ao mesmo estado, na mesma ordem,
 independentemente da colisão de ordinal — porque a ordem real nunca
 dependeu do ordinal.
- **Nenhuma ação corretiva necessária sobre os dois arquivos "210"
 existentes.** Ambos permanecem com seus nomes atuais.
- **Convenção registrada para o futuro.** A próxima vez que uma colisão de
 ordinal for notada, quem a encontrar consulta esta ADR em vez de
 redescobrir a análise ou propor uma renumeração.

## Alternativas descartadas

1. **Renomear `1786900000_210_publica_catalogo_texto_editorial_v4.js`
 para `211`.** Descartada: essa migration já está aplicada no ambiente
 real (PocketBase real do device, `_migrations` desde 29/08/2026);
 renomear o arquivo o tornaria "novo" aos olhos de um ambiente que já a
 aplicou pelo nome antigo, arriscando reaplicação/duplicação de
 dados na próxima migração de ambiente, ou exigindo uma migration extra
 só para corrigir o registro em `_migrations` — complexidade
 desnecessária para resolver um problema que não existe (a ordem real já
 está correta).
2. **Renomear `1786700100_210_cenarios_negociacao_desconto_impostos.js`.**
 Mesmo motivo — também já aplicada.
3. **Adicionar validação automática (CI) que barra ordinais duplicados.**
 Não implementada nesta ADR — é uma melhoria de processo válida (P2),
 mas fora do escopo de "documentar a convenção" pedido em
 SDP-PO-014A §2; fica como recomendação, não como decisão executada.

## Compatibilidade

**Com `gerar-migration-publicacao.mjs` (correção SDP-PO-014A §1).** Esta
ADR não altera aquela correção; documenta o mesmo princípio de
imutabilidade pós-aplicação em outra camada (nome de arquivo vs.
conteúdo).

**Com as migrations 185→201 e seu comentário de origem.** Confirma e
generaliza a mesma disciplina causal já documentada no cabeçalho dessas
migrations e no de `1786900000_210_...`: uma vez aplicada, uma migration é
fotografia histórica, nunca reescrita.
