# MODELO DE DADOS — Módulo Academia

| Código / Versão / Data | ACAD-DM-001 · 1.0.0 · 28/08/2026 |
|---|---|

Descreve as **6 coleções** do módulo Academia, campo a campo, com índices e regras
de acesso. Fonte única e verificável:

- `apps/pocketbase/pb_migrations/1787400000_228_created_academia_progresso_certificacao.js`
 — consumo pelo aluno (`academia_matriculas`, `academia_progresso`,
 `academia_avaliacao_tentativas`, `academia_certificados`);
- `apps/pocketbase/pb_migrations/1787400100_229_created_academia_conteudo_governanca.js`
 — administração do conteúdo (`academia_assets`, `academia_conteudo_status`).

Nenhuma coleção pré-existente é alterada pelas duas migrations. Ambas têm função
de reversão idempotente.

A decisão que explica o recorte deste modelo — por que o catálogo **não** está
aqui — é a **ADR-ACAD-001**, em [ARQUITETURA.md](ARQUITETURA.md).

---

## 1. Vocabulário de regras

As migrations declaram três expressões, reutilizadas nas coleções:

| Constante | Expressão PocketBase | Leitura |
|---|---|---|
| `REGRA_DONO_OU_ADMIN` | `@request.auth.id != '' && (usuario_id = @request.auth.id \|\| @request.auth.role = 'admin')` | autenticado, e ou é o dono do registro ou é admin |
| `REGRA_DONO` | `@request.auth.id != '' && usuario_id = @request.auth.id` | autenticado, e é o dono do registro |
| `REGRA_ADMIN` | `@request.auth.id != '' && @request.auth.role = 'admin'` | autenticado com perfil `admin` |
| `REGRA_AUTENTICADO` | `@request.auth.id != ''` | qualquer usuário autenticado (migration 229) |

Convenções comuns às 6 coleções:

- `id` — `text`, primária, sistema, 15 caracteres, padrão `[a-z0-9]{15}`.
- `created` / `updated` — `autodate`; `created` só na criação, `updated` em ambas.
- `usuario_id` (migration 228) — `relation` para `users`, obrigatória,
 `maxSelect: 1`, **`cascadeDelete: false`**: apagar um usuário não apaga o
 histórico de treinamento dele.
- IDs de catálogo (`trilha_id`, `curso_id`, `conteudo_id`, `avaliacao_id`) são
 **texto, não relation** — apontam para o catálogo em código, que não é tabela.

---

## 2. `academia_matriculas`

**ID interno:** `pbc_acad_matriculas` · **Migration:** 212

Uma linha por (usuário, trilha). É o vínculo formal do colaborador com uma
trilha — a "Minha Trilha" do aluno e o que a certificação consulta.

| Campo | Tipo | Obrigatório | Para que serve |
|---|---|---|---|
| `id` | text (PK, sistema) | sim | identificador do registro |
| `usuario_id` | relation → `users` | sim | dono da matrícula; base de toda regra de acesso |
| `trilha_id` | text (`presentable`) | sim | ID estável do catálogo (`trilha.comercial`) |
| `status` | select (1) | sim | `inscrito` · `em_andamento` · `concluida` · `abandonada` |
| `origem` | select (1) | não | como a matrícula nasceu: `auto_perfil` · `manual` · `admin` |
| `iniciada_em` | date | não | quando o colaborador entrou na trilha |
| `concluida_em` | date | não | quando concluiu (preenchido por `matriculas.concluir`) |
| `versao_catalogo` | text (máx. 40) | não | versão do catálogo na matrícula (ver `ACAD-VER-001`) |
| `created` / `updated` | autodate | — | carimbos do PocketBase |

**Índices**

| Nome | Tipo | Colunas | Por quê |
|---|---|---|---|
| `idx_acad_matricula_unica` | UNIQUE | `usuario_id`, `trilha_id` | ninguém se matricula duas vezes na mesma trilha; é o que torna `matriculas.garantir()` idempotente mesmo com duas abas abertas |
| `idx_acad_matricula_status` | índice | `status` | filtro por situação no painel administrativo |

**Regras de acesso**

