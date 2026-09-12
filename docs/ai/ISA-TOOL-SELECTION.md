# ISA-TOOL-SELECTION.md — Seleção Determinística de Tool (Missão 020)

> **NOVO.** Código: `apps/agent-runtime/src/isa/isaToolSelection.js`. Testes:
> (17), `isaToolSelectionAgentesReais.test.js`
> (18, regressão nomeada por tool real de ICON/IPAD/ICRM). Resolve PD-49 (Missão 019). Ver
> `TOOL-CAPABILITY-MODEL.md` para o metadado que este módulo consome, e `ISA-ORCHESTRATION.md` §2
> para como `isaOrchestration.js::invocarAgentes` o invoca.

## 1. Contrato

```js
selecionarToolPorCapability(agentId, { intent, entidades = [], operacoes = [] })
// -> { status, tool?, motivo?, candidatas?, modoSelecao? }
```

**Nunca lança.** Toda ambiguidade ou ausência de correspondência é um estado explícito
(`STATUS_SELECAO`), nunca uma exceção nem uma escolha arbitrária (enunciado seções 4/5).

| `STATUS_SELECAO` | Significado |
|---|---|
| `SELECIONADA` | Uma única tool candidata — `tool` traz o nome; `modoSelecao` documenta COMO (`LEGADO`/`CAPABILITY`/`CAPABILITY_PADRAO`) |
| `NEEDS_CLARIFICATION` | Mais de uma tool plausível, nenhuma desambiguação possível — `candidatas` traz os nomes, nunca uma escolha arbitrária |
| `TOOL_NAO_IMPLEMENTADO` | Intent/entidade reconhecidos, mas nenhuma tool do agente os atende — nunca executa a primeira tool disponível |
| `SEM_TOOL_DISPONIVEL` | O agente não tem NENHUMA tool no Tool Registry |

## 2. Algoritmo, passo a passo

1. **Zero tools do agente** → `SEM_TOOL_DISPONIVEL`.
2. **Nenhuma tool do agente declara `entity`** (agente "legado", sem Tool Capability Model — hoje:
 IOPS/IESC via `engineTools.js`) → cai em `escolherToolLegado`, cópia byte-a-byte do antigo
 `isaOrchestration.js::escolherToolDeConsulta` (prefere `modo:'read'`, senão a primeira
 registrada) → `SELECIONADA`/`modoSelecao:'LEGADO'`. **Zero mudança de comportamento** para esses
 agentes (enunciado seção 12).
3. **Filtro por intent** — só aplicado quando `intent` é verdadeiro E diferente de `'DESCONHECIDA'`
 (`isaIntent.js::INTENCOES.DESCONHECIDA`). Esta exceção é deliberada: uma mensagem terse, sem
 nenhum verbo reconhecido pelo catálogo exato de `isaIntent.js` (ex.: inflexões como "mostre"/
 "consulte", que não casam com "mostrar"/"consultar" por exigirem word-boundary exato), não deve
 virar `TOOL_NAO_IMPLEMENTADO` só por isso — a entidade sozinha já é sinal suficiente na maioria
 dos casos reais.
4. **Filtro por entidade** — só aplicado quando `entidades` não é vazio. Cada tool candidata precisa
 ter `entity` presente em `entidades`.
5. **Zero candidatas restantes** → `TOOL_NAO_IMPLEMENTADO` (nunca a primeira tool disponível,
 enunciado seção 5).
6. **Exatamente uma candidata** → `SELECIONADA`/`modoSelecao:'CAPABILITY'`.
7. **Mais de uma candidata** (mesma entidade, tools diferentes — ex.: `consultarLead` x
 `localizarLead` x `consultarStatusLead`, todas `entity:'LEAD'`) → desambiguação por operação:
 a. Filtra candidatas cuja `operation` esteja em `operacoes` (detectadas na mensagem). Exatamente
 uma → `SELECIONADA`/`modoSelecao:'CAPABILITY'`.
 b. Nenhuma operação detectada bateu (ou nenhuma foi detectada) → tenta a candidata cuja
 `operation` é o padrão (`'CONSULTAR'`). Exatamente uma → `SELECIONADA`/
 `modoSelecao:'CAPABILITY_PADRAO'`.
 c. Ainda ambíguo → `NEEDS_CLARIFICATION`, `candidatas` com os nomes de todas as tools ainda
 plausíveis (nunca uma escolha arbitrária — enunciado seção 4).

