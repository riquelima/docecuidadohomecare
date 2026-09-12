# ICON-SECURITY.md — Segurança do Agente ICON (Missão 015)

> Enunciado, seções 6, 8, 10. Mesma estrutura de `IWA-SECURITY.md`
> (Missão 013/014), adaptada para um agente de CONSULTA (nunca canal).

## 1. Least privilege (Client Guard)

`iconScope.js` concede **somente leitura**, em 6 collections:
`contratos`, `contrato_aditivos`, `reajustes_contratos`,
`planos_assistenciais`, `contratos_documento`, `contratos_documento_versoes`.
Deliberadamente AUSENTES: `pacientes`, `clientes` — ICON nunca precisa ler
o cadastro completo de paciente/cliente para autorizar acesso a um
contrato (a checagem usa o `paciente_id` já presente no próprio registro
de `contratos`, nunca uma segunda consulta). Testado explicitamente
(`iconFoundation.test.js`): `protegerClienteIcon` permite `getOne` em
`contratos` mas rejeita `create` (escrita) e rejeita qualquer leitura em
`pacientes`/`clientes`.

## 2. Duas camadas de autorização, nunca confundidas

| Camada | Pergunta que responde | Onde |
|---|---|---|
| Policy Layer (agent-os-core, Missões 005/007) | "O agente ICON pode executar esta AÇÃO agora?" (autonomia/kill switch) | `iconFoundation.js::autorizarExecucaoIcon`, chamado a cada invocação real por `executarAcaoDeAgente` |
| Autorização de entidade (nova, `iconAuthorization.js`) | "Esta IDENTIDADE específica pode ver ESTE contrato específico?" | `iconAgent.js`, antes de qualquer dado ser retornado |

A primeira nunca substitui a segunda: um agente autorizado a executar
(Policy Layer OK) ainda pode ser negado por identidade/entidade (registro
específico). Mesma separação de conceitos já estabelecida em
`iwaAuthorization.js` (canal) vs. Policy Layer (Missão 014), generalizada
aqui para dado (registro) vs. ação.

## 3. Matriz de acesso por tipo de identidade (achado central desta missão)

| Tipo de identidade (`isaIdentity.js`) | Acesso a um contrato | Motivo |
|---|---|---|
| ausente / não `CONFIRMADO` | **NEGADO** sempre | "ICON nunca deve revelar contrato somente por nome/CPF/telefone/mensagem" (enunciado) |
| tipo não reconhecido (`tipoReconhecido:false`) | **NEGADO** sempre | fail-closed |
| `colaborador` / `sistema` | **PERMITIDO** (nível `INTERNO`) | equivalente ao que as próprias API Rules do banco já concedem hoje a qualquer usuário autenticado (`contratos`: `@request.auth.id != ''`) — não é um aumento de acesso |
| `paciente` | **PERMITIDO somente se `contrato.paciente_id === identidade.id`** (nível `PROPRIO`); caso contrário **NEGADO** (acesso cruzado) | `paciente_id` é uma RELATION real e indexada (migration 006) — correspondência confiável, 1 hop |
| `cliente` / `cuidadora` / `profissional` | **NEGADO por padrão** | **achado CONFIRMADO por leitura de schema**: `clientes` (migration 040) não possui NENHUMA relation (FK) para `pacientes`/`contratos` — apenas texto livre (`lead_id`, `parentesco_paciente`); `contratos.cliente_pagador` também é texto livre. Não existe hoje um vínculo indexado e confiável entre uma identidade tipo `cliente` e um contrato específico. Inventar uma correspondência por texto (nome/CPF/telefone) seria exatamente o que o enunciado proíbe — por isso a decisão é negar, não aproximar. Ver `DECISIONS.md` (pendência de schema, não um bug do ICON) |

Testado exaustivamente em `iconAuthorization.test.js` (12 testes) e
`iconAgent.test.js` (cenários de acesso cruzado/não autorizado em todas as
5 tools).

## 4. Busca (`localizarContratos`) — proteção contra "fishing"

