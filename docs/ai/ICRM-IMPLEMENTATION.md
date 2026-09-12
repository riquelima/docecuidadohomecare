# ICRM-IMPLEMENTATION.md — Missão 019 (ICRM Foundation)

## 1. Arquivos criados

| Arquivo | Papel |
|---|---|
| `apps/agent-runtime/src/icrmScope.js` | Escopo de permissão (5 collections, somente `read`) |
| `apps/agent-runtime/src/icrmAuthorization.js` | Gate de autorização de entidade (3 tipos: lead/estudo_comercial/proposta) |
| `apps/agent-runtime/src/icrmAgent.js` | Núcleo puro — 6 tools, minimização de campos (LGPD) |
| `apps/agent-runtime/src/icrmFoundation.js` | Delegação a `criarFundacaoAgente` (nenhuma foundation própria) |
| `apps/agent-runtime/src/icrmTools.js` | Registro das 6 tools no Tool Registry |
| `apps/agent-runtime/src/icrmIndex.js` | Bootstrap (conta técnica própria, Network Identity, wire dos Services reais) |
| `apps/agent-runtime/src/agentCredentialsCatalog.js` (modificado) | 5ª entrada do catálogo (ICRM) |

## 2. Por que nenhuma foundation própria

Enunciado, seção 2: "Usar `criarFundacaoAgente`. Não criar foundation específica." —
`icrmFoundation.js` delega 100% a `agent-os-core::criarFundacaoAgente` (Missão 016, estendida na
Missão 017 para `parent` opcional), exatamente como `iconFoundation.js`/`ipadFoundation.js`. Zero
código de registro/kill-switch/Policy Layer duplicado.

## 3. Por que 3 tipos de entidade, não 1

ICON e IPAD autorizam acesso a UM tipo de entidade cada (`contrato`, `paciente`). O ICRM é o
primeiro agente de domínio cujo escopo real cobre 3 entidades distintas com regras de autorização
DIFERENTES entre si (`lead`/`estudo_comercial` nunca têm PROPRIO externo; `proposta` tem um único
caminho PROPRIO via `paciente_id`). Por isso `autorizarAcessoComercial(identidade, entidade,
tipoEntidade)` recebe um terceiro parâmetro explícito — generalização deliberada de
`autorizarAcessoContrato`/`autorizarAcessoPaciente` (funções de 1 tipo), não uma duplicação de 3
funções quase-idênticas. Ver `ICRM-AUTHORIZATION.md`.

## 4. Ordem de registro das tools

`consultarLead` é registrada primeiro — mesma convenção de `iconTools.js`/`ipadTools.js`:
`isaOrchestration.js::escolherToolDeConsulta` escolhe a primeira tool `modo:'read'` quando a ISA
roteia genericamente (sem `argsPorAgente` explícito). **Achado confirmado por teste** (ver
`icrmIsa.e2e.test.js`): isso significa que o roteamento GENÉRICO do domínio CRM sempre invoca
`consultarLead`, independentemente do texto da mensagem mencionar proposta/estudo comercial — as
demais 5 tools são alcançáveis apenas por chamada explícita (`chamarTool`/`executarAcaoDeAgente`).
Esta é a MESMA limitação já presente (e nunca corrigida) para ICON/IPAD, cujos testes E2E também
exercitam só a tool primária — registrada aqui como achado, não uma regressão desta missão (ver
`DECISIONS.md`, nova pendência PD-49).

## 5. Services reais reutilizados — nenhum novo criado

`leadService.js`/`estudoComercialService.js`/`timelineService.js` exportam funções nomeadas no
topo do módulo — o próprio namespace do `import * as` é injetado diretamente (mesmo padrão de
`ipadIndex.js` para `pacientesService`/`documentoVinculosService`). `proposalsService.js` exporta o
namespace `propostas` explicitamente — usado sozinho, nunca o módulo inteiro (que também contém
`propostaItens`, fora do escopo desta missão).

## 6. Zero mudança em arquivos compartilhados

`isaRouting.js`, `isaOrchestration.js`, `isaCore.js`, `isaIdentity.js`, `agent-os-core` (nenhum
arquivo) — nenhum precisou de alteração. `CRM: 'ICRM'` já existia desde a Missão 011.

## 7. Testes

71 testes novos: `icrmFoundation.test.js` (10), `icrmAuthorization.test.js` (15),
`icrmAgent.test.js` (21), `icrmTools.test.js` (4), `isaRoutingCrm.test.js` (4),
`icrmIsaIntegration.test.js` (7), `icrmIsa.e2e.test.js` (8), mais 2 asserções adicionadas a
`agentCredentialsCatalog.test.js` (contagem de testes inalterada, 2). **647 testes totais passando
no monorepo** (105 `agent-os-core` + 542 `agent-runtime`), incluindo todos os testes pré-existentes
sem nenhuma regressão. Ver `ICRM-SECURITY.md` §5 para o detalhe de cobertura por categoria exigida
pelo enunciado (seção 11).

## 8. Atualização (Missão 047) — ICRM deixou de ser somente leitura

> Aditivo — os números e testes acima (Missão 019) permanecem válidos como estavam; esta seção
> apenas sinaliza que o escopo do agente cresceu desde então.

Desde a Missão 041/042/045, o ICRM tem uma 8ª tool real (`atualizarObservacoesLead`, `modo:
'write'`), executada de fato contra PocketBase real e roteável por linguagem natural — ver
`ISA-GOVERNED-WRITE.md` e `MISSAO-047-RELATORIO-FINAL.md`. Este arquivo descreve corretamente o
estado da Missão 019 (7 tools, 100% leitura); não é mais o estado atual do agente.