| Operação | Regra | Por quê |
|---|---|---|
| `list` / `view` | dono ou admin | o colaborador vê as próprias trilhas; o admin precisa ver todas para o painel de progresso da equipe |
| `create` | dono | a matrícula é sempre do usuário autenticado — o app grava `usuario_id` = quem está logado |
| `update` | dono | é o próprio aluno que avança e conclui a trilha |
| `delete` | admin | histórico de aprendizagem não é apagado por engano; mesmo princípio já usado em `historico_pagamentos` |

**Divergência conhecida (não corrigida).** `academiaService.matriculas.garantir()`
usa `origem = 'auto'` como padrão, e `useAcademia.matricular()` passa
`origem: 'auto'` — valor que **não existe** entre os aceitos pelo select
(`auto_perfil`, `manual`, `admin`). Uma criação com esse valor seria recusada com
400 pelo PocketBase, e o `catch` do serviço trataria o 400 como corrida de índice
único, devolvendo `null`. Some-se a isso que **nenhuma tela chama `matricular()`
hoje** — `matriculas` é carregada pelo `useAcademia` e exposta, mas nenhuma página
da Academia cria ou exibe matrícula. Na prática o progresso e a certificação
funcionam sem matrícula, porque nem `progressoDaTrilha` nem `avaliarElegibilidade`
a consultam. Registrado aqui para não ser descoberto como surpresa: a coleção
existe, está correta, e o caminho de escrita ainda não foi ligado.

---

## 3. `academia_progresso`

**ID interno:** `pbc_acad_progresso` · **Migration:** 212

Uma linha por (usuário, conteúdo). É a coleção mais movimentada do módulo: um
aluno tem no máximo ~102 registros (uma por aula), mais os exercícios que
autodeclarar.

| Campo | Tipo | Obrigatório | Para que serve |
|---|---|---|---|
| `id` | text (PK, sistema) | sim | identificador do registro |
| `usuario_id` | relation → `users` | sim | dono do progresso |
| `conteudo_id` | text (`presentable`) | sim | ID estável da aula ou do exercício (`aula.onb.navegacao`, `ex.fin.02`) |
| `tipo` | select (1) | sim | `aula` · `exercicio` · `video` · `material` — distingue o exercício obrigatório sem criar segunda tabela |
| `curso_id` | text (máx. 80) | não | curso a que o conteúdo pertence; alimenta o índice de consulta |
| `trilha_id` | text (máx. 80) | não | trilha de origem, quando resolvível |
| `status` | select (1) | sim | `nao_iniciado` · `em_andamento` · `concluido` |
| `percentual` | number (0–100, inteiro) | não | avanço dentro do conteúdo |
| `segundos_video` | number (≥ 0, inteiro) | não | posição assistida, gravada pelo `PlayerVideo` |
| `ultima_visita_em` | date | não | última vez que o aluno abriu o conteúdo |
| `concluido_em` | date | não | carimbo da conclusão — é o fato que sustenta o certificado |
| `versao_conteudo` | text (máx. 40) | não | `VERSAO_CATALOGO` no momento do estudo |
| `created` / `updated` | autodate | — | carimbos do PocketBase |

**Índices**

| Nome | Tipo | Colunas | Por quê |
|---|---|---|---|
| `idx_acad_prog_unico` | UNIQUE | `usuario_id`, `conteudo_id` | garante o **upsert**: uma linha por conteúdo por aluno, nunca um rastro de duplicatas a cada abertura de aula |
| `idx_acad_prog_curso` | índice | `curso_id` | progresso por curso no painel da equipe |
| `idx_acad_prog_status` | índice | `status` | contagem de concluídos |

**Regras de acesso**

| Operação | Regra | Por quê |
|---|---|---|
| `list` / `view` | dono ou admin | progresso de treinamento é dado pessoal do colaborador; o admin vê tudo porque a aba "Progresso da equipe" é a razão de existir do painel |
| `create` | dono | o registro nasce da navegação do próprio aluno |
| `update` | dono | abrir, avançar e concluir são ações do aluno; `proximoEstadoDaAula` garante que concluído **nunca regride** |
| `delete` | admin | apagar progresso é apagar evidência de trilha cumprida |

