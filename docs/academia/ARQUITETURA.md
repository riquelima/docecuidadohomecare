# ARQUITETURA — Módulo Academia (Salutis Care OS)

| Código / Versão / Data | ACAD-ARQ-001 · 1.0.0 · 28/08/2026 |
|---|---|

Documento de arquitetura do módulo **Academia** (`ACADEMIA-001`), a plataforma de
treinamento institucional embarcada no produto. Descreve o que existe na árvore de
trabalho de 28/08/2026 — nenhuma funcionalidade planejada aparece aqui como se
estivesse implementada.

Documentos irmãos: [DATA_MODEL.md](DATA_MODEL.md) (`ACAD-DM-001`),
[GOVERNANCA.md](GOVERNANCA.md) (`ACAD-GOV-001`),
[VERSIONAMENTO.md](VERSIONAMENTO.md) (`ACAD-VER-001`) e
[MATRIZ_RASTREABILIDADE.md](MATRIZ_RASTREABILIDADE.md) (`ACAD-MTX-001`).

---

## 1. Visão em uma página

A Academia é o treinamento do Salutis Care OS **dentro** do Salutis Care OS. Um
colaborador entra no sistema com o perfil que já tem, abre `/academia` e encontra
o currículo daquele perfil: trilhas, cursos, aulas, exercícios práticos, uma
avaliação por área e, ao final, um certificado com código verificável. O progresso
é por usuário, persistido no banco, e sobrevive a refresh e a troca de máquina.

O conteúdo de hoje, montado a partir da auditoria de treinamento
(`docs/treinamento/00-auditoria/`):

| Camada | Quantidade | Onde vive |
|---|---|---|
| Trilhas (currículo por perfil) | 9 | `apps/web/src/lib/academy/catalog/trilhas.js` |
| Cursos | 32 | `apps/web/src/lib/academy/catalog/cursos/` (9 arquivos) |
| Aulas | 102 | dentro dos cursos, em módulos |
| Avaliações (quiz por área) | 9 (82 questões) | `apps/web/src/lib/academy/catalog/avaliacoes.js` |
| Exercícios práticos | 26 | `apps/web/src/lib/academy/catalog/exercicios.js` |
| Feature IDs do produto | 38 | `apps/web/src/lib/academy/featureRegistry.js` |
| Coleções PocketBase | 6 | migrations 212 e 213 |

### O que a Academia é

- Um **catálogo de conteúdo em código**, versionado em git, com IDs estáveis e
 validação de integridade na carga do módulo.
- Um **registro por usuário** de matrícula, progresso, tentativas de avaliação e
 certificados emitidos, isolado por regra de acesso do PocketBase.
- Um **elo entre a tela e a aula**: o painel de ajuda contextual oferece
 "Aprender esta funcionalidade" a partir da rota em que o usuário está.
- Uma **fila de revisão** que liga defeito corrigido no produto ao conteúdo que
 precisa ser reescrito, para o material não envelhecer em silêncio.

### O que a Academia NÃO é

- **Não é um CMS.** Não existe editor de texto de aula na aplicação. Mudar o
 conteúdo de uma aula é mudança de código, com pull request e revisão. Isso está
 escrito na própria tela de administração (`AcademiaAdminPage.jsx`, aba
 Conteúdo), não escondido em documentação.
- **Não é um LMS de mercado.** Não há SCORM, xAPI, fóruns, turmas, calendário de
 turma, nem inscrição de aluno externo.
- **Não substitui a Certificação Operacional.** O certificado da Academia atesta
 trilha concluída + avaliação aprovada + exercícios obrigatórios registrados. A
 prova prática presencial com avaliador humano é etapa separada, e a tela de
 certificados abre dizendo isso.
- **Não valida prática.** O exercício é **autodeclarado** pelo aluno
 (`ACAD-QA-004`) e sai carimbado como tal na evidência do certificado
 (`exercicios_autodeclarados`, `pratica_validada_por_instrutor: false`).
- **Não hospeda vídeo em banco.** Metadados no banco, binário no storage — e o
 envio do arquivo pela tela de administração **não está implementado**: hoje se
 usa `url_externa` ou o painel do PocketBase.
- **Não trata dado de paciente.** Nenhuma consulta do módulo toca paciente,
 contrato, plantão ou prontuário. O que existe é registro de treinamento de
 colaborador.

---

## 2. Decisões de arquitetura (ADR)

### ADR-ACAD-001 — Catálogo em código, dado do aluno no banco

**Status:** aceita · 21/08/2026 · implementada em `lib/academy/catalog/` e nas
migrations 212/213.

#### Contexto

O módulo precisa guardar duas coisas de naturezas diferentes. De um lado, o
**conteúdo**: 9 trilhas, 32 cursos, 102 aulas, 9 avaliações com gabarito, 26
exercícios — texto que ensina procedimento operacional de um produto que tem
defeitos conhecidos documentados e que muda a cada release. De outro, o **dado
por usuário**: quem se matriculou, o que já leu, que nota tirou, que certificado
recebeu — dado pessoal de colaborador, que precisa de persistência, isolamento e
RBAC.

