# Patient Entity Resolution — Decisão Definitiva (Missão 038)

> Estende o design da Missão 037B (`PATIENT ENTITY RESOLUTION DESIGN`, não commitado como arquivo
> próprio — resumo replicado aqui) com a moldura Opção A/B/C exigida pelo enunciado da Missão 038
> (seção 20) e a avaliação obrigatória de `pacientes.codigo` (seção 34). **Nenhum código foi
> alterado** — o campo `pacienteId` continua não-derivável automaticamente pela ISA hoje.

## 1. Evidência de schema (confirmada nesta missão)

 — a collection `pacientes` tem
exatamente os campos `id` (texto aleatório de 15 caracteres, autogerado, não amigável a fala/texto
livre), `nome`, `valor_diario`, `status`, `observacoes`, `data_criacao`, `created`, `updated`.
**Não existe nenhum identificador humano-legível no registro do paciente** — nem CPF, nem código,
nem qualquer campo alternativo. O "nome" visível em relatórios/telas (ex.: "GL002 Paciente 03") é
uma convenção de exibição herdada do contrato vinculado (`GL002-CTR-003`), não um campo do
paciente em si — confirmado na Missão 037B.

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

### Opção B — Derivação via Contrato (design da Missão 037B)

Nunca perguntar "qual paciente" diretamente — resolver `pacienteId` a partir de um `contratoId` já
resolvido (via um novo modo "UNICO"/resultado único de `ICON.consultarContrato`, contra o modo
"LISTA" hoje existente), estendendo `ESTRATEGIAS_DERIVACAO` em `isaWorkflowPreconditions.js` e o
conjunto de destinos que `resolverEntidadesParaWorkflow` alcança em `isaCore.js`.

- **Segurança**: positivo — nunca introduz um identificador novo exposto ao usuário final; reusa a
 cadeia de autorização já existente do ICON (Contratos).
- **UX/operação**: neutro — funciona bem quando o contrato já é conhecido (o caminho mais comum:
 "o plantão do contrato X"), mas não ajuda quando o ponto de entrada da conversa é diretamente
 "o paciente Fulano", sem contrato mencionado.
- **Escopo de mudança**: menor — nenhuma alteração de schema; só orquestração da ISA (arquivos já
 identificados e cobertos por teste na Missão 037B).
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

## 3. Recomendação definitiva

**Combinar B (curto prazo, zero risco de schema) com A (médio prazo, decisão de produto
pendente).** Não são mutuamente exclusivas:

1. **Agora**: implementar a Opção B (Missão 037B) — resolve o caso mais comum (contrato já
 conhecido na conversa) sem tocar em schema, aditiva, BAIXO risco, já desenhada e pronta para
 IMPLEMENT em uma próxima missão de baixo risco.
2. **Decisão de produto pendente**: Opção A (`pacientes.codigo`) resolve o caso que B não cobre
 (entrada direta "o paciente Fulano", sem contrato na conversa) e traz benefício de UX/segurança
 independente da ISA (aparece em telas, relatórios, WhatsApp humano-humano). **Esta missão NÃO
 cria o campo** — é uma alteração de schema em uma collection real de produção
 (`pacientes`), exatamente o tipo de decisão que a seção 33 do enunciado reserva para
 DESIGN+SPECIFICATION+PLAN, nunca para implementação automática. Fica registrada como
 recomendação para aprovação explícita do responsável do projeto.
3. Opção C é descartada — estritamente dominada pela Opção A.

## 4. Rastreabilidade

- Base: Missão 037B (design completo de B, incluindo `ESTRATEGIAS_DERIVACAO` e o modo "UNICO").
- Evidência de schema: `apps/pocketbase/pb_migrations/1781320942_001_created_pacientes.js`.
- Autorização: Missão 038 seção 20 (Opção A/B/C) e seção 34 (avaliação de `pacientes.codigo`,
 explicitamente "nunca criar só para passar em um teste").
- Decisão: `DECISIONS.md` §95 (D-279, D-280) — aguardando aprovação do responsável para Opção A.

## 5. Implementação — Missão 041, Frente C

Opção B (§3.1 acima) foi implementada nesta missão, exatamente como desenhada na Missão 037B e
reafirmada aqui. `ESTRATEGIAS_DERIVACAO` (`isaWorkflowPreconditions.js`) ganhou a entrada
`pacienteId` (origem: `contratoId`, via `ICON.consultarContrato`).

**Generalização real exigida (achado de leitura de código, não previsto no desenho original)**: a
FASE 2 (`resolverPrecondicoesWorkflow`) só sabia lidar com tools de "resultado em lista"
(`campoResultado` é array; RESOLVED exige `length === 1`) — o formato de `localizarPropostasPorLead`
(ICRM). `ICON.consultarContrato` é uma tool de "resultado único" (busca por ID exato — nunca
lista, nunca pode ser ambígua) e, mais importante, usa uma convenção de `ok`/`estado` diferente:
`NAO_ENCONTRADO` e `ACESSO_NEGADO` têm **`dados.ok: false`** (ao contrário das tools de lista do
ICRM, onde `NAO_ENCONTRADO`/`AMBIGUO` têm `dados.ok: true` — são estados de negócio válidos, não
falhas). Classificar usando `dados.ok` (como o modo de lista fazia) teria classificado
incorretamente uma ausência de negócio real (contrato inexistente) como ERRO TÉCNICO — exatamente
o que o enunciado da Missão 041 (Frente O) proíbe. Corrigido classificando por `estado` puro no
novo modo `'UNICO'`, deixando o modo `'LISTA'` byte-a-byte inalterado (zero regressão).