**Por que não `localStorage`.** Progresso em armazenamento local some ao trocar de
máquina ou limpar o navegador, e não pode alimentar o painel de progresso da
equipe. Ficando aqui, sobrevive a refresh, a troca de dispositivo e a nova sessão.

---

## 4. `academia_avaliacao_tentativas`

**ID interno:** `pbc_acad_tentativas` · **Migration:** 212

Histórico **imutável** de tentativas: cada tentativa é uma linha nova, nunca uma
sobrescrita da anterior — mesmo princípio de `historico_pagamentos` e dos
snapshots de Competência.

| Campo | Tipo | Obrigatório | Para que serve |
|---|---|---|---|
| `id` | text (PK, sistema) | sim | identificador do registro |
| `usuario_id` | relation → `users` | sim | quem fez a avaliação |
| `avaliacao_id` | text (`presentable`) | sim | ID estável do quiz no catálogo (`aval.fin`) |
| `trilha_id` | text (máx. 80) | não | trilha de origem |
| `tentativa` | number (≥ 1, inteiro) | **sim** | número sequencial da tentativa — é o que compõe a chave única |
| `nota` | number (0–100) | não | percentual inteiro calculado pelo `assessmentEngine` |
| `acertos` | number (≥ 0, inteiro) | não | questões corretas |
| `total_questoes` | number (≥ 0, inteiro) | não | questões da avaliação naquela versão |
| `aprovado` | bool | não | `nota >= notaMinima` da avaliação |
| `respostas` | json (máx. 2 MB) | não | `{ questaoId: alternativaId }` — o que o aluno de fato marcou, para auditoria |
| `versao_avaliacao` | text (máx. 40) | não | versão do catálogo em que a prova foi aplicada |
| `realizada_em` | date | não | quando a tentativa aconteceu |
| `created` / `updated` | autodate | — | carimbos do PocketBase |

**Índices**

| Nome | Tipo | Colunas | Por quê |
|---|---|---|---|
| `idx_acad_tent_unica` | UNIQUE | `usuario_id`, `avaliacao_id`, `tentativa` | impede que a tentativa nº 2 seja gravada duas vezes ou substitua a nº 1 |
| `idx_acad_tent_aprovado` | índice | `aprovado` | consulta de aprovados |

**Regras de acesso — append-only, e por quê**

| Operação | Regra | Por quê |
|---|---|---|
| `list` / `view` | dono ou admin | o aluno revê as próprias notas; o admin audita |
| `create` | **dono** | o aluno registra a própria tentativa — é a única escrita que ele pode fazer aqui |
| `update` | **admin** | **ninguém edita a própria nota.** Esta é a linha de defesa que sustenta a ADR-ACAD-004: como o gabarito está no bundle, o que protege a integridade não é esconder a resposta, é o registro ser imutável para quem foi avaliado |
| `delete` | **admin** | tentativa reprovada não pode ser apagada para "limpar o histórico". Quem errou o quê é evidência de certificação |

O serviço reforça isso por construção: `tentativas.registrar()` só faz `create`.
**Não existe update em `academia_avaliacao_tentativas` no código do cliente.** Se
alguém precisar "refazer" uma tentativa, o caminho correto é uma nova tentativa.

---

## 5. `academia_certificados`

**ID interno:** `pbc_acad_certificados` · **Migration:** 212

Emitido apenas quando o `certificationEngine` confirma elegibilidade: trilha
concluída + avaliação(ões) aprovada(s) + exercícios obrigatórios registrados.

