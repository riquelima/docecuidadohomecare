# GOVERNANÇA DE CONTEÚDO — Módulo Academia

| Código / Versão / Data | ACAD-GOV-001 · 1.0.0 · 28/08/2026 |
|---|---|

Define o ciclo de vida do conteúdo da Academia, quem pode mudar o quê e onde, o
mecanismo que impede o material de envelhecer em silêncio e a política de dados
que vale para todo material produzido.

Documentos irmãos: [ARQUITETURA.md](ARQUITETURA.md) (`ACAD-ARQ-001`),
[DATA_MODEL.md](DATA_MODEL.md) (`ACAD-DM-001`),
[VERSIONAMENTO.md](VERSIONAMENTO.md) (`ACAD-VER-001`).

---

## 1. O que se governa aqui

O módulo tem **duas** coisas com ciclos de vida diferentes, e confundi-las é a
principal fonte de erro operacional:

| | O texto do conteúdo | O status editorial |
|---|---|---|
| **Onde vive** | `apps/web/src/lib/academy/catalog/` (código) | `academia_conteudo_status` (banco) |
| **Como muda** | pull request, revisão, deploy | um `Select` na tela de administração |
| **Quem muda** | quem escreve conteúdo + revisor do PR | perfil `admin`, em `/academia/admin` |
| **Quando vale** | no próximo deploy | imediatamente |
| **Exemplos** | corrigir um passo do procedimento, acrescentar um alerta, trocar o enunciado de uma questão | publicar, despublicar, arquivar, marcar como desatualizado |

Esta é a consequência assumida da **ADR-ACAD-001**: mudar o texto de uma aula é
**PR, não formulário**. A aba Conteúdo de `/academia/admin` declara isso em um
`Alert` no topo da tela, antes que o administrador procure um campo de edição que
não existe — e não deveria existir.

---

## 2. Ciclo de vida do conteúdo

Cinco estados, declarados em `STATUS_CONTEUDO` (`lib/academy/catalog/schema.js`) e
aceitos pelo campo `status` de `academia_conteudo_status`:

```
 ┌──────────────────────────────────────────────┐
 │ │
 ┌─────────┐ ┌───┴────┐ ┌───────────┐ ┌──────────┐ │
 │ draft │───▶│ review │───▶│ published │───▶│ outdated │────────┘
 └─────────┘ └────────┘ └─────┬─────┘ └────┬─────┘
 rascunho em revisão publicado desatualizado
 │ │
 │ │ (revisão concluída
 │ │ devolve a published)
 ▼ ▼
 ┌──────────┐
 │ archived │ aposentado; sai do currículo
 └──────────┘ sem ser apagado

 VISÍVEL AO ALUNO (STATUS_VISIVEL_AO_ALUNO): published · outdated
 INVISÍVEL AO ALUNO: draft · review · archived
```

| Estado | Significado | O aluno vê? |
|---|---|---|
| `draft` | rascunho; conteúdo em escrita, não revisado | não |
| `review` | escrito, aguardando revisão técnica ou de conteúdo | não |
| `published` | publicado e correto em relação ao produto atual | **sim** |
| `outdated` | o produto mudou; o material ainda é útil, mas pode divergir | **sim, com aviso** |
| `archived` | aposentado (funcionalidade descontinuada, curso substituído) | não |

### 2.1 Status efetivo = override ?? catálogo

Cada nó do catálogo carrega o seu status **padrão**, declarado em código
(`status: STATUS_CONTEUDO.PUBLISHED` é o default dos construtores). A coleção
`academia_conteudo_status` guarda um **override** por `conteudo_id`. A regra
aplicada em toda parte é:

```
statusEfetivo = override do banco ?? status padrão do catálogo
```

Sem registro no banco, vale o catálogo. A tabela da aba Conteúdo mostra, embaixo
do badge de status, **de onde veio**: "Override no banco" ou "Padrão do catálogo".
Mostrar só o valor final esconderia a diferença entre "está publicado porque o
código diz" e "está publicado porque alguém publicou daqui" — que é exatamente a
informação de que um administrador precisa antes de mexer.

