# ADR-VERSION-001 — Estratégia de versionamento e fonte canônica de versão

- **Status:** Aceito
- **Data:** 11/09/2026
- **Escopo:** governança de release e metadados de versão. Não toca em regra de
 negócio, contrato, banco, workflow nem em nenhuma tag já publicada.
- **Documentos relacionados:**
,

---

## Contexto

A reestruturação global de 2026-09 auditou como o projeto declara a própria
versão e encontrou **quatro fontes simultâneas que não concordam entre si** e
nenhuma documentação que as relacione.

### 1. Os manifestos npm nunca foram versionados

Os cinco `package.json` do monorepo declaram `"version": "0.0.0"`:

| Manifesto | Versão declarada |
|---|---|
| `package.json` (raiz) | `0.0.0` |
| `apps/web/package.json` | `0.0.0` |
| `apps/pocketbase/package.json` | `0.0.0` |
| `apps/design-docs/package.json` | `0.0.0` |
| `apps/pocketbase-homolog/package.json` | `0.0.0` |
| `apps/site/package.json` | `0.0.0` (era `1.0.0` — alinhado na Fase 3) |
| `apps/agent-os-core/package.json` | `0.0.0` (era `0.1.0` — alinhado na Fase 3) |
| `apps/agent-runtime/package.json` | `0.0.0` (era `0.1.0` — alinhado na Fase 3) |

### 2. Um arquivo `.version` órfão

A raiz continha um arquivo `.version` com o conteúdo `52`. **Nenhum arquivo do
repositório o lê** — nem código, nem script, nem tooling, nem CI. É um contador
de deploy remanescente da plataforma que originalmente gerou o projeto
(Hostinger Horizons), sem relação com nenhuma das outras numerações.

### 3. As tags misturam três séries diferentes sob o mesmo prefixo `v`

| Data | Tag | Série real |
|---|---|---|
| 2026-07-06 | `v0.9.0` | **Produto** |
| 2026-07-12 | `v1.0.0-beta` | **Produto** |
| 2026-07-12 | `v0.9-document-platform` | Módulo (SDP) |
| 2026-07-15 | `dds-1.0` | Módulo (DDS) |
| 2026-07-20 | `smart-header-v1.0.0` | Módulo (Smart Header) |
| 2026-07-29 | `v1.0.0-ds-baseline` | **Design System** |
| 2026-07-29 | `v1.1.0-ds-feedback-dataentry` | **Design System** |
| 2026-07-30 | `v1.1.1-ds-browser-specs-switch-fix` | **Design System** |
| 2026-07-30 | `v1.2.0-ui-filtros-consistencia` | **Design System / UI** |
| 2026-09-10 | `checkpoint/pre-unificacao-main` | Checkpoint operacional |
| 2026-09-10 | `checkpoint/pre-unificacao-academia` | Checkpoint operacional |

A leitura ingênua — "a última tag é `v1.2.0`, logo o produto está na 1.2.0" — é
**falsa**. As quatro tags `v1.x` descrevem a evolução da Component Library, cuja
numeração a própria ADR-DS-001 (D21) declara independente. O produto parou em
`v1.0.0-beta`. Duas numerações `1.0.0` distintas coexistem sem qualquer
marcação que as distinga.

### 4. Os documentos de release estão defasados e um aponta para o vazio

- `RELEASES.md` termina em **v1.0.0 — MVP Operacional (22/06/2026)**, anterior
 até à primeira tag do repositório.
- `CHANGELOG_INTERNO.md` se declara complemento do "`CHANGELOG.md` da raiz do
 projeto" — **que não existe na raiz**. O arquivo foi movido para
 em alguma reorganização anterior e a
 referência nunca acompanhou.

---

## Decisão

### D1 — O escopo faz parte do identificador de versão

Toda tag passa a declarar **o que** está sendo versionado, não só o número.
Numeração independente por escopo é uma decisão deliberada já registrada
(ADR-DS-001 · D21) e é mantida; o que muda é que ela deixa de ser implícita.

```text
produto: v<MAJOR>.<MINOR>.<PATCH>
design system: ds-v<MAJOR>.<MINOR>.<PATCH>
módulo: <modulo>-v<MAJOR>.<MINOR>.<PATCH>
checkpoint: checkpoint/<motivo>
```

O prefixo `v` nu fica **reservado ao produto**. Uma tag de Design System nova
nasce `ds-v1.3.0`, não `v1.3.0`.

### D2 — SemVer, com o gatilho de MAJOR definido pelo contrato público