| Campo | Tipo | Obrigatório | Para que serve |
|---|---|---|---|
| `id` | text (PK, sistema) | sim | identificador do registro |
| `usuario_id` | relation → `users` | sim | titular do certificado |
| `codigo` | text (`presentable`, máx. 60) | **sim** | identificador público e verificável: `CERT-<SIGLA>-<ANO>-<HASH6>` (ex.: `CERT-FIN-2026-4KJ2ZP`) |
| `trilha_id` | text (máx. 80) | **sim** | trilha certificada |
| `trilha_titulo` | text (máx. 160) | não | título no momento da emissão — **snapshot**, para o documento não mudar se a trilha for renomeada |
| `usuario_nome` | text (máx. 160) | não | nome no momento da emissão (mesmo motivo) |
| `perfil` | text (máx. 40) | não | perfil do colaborador quando certificado |
| `nota_final` | number (0–100) | não | média das melhores notas das avaliações aprovadas |
| `status` | select (1) | sim | `vigente` · `revogado` · `expirado` |
| `versao_catalogo` | text (máx. 40) | **sim** | **em que versão do conteúdo a pessoa foi avaliada** — sem isso não é possível auditar, dois anos depois, o que foi certificado |
| `emitido_em` | date | não | data da emissão |
| `valido_ate` | date | não | `emitido_em + VALIDADE_MESES` (12) |
| `evidencias` | json | não | o que sustentou a emissão (ver abaixo) |
| `created` / `updated` | autodate | — | carimbos do PocketBase |

**Conteúdo de `evidencias`** (montado por `certificationEngine.montarCertificado`):

```
{
 aulas_concluidas, total_aulas,
 cursos_concluidos, total_cursos,
 avaliacoes: [ { avaliacao_id, nota, tentativa } ], // só as aprovadas
 exercicios_autodeclarados: [ exercicioId,... ],
 pratica_validada_por_instrutor: false // sempre false, por design
}
```

Sem `evidencias`, um certificado é apenas uma afirmação. Com elas, é auditável — e
o campo `pratica_validada_por_instrutor: false` existe para que ninguém leia o
certificado como comprovação de avaliação prática (`ACAD-QA-004`).

**Índices**

| Nome | Tipo | Colunas | Por quê |
|---|---|---|---|
| `idx_acad_cert_codigo` | UNIQUE | `codigo` | o código é público e verificável — dois certificados com o mesmo código destruiriam a verificação |
| `idx_acad_cert_vigente` | UNIQUE | `usuario_id`, `trilha_id`, `versao_catalogo` | **idempotência da emissão**: duas emissões concorrentes da mesma trilha, na mesma versão do catálogo, não podem duplicar. Mudou a versão do catálogo, o par volta a ser emissível — é assim que a reciclagem por nova versão funciona (ver `ACAD-VER-001`) |

**Regras de acesso**

| Operação | Regra | Por quê |
|---|---|---|
| `list` / `view` | dono ou admin | o colaborador vê os próprios certificados; o admin emite relatório e audita |
| `create` | dono | a emissão é disparada pelo aluno, mas só passa se o motor de certificação já confirmou elegibilidade — `montarCertificado` lança erro sem `elegivel: true` |
| `update` | **admin** | **revogar é ato administrativo.** Se o titular pudesse editar, poderia estender a própria validade ou reverter uma revogação |
| `delete` | **admin** | certificado emitido é registro histórico |

**Vigência é calculada, não lida.** `estaExpirado(certificado, agoraISO)` compara
`valido_ate` com a data de referência; `status: 'revogado'` tem precedência. Um
certificado expirado **continua listado** na tela: o histórico é a evidência de que
a trilha foi cumprida; o que muda é o rótulo.

---

## 6. `academia_assets`

**ID interno:** `pbc_acad_assets` · **Migration:** 213

Vídeo e material de apoio: **metadados no banco, binário no storage**
(ADR-ACAD-003).

| Campo | Tipo | Obrigatório | Para que serve |
|---|---|---|---|
| `id` | text (PK, sistema) | sim | identificador do registro |
| `codigo` | text (`presentable`, máx. 60) | **sim** | ID estável do vídeo no catálogo (`VIDEO-FIN-003`) — é por ele que a aula referencia |
| `titulo` | text (`presentable`, máx. 200) | **sim** | título exibido |
| `descricao` | text (máx. 1000) | não | resumo do material |
| `tipo` | select (1) | sim | `video` · `material` · `screenshot` · `audio` |
| `conteudo_id` | text (máx. 80) | não | aula/curso a que pertence (ID do catálogo) |
| `arquivo` | **file** (1 arquivo, ≤ 500 MB) | não | **referência** ao binário em `pb_data/storage`; a URL sai de `pb.files.getURL()` |
| `thumbnail` | **file** (1 arquivo, ≤ 5 MB, `png`/`jpeg`/`webp`, thumb `320x180`) | não | miniatura |
| `url_externa` | text (máx. 500) | não | caminho alternativo: vídeo hospedado fora (CDN, YouTube não listado) |
| `duracao_segundos` | number (≥ 0, inteiro) | não | duração da gravação |
| `tamanho_bytes` | number (≥ 0, inteiro) | não | tamanho do arquivo |
| `versao` | number (≥ 1, inteiro) | não | versão da gravação; compõe a chave única |
| `status` | select (1) | sim | `ready_for_recording` · `em_producao` · `publicado` · `arquivado` |
| `publicado_por` | text (máx. 120) | não | quem publicou |
| `publicado_em` | date | não | quando |
| `created` / `updated` | autodate | — | carimbos do PocketBase |

