# Patient Entity Resolution

> Como a ISA chega a um `pacienteId`, e por que ela nunca busca paciente por nome, CPF ou telefone.
> Inclui a avaliação formal das três opções de identificador e a decisão em vigor.

## 1. Evidência de schema

Pela migration `apps/pocketbase/pb_migrations/1781320942_001_created_pacientes.js`, a collection
`pacientes` tem exatamente os campos `id` (texto aleatório de 15 caracteres, autogerado, não
amigável a fala/texto livre), `nome`, `valor_diario`, `status`, `observacoes`, `data_criacao`,
`created`, `updated`. **Não existe nenhum identificador humano-legível no registro do paciente** —
nem CPF, nem código, nem qualquer campo alternativo. O "nome" visível em relatórios/telas (ex.:
"GL002 Paciente 03") é uma convenção de exibição herdada do contrato vinculado (`GL002-CTR-003`),
não um campo do paciente em si.

## 2. As três opções (avaliação formal)

### Opção A — Identificador operacional não-PII (`pacientes.codigo`)

Criar um campo `codigo` (ex.: sequencial ou baseado em código do contrato) na collection
`pacientes`, gerado no cadastro, exibido em telas/relatórios/WhatsApp como forma curta e falável de
referenciar o paciente sem expor nome completo (PII) em canais menos seguros.

- **Segurança**: positivo — reduz exposição de PII em logs/mensagens comparado a usar o nome completo.
- **UX/operação**: positivo — mais curto e memorizável que o `id` de 15 caracteres; falável por
 telefone/WhatsApp de forma mais confiável que um nome completo (ambiguidade de homônimos).
- **WhatsApp/integração**: positivo — dá à ISA algo que um cuidador/responsável pode digitar ou
 falar (ex.: "paciente P0231") que se resolve deterministicamente, sem depender do LLM adivinhar.
- **Auditoria**: neutro/positivo — um código estável facilita correlação em trilhas de auditoria
 sem re-expor nome a cada linha de log.
- **Second Brain/escalabilidade**: positivo — chave estável e curta é mais barata de indexar e
 comparar do que texto livre de nome.
- **Custo**: uma migration aditiva (`ALTER` de collection) + backfill dos pacientes existentes +
 ajuste de telas que já exibem paciente (impacto de UI real, não zero).

### Opção B — Derivação via Contrato

Nunca perguntar "qual paciente" diretamente — resolver `pacienteId` a partir de um `contratoId` já
resolvido (via um modo "UNICO"/resultado único de `ICON.consultarContrato`, contra o modo
"LISTA"), estendendo `ESTRATEGIAS_DERIVACAO` em `isaWorkflowPreconditions.js` e o conjunto de
destinos que `resolverEntidadesParaWorkflow` alcança em `isaCore.js`.

- **Segurança**: positivo — nunca introduz um identificador novo exposto ao usuário final; reusa a
 cadeia de autorização já existente do ICON (Contratos).
- **UX/operação**: neutro — funciona bem quando o contrato já é conhecido (o caminho mais comum:
 "o plantão do contrato X"), mas não ajuda quando o ponto de entrada da conversa é diretamente
 "o paciente Fulano", sem contrato mencionado.
- **Escopo de mudança**: menor — nenhuma alteração de schema; só orquestração da ISA.
- **Risco**: BAIXO — aditivo, não altera nenhum contrato de dado existente.

### Opção C — Outro identificador seguro (ex.: hash/correlação interna)

Gerar um identificador derivado (ex.: hash curto de `id`) apenas para uso em mensageria, sem
alterar a collection `pacientes` diretamente (ex.: tabela de mapeamento externa).

- **Segurança**: neutro — resolve a mesma exposição de PII que a Opção A, mas com uma camada extra
 de indireção (tabela de mapeamento) que precisa ser mantida consistente e sincronizada.
- **Complexidade**: maior que A pelo mesmo benefício — duas fontes de verdade (paciente + mapa) em
 vez de um campo no próprio registro.
- **Avaliação**: dominada pela Opção A (mesmo benefício, menor custo de manutenção) sempre que um
 campo direto na collection for aceitável — o que é o caso aqui (não há razão regulatória para
 manter o identificador fora da collection).

## 3. Decisão

**B (em vigor) combinada com A (decisão de produto pendente).** Não são mutuamente exclusivas:

1. A Opção B está implementada (§5) — resolve o caso mais comum (contrato já conhecido na conversa)
 sem tocar em schema.
2. **Decisão de produto pendente**: a Opção A (`pacientes.codigo`) resolve o caso que B não cobre
 (entrada direta "o paciente Fulano", sem contrato na conversa) e traz benefício de UX/segurança
 independente da ISA (aparece em telas, relatórios, WhatsApp humano-humano). **O campo não
 existe** — criá-lo é alteração de schema em uma collection real de produção (`pacientes`), o tipo
 de decisão que exige aprovação explícita do responsável do projeto, nunca implementação
 automática.
3. A Opção C está descartada — estritamente dominada pela Opção A.

Registro da decisão: `DECISIONS.md` §95 (D-279, D-280) — Opção A aguardando aprovação do
responsável.

## 4. Implementação da Opção B