`MAJOR` quando um contrato público quebra, `MINOR` quando algo aditivo entra,
`PATCH` para correção sem mudança de superfície.

Para o Design System, "contrato público" já tem definição operável e
verificável: o `api.manifest.json` gerado por `npm run ds:api`. Renomear ou
remover um export do barrel público é MAJOR e exige ADR — regra que a
ADR-DS-001 · D21 já estabelecia e que esta ADR apenas conecta ao número.

Para o produto, o contrato é o conjunto de rotas, o schema do PocketBase e os
contratos de evento de domínio.

### D3 — A tag Git é a fonte canônica de versão

Não o `package.json`, não um arquivo `.version`. Motivo: a tag é o único
artefato que já carrega data, autor e commit exato, e o único que não pode
divergir do código que descreve.

Consequências:

- Os `package.json` permanecem em `0.0.0`. Isso passa a ser **deliberado e
 documentado**, não omissão: nenhum pacote deste monorepo é publicado em
 registry, todos são `private: true`, e manter os números sincronizados à mão
 só cria mais uma fonte para divergir. Quem precisa da versão corrente lê
 `git describe`.

 > **Correção (Fase 3, 11/09/2026) — duas premissas desta ADR eram falsas.**
 >
 > **(1) Eram cinco manifestos; são oito.** A ADR foi escrita antes da
 > integração das linhas e auditou só metade da árvore. Com `apps/site`,
 > `apps/agent-os-core` e `apps/agent-runtime`, são 8 — e três deles
 > **divergem** de D3 (`site` em `1.0.0`, os dois de agente em `0.1.0`).
 > A tabela abaixo foi atualizada.
 >
 > **(2) "Nenhum consumidor lê esses campos" era falso.**
 > `services/auditService.js:47-50` lê `VITE_APP_VERSION` e grava o valor em
 > `app_version` de TODA entrada da collection `settings_audit` (campo da
 > migration 065). A variável nunca era definida em lugar nenhum — logo a
 > trilha de auditoria inteira vinha carimbada como `'dev'`, inclusive em
 > produção. Corrigido em `apps/web/tools/build.mjs`, que agora carimba a
 > saída de `git describe --tags --always` — coerente com D3: a tag continua
 > sendo a fonte, o build apenas a propaga.
 >
 > As duas afirmações tinham a mesma origem: **declarar ausência sem
 > procurar o consumidor.** É o mesmo método que esta reestruturação já
 > corrigiu duas vezes em `ENGINE_BOUNDARIES.md`.
- O arquivo `.version` foi **removido**. Era órfão, não era lido por nada e
 contradizia todas as outras fontes.

### D4 — `RELEASES.md` é o registro canônico de release do produto

`CHANGELOG_INTERNO.md` continua sendo o diário técnico arquivo-a-arquivo, e sua
referência quebrada ao "CHANGELOG.md da raiz" foi corrigida para apontar ao
`RELEASES.md` e ao histórico real em.

`RELEASES.md` passa a registrar, para cada release, a tag exata que a
materializa — é isso que fecha o elo `DECISÃO → COMMIT → TAG → RELEASE`.

### D5 — Nenhuma tag existente é alterada, renomeada ou removida

As tags de julho/2026 não seguem D1 e **permanecem exatamente como estão**.
Reescrevê-las quebraria qualquer clone e destruiria patrimônio de histórico. A
tabela de contexto acima passa a ser a chave de leitura oficial delas, e é
reproduzida em `RELEASES.md`.

---

## Alternativas consideradas e recusadas

**Sincronizar os cinco `package.json` com a versão do produto.** Recusada: cria
cinco novas fontes para divergir e uma etapa manual em todo release, sem
nenhum consumidor — nada publica em registry nem lê esses campos.

**Renumerar o produto para `v1.2.0`, alinhando com a última tag.** Recusada, e
esta é a recusa mais importante: seria inventar um release que não aconteceu.
As tags `v1.1.x`/`v1.2.0` descrevem entregas do Design System, não do produto.
Herdar o número apagaria a distinção que D1 existe para tornar explícita.

**Adotar release automatizado (semantic-release / changesets).** Recusada
agora, não por mérito: o projeto não tem CI de release, e introduzir uma
ferramenta que cria tags automaticamente enquanto a taxonomia acabou de ser
definida traz mais risco que ganho. Reavaliar quando houver pipeline.

---

## Como verificar

```bash
# versão corrente legível (produto, a partir da última tag alcançável)
git describe --tags --always

# todas as séries, com data e escopo
git for-each-ref --sort=creatordate --format='%(creatordate:short) %(refname:short)' refs/tags
```