`ready_for_recording` é o **estado honesto**: roteiro pronto, gravação ainda não
produzida. Quando nem `arquivo` nem `url_externa` existem, `useAssetDeVideo`
devolve `prontoParaGravacao: true` e o `PlayerVideo` mostra o aviso em vez de um
player quebrado.

**Índices**

| Nome | Tipo | Colunas | Por quê |
|---|---|---|---|
| `idx_acad_asset_codigo_versao` | UNIQUE | `codigo`, `versao` | permite versionar uma gravação sem apagar a anterior; `buscarPorCodigo` ordena por `-versao` |
| `idx_acad_asset_conteudo` | índice | `conteudo_id` | assets de uma aula |
| `idx_acad_asset_status` | índice | `status` | listagem de publicados (a consulta que a Academia faz) |

**Regras de acesso**

| Operação | Regra | Por quê |
|---|---|---|
| `list` / `view` | **qualquer autenticado** | o aluno precisa assistir. Diferente das coleções da migration 228, aqui não há dono: o material é institucional, igual para todos |
| `create` / `update` / `delete` | **admin** | quem produz e publica material institucional. Um colaborador não cadastra vídeo de treinamento, não altera duração declarada e não arquiva gravação alheia |

---

## 7. `academia_conteudo_status`

**ID interno:** `pbc_acad_cont_status` · **Migration:** 213

Guarda **apenas o estado** de cada `conteudo_id` do catálogo — nunca o conteúdo em
si. É o override que permite publicar, despublicar, arquivar e marcar como
desatualizado **sem deploy**.

| Campo | Tipo | Obrigatório | Para que serve |
|---|---|---|---|
| `id` | text (PK, sistema) | sim | identificador do registro |
| `conteudo_id` | text (`presentable`, máx. 80) | **sim** | ID estável do nó do catálogo (`aula.fin.fechar`, `curso.ops.escala`) |
| `tipo_conteudo` | select (1) | sim | `trilha` · `curso` · `aula` · `avaliacao` · `exercicio` · `video` |
| `status` | select (1) | sim | `draft` · `review` · `published` · `outdated` · `archived` |
| `revisao_necessaria` | bool | não | marca a entrada na fila de revisão |
| `motivo_revisao` | text (máx. 1000) | não | **o que mudou no produto** — quem for revisar lê isto primeiro |
| `features_afetadas` | json | não | Feature IDs que motivaram a revisão; base da rastreabilidade funcionalidade → conteúdo |
| `versao_conteudo` | text (máx. 40) | não | versão declarada ao concluir a revisão |
| `atualizado_por` | text (máx. 120) | não | quem mexeu (preenchido com `usuarioAtualNome()`) |
| `revisado_em` | date | não | quando a revisão foi concluída |
| `created` / `updated` | autodate | — | carimbos do PocketBase |

**Ausência de linha = estado padrão do catálogo.** A tabela é esparsa por design:
só existe registro para o conteúdo cujo estado foi alterado por alguém. É o mesmo
princípio de configuração dinâmica sobre estrutura estática já usado pelo
Configuration Engine.

**Índices**