`ESTRATEGIAS_DERIVACAO` (`isaWorkflowPreconditions.js`) tem a entrada `pacienteId` (origem:
`contratoId`, via `ICON.consultarContrato`).

**Generalização exigida por essa entrada**: a FASE 2 (`resolverPrecondicoesWorkflow`) só sabia
lidar com tools de "resultado em lista" (`campoResultado` é array; RESOLVED exige `length === 1`) —
o formato de `localizarPropostasPorLead` (ICRM). `ICON.consultarContrato` é uma tool de "resultado
único" (busca por ID exato — nunca lista, nunca pode ser ambígua) e, mais importante, usa uma
convenção de `ok`/`estado` diferente: `NAO_ENCONTRADO` e `ACESSO_NEGADO` têm **`dados.ok: false`**
(ao contrário das tools de lista do ICRM, onde `NAO_ENCONTRADO`/`AMBIGUO` têm `dados.ok: true` —
são estados de negócio válidos, não falhas). Classificar usando `dados.ok` (como o modo de lista
faz) classificaria incorretamente uma ausência de negócio real (contrato inexistente) como ERRO
TÉCNICO. Por isso o modo `'UNICO'` classifica por `estado` puro, deixando o modo `'LISTA'`
inalterado.

Um segundo ponto de generalização: o roteamento genérico de `invocarAgentes`
(`isaToolSelection.js`) seleciona a tool pela entidade/operação **registradas na tool**
(`iconTools.js`: `consultarContrato` é `{entity:'CONTRATO', operation:'CONSULTAR'}`), nunca pela
entidade conceitual que a estratégia deriva no final (`PACIENTE`). Hardcodar
`operacoesDetectadas: ['LOCALIZAR']` só funcionaria por coincidência com o caso `propostaId`. Por
isso cada estratégia declara `entidadeRoteamento`/`operacaoRoteamento` (usados para o roteamento
real), distintos de `entidadeDetectada` (semântica de negócio/relatório).

**Zero bypass**: uma identidade tipo `paciente` só recebe o `pacienteId` derivado quando o contrato
é dela mesma (`iconAuthorization.js::autorizarAcessoContrato`, nível `PRÓPRIO`); consultar o
contrato de outro paciente devolve `UNAUTHORIZED`, nunca vaza o `pacienteId` de terceiro. O IPAD
mantém seu próprio gate de autorização integralmente — este módulo apenas alimenta um
`requiredInput`, nunca substitui nenhuma verificação downstream.

**Onde vive**: `apps/agent-runtime/src/isa/isaWorkflowPreconditions.js` — a entrada `pacienteId` e
a generalização de `resolverPrecondicoesWorkflow` para `modoResultado` `'LISTA'`/`'UNICO'`.

## 5. Limite conhecido da Opção B

A Opção B está em `isaWorkflowPreconditions.js` (`ESTRATEGIAS_DERIVACAO.pacienteId`), e **não** em
`isaEntityResolution.js`, que continua, por desenho deliberado, sem nenhuma entrada para `PACIENTE`
— ver o cabeçalho daquele arquivo.

A Opção B só deriva `pacienteId` a partir de um `contratoId` **já disponível** (explícito na
mensagem, ou já resolvido por um turno anterior via `isaConversationContext.js`). Ela NUNCA deriva
`pacienteId` a partir de uma referência textual direta ao paciente (ex.: "o paciente GL002 Paciente
03"), por dois motivos:

1. `isaEntityResolution.js::RESOLVEDORES` não tem entrada para `PACIENTE` (deliberado, §1 —
 "GL002 Paciente 03" é uma convenção de EXIBIÇÃO herdada do contrato vinculado, nunca um campo
 pesquisável do registro do paciente).
2. Mesmo se o texto contivesse um código de contrato reconhecível (ex.: "GL002-CTR-003"), a
 extração textual (`resolverEntidadesParaWorkflow`) só tenta resolver uma entidade quando o
 `agentId` do resolvedor daquele tipo (`CONTRATO` → `ICON`) já está entre os destinos ROTEADOS da
 conversa. Para o workflow `PATIENT_SCALE_COVERAGE_CHAIN` (`requiredAgents: IPAD/IESC/IOPS`),
 ICON nunca é roteado — logo, mesmo um código de contrato explícito no texto não dispara a
 derivação nesse workflow.

**Consequência prática**: "ISA, verifique se a escala do paciente GL002 Paciente 03 está coberta
amanhã..." — referenciando o paciente SOMENTE pelo nome de exibição, sem contrato mencionado nem
contexto multi-turno prévio — não é elegível para execução automática: cai em
`WORKFLOW_INELIGIBLE`/`PRECONDITION_FAILED` na Fase 1 de `isaWorkflowPreconditions.js`, ANTES de
qualquer invocação a IPAD/IESC/IOPS. Isto NÃO é um bug: é exatamente a proteção "nunca busca de
paciente por nome/CPF/telefone" funcionando como desenhado. O caminho suportado é `pacienteId` (ou
`contratoId`) já resolvido/disponível em `entradaWorkflow`. Estender a resolução textual para
cobrir "paciente citado diretamente, sem contrato" é exatamente o que a Opção A
(`pacientes.codigo`, §2/§3) resolveria — mais uma evidência concreta a favor de priorizá-la.
