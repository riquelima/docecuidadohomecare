# VERSIONAMENTO DO CATÁLOGO — Módulo Academia

| Código / Versão / Data | ACAD-VER-001 · 1.0.0 · 28/08/2026 |
|---|---|

Define o que é `VERSAO_CATALOGO`, onde ela é gravada, quando incrementar cada
dígito, o efeito de uma nova versão sobre certificados já emitidos e como tudo
isso se articula com o changelog do treinamento já existente.

Documentos irmãos: [ARQUITETURA.md](ARQUITETURA.md) (`ACAD-ARQ-001`),
[DATA_MODEL.md](DATA_MODEL.md) (`ACAD-DM-001`),
[GOVERNANCA.md](GOVERNANCA.md) (`ACAD-GOV-001`).

---

## 1. `VERSAO_CATALOGO`

```js
// apps/web/src/hooks/useAcademia.js
/** Versão do catálogo gravada junto com progresso/certificado (rastreabilidade). */
export const VERSAO_CATALOGO = '1.0.0';
```

Uma constante, um lugar. É a versão do **catálogo inteiro** —
`lib/academy/catalog/` na sua totalidade: 9 trilhas, 32 cursos, 102 aulas, 9
avaliações e 26 exercícios. Não há versão por aula, por curso nem por trilha.

**Onde está hoje:** no arquivo do hook, não em `lib/academy/`. É o valor exportado
que todos os caminhos de escrita do módulo consomem; registrado aqui como fato,
para quem for procurá-lo saber onde encontrar.

### 1.1 Onde é gravada

| Coleção | Campo | Escrito por | Quando |
|---|---|---|---|
| `academia_progresso` | `versao_conteudo` | `registrarEventoDeAula` | a cada abertura, conclusão ou avanço de vídeo em uma aula |
| `academia_progresso` | `versao_conteudo` | `marcarExercicio` | na autodeclaração de um exercício prático |
| `academia_avaliacao_tentativas` | `versao_avaliacao` | `montarTentativa` | a cada tentativa de avaliação |
| `academia_certificados` | `versao_catalogo` | `montarCertificado` | na emissão do certificado |
| `academia_matriculas` | `versao_catalogo` | `matriculas.garantir` | na matrícula — caminho **ainda não ligado a nenhuma tela** (ver [DATA_MODEL.md](DATA_MODEL.md) §2) |

Existe ainda `academia_conteudo_status.versao_conteudo`, previsto para registrar a
versão declarada ao concluir uma revisão. `conteudoStatus.concluirRevisao` aceita
o parâmetro, mas a tela de administração chama `concluirRevisao(conteudoId, {})`
**sem informá-lo** — hoje esse campo não é preenchido pela aplicação. Está anotado
para não parecer que existe um dado que não existe.

### 1.2 Para que serve — auditoria

A pergunta que a versão responde é sempre a mesma, dois anos depois:

> **"Em que versão do conteúdo esta pessoa foi avaliada?"**

Sem ela, um certificado emitido em 2026 é uma afirmação sobre um conteúdo que já
não existe na forma em que foi estudado. Com ela, três perguntas passam a ter
resposta verificável:

1. **O que a pessoa estudou.** `versao_conteudo` em cada registro de progresso
 marca a versão do material que estava publicada quando a aula foi concluída. Se
 o procedimento do fechamento de Competência mudou na v2.0.0, dá para saber
 quem concluiu aquela aula ainda na v1.x — e, portanto, quem precisa de
 reciclagem.
2. **Sobre o que foi a prova.** `versao_avaliacao` na tentativa: enunciados,
 alternativas e gabarito das 82 questões vivem no catálogo e podem mudar. Uma
 nota 90 só significa algo junto da versão em que foi obtida.
3. **O que o certificado atesta.** `versao_catalogo` é campo **obrigatório** de
 `academia_certificados`, e compõe o índice único `(usuario_id, trilha_id,
 versao_catalogo)`. É o que transforma "certificado da trilha financeira" em
 "certificado da trilha financeira, conteúdo v1.0.0, com estas evidências".