Também descoberto: o roteamento genérico de `invocarAgentes` (`isaToolSelection.js`) seleciona a
tool pela entidade/operação **registradas na tool** (`iconTools.js`: `consultarContrato` é
`{entity:'CONTRATO', operation:'CONSULTAR'}`), nunca pela entidade conceitual que a estratégia
deriva no final (`PACIENTE`). O código original hardcodava `operacoesDetectadas: ['LOCALIZAR']` —
válido apenas por coincidência com o único caso existente (`propostaId`). Generalizado com dois
novos campos por estratégia, `entidadeRoteamento`/`operacaoRoteamento` (usados para o roteamento
real) — distintos de `entidadeDetectada` (semântica de negócio/relatório).

**Zero bypass confirmado por teste**: uma identidade tipo `paciente` só recebe o `pacienteId`
derivado quando o contrato é dela mesma (`iconAuthorization.js::autorizarAcessoContrato`, `nível
PRÓPRIO`); consultar o contrato de outro paciente devolve `UNAUTHORIZED`, nunca vaza o
`pacienteId` de terceiro. O IPAD mantém seu próprio gate de autorização integralmente — este
módulo apenas alimenta um `requiredInput`, nunca substitui nenhuma verificação downstream.

**Arquivos alterados**: `apps/agent-runtime/src/isa/isaWorkflowPreconditions.js` (nova entrada
`pacienteId`; generalização de `resolverPrecondicoesWorkflow` para `modoResultado`
`'LISTA'`/`'UNICO'`); (+6 testes: 5
cobrindo `pacienteId` UNICO — RESOLVED via interno, RESOLVED via identidade própria, NOT_FOUND,
UNAUTHORIZED cross-paciente, UNAUTHORIZED sem identidade — e 1 confirmando que o modo LISTA
permanece idêntico).

**Regressão**: `agent-os-core` inalterado (não tocado nesta frente); `agent-runtime` 113 arquivos
/ 1234 passed + 1 skip (de 113/1228+1 — +6 testes, zero regressão).

**Opção A** (`pacientes.codigo`) permanece pendência de decisão de produto — inalterada por esta
missão.

## 6. Achado — Missão 048, Parte D (confirmação + limite real descoberto)

Investigação de código (nunca assumida) confirma que a Opção B (§5 acima) está de fato
IMPLEMENTED+TESTED, exatamente como a Missão 047 relatou — mas localizada em
`apps/agent-runtime/src/isa/isaWorkflowPreconditions.js` (`ESTRATEGIAS_DERIVACAO.pacienteId`), e
NÃO em `isaEntityResolution.js` (que continua, por desenho deliberado, sem nenhuma entrada para
`PACIENTE` — ver cabeçalho daquele arquivo). Esta seção corrige apenas a localização citada pela
Missão 047, sem contradizer sua conclusão de fundo.

**Limite real descoberto, não previsto no desenho original (relevante para a Missão 048, Parte
F)**: a Opção B só deriva `pacienteId` a partir de um `contratoId` **já disponível** (explícito na
mensagem, ou já resolvido por um turno anterior via `isaConversationContext.js`). Ela NUNCA deriva
`pacienteId` a partir de uma referência textual direta ao paciente (ex.: "o paciente GL002 Paciente
03") pelos dois motivos abaixo, confirmados por leitura de código:

1. `isaEntityResolution.js::RESOLVEDORES` não tem entrada para `PACIENTE` (deliberado, §1 acima —
 "GL002 Paciente 03" é uma convenção de EXIBIÇÃO herdada do contrato vinculado, nunca um campo
 pesquisável do registro do paciente).
2. Mesmo se o texto contivesse um código de contrato reconhecível (ex.: "GL002-CTR-003"), a
 extração textual (`resolverEntidadesParaWorkflow`) só tenta resolver uma entidade quando o
 `agentId` do resolvedor daquele tipo (`CONTRATO` → `ICON`) já está entre os destinos ROTEADOS da
 conversa. Para o workflow `PATIENT_SCALE_COVERAGE_CHAIN` (`requiredAgents: IPAD/IESC/IOPS`),
 ICON nunca é roteado — logo, mesmo um código de contrato explícito no texto não dispararia a
 derivação neste workflow, hoje.

**Conclusão para a Parte F**: o cenário "ISA, verifique se a escala do paciente GL002 Paciente 03
está coberta amanhã..." — referenciando o paciente SOMENTE pelo nome de exibição, sem contrato
mencionado nem contexto multi-turno prévio — não é elegível para execução automática hoje (cairia
em `WORKFLOW_INELIGIBLE`/`PRECONDITION_FAILED` na Fase 1 de `isaWorkflowPreconditions.js`, ANTES de
qualquer invocação a IPAD/IESC/IOPS — comportamento correto e seguro, nunca uma falha técnica
disfarçada). Isto NÃO é um bug: é exatamente a proteção "nunca busca de paciente por
nome/CPF/telefone" funcionando como desenhado. A prova de sandbox da Parte F será conduzida com
`pacienteId` (ou `contratoId`) já resolvido/disponível em `entradaWorkflow` — o mesmo caminho já
testado desde a Missão 041, Frente C — nunca inventando uma nova rota de resolução textual para
`PACIENTE` (proibido pela Parte O do enunciado da Missão 048: nenhum novo motor de resolução de
entidade). Estender a resolução textual para cobrir "paciente citado diretamente, sem contrato" é
exatamente o caso que a Opção A (`pacientes.codigo`, §2/§3 acima) resolveria — permanece pendência
de decisão de produto, agora com uma evidência concreta a mais a favor de sua priorização.
