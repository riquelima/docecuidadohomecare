# ENTITY-RESOLUTION-ARCHITECTURE.md — Missão 034 (Entity Resolution Foundation)

## 1. Problema

O primeiro erro real do piloto (`correlationId=pilotcli-1788062935334-m4bixd`, ver
`PILOT-NOTES-034.md`) veio da mensagem `"isa me mostre o status do lead GL003 Lead 002"`,
diagnosticado como `CRITERIO_AUSENTE`: a ISA classificava corretamente a ENTIDADE (`LEAD`)
e a OPERAÇÃO (`STATUS`) e selecionava corretamente a tool (`ICRM.consultarStatusLead`,
Tool Capability Model, Missão 020) — mas **nenhuma etapa do pipeline convertia a
referência de texto livre ("GL003 Lead 002") no `leadId` interno (PocketBase) que essa
tool exige**. `isaEntity.js::classificarEntidades` só detecta a CATEGORIA da entidade
("a palavra 'lead' apareceu"), nunca extrai valores; a NLU (quando ativa) pode
classificar intent/entidade/operação, mas nunca fabrica um ID (ver seção 4).

## 2. Modelo

```
TEXT REFERENCE -> ENTITY TYPE -> RESOLUTION STRATEGY -> MATCHES -> RESOLVED ENTITY ID
"GL003 Lead 002" LEAD busca por `codigo` 1 lead-real-id-002
 (icrmAgent.js::
 localizarLead)
```

Estados finais de uma tentativa de resolução (`isaEntityResolution.js::ESTADOS_RESOLUCAO`):

| Estado | Significado | O que acontece depois |
|---|---|---|
| `RESOLVIDO` | exatamente 1 match | ID injetado em `argsPorAgente`; a tool de NEGÓCIO original (`consultarStatusLead`) é chamada normalmente |
| `NAO_ENCONTRADO` | 0 matches | vira o resultado FINAL do destino (nunca chama a tool de negócio com ID ausente) |
| `AMBIGUO` | >1 match | idem — nunca escolhe arbitrariamente |
| `ACESSO_NEGADO` / `IDENTIDADE_OBRIGATORIA` | autorização de entidade recusou | idem — a resolução em si já passa pela autorização real |
| `NAO_TENTADO` | fora do escopo, argumento já fornecido, ou nenhuma referência extraível | pipeline segue EXATAMENTE como antes desta missão (zero mudança de comportamento) |

`NAO_TENTADO`/`FALHOU`/`RESOLVIDO` acima é a nomenclatura interna do módulo; para o
consumidor da resposta da ISA (`isaResponse.js`) os desfechos de falha aparecem nos
mesmos baldes de sempre (`naoEncontrados`/`ambiguidades`/`negados`/`erros`) — **zero
código novo de classificação**, ver seção 3.

## 3. Onde vive, e por que reaproveita tudo que já existe

Novo módulo: `apps/agent-runtime/src/isa/isaEntityResolution.js`. Nova etapa em
`isaCore.js`: **ETAPA 5.7 — ENTITY RESOLUTION**, entre ROUTING (etapa 5) e AGENT
INVOCATION (etapa 6/7), rodando para AMBOS os caminhos (`decisao` ativo — DIRECT_TOOL —
e o caminho legado sem Decision Engine).

Reaproveitamento explícito (nenhuma peça nova de autorização/classificação foi
inventada):

- **Seleção da tool de localização**: a chamada de resolução reusa
 `isaOrchestration.js::invocarAgentes` com `operacoesDetectadas: ['LOCALIZAR']`
 forçado — o Tool Capability Model (`isaToolSelection.js`, Missão 020) escolhe
 deterministicamente `localizarLead`/`localizarContratos` (nunca um nome de tool
 hardcoded neste módulo).
- **Autorização**: a MESMA cadeia de sempre — `executarAcaoDeAgente` (agent-os-core) ->
 Policy Layer -> autorização de entidade dentro do agente de domínio
 (`icrmAuthorization.js`/`iconAuthorization.js`, via `buscarEAutorizar`). Não existe
 nenhum caminho de código que chame a tool de localização sem essa cadeia.
- **Classificação do resultado**: quando a resolução FALHA (`NAO_ENCONTRADO`/`AMBIGUO`/
 negada), o resultado (já no formato `resultadosInvocacao[i]` de `invocarAgentes`) é
 usado DIRETO como o resultado final daquele destino — `isaResultModel.js::
 classificarNegocio` e `isaResponse.js::consolidarResposta` o classificam sem nenhuma
 alteração de código, porque `localizarLead`/`localizarContratos` já falam o MESMO
 vocabulário (`OK/NAO_ENCONTRADO/AMBIGUO/ACESSO_NEGADO/IDENTIDADE_OBRIGATORIA/
 CRITERIO_AUSENTE/ERRO`) que qualquer outra tool de domínio.