Tratar as duas coisas do mesmo jeito seria confortável e errado.

#### Alternativas consideradas

| # | Alternativa | Por que foi descartada |
|---|---|---|
| (a) | **Tudo em PocketBase**, com CRUD de conteúdo na UI: coleções de trilha, curso, aula, bloco de conteúdo, questão; administração edita tudo por formulário. | O conteúdo perde revisão de código. Uma aula que ensina o ciclo da Competência descreve procedimento financeiro com consequência real; alterá-la por formulário, sem diff, sem revisor e sem histórico de PR, dá a um material de treinamento menos rastreabilidade do que o produto que ele ensina. Além disso, o gabarito das avaliações e a integridade referencial (trilha → curso → aula → exercício) passariam a ser validados em runtime, contra um banco, em vez de na carga e no CI. |
| (b) | **Tudo em Markdown estático**, como `docs/treinamento/`. | Funciona para ler, não para medir. Markdown não tem como registrar que o colaborador X concluiu a aula Y, tirou 90 na avaliação da trilha financeira e tem certificado vigente até tal data. Sem persistência por usuário não existe progresso, não existe certificação e não existe painel de progresso da equipe. Também não há como aplicar RBAC a um arquivo estático. |
| (c) | **Híbrido** — catálogo em código, dado do aluno no banco. | **Adotada.** |

#### Decisão

O **catálogo** (trilhas, cursos, módulos, aulas, blocos de conteúdo, avaliações,
questões, gabaritos, exercícios) vive em código, em
`apps/web/src/lib/academy/catalog/`, na mesma família de `lib/menuConfig.js` e
`lib/helpContent.js`: conteúdo estrutural, versionado em git, revisado em pull
request, com IDs estáveis.

O **dado por usuário** (matrícula, progresso, tentativa, certificado) e o **estado
editorial** (status de publicação, fila de revisão, metadados de vídeo) vivem no
PocketBase — 6 coleções, migrations 212 e 213.

A fronteira exata, campo a campo, está em [DATA_MODEL.md](DATA_MODEL.md).

> **Nota de referência.** O cabeçalho da migration 228 remete o leitor a
> `docs/academia/ARQUITETURA.md` para o registro desta ADR. Esse
> caminho **não existe** na árvore de trabalho: o documento é este
> (`docs/academia/ARQUITETURA.md`). A referência da migration ficou defasada
> quando a documentação do módulo foi consolidada em `docs/academia/`.

#### Por que o híbrido

1. **O conteúdo precisa da mesma rastreabilidade do produto que ele ensina.**
 Uma aula de Competências descreve um procedimento com efeito financeiro. Ela
 merece diff, revisor, histórico e reversão — exatamente o que um PR dá e um
 formulário não dá.
2. **Validação antes do aluno, não na frente dele.** `catalog/schema.js` valida
 cada nó na construção (aula sem objetivo, questão cuja alternativa correta não
 existe, Feature ID inexistente) e `catalog/index.js` valida integridade
 referencial na carga do módulo (curso publicado fora de trilha, exercício órfão,
 ID duplicado, módulo duplicado entre cursos). O mesmo é reafirmado como teste
 em `lib/academy/__tests__/catalog.integrity.test.js`. Um catálogo inconsistente
 quebra no desenvolvimento, não na tela do aluno.
3. **O dado por usuário precisa de persistência e RBAC.** Progresso em
 `localStorage` some ao trocar de máquina; nota de avaliação em `localStorage` é
 editável pelo próprio avaliado. As coleções aplicam "dono ou admin" na leitura
 e append-only nas tentativas.

#### Consequências

- **Assumida e declarada:** mudar o texto de uma aula é **PR, não formulário**.
 Não existe campo de edição de conteúdo na aplicação, e a aba Conteúdo de
 `/academia/admin` diz isso em um `Alert` no topo da tela, antes que o
 administrador procure um formulário que não existe. Correção de material tem o
 ciclo de entrega do produto: branch, PR, revisão, deploy.
- Publicar, despublicar, arquivar e marcar como desatualizado **não** exigem
 deploy: são `override` gravado em `academia_conteudo_status` e aplicado sobre o
 status padrão do catálogo (`statusEfetivo = override ?? catálogo`).
- O catálogo inteiro é carregado no bundle do cliente. É dado estático de algumas
 centenas de nós, carregado por rota com `lazy` em `App.jsx`, o que mantém o
 custo fora de quem nunca abre a Academia.
- O gabarito das avaliações está no bundle. Consequência tratada em
 **ADR-ACAD-004**.

---

### ADR-ACAD-002 — Feature ID estável em vez de rota

**Status:** aceita · 21/08/2026 · implementada em `lib/academy/featureRegistry.js`.

#### Contexto

A Academia precisa responder duas perguntas que uma URL responde mal:

1. *"estou na tela X — que aula me ensina isto?"* (ajuda contextual);
2. *"a funcionalidade Y mudou — que conteúdo revisar?"* (conteúdo desatualizado).