| Nome | Tipo | Colunas | Por quê |
|---|---|---|---|
| `idx_acad_status_conteudo` | UNIQUE | `conteudo_id` | um único estado por conteúdo; é o que torna `conteudoStatus.definir()` um upsert seguro |
| `idx_acad_status_estado` | índice | `status` | filtro por status na aba Conteúdo |
| `idx_acad_status_revisao` | índice | `revisao_necessaria` | a consulta da fila de revisão (`revisao_necessaria = true`) |

**Regras de acesso**

| Operação | Regra | Por quê |
|---|---|---|
| `list` / `view` | **qualquer autenticado** | o aluno **precisa** ler: é este mapa que diz se uma aula está publicada ou desatualizada, e é ele que `trilhasParaPerfil(perfil, statusOverrides)` aplica sobre o catálogo. Sem leitura, o aluno veria conteúdo arquivado |
| `create` / `update` / `delete` | **admin** | **status editorial é decisão de curadoria.** Publicar, despublicar e declarar um conteúdo desatualizado afeta o que a equipe inteira vê. Um colaborador não pode esconder uma aula que não quer fazer nem "concluir" a revisão de um material que não revisou |

---

## 8. Relacionamentos

```
 ┌──────────────────────────────┐
 │ users (coleção de auth) │
 │ id · name · email · role │
 └───────────────┬──────────────┘
 │ relation (cascadeDelete: FALSE)
 ┌──────────────────┬───────────┼────────────────┬──────────────────┐
 │ │ │ │ │
 ┌──────▼───────┐ ┌───────▼──────┐ ┌─▼──────────────┐ │ │
 │ academia_ │ │ academia_ │ │ academia_ │ │ │
 │ matriculas │ │ progresso │ │ avaliacao_ │ │ │
 │ │ │ │ │ tentativas │ │ │
 │ UQ(usuario, │ │ UQ(usuario, │ │ UQ(usuario, │ │ │
 │ trilha) │ │ conteudo) │ │ avaliacao, │ │ │
 │ │ │ │ │ tentativa) │ │ │
 └──────┬───────┘ └──────┬───────┘ └──────┬─────────┘ │ │
 │ │ │ │ │
 │ │ │ ┌──────▼───────────────┐ │
 │ │ │ │ academia_ │ │
 │ │ │ │ certificados │ │
 │ │ │ │ UQ(codigo) │ │
 │ │ │ │ UQ(usuario, trilha, │ │
 │ │ │ │ versao_catalogo) │ │
 │ │ │ └──────┬───────────────┘ │
 │ │ │ │ │
 │ trilha_id │ conteudo_id │ avaliacao_id trilha_id │
 │ (texto) │ curso_id │ (texto) (texto) │
 │ │ trilha_id │ │
 ▼ ▼ ▼ ▼
 ╔═══════════════════════════════════════════════════════════════════════════╗
 ║ CATÁLOGO EM CÓDIGO — apps/web/src/lib/academy/catalog/ ║
 ║ (NÃO É TABELA — nenhuma foreign key aponta para cá) ║
 ║ ║
 ║ trilha ──contém──▶ curso ──contém──▶ modulo ──contém──▶ aula ║
 ║ (9) (32) (102) ║
 ║ │ │ │ ║
 ║ │ ├── avaliacaoId ──▶ avaliacao (9) ║
 ║ │ │ └─ questao (+ gabarito) ║
 ║ │ └── exerciciosObrigatorios ──▶ exercicio (26) ║
 ║ │ ▲ ║
 ║ │ aula.exercicioId ┘ ║
 ║ │ ║
 ║ └── perfis ──▶ 8 perfis reais (lib/permissions.js) ║
 ║ ║
 ║ aula.features ──▶ Feature ID ──▶ featureRegistry.js (38 features) ║
 ║ aula.videoCodigo ──▶ "VIDEO-FIN-003" ║
 ╚═══════════════╤══════════════════════════════════════╤════════════════════╝
 │ conteudo_id (texto) │ codigo (texto)
 │ │
 ┌───────────▼─────────────────┐ ┌───────────▼──────────────┐
 │ academia_conteudo_status │ │ academia_assets │
 │ UQ(conteudo_id) │ │ UQ(codigo, versao) │
 │ override do status editorial│ │ metadados do vídeo │
 │ + fila de revisão │ │ │ │
 │ features_afetadas (json) ───┼──▶ │ │ arquivo (file) │
 │ Feature IDs │ │ ▼ │
 └─────────────────────────────┘ │ pb_data/storage │
 │ (BINÁRIO — nunca em │
 │ coluna de banco) │
 └──────────────────────────┘
```

