# Segurança do Agente ICON

> Mesma estrutura de `IWA-SECURITY.md`, adaptada para um agente de
> CONSULTA (nunca canal).

## 1. Least privilege (Client Guard)

`iconScope.js` concede **somente leitura**, em 6 collections: `contratos`, `contrato_aditivos`, `reajustes_contratos`, `planos_assistenciais`, `contratos_documento`, `contratos_documento_versoes`. Deliberadamente AUSENTES: `pacientes`, `clientes` — ICON nunca precisa ler o cadastro completo de paciente/cliente para autorizar acesso a um contrato (a checagem usa o `paciente_id` já presente no próprio registro de `contratos`, nunca uma segunda consulta).

## 2. Duas camadas de autorização, nunca confundidas

| Camada | Pergunta que responde | Onde |
|---|---|---|
| Policy Layer (agent-os-core) | "O agente ICON pode executar esta AÇÃO agora?" (autonomia/kill switch) | `iconFoundation.js::autorizarExecucaoIcon`, chamado a cada invocação real por `executarAcaoDeAgente` |
| Autorização de entidade (`iconAuthorization.js`) | "Esta IDENTIDADE específica pode ver ESTE contrato específico?" | `iconAgent.js`, antes de qualquer dado ser retornado |

A primeira nunca substitui a segunda: um agente autorizado a executar
(Policy Layer OK) ainda pode ser negado por identidade/entidade (registro
específico). É a mesma separação de conceitos de `iwaAuthorization.js`
(canal) vs. Policy Layer, generalizada aqui para dado (registro) vs. ação.

## 3. Matriz de acesso por tipo de identidade

| Tipo de identidade (`isaIdentity.js`) | Acesso a um contrato | Motivo |
|---|---|---|
| ausente / não `CONFIRMADO` | **NEGADO** sempre | ICON nunca revela contrato somente por nome/CPF/telefone/mensagem |
| tipo não reconhecido (`tipoReconhecido:false`) | **NEGADO** sempre | fail-closed |
| `colaborador` / `sistema` | **PERMITIDO** (nível `INTERNO`) | equivalente ao que as próprias API Rules do banco já concedem hoje a qualquer usuário autenticado (`contratos`: `@request.auth.id != ''`) — não é um aumento de acesso |
| `paciente` | **PERMITIDO somente se `contrato.paciente_id === identidade.id`** (nível `PROPRIO`); caso contrário **NEGADO** (acesso cruzado) | `paciente_id` é uma RELATION real e indexada (migration 006) — correspondência confiável, 1 hop |
| `cliente` / `cuidadora` / `profissional` | **NEGADO por padrão** | **achado CONFIRMADO por leitura de schema**: `clientes` (migration 040) não possui NENHUMA relation (FK) para `pacientes`/`contratos` — apenas texto livre (`lead_id`, `parentesco_paciente`); `contratos.cliente_pagador` também é texto livre. Não existe hoje um vínculo indexado e confiável entre uma identidade tipo `cliente` e um contrato específico. Inventar uma correspondência por texto (nome/CPF/telefone) é justamente o que o ICON não pode fazer — por isso a decisão é negar, não aproximar. Fica registrado como pendência de schema, não como bug do ICON |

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

## 5. Identidade de rede compartilhada (limitação conhecida)

Reutilizar `contratosService.js`/`contratoDocumentoService.js` sem
modificação significa que, em produção real, a leitura de REDE (não a
decisão de autorização, que continua correta e no nível do ICON) viaja
autenticada pela conta técnica do **IOPS** (o singleton de
`pocketbaseClientOverride.js`; `@/lib/pocketbaseClient` sempre resolve
para lá, independente de quem importa) — não por uma conta técnica
própria do ICON. É uma característica do mecanismo de alias
(`aliasLoader.mjs`), que se aplica a qualquer Service/Engine real
importado do Agent Runtime (inclusive `escalaEngine`, usado por IESC);
ICON é apenas o primeiro agente a reutilizar um Service que faz IO
PocketBase diretamente. O isolamento de AGENTE (quem pode executar o
quê, `agent-os-core`) continua correto; o que fica em aberto é o
isolamento de IDENTIDADE DE REDE (qual conta técnica de fato assina a
requisição HTTP ao PocketBase). `iconIndex.js` já está preparado com uma
conta técnica própria (`AGENT_ICON_TECH_EMAIL`/`AGENT_ICON_TECH_PASSWORD`,
mesmo padrão de `criarClienteAgente` usado por IESC/IWA) para quando essa
generalização do alias loader for decidida.

## 7. Zero bypass

O gate de entidade (`iconAuthorization.js`) roda DEPOIS do Policy Layer mas SEMPRE ANTES de qualquer dado ser retornado — mesma disciplina de dois níveis adotada pelo IWA.

## 8. Kill switch / rollback

Idêntico ao padrão de IOPS/IESC/IWA: `sincronizarAtivo(false)` desativa ICON imediatamente (em memória) — próxima chamada a `autorizarExecucaoIcon` lança `PolicyDenyError` antes de qualquer tool ser chamada. Nenhum mecanismo próprio: reaproveita o Policy Layer do `agent-os-core`.

## 9. Estado de implementação

Todos os controles de segurança descritos acima estão implementados. Ver
`AUTONOMY-MATRIX.md` §8 para o enquadramento de autonomia do ICON.