## 3. Exemplos reais (enunciado seção 3, com as tools de fato registradas)

| Mensagem (ilustrativa) | intent | entidades | operações | Resultado |
|---|---|---|---|---|
| "quero consultar o lead" | `CONSULTAR` | `[LEAD]` | `[]` | `consultarLead` (padrão) |
| "localizar o lead pelo código" | `DESCONHECIDA` (verbo não catalogado) | `[LEAD]` | `[LOCALIZAR]` | `localizarLead` |
| "qual o status desse lead?" | `CONSULTAR` | `[LEAD]` | `[STATUS]` | `consultarStatusLead` |
| "consultar o contrato" | `CONSULTAR` | `[CONTRATO]` | `[]` | `consultarContrato` (padrão) |
| "quais as pendências documentais do contrato?" | `CONSULTAR` | `[CONTRATO]` | `[PENDENCIAS_DOCUMENTAIS, PENDENCIAS]`* | `consultarPendenciasDocumentais` |
| "ver dados do paciente" | `CONSULTAR` | `[PACIENTE]` | `[]` | `consultarPaciente` (padrão) |
| "mostre a proposta e o contrato" | `DESCONHECIDA` ("mostre" não casa com "mostrar") | `[PROPOSTA, CONTRATO]` | `[]` | ICRM→`consultarProposta`, ICON→`consultarContrato` (cada domínio filtra pela SUA entidade, ver `MULTIAGENT-ROUTING.md`) |

\* `isaOperation.js::classificarOperacoes` retorna as DUAS porque "pendencias" é substring de
"pendencias documentais" — inofensivo aqui porque só o ICON tem uma tool com
`operation:'PENDENCIAS_DOCUMENTAIS'`, então o filtro por operação (`porOperacaoDetectada`) ainda
resolve para uma única candidata.

## 4. O que este módulo NUNCA faz

- **Nunca decide autorização.** A seleção de tool é um passo PURAMENTE sintático, sempre executado
 ANTES de `executarAcaoDeAgente` (Policy Layer → Permission → Tool). Mesmo a tool perfeitamente
 identificada ainda passa pelos gates existentes, inalterados (enunciado seção 7) — ver
 `ISA-ORCHESTRATION.md` §2 para a prova arquitetural de que isso é garantido por construção (a
 Policy Layer só é chamada DEPOIS que o nome da tool já foi determinado).
- **Nunca altera identidade** (`agentId`/`actorId`/`correlationId`/Network Identity) — a seleção
 recebe `intent`/`entidades`/`operacoes`, nunca identidade; a propagação automática de
 `identidade` (Missão 016, `construirArgsComIdentidade`) continua acontecendo DEPOIS da seleção,
 em `isaOrchestration.js`, byte-a-byte igual.
- **Nunca inventa uma entidade/operação sem tool real correspondente** — todo código de
 `isaEntity.js`/`isaOperation.js` existe porque há, hoje, pelo menos uma tool real que o declara
 (ver `TOOL-CAPABILITY-MODEL.md` §4-5).

## 5. Ativação — opt-in explícito, nunca automático para chamadores antigos

`isaOrchestration.js::invocarAgentes` só usa este módulo quando o chamador passa
`opts.entidadesDetectadas` como um **array, mesmo vazio** — o sinal de que uma classificação REAL
foi tentada (`isaCore.js`, sempre). Todo chamador pré-existente de `invocarAgentes` que não passa
esse campo (todos os testes de integração anteriores a esta missão) continua usando
`escolherToolDeConsulta`/modo legado, comportamento bit-a-bit idêntico. Ver `ISA-ORCHESTRATION.md`
§2 para o detalhe da ativação.