Usar `location.pathname` como chave primária seria frágil, e isso não é hipótese:
as rotas deste projeto **já mudaram**. Verificado em `App.jsx` e `lib/roles.js`:

| Rota | O que aconteceu |
|---|---|
| `/gestao-documentos` | virou `<Navigate to="/documentos-central" replace />` |
| `/usuarios` | virou `<Navigate to="/configuracoes?aba=usuarios" replace />` |
| `/backup` | virou `<Navigate to="/configuracoes?aba=backup" replace />` |
| `/documentos-central/publicacoes` | virou `<Navigate to="/document-studio" replace />` |
| `/documentos` | **removida** (página movida; ver comentário em `lib/roles.js`) |

Se o vínculo aula ↔ funcionalidade fosse a rota, cinco dessas mudanças teriam
quebrado conteúdo de treinamento em silêncio.

#### Decisão

A chave é um **Feature ID estável** no formato `dominio.funcionalidade`
(`financeiro.competencias`, `operacao.escala`, `admin.backup_auditoria`), declarado
em `FEATURES` (`lib/academy/featureRegistry.js`). A rota é apenas um **atributo**
da feature (campo `rotas`, que aceita mais de uma), livre para mudar.

O registro tem hoje **38 features**, cada uma com `titulo`, `modulo`, `rotas`,
`situacao` (`validada` | `com_ressalva` | `parcial` | `descontinuada`) e, quando
aplicável, `ressalvas` (IDs de achados abertos da certificação GL-002 e afins).

Cada aula declara em `features` os IDs que ensina; `schema.js` valida cada um
contra o registro na construção do nó, o que torna impossível publicar conteúdo
com Feature ID inexistente ou com typo.

#### Regras de uso (invioláveis)

- **Um ID nunca é renomeado.** Renomear quebraria o vínculo com todo o conteúdo,
 com a matriz de rastreabilidade e com a fila de revisão.
- **Um ID nunca é reaproveitado.** Reusar `crm.contratos` para outra coisa faria
 a aula certa apontar para a funcionalidade errada — pior do que não apontar.
- **Feature que sai do produto vira `situacao: 'descontinuada'`**, nunca é apagada
 em silêncio. O conteúdo ligado a ela é marcado para revisão.
- **Só entram features que existem** no sistema auditado. Nada planejado, nada
 mockado.

#### Consequências

- `featuresDaRota(pathname)` resolve o caminho atual para IDs, **do mais
 específico ao mais genérico**: `/pacientes/abc123` devolve
 `operacao.workspace_paciente` (2 segmentos) antes de `operacao.pacientes` (1),
 para a ajuda contextual não oferecer a aula errada. Rota com parâmetro
 (`/pacientes/:id`) é suportada — segmento `:algo` casa com qualquer valor.
- `AULAS_POR_FEATURE` e `CURSOS_POR_FEATURE` (índices construídos na carga em
 `catalog/index.js`) fazem a consulta em O(1).
- A mudança de uma rota exige **uma** edição — o campo `rotas` da feature — e
 nenhum conteúdo é tocado.
- Uma feature sem aula seria conteúdo faltando; uma aula sem Feature ID válido
 seria conteúdo órfão. A cobertura atual é **38 de 38 (100%)**, conforme
 [MATRIZ_RASTREABILIDADE.md](MATRIZ_RASTREABILIDADE.md), gerada a partir do
 código por.
- Aula puramente conceitual (glossário, governança) pode não declarar feature:
 o campo é opcional. Quando presente, é validado.

---

### ADR-ACAD-003 — Vídeo: metadados no banco, binário no storage

**Status:** aceita · 21/08/2026 · implementada na migration 229
(`academia_assets`) e em `PlayerVideo.jsx` / `useAssetDeVideo`.

#### Contexto

Restrição explícita do mandato do módulo: **"banco = metadados, storage =
arquivo, academia = player"**. Binário de vídeo em coluna de banco inviabiliza
backup, dump, replicação e paginação — e o PocketBase já oferece um caminho
correto para isso.

#### Decisão

A coleção `academia_assets` guarda **apenas metadados**: `codigo`, `titulo`,
`descricao`, `tipo`, `conteudo_id`, `duracao_segundos`, `tamanho_bytes`, `versao`,
`status`, `publicado_por`, `publicado_em`, `thumbnail`. O conteúdo do vídeo chega
por um de dois caminhos, e nenhum deles põe binário em coluna comum.

**Caminho 1 — campo `file` do PocketBase (`arquivo`).** O campo `file` grava em
`pb_data/storage` e devolve uma URL própria; o registro guarda só a referência.
Limite declarado na migration: 500 MB por arquivo (`maxSize: 524288000`). A
thumbnail é outro campo `file`, limitado a 5 MB, restrito a `image/png`,
`image/jpeg`, `image/webp`, com thumb `320x180`. A URL é resolvida por
`academiaService.assets.urlDoAsset`, que chama `pb.files.getURL(asset, asset.arquivo)`.