Junto de `evidencias` (aulas concluídas, cursos concluídos, tentativas aprovadas,
exercícios autodeclarados), a versão é o que torna o certificado **auditável** em
vez de apenas afirmativo.

---

## 2. Quando incrementar: MAJOR · MINOR · PATCH

Semântica `MAJOR.MINOR.PATCH`. A pergunta que decide o dígito é sempre:
**o que muda para quem já estudou?**

| Dígito | Critério | Efeito sobre quem já estudou |
|---|---|---|
| **MAJOR** | mudou **o que se ensina** — procedimento, regra, gabarito, estrutura de trilha | **reciclagem exigida**; o certificado da versão anterior deixa de refletir o produto |
| **MINOR** | acrescentou conteúdo **sem alterar** o que já era ensinado | nada a refazer; o material novo fica disponível |
| **PATCH** | corrigiu a forma, não o conteúdo | nada a refazer; ninguém precisa saber |

### 2.1 MAJOR — mudou o procedimento ensinado

Incremente MAJOR (`1.0.0` → `2.0.0`) quando o material passa a ensinar coisa
diferente da que ensinava. Exemplos concretos deste produto:

- **Uma ressalva ativa foi corrigida e o passo a passo mudou.** O changelog do
 treinamento já cataloga esses gatilhos: a correção de `GL002-FIN-001` (P0 do
 valor fixo) altera `TRAIN-FIN-02`, `GUIA-FIN-003`, `VIDEO-FIN-003`, a Jornada
 Financeira e a FAQ 18, e está marcada **"Sim (financeiro)"** na coluna de
 reciclagem. Quem foi certificado com o contorno antigo aprendeu um procedimento
 que já não é o correto.
- **A tela mudou de comportamento.** Bloqueios server-side de paciente inativo ou
 em óbito (`GL002-OPS-002/003`) mudam o que a Operação deve fazer, não como se
 descreve o que ela faz.
- **Gabarito ou nota mínima de uma avaliação mudou.** A régua de aprovação é outra;
 comparar uma nota nova com uma antiga passa a ser inválido.
- **A estrutura da trilha mudou.** Curso removido, curso obrigatório acrescentado,
 exercício obrigatório novo. A definição de "trilha concluída" mudou, e com ela a
 elegibilidade a certificado.
- **Uma feature foi descontinuada** e o conteúdo que a ensinava saiu do currículo.

Toda mudança MAJOR **exige reciclagem** e deve ser registrada com essa marca no
changelog do treinamento (§4).

### 2.2 MINOR — conteúdo novo, aditivo

Incremente MINOR (`1.0.0` → `1.1.0`) quando se acrescenta material sem mudar o que
já se ensinava:

- **Aula nova** dentro de um curso existente, cobrindo um caso que faltava.
- **Curso novo** numa trilha, ou **trilha nova** — por exemplo, a trilha do perfil
 `cuidador`, que hoje recebe só o Onboarding porque o módulo próprio do
 profissional está planejado e não implementado. Quando ele existir, é MINOR
 para quem já estudava, e público novo no changelog.
- **Exercício novo** não obrigatório, ou vídeo finalmente **gravado e publicado**
 (`ready_for_recording` → `publicado`) para um `videoCodigo` que a aula já
 referenciava.
- **Feature nova no `featureRegistry`** com a aula que a ensina.
- **Questões acrescentadas** a uma avaliação sem alterar as existentes nem a nota
 mínima.

Quem já concluiu não precisa refazer nada. O material novo entra na trilha e o
progresso das aulas antigas continua válido — os IDs não mudaram.

### 2.3 PATCH — corrigiu a forma

Incremente PATCH (`1.0.0` → `1.0.1`) quando nada do que se ensina muda:

- **Typo corrigido** no texto de uma aula ou no enunciado de uma questão.
- **Redação melhorada** — a mesma instrução, escrita mais claro.
- **Screenshot recapturado** porque a tela ganhou um ajuste visual que não altera
 o procedimento.
- **Metadado corrigido**: duração declarada de uma aula, nível, título de módulo.
- **Bloco `dica` acrescentado** que reforça uma boa prática já ensinada.

Ninguém precisa ser avisado, ninguém refaz nada.

### 2.4 O caso de fronteira

Quando estiver em dúvida entre MINOR e MAJOR, a pergunta decisiva é:
**alguém que estudou a versão anterior faria hoje a coisa errada?**

Se sim, é MAJOR — mesmo que a mudança pareça pequena. Um único passo invertido num
fechamento de Competência é MAJOR; uma aula inteira nova sobre um relatório que
ninguém era obrigado a usar é MINOR.

### 2.5 Como incrementar

1. Altere `VERSAO_CATALOGO` em `apps/web/src/hooks/useAcademia.js`.
2. No **mesmo pull request** do conteúdo alterado — a versão e o conteúdo que ela
 nomeia precisam entrar juntos, senão registros passam a ser gravados com uma
 versão que não corresponde ao que está publicado.
3. Registre no changelog do treinamento (§4), marcando **"reciclagem exigida"**
 quando for MAJOR.
4. Se a mudança nasceu de uma correção do produto, feche o ciclo da fila de
 revisão: [GOVERNANCA.md](GOVERNANCA.md) §4.3.

---

## 3. Efeito de uma nova versão sobre certificados já emitidos

### 3.1 O que **não** acontece

Uma nova `VERSAO_CATALOGO` **não invalida, não revoga e não expira** nenhum
certificado já emitido. Não existe rotina que percorra `academia_certificados` ao
subir a versão. O registro antigo continua exatamente como foi gravado, com o seu
`versao_catalogo`, o seu `valido_ate` e as suas `evidencias`.

Isso é intencional: o certificado é um **registro histórico** do que a pessoa
cumpriu, quando cumpriu, sobre qual conteúdo. Reescrevê-lo retroativamente
destruiria a própria evidência que ele existe para guardar — e a coleção é
append-only para o titular justamente por isso (`update` e `delete` só admin).

### 3.2 O que acontece

**A emissão volta a ser possível.** Duas defesas guardam a idempotência da emissão,
e ambas incluem a versão:

- o índice único `idx_acad_cert_vigente` sobre `(usuario_id, trilha_id,
 versao_catalogo)` — duas emissões concorrentes da mesma trilha, na mesma versão,
 não duplicam;
- a verificação no hook, antes de montar:
 `certificados.find(c => c.trilha_id === trilhaId && c.versao_catalogo === VERSAO_CATALOGO)`.

Enquanto a versão não muda, uma segunda emissão devolve `{ emitido: false, jaExiste }`
e a tela informa *"Você já possui um certificado desta trilha para a versão atual
do catálogo."*. **Assim que `VERSAO_CATALOGO` muda, o par volta a ser emissível** —
e o aluno que refizer o que a nova versão exige recebe um segundo certificado, com
código próprio, apontando para a nova versão. Os dois convivem: o histórico mostra
o que foi certificado em cada versão.

### 3.3 Validade de 12 meses

```js
// lib/academy/certificationEngine.js
export const VALIDADE_MESES = 12;
valido_ate: somarMeses(emitidoEmISO, VALIDADE_MESES)
```

A validade é **independente da versão do catálogo**: conta a partir de
`emitido_em`, sempre 12 meses. Uma trilha certificada hoje vale até 28/08/2027,
tenha o catálogo mudado ou não nesse intervalo.