**A observação estrutural mais importante deste diagrama:** a única `relation` do
módulo é `usuario_id → users`. Todos os demais vínculos (`trilha_id`, `curso_id`,
`conteudo_id`, `avaliacao_id`, `codigo`) são **texto apontando para IDs estáveis do
catálogo em código**. Não há e não pode haver foreign key para o catálogo, porque
o catálogo não é tabela. A integridade desses vínculos é garantida em outro lugar:
na carga do módulo (`catalog/index.js`), no teste de integridade
(`catalog.integrity.test.js`) e na regra de que **um ID nunca é renomeado nem
reaproveitado** (ADR-ACAD-002).

---

## 9. O que NÃO está no banco — e por quê

### 9.1 O catálogo inteiro

Não existem coleções de trilha, curso, módulo, aula, bloco de conteúdo, avaliação,
questão, alternativa, gabarito ou exercício. Nada disso é tabela.

**O que está fora, concretamente:**

| Não está no banco | Está em |
|---|---|
| 9 trilhas (currículo por perfil) | `lib/academy/catalog/trilhas.js` |
| 32 cursos e sua estrutura de módulos | `lib/academy/catalog/cursos/*.js` |
| 102 aulas, com seus blocos de conteúdo tipados | idem |
| 9 avaliações, 82 questões, alternativas e **gabarito** | `lib/academy/catalog/avaliacoes.js` |
| 26 exercícios, com tarefas e critérios | `lib/academy/catalog/exercicios.js` |
| 38 Feature IDs e o mapeamento para rotas | `lib/academy/featureRegistry.js` |
| Notas mínimas e limite de tentativas por avaliação | nós `avaliacao()` do catálogo |
| Status **padrão** de cada conteúdo | campo `status` do próprio nó |

**Por quê** (registro completo na ADR-ACAD-001, [ARQUITETURA.md](ARQUITETURA.md)):

1. **Revisão de código.** O conteúdo ensina procedimento operacional com
 consequência real — o ciclo da Competência, o encerramento de um atendimento,
 o que **não** fazer numa escala. Ele merece a mesma rastreabilidade do produto
 que ensina: diff, revisor, histórico, reversão. Um formulário de CMS não dá
 nada disso.
2. **Validação antes do aluno.** `catalog/schema.js` recusa na construção uma aula
 sem objetivo, uma questão cuja alternativa correta não existe, um Feature ID
 com typo. `catalog/index.js` recusa na carga um curso publicado fora de trilha,
 um exercício órfão, um ID duplicado. Com o catálogo em tabela, essas
 verificações teriam de virar validação de runtime sobre dado de banco — mais
 frágil e mais tarde.
3. **IDs estáveis.** `aula.fin.fechar` é o mesmo identificador no catálogo, no
 progresso, na fila de revisão e na matriz de rastreabilidade. Num CMS, um ID
 gerado pelo banco não teria significado nem estabilidade editorial.

**A consequência assumida:** corrigir o texto de uma aula é **pull request, não
formulário** — e a aba Conteúdo de `/academia/admin` diz isso em um `Alert` no
topo da tela.

### 9.2 O binário de vídeo

`academia_assets` guarda referência, não conteúdo. O arquivo vive em
`pb_data/storage` (campo `file` do PocketBase) ou fora, por `url_externa`. Binário
em coluna inviabilizaria dump, backup e replicação do banco. Detalhe em
ADR-ACAD-003.

### 9.3 Nada de dado de paciente

Nenhuma das 6 coleções guarda, referencia ou consulta paciente, contrato, plantão,
prontuário ou profissional assistido. O único dado pessoal aqui é o do
**colaborador em treinamento**: `usuario_id`, e — no certificado — `usuario_nome`
e `perfil` congelados no momento da emissão. A política que sustenta isso está em
[GOVERNANCA.md](GOVERNANCA.md) §5.