O override é aplicado sobre o catálogo em `trilhasParaPerfil(perfil, statusOverrides)`
(`lib/academy/catalog/index.js`); o mapa vem de `conteudoStatus.mapa` e é
carregado uma vez por sessão pelo `useAcademia`.

### 2.2 Quem muda o quê, e onde

| Transição | Quem | Onde | Efeito |
|---|---|---|---|
| escrever / alterar o texto | autor de conteúdo + revisor | PR em `lib/academy/catalog/` | vale no próximo deploy |
| `draft` → `review` → `published` | `admin` | `/academia/admin` → aba **Conteúdo** → coluna **Ações** → `Select` de status | imediato, grava override |
| qualquer estado → `outdated` | `admin` | aba **Conteúdo** → botão **Marcar para revisão** (com motivo) | imediato; entra na fila de revisão |
| `outdated` → `published` | `admin` | botão **Concluir revisão** (na aba Conteúdo ou na aba **Revisão pendente**) | imediato; limpa `revisao_necessaria` e `motivo_revisao`, grava `revisado_em` |
| qualquer estado → `archived` | `admin` | `Select` de status | imediato; some do currículo do aluno |

A aba Conteúdo lista **134 linhas**: os 32 cursos e as 102 aulas do catálogo.
Trilhas, avaliações e exercícios não têm linha própria nessa tabela hoje, embora o
campo `tipo_conteudo` da coleção aceite esses valores.

Trocar o `Select` para o mesmo valor já vigente não faz nada (`definirStatus`
retorna cedo) — não se grava override redundante.

---

## 3. Por que `outdated` continua visível ao aluno

Esta é uma decisão deliberada, registrada em `STATUS_VISIVEL_AO_ALUNO`
(`catalog/schema.js`) e respeitada em três lugares independentes: no filtro do
catálogo (`visivel`), no `HelpPanel` ("Aprender esta funcionalidade") e nos
cartões de curso e trilha.

**A alternativa seria esconder.** E esconder deixa o aluno com **nada**.

Quando o produto muda, a aula que ensina aquela tela não fica errada de uma vez:
na maioria dos casos, 90% do procedimento continua válido e um passo mudou. Se o
material sumisse:

- o colaborador que precisa executar a tarefa hoje ficaria sem material nenhum,
 justamente no momento em que a tela mudou e ele está mais inseguro;
- o buraco seria **silencioso** — uma aula ausente não se explica; ela
 simplesmente não está lá, e ninguém sabe se nunca existiu ou se foi retirada;
- a pressa para republicar viraria pressão para revisar mal.

**O que se faz em vez disso:** o conteúdo continua acessível e o aviso é
explícito, em três lugares do fluxo do aluno:

| Onde | Como o aviso aparece |
|---|---|
| `components/academia/CardCurso.jsx` | `Badge tone="attention"` com `title` explicando que o produto mudou e o conteúdo está em revisão |
| `pages/AcademiaCursoPage.jsx` | ressalva visível na própria página do curso, sobre o status **efetivo** (`statusOverrides[curso.id] ?? curso.status`) |
| `pages/AcademiaAulaPage.jsx` | `Alert` com o título *"Aula marcada como desatualizada"*, sobre o status efetivo da aula |

O aluno decide se estuda agora, ciente da ressalva, ou espera a revisão.

`CardTrilha` **não** sinaliza `outdated` hoje — uma trilha marcada como
desatualizada aparece ao aluno sem badge próprio, e o aviso só surge ao abrir o
curso ou a aula. Registrado como lacuna conhecida, não como comportamento
desejado.

É a mesma regra que o treinamento já aplica às ressalvas do produto: **defeito
conhecido é ensinado com o contorno oficial, não escondido** (bloco `alerta` da
aula). Mascarar o estado real do produto — ou do material — é o que o mandato
proíbe.