**Caminho 2 — `url_externa`.** Campo de texto (máx. 500) para vídeo hospedado
fora: CDN da empresa, YouTube não listado, o que a operação preferir. Quando
`arquivo` está vazio e `url_externa` preenchida, o player usa a URL.

A precedência é explícita em `urlDoAsset`: `arquivo` primeiro, `url_externa`
como alternativa.

**Caminho 3 — o estado honesto.** Quando nenhum dos dois existe, o asset está em
`status: 'ready_for_recording'` — roteiro aprovado, gravação ainda não produzida.
`useAssetDeVideo` devolve `prontoParaGravacao: true` e `PlayerVideo.jsx`
**não renderiza player nenhum**: mostra um aviso dizendo a verdade (roteiro
pronto, gravação pendente, o conteúdo escrito cobre o mesmo procedimento) e exibe
o código do vídeo, para que o aluno possa cobrar a gravação pelo nome e a produção
rastrear a pendência. Nunca um `<video>` vazio, nunca um play que não toca.

#### Consequências

- A aba **Vídeos e materiais** de `/academia/admin` deriva na hora a lista de
 `videoCodigo` referenciados pelo catálogo que ainda não têm asset publicado, e
 os marca `READY_FOR_RECORDING`. É o estado real da produção audiovisual, não
 uma promessa.
- **O upload pela tela de administração não existe.** A tela cadastra metadados e
 oferece `url_externa`; o `Alert` da aba diz literalmente que o envio do arquivo
 em si não está implementado e instrui a enviar pelo painel do PocketBase e voltar
 para completar os metadados. Um campo de texto fingindo enviar vídeo seria
 mentira.
- **Não há legenda.** `PlayerVideo.jsx` não emite `<track>`: não existe arquivo
 `.vtt` no acervo, e apontar para um inexistente daria erro de rede silencioso.
 Quando a produção publicar legendas em `academia_assets`, é ali que entram.
- O progresso de vídeo é reportado com throttle de 5 s (`onTimeUpdate` dispara
 ~4×/s; sem freio, uma aula de 6 min geraria ~1.400 escritas). `onEnded` e
 `onPause` ignoram o throttle, porque são os eventos que decidem se a aula conta
 como assistida (`PERCENTUAL_CONCLUSAO_VIDEO = 90`).
- O índice único `(codigo, versao)` permite versionar a gravação sem apagar a
 anterior; `buscarPorCodigo` ordena por `-versao` e filtra `status = "publicado"`.

---

### ADR-ACAD-004 — Correção da avaliação no cliente

**Status:** aceita, com limitação reconhecida · 21/08/2026 · implementada em
`lib/academy/assessmentEngine.js` e `hooks/useAcademia.js`.

#### Contexto

As 9 avaliações do catálogo têm gabarito (`questao.correta`). Como o catálogo vive
em código (ADR-ACAD-001), o gabarito vai no bundle do cliente. Corrigir no servidor
exigiria uma API nova ou um hook PocketBase e um segundo lugar onde o conteúdo da
avaliação passaria a existir.

#### Decisão

A correção acontece **no cliente**, por `corrigirAvaliacao(avaliacao, respostas)`
— função pura, sem I/O, sem relógio próprio. A UI apenas coleta respostas; o
serviço apenas grava o resultado.

Nota é percentual inteiro (`Math.round(acertos / total * 100)`); aprovação é
`nota >= avaliacao.notaMinima`. As notas mínimas vêm do material auditado e são
por avaliação:

| Avaliação | Código | Questões | Nota mínima | Tentativas |
|---|---|---|---|---|
| Onboarding | `AVAL-ONB` | 10 | 80 | 3 |
| Comercial | `AVAL-COM` | 10 | 80 | 3 |
| Operação | `AVAL-OPS` | 10 | 80 | 3 |
| Assistencial | `AVAL-ASS` | 8 | 75 | 3 |
| Financeiro | `AVAL-FIN` | 10 | **90** | 3 |
| Documentos | `AVAL-DOC` | 8 | 75 | 3 |
| RH | `AVAL-RH` | 8 | 75 | 3 |
| Gestão | `AVAL-GES` | 8 | 75 | 3 |
| Administração | `AVAL-ADM` | 10 | 80 | 3 |

Total: **82 questões**. O financeiro é o único módulo crítico com corte 9/10.

#### Limitação reconhecida

**O gabarito está no bundle.** Quem abrir o código-fonte da aplicação encontra as
respostas corretas. Isso é dito aqui sem eufemismo: a Academia **não** é um
mecanismo antifraude, e não foi projetada para sê-lo. O objetivo do módulo é
capacitar colaborador interno, não arbitrar concurso.

#### Mitigação real (o que de fato protege)

1. **Coleção append-only.** `academia_avaliacao_tentativas` aceita `create` do
 próprio usuário, mas `update` e `delete` **só de admin** (migration 228).
 Ninguém edita a própria nota depois de gravada.