Aceita **somente** `numero` (número do contrato, não sensível) ou
`pacienteId` (id já resolvido) como critério — nunca nome/CPF/telefone
livre. Busca por `numero` é restrita a identidade **interna**
(`colaborador`/`sistema`) — uma identidade externa nunca pode "pescar"
contratos por número parcial. Busca por `pacienteId` de terceiro é negada
mesmo para identidade `paciente` (só pode buscar o PRÓPRIO id). Resultado
com mais de 1 contrato ao buscar por número retorna estado `AMBIGUO`
explícito (nunca escolhe um arbitrariamente, nunca concatena dados de
múltiplos registros sem marcar a ambiguidade).

## 5. Achado de arquitetura — identidade de rede compartilhada (honesto, não um bug novo)

Reutilizar `contratosService.js`/`contratoDocumentoService.js` sem
modificação (enunciado, seção 7: "reutilizar Service/Document API
existentes") significa que, em produção real, a leitura de REDE (não a
decisão de autorização, que continua correta e no nível do ICON) viajaria
autenticada pela conta técnica do **IOPS** (o singleton de
`pocketbaseClientOverride.js`, `@/lib/pocketbaseClient` sempre resolve
para lá, independente de quem importa) — não por uma conta técnica
própria do ICON. Isto **não é uma regressão introduzida por esta
missão**: é uma característica pré-existente do mecanismo de alias
(`aliasLoader.mjs`, Missão 004) que já se aplicava a qualquer Service/
Engine real importado do Agent Runtime (inclusive `escalaEngine`, usado
por IESC) — ICON é apenas o primeiro agente a reutilizar um Service que
faz IO PocketBase diretamente, tornando o achado visível pela primeira
vez. O isolamento de AGENTE (quem pode executar o quê, `agent-os-core`)
continua correto e testado; o que fica registrado como pendência é o
isolamento de IDENTIDADE DE REDE (qual conta técnica de fato assina a
requisição HTTP ao PocketBase). Ver `DECISIONS.md` (pendência nova) —
`iconIndex.js` já está preparado com uma conta técnica própria
(`AGENT_ICON_TECH_EMAIL`/`AGENT_ICON_TECH_PASSWORD`, mesmo padrão de
`criarClienteAgente` usado por IESC/IWA) para quando essa generalização
do alias loader for decidida.

## 6. Auditoria

Cada invocação de ICON via ISA deixa, na trilha de nível ISA
(`isaAudit.js`, inalterado): `correlationId` próprio (`corr:ICON:...`),
`actorId` (`agente:icon`), a tool usada, e o resultado consolidado —
**nunca o conteúdo do contrato** (testado explicitamente em
`iconIsa.e2e.test.js`: `JSON.stringify(auditoria)` não contém o número do
contrato consultado).

## 7. Zero bypass

`autorizarExecucaoIcon()` (Policy Layer) roda a CADA tentativa de
`executarAcaoDeAgente`, antes de qualquer chamada a `chamarTool` — testado
explicitamente: agente inativo (kill switch) ou não registrado nunca
resulta em nenhuma chamada às funções de `iconAgent.js`
(`iconIsaIntegration.test.js`). O gate de entidade
(`iconAuthorization.js`) roda DEPOIS do Policy Layer mas SEMPRE ANTES de
qualquer dado ser retornado — mesma disciplina de dois-níveis já
estabelecida por IWA (Missão 014).

## 8. Kill switch / rollback

Idêntico ao padrão de IOPS/IESC/IWA: `sincronizarAtivo(false)` desativa
ICON imediatamente (em memória) — próxima chamada a `autorizarExecucaoIcon`
lança `PolicyDenyError` antes de qualquer tool ser chamada. Testado em
`iconFoundation.test.js`/`iconIsaIntegration.test.js`. Nenhum mecanismo
novo — reaproveita o Policy Layer já validado desde a Missão 005.

## 9. Estado de implementação

Todos os itens da seção 10 (Segurança) do enunciado implementados e
testados. Ver `AUTONOMY-MATRIX.md` §8 e `DECISIONS.md` para o GATES/
decisão desta missão.