`draft`, `review` e `archived` continuam invisíveis: rascunho não é material, e
conteúdo arquivado foi aposentado de propósito.

---

## 4. Mecanismo de conteúdo desatualizado

### 4.1 O vínculo

Cada aula declara em `features` os **Feature IDs** que ensina — identificadores
estáveis da funcionalidade real, não rotas (ADR-ACAD-002). O catálogo indexa isso
na carga (`AULAS_POR_FEATURE`, `CURSOS_POR_FEATURE`), e a
[MATRIZ_RASTREABILIDADE.md](MATRIZ_RASTREABILIDADE.md) publica o cruzamento
completo, incluindo uma tabela **achado → conteúdo a revisar quando corrigido**.

Quando o produto muda, o administrador marca o conteúdo afetado e registra **quais
features** motivaram a marcação (`features_afetadas`, JSON). O conteúdo passa a
`outdated`, `revisao_necessaria = true`, e entra na fila de revisão.

**O que o sistema faz e o que não faz — sem eufemismo.** O vínculo
funcionalidade → conteúdo existe, está indexado e está publicado na matriz. O que
**não** existe é uma tela onde se marca uma Feature ID e o sistema propaga
sozinho a marcação para as N aulas ligadas a ela: a marcação é **por conteúdo**,
com as features afetadas anotadas em cada registro. A expansão de "uma feature
mudou" para "estas 13 aulas precisam de revisão" é feita pelo operador,
consultando a matriz de rastreabilidade ou a coluna **Features vinculadas** da
tabela. A rastreabilidade exigida existe sem automação sofisticada — e é melhor
declarar isso do que descrever um botão que não está lá.

### 4.2 Passo a passo — marcar conteúdo para revisão

**Gatilho:** um defeito do produto foi corrigido, uma funcionalidade mudou de
comportamento, ou uma ressalva ativa deixou de existir.

1. **Descubra o que revisar.** Abra
 [MATRIZ_RASTREABILIDADE.md](MATRIZ_RASTREABILIDADE.md), seção *"Ressalvas
 ativas do produto e onde o treinamento as ensina"*, e localize o achado
 (`GL002-FIN-001`, `CRM-003`, `OPS-005`…). A coluna **Conteúdo a revisar quando
 corrigido** lista os IDs das aulas. Se a mudança não corresponde a um achado
 catalogado, use a coluna **Feature ID** da tabela principal para achar a
 funcionalidade e as aulas que a ensinam.
2. **Abra `/academia/admin`** (menu **Gerencial → Gestão da Academia**). Exige
 perfil `admin`.
3. **Vá para a aba Conteúdo.**
4. **Localize o conteúdo.** O campo *Buscar conteúdo* casa por **título, código e
 ID do catálogo** — buscar `aula.fin` traz as aulas do financeiro; buscar
 `conciliação` traz pelo título. (A busca **não** casa por Feature ID; a coluna
 *Features vinculadas* mostra os IDs de cada linha, em badges.)
5. **Clique em "Marcar para revisão"** na linha do conteúdo. Abre-se um formulário
 embaixo da linha.
6. **Escreva o motivo** (obrigatório — o envio é recusado sem ele). É o que quem
 for revisar lê primeiro. Descreva **o que mudou no produto**, não "revisar":
 *"a tela de conciliação passou a exigir competência fechada antes do
 lançamento."*
7. **Confirme as features afetadas.** O formulário lista apenas as features que
 **aquele conteúdo declara**, já **pré-marcadas** — o caso comum é "a feature
 que esta aula ensina mudou". Desmarque as que não foram afetadas. Se o conteúdo
 não declara feature nenhuma (material conceitual), o formulário diz isso e
 permite marcar assim mesmo; para criar o vínculo, é preciso acrescentar o
 Feature ID no campo `features` da aula, **em código**.
8. **Clique em "Marcar para revisão".** O conteúdo passa a `outdated`, entra na
 fila e o KPI **Revisões pendentes** sobe.