**Divergência a resolver.** O comentário de `VALIDADE_MESES` descreve a regra como
"reciclagem anual" e remete a `docs/treinamento/CURRICULO.md §Reciclagem` — mas
esse documento recomenda reciclagem **semestral** (reler as jornadas do perfil e
refazer o quiz da trilha), com reciclagem **obrigatória imediata** quando o
changelog marcar o módulo como *"reciclagem exigida"*. Os dois números convivem
sem conflito operacional — 12 meses é a **validade do certificado**, 6 meses é a
**recomendação de estudo** —, mas o comentário do código sugere que são a mesma
coisa. Registrado para que a próxima revisão alinhe o texto, não o valor.

`somarMeses` opera em UTC e devolve `null` para entrada inválida — a verificação de
tipo antes da coerção existe porque `new Date(null)` **não** é *Invalid Date*: o
`null` vira `1970-01-01`, e uma data de emissão ausente gerava, em silêncio, um
certificado **nascido expirado** (achado corrigido em 28/08/2026, coberto em
`__tests__/certificationEngine.test.js`).

### 3.4 Como a expiração é determinada

```js
export const estaExpirado = (certificado, agoraISO) => {
 if (!certificado?.valido_ate) return false;
 return new Date(certificado.valido_ate).getTime < new Date(agoraISO).getTime;
};
```

A situação exibida é **derivada, não lida do campo**, e a precedência é explícita
em `AcademiaCertificadosPage`:

1. `status === 'revogado'` no registro **vence tudo** — revogação é ato
 administrativo (`update` só admin).
2. Caso contrário, vale a **data**: `certificadoVigente(trilhaId)` devolve o
 certificado mais recente da trilha se `!estaExpirado(c, agora)`. Um registro
 gravado como `vigente` há treze meses aparece como **Expirado**.
3. Certificado expirado **continua listado**. O histórico é a evidência de que a
 trilha foi cumprida; o que muda é o rótulo.

**Consequência honesta a registrar:** o campo `status` do banco continua `vigente`
mesmo depois de a data passar — não existe rotina que o atualize para `expirado`.
A expiração é calculada na leitura. Isso afeta uma contagem:
`estatisticas.resumo` conta `status = "vigente"` diretamente na coleção e,
portanto, inclui certificados já vencidos pela data. O KPI *"Certificados válidos"*
da tela de administração declara de onde veio o número, e a aba **Progresso da
equipe** recalcula sobre a lista real. Se um dia a expiração precisar existir como
estado no banco, o caminho natural é um hook PocketBase agendado — não um cálculo
no cliente.

### 3.5 O que a nova versão exige na prática

| Tipo de incremento | Certificado da versão anterior | O que se espera do titular |
|---|---|---|
| **PATCH** | intacto e vigente | nada |
| **MINOR** | intacto e vigente | nada; o conteúdo novo fica disponível |
| **MAJOR** | intacto, **mas defasado** | **reciclagem**: refazer o que mudou e emitir novo certificado na versão nova |

O sistema **não bloqueia** ninguém por ter certificado de versão antiga. Quem
cobra a reciclagem é a governança do treinamento, com base na marca **"reciclagem
exigida"** do changelog e no relatório da aba *Progresso da equipe*. Esta é uma
limitação declarada, não um esquecimento: não existe hoje alerta automático de
"seu certificado é de uma versão anterior".

---

## 4. Relação com

### 4.1 Dois artefatos, uma verdade

O treinamento existe em duas formas, produzidas na mesma auditoria:

| | Material em Markdown | Catálogo em código |
|---|---|---|
| **Onde** | `docs/treinamento/` | `apps/web/src/lib/academy/catalog/` |
| **O que é** | trilhas, guias, roteiros de vídeo, exercícios, quizzes, jornadas, FAQ, glossário | a transcrição navegável desse material dentro do produto |
| **Versão** | `[1.0.0] — 21/08/2026`, em `changelog/CHANGELOG.md` | `VERSAO_CATALOGO = '1.0.0'` |
| **Changelog** | | o mesmo arquivo |

