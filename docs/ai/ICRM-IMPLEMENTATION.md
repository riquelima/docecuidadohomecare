# Implementação do ICRM

## 1. Arquivos do agente

| Arquivo | Papel |
|---|---|
| `apps/agent-runtime/src/icrmScope.js` | Escopo de permissão (5 collections, somente `read`) |
| `apps/agent-runtime/src/icrmAuthorization.js` | Gate de autorização de entidade (3 tipos: lead/estudo_comercial/proposta) |
| `apps/agent-runtime/src/icrmAgent.js` | Núcleo puro — 6 tools, minimização de campos (LGPD) |
| `apps/agent-runtime/src/icrmFoundation.js` | Delegação a `criarFundacaoAgente` (nenhuma foundation própria) |
| `apps/agent-runtime/src/icrmTools.js` | Registro das 6 tools no Tool Registry |
| `apps/agent-runtime/src/icrmIndex.js` | Bootstrap (conta técnica própria, Network Identity, wire dos Services reais) |
| `apps/agent-runtime/src/agentCredentialsCatalog.js` | 5ª entrada do catálogo (ICRM) |

## 2. Por que nenhuma foundation própria

`icrmFoundation.js` delega 100% a `agent-os-core::criarFundacaoAgente` (que aceita `parent`
opcional), exatamente como `iconFoundation.js`/`ipadFoundation.js`. Zero código de
registro/kill-switch/Policy Layer duplicado.

## 3. Por que 3 tipos de entidade, não 1

ICON e IPAD autorizam acesso a UM tipo de entidade cada (`contrato`, `paciente`). O ICRM é o
primeiro agente de domínio cujo escopo real cobre 3 entidades distintas com regras de autorização
DIFERENTES entre si (`lead`/`estudo_comercial` nunca têm PROPRIO externo; `proposta` tem um único
caminho PROPRIO via `paciente_id`). Por isso `autorizarAcessoComercial(identidade, entidade,
tipoEntidade)` recebe um terceiro parâmetro explícito — generalização deliberada de
`autorizarAcessoContrato`/`autorizarAcessoPaciente` (funções de 1 tipo), não uma duplicação de 3
funções quase-idênticas. Ver `ICRM-AUTHORIZATION.md`.

## 4. Ordem de registro das tools

`consultarLead` é registrada primeiro — mesma convenção de `iconTools.js`/`ipadTools.js`: `isaOrchestration.js::escolherToolDeConsulta` escolhe a primeira tool `modo:'read'` quando a ISA roteia genericamente (sem `argsPorAgente` explícito). É a mesma limitação de roteamento genérico que vale para ICON e IPAD, registrada como pendência aberta do orquestrador, não como defeito do ICRM.

## 5. Services reais reutilizados — nenhum novo criado

`leadService.js`/`estudoComercialService.js`/`timelineService.js` exportam funções nomeadas no
topo do módulo — o próprio namespace do `import * as` é injetado diretamente (mesmo padrão de
`ipadIndex.js` para `pacientesService`/`documentoVinculosService`). `proposalsService.js` exporta o
namespace `propostas` explicitamente — usado sozinho, nunca o módulo inteiro (que também contém
`propostaItens`, fora do escopo do agente).

## 6. Zero mudança em arquivos compartilhados

O ICRM não exige alteração em `isaRouting.js`, `isaOrchestration.js`, `isaCore.js`,
`isaIdentity.js` nem em nenhum arquivo do `agent-os-core`. `CRM: 'ICRM'` já faz parte do mapa de
roteamento da fundação.

## 7. Tool de escrita governada

Além das 7 tools de leitura descritas em `ICRM-TOOLS.md`, o ICRM tem uma 8ª tool
(`atualizarObservacoesLead`, `modo: 'write'`), executada contra o PocketBase real e roteável por
linguagem natural. É a única exceção governada ao caráter somente-leitura do agente — ver
`ISA-GOVERNED-WRITE.md`.