9. **Repita para cada conteúdo afetado** pela mesma mudança (passo 1).

**O que acontece imediatamente:** o aluno passa a ver o material com aviso de
desatualizado (§3); a aba **Revisão pendente** ganha um cartão com título, ID,
motivo, quem marcou, quando, e as features afetadas em badges; o KPI *Revisões
pendentes* do cabeçalho reflete a contagem e é clicável (leva à aba).

### 4.3 Passo a passo — concluir uma revisão

1. **Reescreva o conteúdo em código.** É PR em `lib/academy/catalog/`, com
 revisor. Se a mudança altera procedimento já ensinado, siga
 [VERSIONAMENTO.md](VERSIONAMENTO.md) — pode ser incremento MAJOR do catálogo e
 **reciclagem exigida**.
2. **Faça o deploy** do conteúdo corrigido.
3. **Abra `/academia/admin` → aba Revisão pendente**, localize o cartão. Use
 **"Abrir a aula"** / **"Abrir o curso"** para conferir o material publicado com
 os olhos do aluno.
4. **Clique em "Concluir revisão".** O registro volta a `published`,
 `revisao_necessaria` vai a `false`, `motivo_revisao` é limpo e `revisado_em`
 recebe o carimbo de agora. O mesmo botão existe na aba Conteúdo, na linha do
 item marcado.
5. **Atualize o material equivalente em `docs/treinamento/`**, marcando
 **"reciclagem exigida"** quando o procedimento ensinado mudou.

**Ordem importa.** Concluir a revisão **antes** de o conteúdo corrigido estar em
produção devolve o material a `published` sem que ele tenha sido corrigido — o
aluno perde o aviso e passa a ler a versão antiga como se fosse a boa. Conclua
depois do deploy.

**Cartão órfão.** Se o cartão da fila mostrar *"Conteúdo não encontrado no
catálogo atual"*, o `conteudo_id` foi renomeado ou removido em código — o que a
ADR-ACAD-002 proíbe para IDs publicados. Investigue o PR que renomeou antes de
concluir a revisão.

### 4.4 Por que o mecanismo existe

Sem ele, o material envelhece **em silêncio**: a aula continua ensinando a tela
antiga, ninguém sabe, e a descoberta acontece do pior jeito possível — um
colaborador segue o passo a passo e ele não funciona. O custo disso não é o
constrangimento; é o lançamento errado que ele faz em seguida, seguindo um
procedimento que já não existe.

---

## 5. Papéis

| Papel | Responsabilidade | Onde atua | Ferramenta |
|---|---|---|---|
| **Autor de conteúdo** | escrever e corrigir trilhas, cursos, aulas, questões e exercícios | `apps/web/src/lib/academy/catalog/` | **pull request** — branch, diff, revisor, deploy. Não há editor na aplicação |
| **Revisor de conteúdo** | aprovar o PR; conferir se o material bate com o sistema real e se as ressalvas ativas estão declaradas | PR | revisão de código |
| **Administrador da Academia** (`admin`) | publicar, despublicar, arquivar; marcar para revisão; concluir revisão; acompanhar o progresso da equipe | `/academia/admin`, abas **Conteúdo** e **Revisão pendente** | `Select` de status, "Marcar para revisão", "Concluir revisão" |
| **Produção audiovisual** | gravar o vídeo a partir do roteiro; publicar o arquivo; cadastrar os metadados | painel do PocketBase (upload) + `/academia/admin`, aba **Vídeos e materiais** | `academia_assets`; o upload **não** está implementado na tela — usa-se `url_externa` ou o painel do PocketBase |
| **Avaliador da Certificação Operacional** | aplicar a prova prática presencial, com o colaborador operando o sistema em homologação | fora do produto | os exercícios de `docs/treinamento/exercicios/` e as simulações de `docs/treinamento/simulacoes/` |
| **Aluno / colaborador** | estudar, fazer a avaliação, **autodeclarar** o exercício prático, emitir o certificado | `/academia` | `useAcademia` |