As duas começam em **1.0.0 por construção**: os arquivos do catálogo declaram, nos
seus cabeçalhos, que enunciados, gabaritos, tarefas e critérios são transcrição do
material auditado de 21/08/2026, "sem reescrita". `avaliacoes.js` e `exercicios.js`
nomeiam os documentos de origem (`AVAL-*`, `EX-*`) e os códigos preservados.

**A regra é manter as duas em passo.** Uma mudança de conteúdo altera os dois
lados e recebe **um único número**, registrado no changelog. Dois números
divergindo significaria que o aluno lê no produto uma coisa e a documentação
afirma outra — exatamente o problema que a governança existe para evitar.

### 4.2 O changelog é a fonte da reciclagem

O cabeçalho do changelog já estabelece a regra que este documento adota:

> Marque **"reciclagem exigida"** quando a mudança alterar procedimento já
> ensinado.

É a mesma linha divisória do **MAJOR** (§2.1). Na prática: se a entrada do
changelog diz "reciclagem exigida", `VERSAO_CATALOGO` sobe de MAJOR. Se não diz,
é MINOR ou PATCH.

### 4.3 O changelog já prevê os gatilhos

A versão 1.0.0 do changelog fecha com a tabela **"Gatilhos de atualização já
conhecidos (para a v1.1)"** — evento no sistema → materiais a atualizar →
reciclagem sim/não. Ela é o insumo direto da fila de revisão da Academia:

| Evento no sistema | Reciclagem? | Efeito em `VERSAO_CATALOGO` |
|---|---|---|
| Correção `GL002-FIN-001` (P0 valor fixo) | **Sim (financeiro)** | MAJOR |
| Correção `GL002-FIN-003` (vencimento na geração) | Sim (financeiro) | MAJOR |
| Correção `GL002-SEC-002` (sessão expirada) | Não | MINOR ou PATCH |
| Correções de Alertas (`ALT-001/002/003/004`) | Sim (operação) | MAJOR |
| Bloqueios server-side de inativo/óbito (`OPS-002/003`) | Sim (operação) | MAJOR |
| Módulo do profissional (`cuidador`) lançado | Sim (novo público) | MINOR (conteúdo novo) com trilha nova |
| Go-Live em produção | Não | PATCH |

### 4.4 O ciclo completo, de ponta a ponta

```
 1. o produto muda
 (defeito corrigido, tela alterada, feature descontinuada)
 │
 ▼
 2. consulta-se MATRIZ_RASTREABILIDADE.md
 achado / Feature ID → conteúdo afetado
 │
 ▼
 3. /academia/admin → aba Conteúdo → "Marcar para revisão"
 (motivo + features afetadas) [GOVERNANCA.md §4.2]
 → conteúdo vira `outdated`, entra na fila,
 aluno passa a ver o aviso
 │
 ▼
 4. PR reescrevendo o conteúdo em lib/academy/catalog/
 + incremento de VERSAO_CATALOGO no mesmo PR [§2.5]
 │
 ▼
 5. deploy
 │
 ▼
 6. /academia/admin → aba Revisão pendente → "Concluir revisão"
 → volta a `published`, grava `revisado_em` [GOVERNANCA.md §4.3]
 │
 ▼
 7. entrada em docs/treinamento/changelog/CHANGELOG.md
 com "reciclagem exigida" quando MAJOR [§4.2]
 │
 ▼
 8. novos registros de progresso, tentativa e certificado
 passam a nascer com a versão nova [§1.1]
 — e a trilha volta a ser certificável para quem
 já tinha certificado da versão anterior [§3.2]
```

Cada passo tem um artefato verificável: a matriz, o registro em
`academia_conteudo_status`, o PR, a entrada no changelog e o campo de versão no
próprio dado do aluno. É esse encadeamento que permite responder, dois anos
depois, o que a pessoa estudou, sobre o que foi avaliada e por quê o material está
hoje diferente do que ela viu.