2. **Histórico de todas as tentativas.** Cada tentativa é uma linha nova, com
 `tentativa` sequencial, `nota`, `acertos`, `total_questoes`, `aprovado`,
 `respostas` (o gabarito respondido, em JSON) e `realizada_em`. O índice único
 `(usuario_id, avaliacao_id, tentativa)` impede sobrescrita. Quem "gabaritar"
 burlando o cliente deixa rastro: as tentativas anteriores continuam lá.
3. **A Certificação Operacional continua prática e presencial.** O certificado da
 Academia não a substitui, e a tela de certificados abre declarando isso. A
 evidência do certificado carimba `pratica_validada_por_instrutor: false` e
 nomeia os exercícios como `exercicios_autodeclarados`. Um quiz gabaritado não
 habilita ninguém a operar sozinho — quem habilita é o avaliador humano.
4. **Embaralhamento determinístico das alternativas.** O material-fonte padronizou
 a resposta correta na posição "b" e instrui a embaralhar na aplicação.
 `Quiz.jsx` embaralha com semente `avaliacaoId + número da tentativa` — não usa
 `Math.random`, para a ordem não mudar a cada re-render, e muda entre
 tentativas. As respostas trafegam por `id` de alternativa, nunca por posição.

#### O que mudaria com correção server-side

Se a certificação passar a ter valor externo (auditoria de cliente, exigência
regulatória, vínculo com RH formal), o caminho é um **hook PocketBase** em
`apps/pocketbase/pb_hooks/`, interceptando o `create` de
`academia_avaliacao_tentativas`: o cliente enviaria apenas `avaliacao_id` e
`respostas`; o hook recalcularia `nota`, `acertos` e `aprovado` contra um gabarito
mantido no servidor e recusaria valores enviados pelo cliente.

**O contrato do motor não mudaria.** `corrigirAvaliacao` é pura e recebe a
avaliação como parâmetro — a mesma função roda no navegador hoje e rodaria no hook
amanhã. O que mudaria é *onde* ela roda e *quem* é a fonte do gabarito. Foi por
isso que a função foi escrita pura desde o início. As mudanças necessárias seriam:
(a) o gabarito sair do bundle para o servidor; (b) `montarTentativa` deixar de
enviar `nota`/`aprovado`; (c) a UI mostrar o resultado devolvido pelo servidor em
vez do calculado localmente.

Enquanto isso não for exigido, a limitação é aceita e declarada.

---

## 3. Camadas

```
┌──────────────────────────────────────────────────────────────────────────┐
│ UI — páginas e componentes │
│ │
│ pages/AcademiaPage.jsx /academia │
│ pages/AcademiaCursoPage.jsx /academia/curso/:cursoId │
│ pages/AcademiaAulaPage.jsx /academia/aula/:aulaId │
│ pages/AcademiaAvaliacaoPage.jsx /academia/avaliacao/:avaliacaoId │
│ pages/AcademiaCertificadosPage.jsx /academia/certificados │
│ pages/AcademiaAdminPage.jsx /academia/admin (só admin) │
│ │
│ components/academia/ → BarraProgresso · BlocoConteudo · CardCurso │
│ CardTrilha · ListaAulas · PainelExercicio │
│ PlayerVideo · Quiz │
│ (importados de '@/components/academia') │
└────────────────────────────────┬─────────────────────────────────────────┘
 │ props e callbacks
┌────────────────────────────────▼─────────────────────────────────────────┐
│ HOOK — hooks/useAcademia.js │
│ │
│ useAcademia estado do aluno; carrega progresso + tentativas + │
│ certificados + matrículas + overrides de status em │
│ UMA viagem (Promise.allSettled) e deriva o resto │
│ em memória. Escrita otimista, com reversão em erro. │
│ useCurso/useAula resolução síncrona no catálogo (não toca a rede) │
│ useExercicio nó do catálogo por ID │
│ useAssetDeVideo resolve videoCodigo → asset → url | prontoParaGravacao│
│ │
│ VERSAO_CATALOGO = '1.0.0' ── gravada em progresso, tentativa e │
│ certificado (ver ACAD-VER-001) │
└──────────┬──────────────────────────────────────────┬────────────────────┘
 │ regra (puro, síncrono) │ I/O (assíncrono)
┌──────────▼───────────────────────────┐ ┌───────────▼─────────────────────┐
│ MOTORES PUROS — lib/academy/ │ │ SERVIÇO (DAL) │
│ │ │ services/academiaService.js │
│ progressEngine.js │ │ │
│ proximoEstadoDaAula, progresso │ │ matriculas · progresso · │
│ DoCurso/DaTrilha, resumoDoAluno │ │ tentativas · certificados · │
│ assessmentEngine.js │ │ assets · conteudoStatus · │
│ corrigirAvaliacao, podeTentar, │ │ estatisticas │
│ melhorTentativa, montarTentativa │ │ │
│ certificationEngine.js │ │ Sem regra de negócio. │
│ avaliarElegibilidade, │ │ Filtros por pb.filter │
│ montarCertificado, estaExpirado │ │ (escapado pelo SDK). │
│ │ └───────────┬─────────────────────┘
│ Sem rede, sem React, sem │ │
│ Date.now — quando a data importa, │ │
│ ela ENTRA como parâmetro. │ │
└──────────┬───────────────────────────┘ │
 │ │
┌──────────▼───────────────────────────┐ │
│ CATÁLOGO — lib/academy/catalog/ │ │
│ │ │
│ schema.js construtores + valida- │ │
│ ção de cada nó │ │
│ trilhas.js 9 trilhas (perfis) │ │
│ cursos/*.js 32 cursos / 102 aulas │ │
│ avaliacoes.js 9 quizzes + gabarito │ │
│ exercicios.js 26 exercícios │ │
│ index.js montagem, índices e │ │
│ integridade referencial│ │
│ (roda NA CARGA) │ │
│ │ │
│ featureRegistry.js 38 Feature IDs │ │
└──────────────────────────────────────┘ │
 │
┌─────────────────────────────────────────────────────▼────────────────────┐
│ POCKETBASE — 6 coleções (migrations 212 e 213) │
│ │
│ 212 academia_matriculas dono ou admin · append por dono │
│ academia_progresso dono ou admin · upsert por dono │
│ academia_avaliacao_tentativas dono ou admin · APPEND-ONLY │
│ academia_certificados dono ou admin · APPEND-ONLY │
│ │
│ 213 academia_assets leitura autenticado · escrita admin│
│ academia_conteudo_status leitura autenticado · escrita admin│
│ │
│ Binário de vídeo → pb_data/storage (campo `file`), NUNCA em coluna. │
└──────────────────────────────────────────────────────────────────────────┘
```