### 5.1 Quem certifica na prática — e o que o certificado da Academia não diz

O certificado emitido pela Academia atesta: **trilha concluída + avaliação(ões)
aprovada(s) + exercícios obrigatórios registrados**. Nada além disso.

O exercício prático é **autodeclarado** pelo aluno (`ACAD-QA-004`). Não existe
papel de "instrutor que valida" dentro do produto, e fingir que existe seria pior
do que não ter o registro. A evidência do certificado nomeia isso literalmente:
`exercicios_autodeclarados` e `pratica_validada_por_instrutor: false`. O checklist
de critérios do `PainelExercicio` é renderizado **desabilitado** de propósito — ele
é o que o avaliador confere, não um formulário de resposta.

A **Certificação Operacional** — prova prática, presencial, com avaliador humano —
é etapa **separada** e não é substituída por nada da Academia. A tela de
certificados abre declarando isso, e não em rodapé: a pior confusão possível seria
alguém se considerar habilitado a operar sozinho por ter passado num quiz.

---

## 6. Política de dados do material

Vale para todo conteúdo produzido: texto de aula, screenshot, roteiro de vídeo,
enunciado de questão e exercício prático.

### 6.1 Nunca dado real de paciente

Nenhum material da Academia contém nome, CPF, endereço, telefone, diagnóstico,
prontuário ou qualquer dado identificável de paciente real. Isso vale inclusive
para screenshot: uma captura de tela de produção com um nome real na lista é
vazamento, mesmo dentro de um material interno.

O módulo respeita isso também na arquitetura: **nenhuma consulta das 6 coleções
toca paciente, contrato, plantão ou prontuário** (ver [DATA_MODEL.md](DATA_MODEL.md)
§9.3). O único dado pessoal do módulo é o do colaborador em treinamento.

### 6.2 Exemplos sempre da massa fictícia de homologação

Todo exemplo, captura de tela e exercício usa a **réplica de homologação** com o
seed oficial de dados fictícios (nomes realistas, pessoas inexistentes) — o mesmo
padrão já adotado pelos 61 screenshots de `apps/web/public/academia/screenshots/`.

**Todo exercício prático é executado em homologação.** O `PainelExercicio`
renderiza o aviso como rodapé **fixo, não opcional**, mesmo quando os
`prerequisitos` do catálogo já mencionam o ambiente:

> Execute em homologação, com dados fictícios. Nunca em produção, nunca com dado
> real de paciente.

Repetir o aviso custa uma linha. Um treinando lançando dado real em produção custa
um incidente de privacidade.

### 6.3 Nada de credencial compartilhada

Cada aluno usa o **próprio** usuário, com o próprio perfil, criado pelo instrutor
no ambiente de homologação. Credencial compartilhada quebra três coisas de uma vez:

1. **O registro de progresso** — todo o modelo é por `usuario_id`; dois alunos no
 mesmo login produzem um progresso que não é de ninguém.
2. **A validade do certificado** — o certificado carrega `usuario_nome` e `perfil`
 congelados na emissão. Emitido sobre login compartilhado, atesta o nada.
3. **A própria auditoria de acesso** do sistema, que a trilha de Administração
 ensina a levar a sério.

Nenhum material da Academia publica senha, token ou credencial — nem de
homologação. Pedir o usuário ao instrutor é parte do primeiro exercício
(`EX-ONB-01`: *"Usuário de homologação criado pelo instrutor"*).

### 6.4 Ressalvas do produto são declaradas, não maquiadas

Onde o produto tem defeito conhecido documentado (achados `GL002-*`, `CRM-*`,
`OPS-*`, `DOC-*`), o material ensina o **contorno oficial**, marcado como bloco
`alerta` na aula, e o `featureRegistry` carrega a situação real da funcionalidade
(`com_ressalva`, com a lista de achados). O treinamento não mascara o produto — e
a matriz de rastreabilidade diz exatamente qual conteúdo revisar quando cada
achado for corrigido.