- **Nome do argumento a preencher**: vem de `isaConversationContext.js::
 NOME_ARGUMENTO_POR_TIPO` (Missão 025, agora exportada) — a MESMA tabela que já mapeia
 tipo->nome de argumento para o mecanismo de reúso multi-turn. Um agentId/tipo ausente
 dessa tabela nunca recebe preenchimento (nunca um nome adivinhado).
- **Nunca sobrescreve**: a resolução só é tentada quando o argumento esperado AINDA não
 foi fornecido — nem explicitamente pelo chamador, nem por uma referência de contexto
 multi-turn já aplicada (`isaConversationContext.js::resolverArgsComContexto`, que roda
 na camada de canal ANTES desta etapa). Mesma disciplina de
 `isaOrchestration.js::construirArgsComIdentidade`.

## 4. Extração de referência textual (nunca NLU, nunca LLM)

`isaEntityResolution.js::extrairReferenciaDeTexto` é puramente lexical/determinístico:
localiza o primeiro token com dígito na mensagem, estende o span enquanto os tokens
seguintes tiverem dígito ou forem uma palavra curta puramente alfabética (o "meio" de um
código composto, ex.: "Lead" em "GL003 Lead 002"), normaliza para maiúsculo e junta com
hífen. Cobre tanto a forma falada ("GL003 Lead 002") quanto a forma já no padrão de
`codigo`/`numero` do banco ("GL003-LEAD-002") — mesmo resultado final, confirmado por
amostragem real do PocketBase (ver `ENTITY-RESOLUTION-ICRM.md`).

**A NLU pode informar `intent`/`entidade`/`operação` (Missão 023/024), mas NUNCA um ID**
— nenhuma linha deste módulo lê `structuredRequest`/resultado de NLU. O ID final SEMPRE
vem de uma consulta real ao domínio (`localizarLead`/`localizarContratos`), nunca de
inferência de texto — provado em teste (`isaEntityResolution.test.js`, "entityId vem do
Service real, nunca do texto").

## 5. Auditoria (campo aditivo)

`isaAudit.js::registrarAuditoria` ganhou um campo OPCIONAL/ADITIVO,
`resolucoesEntidade` (default `[]`), seguindo o MESMO padrão de todo campo novo desde a
Missão 020 (`candidatasAmbiguas`, `entidadesDetectadas`, `nluEstado`, etc.) — nenhum
chamador pré-existente é afetado. Cada entrada registra `{tipo, agentId,
referenciaResolvida, estado, entityIdResolvido?}` — a referência JÁ NORMALIZADA (mesma
categoria de identificador técnico que um `leadId`/`contratoId`, já auditados em outros
campos), **nunca o texto livre da mensagem original do usuário**.

## 6. Multi-turn

`isaConversationContext.js::CAMINHOS_EXTRACAO` ganhou duas entradas aditivas
(`ICRM.localizarLead`, `ICON.localizarContratos`) — extraem a referência SOMENTE quando o
resultado tem exatamente 1 elemento (`estado: 'OK'`; `AMBIGUO` nunca produz uma
referência armazenada, por não ter um ID determinável). Isso cobre o caso em que o
usuário pede explicitamente para "localizar" (intent LOCALIZAR direto na mensagem,
tool `localizarLead` escolhida como tool PRINCIPAL, não via o atalho de resolução) — o
resultado flui pelo `resultadosInvocacao` normal e passa a alimentar o reúso multi-turn
igual a qualquer outra tool.

## 7. Integração no pipeline (isaCore.js)

```
ETAPA 5 ROUTING (isaRouting.js::rotear)
ETAPA 5.5 DECISION (opt-in, Missão 022)
ETAPA 5.7 ENTITY RESOLUTION (NOVA, Missão 034) <- resolverEntidadesParaDestinos(...)
ETAPA 6/7 AGENT INVOCATION (invocarAgentes, agora com destinos/args já resolvidos)
ETAPA 8 RESPONSE + AUDIT
```

Ver `ENTITY-RESOLUTION-SECURITY.md` para as garantias de segurança e
`ENTITY-RESOLUTION-ICRM.md` para o inventário de identificadores auditados.