**Onde o PocketBase entra — e onde não entra.** Ele entra em exatamente uma
camada: o serviço. Nem o catálogo, nem os motores puros, nem `schema.js`
importam `pb`. É isso que permite à suíte de testes do módulo
(`lib/academy/__tests__/`) rodar em `environment: 'node'`, sem backend, e o que
garante que a regra de "quando uma aula conta como concluída" exista em um único
lugar testável.

**Fluxo de leitura.** Catálogo (síncrono, do bundle) + dado do aluno (assíncrono,
uma viagem no `useAcademia`) → índice em memória (`indexarProgresso`, um `Map`) →
derivações puras (`progressoDoCurso`, `progressoDaTrilha`, `resumoDoAluno`) → UI.

**Fluxo de escrita.** Evento da UI → motor puro calcula o **payload**
(`proximoEstadoDaAula`, `montarTentativa`, `montarCertificado`) → hook aplica
otimisticamente no estado local → serviço grava → hook substitui pelo registro
salvo, ou **reverte** o otimismo em caso de erro (melhor a barra voltar do que
mentir progresso).

**Status efetivo do conteúdo.** O catálogo carrega o status **padrão** de cada nó.
O serviço lê os overrides (`conteudoStatus.mapa` → `{ conteudoId: status }`) e o
catálogo os aplica por cima em `trilhasParaPerfil(perfil, statusOverrides)`. A
regra é `statusEfetivo = override ?? padrão do catálogo`, e a tela de administração
mostra **qual dos dois** está valendo.

---

## 4. Fronteira do módulo

**Tudo importa de `@/lib/academy`. Nada importa arquivo interno.**

`apps/web/src/lib/academy/index.js` é a API pública do módulo. Páginas,
componentes, o painel de ajuda contextual e o serviço de dados importam dali —
nunca de `catalog/trilhas.js`, `progressEngine.js` ou `featureRegistry.js`
diretamente. É a mesma disciplina de `@/design-system`: o interior pode ser
reorganizado sem quebrar o resto do produto.

O que a API pública exporta hoje:

| Grupo | Exportações |
|---|---|
| Catálogo | `TRILHAS`, `TRILHAS_POR_ID`, `trilhasDoPerfil`, `trilhasParaPerfil`, `PERFIS_REAIS`, `CURSOS`, `CURSOS_POR_ID`, `cursoCompleto`, `AULAS`, `AULAS_POR_ID`, `aulaCompleta`, `AULAS_POR_FEATURE`, `CURSOS_POR_FEATURE`, `aulasParaFeature`, `AVALIACOES`, `AVALIACOES_POR_ID`, `EXERCICIOS`, `EXERCICIOS_POR_ID`, `buscarNoCatalogo`, `estatisticasCatalogo`, `STATUS_CONTEUDO`, `STATUS_VISIVEL_AO_ALUNO` |
| Schema | `NIVEL`, `TIPO_BLOCO` |
| Features | `FEATURES`, `FEATURE_IDS`, `SITUACAO_FEATURE`, `featuresDaRota`, `featureExiste`, `getFeature`, `featuresComRessalva` |
| Progresso | `STATUS_PROGRESSO`, `PERCENTUAL_CONCLUSAO_VIDEO`, `indexarProgresso`, `statusDoConteudo`, `conteudoConcluido`, `percentual`, `aulasDoCurso`, `progressoDoCurso`, `progressoDaTrilha`, `proximoEstadoDaAula`, `resumoDoAluno` |
| Avaliação | `corrigirAvaliacao`, `tentativasDaAvaliacao`, `podeTentar`, `melhorTentativa`, `aprovadoNaAvaliacao`, `montarTentativa` |
| Certificação | `STATUS_CERTIFICADO`, `VALIDADE_MESES`, `MOTIVO_PENDENCIA`, `avaliarElegibilidade`, `gerarCodigoCertificado`, `montarCertificado`, `estaExpirado`, `hashCurto`, `somarMeses` |

Do lado da UI existe a mesma fronteira: `apps/web/src/components/academia/index.js`
é o ponto único de entrada dos componentes compartilhados
(`import { CardTrilha } from '@/components/academia'`), na mesma convenção de
`components/kpi/` e `components/widgets/`.

---

## 5. Pontos de integração com o produto

### 5.1 Rotas (`apps/web/src/App.jsx`)

As seis páginas são carregadas com `lazy`, como o resto das telas pesadas — o
catálogo e os componentes só chegam ao navegador de quem realmente abre a Academia.

| Rota | Página | Guard (`<G path=…>`) |
|---|---|---|
| `/academia` | `AcademiaPage` | `/academia` |
| `/academia/certificados` | `AcademiaCertificadosPage` | `/academia/certificados` |
| `/academia/curso/:cursoId` | `AcademiaCursoPage` | `/academia` |
| `/academia/aula/:aulaId` | `AcademiaAulaPage` | `/academia` |
| `/academia/avaliacao/:avaliacaoId` | `AcademiaAvaliacaoPage` | `/academia` |
| `/academia/admin` | `AcademiaAdminPage` | `/academia/admin` |

As três rotas com parâmetro reusam o RBAC de `/academia`: `podeAcessar` faz
lookup exato por string e não casa parâmetro — o mesmo que `/pacientes/:id` já faz
com `/pacientes`.

### 5.2 RBAC (`apps/web/src/lib/roles.js`)

```
'/academia' → os 8 perfis
'/academia/certificados' → os 8 perfis
'/academia/admin' → ['admin']
```

A porta é aberta para todos os perfis de propósito: o Onboarding é **obrigatório
para os 8**, inclusive `cuidador` e `visualizacao`. Quem filtra o conteúdo é o
currículo, não a rota — `trilhasParaPerfil(perfil)` decide o que cada um vê por
dentro. Barrar a rota por perfil deixaria o obrigatório inacessível justamente
para quem mais precisa dele.

`/academia/admin` é a exceção: curadoria de catálogo, status editorial e progresso
de terceiros são administração do módulo, não consumo. Além do guard de rota,
`AcademiaAdminPage.jsx` verifica `perfil === 'admin'` **antes de disparar qualquer
consulta** — defesa redundante e proposital: se o guard regredir, a tela não faz
requisição de progresso de equipe nem renderiza dado de ninguém.

### 5.3 Menu (`apps/web/src/lib/menuConfig.js`)

Três itens, **dentro do grupo "Gerencial" existente**, não em grupo próprio:

```
Academia /academia GraduationCap
Certificados /academia/certificados Award
Gestão da Academia /academia/admin Settings
```

Duas razões registradas no próprio arquivo: (a) a estrutura de 6 grupos da Sidebar
é contrato verificado por teste (`Sidebar.documentStudio.test.jsx` afirma a lista
exata e a ordem dos 6 rótulos; `ux002.consolidation.test.jsx` afirma os 5
separadores da Sidebar colapsada) — um 7º grupo quebraria os dois; (b) "Gerencial"
já contém `/dashboard`, a única rota liberada aos 8 perfis, então o grupo já
aparece para todo mundo. Pendurar a Academia ali não torna nenhum grupo visível
para quem não o via. O item de administração se chama "Gestão da Academia", e não
"Administração", porque já existe um **grupo** com esse rótulo.

### 5.4 Árvore de rotas e Busca Global (`apps/web/src/lib/routeTree.js`)

Os mesmos três nós, com `breadcrumb`, `aliases` e `keywords` — é isso que faz a
Academia aparecer na Busca Global (Ctrl+K) por "treinamento", "curso", "trilha",
"onboarding", "certificado". As rotas com parâmetro **não** entram na árvore, pelo
mesmo motivo que `/pacientes/:id` nunca entrou: um resultado de busca cuja rota é
um molde com `:param` navegaria para uma URL literal inexistente.

Os dois testes de consistência de `routeTree.test.js` exigem o espelhamento nos
dois sentidos entre `ROUTE_ROLES`, `MENU_GROUPS` e `routeTree` — por isso as três
rotas com entrada própria são exatamente as mesmas nos três arquivos.

### 5.5 Ajuda contextual — "Aprender esta funcionalidade" (`components/HelpPanel.jsx`)

É o elo que fecha o ciclo: a ajuda **explica** a tela em que o usuário está; a
Academia **ensina** aquela tela. A ponte é o Feature ID.

`aulasDaRota(pathname, perfil)` resolve `featuresDaRota(location.pathname)` e, para
cada feature, `aulasParaFeature(featureId, perfil)`. Três filtros, nesta ordem:

1. **Perfil** — descarta aula de curso que o perfil do usuário não cursa. Sugerir
 material de trilha que ele não tem seria ruído.
2. **Visibilidade** — `STATUS_VISIVEL_AO_ALUNO` (`published` e `outdated`) barra
 rascunho e arquivado. `outdated` **passa de propósito** (ver
 [GOVERNANCA.md](GOVERNANCA.md) §3).
3. **Duplicata** — uma rota pode resolver várias features e a mesma aula ensinar
 mais de uma; o item não se repete.

O máximo exibido é 6 aulas (`MAX_AULAS_SUGERIDAS`). A seção é **aditiva**: não
substitui nem reordena nada de `lib/helpContent.js`, e desaparece por completo
quando a rota não tem aula (`return null`) — nunca um cabeçalho vazio. Cada item
leva a `/academia/aula/:id` e fecha o painel na navegação, já que ele é
`position: fixed` e sobreviveria à mudança de rota.

---

## 6. Testes

`apps/web/src/lib/academy/__tests__/` cobre os motores puros e a integridade do
catálogo, sem backend e sem React:

| Arquivo | O que garante |
|---|---|
| `catalog.integrity.test.js` | integridade referencial do catálogo (a mesma validação que roda na carga, promovida a falha de suíte) |
| `featureRegistry.test.js` | resolução de rota → Feature ID, incluindo especificidade e rota com parâmetro |
| `progressEngine.test.js` | transições de estado da aula, percentuais, não-regressão de concluído |
| `assessmentEngine.test.js` | correção, nota, limite de tentativas, melhor tentativa |
| `certificationEngine.test.js` | elegibilidade, pendências, código do certificado, `somarMeses` com entrada inválida |

Fora de `lib/academy/`, o módulo tem mais dois arquivos de teste:

| Arquivo | O que garante |
|---|---|
| | orquestração do hook: carga em uma viagem, escrita otimista e reversão, idempotência de `matricular`, bloqueio por limite de tentativas, emissão de certificado |
| | contrato da DAL: filtros, upsert de progresso, corrida de índice único, retornos nulos sem usuário autenticado |

Não há teste de componente nem de página para as telas da Academia
(`components/academia/`, `pages/Academia*.jsx`) — a cobertura automatizada dessas
camadas hoje vem dos roteiros de `tools/train-shots/`, não de unitários.

Ferramentas de apoio em `tools/train-shots/`: `gerar-matriz.mjs` (regenera a
matriz de rastreabilidade a partir do código), `academia-e2e.mjs`,
`academia-qa.mjs`, `axe-academia-detail.mjs`.

---

## 7. Achados registrados durante a implementação

Documentados aqui porque explicam decisões visíveis no código:

| ID | Achado | Onde foi corrigido |
|---|---|---|
| `ACAD-QA-001` | `indexarProgresso` devolve um `Map`; indexá-lo com colchetes devolvia `undefined` e fazia aula concluída regredir a "em andamento" ao ser reaberta. | `hooks/useAcademia.js` (`mapaProgresso.get(...)`) |
| `ACAD-QA-003` | `estatisticas.resumo` contava certificados com `status = "valido"`, mas o valor gravado e aceito é `"vigente"`. O KPI marcava sempre 0. | Corrigido em `services/academiaService.js` (hoje o filtro é `status = "vigente"`). A aba "Progresso da equipe" conta sobre a lista real e o KPI declara de onde veio o número. **O comentário "RESSALVA CONHECIDA" no cabeçalho de `AcademiaAdminPage.jsx` descreve o defeito como se ainda existisse e está defasado.** A contagem continua incluindo certificados vencidos pela data — ver `ACAD-VER-001` §3.4 |
| `ACAD-QA-004` | 27 dos 32 cursos exigem exercício obrigatório e não havia como registrar a conclusão — o certificado era **inalcançável**. | autodeclaração explícita em `PainelExercicio.jsx` + `marcarExercicio` no hook, carimbada como autodeclaração na evidência |
| `ACADEMIA-001` (28/08) | o mesmo exercício exigido por dois cursos da mesma trilha empilhava a pendência duas vezes (`ex.ops.01`, `ex.fin.04`): "7 pendências" onde havia 6 coisas a fazer. | dedupe com `[...new Set(...)]` em `certificationEngine.avaliarElegibilidade` |
| `ACADEMIA-001` (28/08) | `somarMeses(null, 12)` devolvia `1971-01-01` (`new Date(null)` não é *Invalid Date*), gerando certificado **nascido expirado** em silêncio. | verificação de tipo antes da coerção, em `certificationEngine.somarMeses` |
| `ACAD-A11Y-001` | `ui/tabs.jsx` pinta a lista com contraste 4.18:1. | classe acessível aplicada localmente em `AcademiaAdminPage.jsx`, sem alterar o componente compartilhado |
