# ISA-IMPLEMENTATION.md — Fundação real da ISA (Missão 011)

> **NOVO.** Registro de implementação real (código, não apenas especificação) da fundação da
> ISA. Complementa [`ISA-SPECIFICATION-V2.md`](ISA-SPECIFICATION-V2.md) (Missão 010, o "o quê"/"por
> quê") com o "como" e "onde" em código real. Nenhuma regra de negócio de domínio foi implementada
> aqui — apenas o mecanismo de INGRESS→IDENTITY→INTENT→CONTEXT→ROUTING→AGENT INVOCATION→RESULT→
> RESPONSE→AUDIT, com autonomia LOW, zero bypass do Agent OS existente.

## 1. Escopo desta missão

Implementar **apenas a fundação** dos 8 estágios do pipeline da ISA — nenhuma operação crítica,
nenhuma integração de canal real (WhatsApp/Telegram/...), nenhum novo agente de domínio (ICRM
continua não existindo em código), nenhuma elevação de autonomia. Autonomia inicial e única:
**LOW**.

## 2. Localização em código

Todo o código novo desta missão vive em `apps/agent-runtime/src/isa/` (11 módulos + barrel
`index.js`) e `apps/agent-runtime/test/` (9 suítes de teste, prefixo `isa*`). Nenhum código foi
adicionado a `apps/agent-os-core` — a fundação ISA é **consumidora** do Agent OS existente
(Registry/Policy/Permission/Tool/Approval Layer), nunca uma reimplementação paralela.

| Módulo | Etapa do pipeline | Responsabilidade |
|---|---|---|
| `isaFoundation.js` | 0 (autorização própria) | Registra ISA no Agent Registry (`camada: mae_operacional`, `parent: 'IRMA'`, LOW/LOW); autoriza cada execução via Policy Layer |
| `isaIngress.js` | 1: INGRESS | Normaliza/valida o contrato de entrada; `IngressValidationError` fail-closed |
| `isaIdentity.js` | 2: IDENTITY | Resolve CONFIRMADO/PENDENTE a partir de evidência already presente, nunca infere |
| `isaIntent.js` | 3: INTENT | Classificação lexical (sem LLM) em 11 intenções + DESCONHECIDA |
| `isaContext.js` | 4: CONTEXT | Ponteiros de contexto (GLOBAL/SALUTIS/domínio), nunca carrega conteúdo |
| `isaRouting.js` | 5: ROUTING | Roteamento determinístico por palavra-chave; estados ROUTED/MULTI_DOMAIN/NEEDS_CLARIFICATION/UNSUPPORTED |
| `isaOrchestration.js` | 6-7: MULTI-DOMAIN + AGENT INVOCATION | Invoca agentes via `executarAcaoDeAgente` (agent-os-core) — zero bypass |
| `isaResponse.js` | 8 (parte 1): RESPONSE | Consolida confirmado/erro/pendência/aprovação necessária/informação faltante |
| `isaAudit.js` | 8 (parte 2): AUDIT | Registro em memória (mesmo padrão de `approvalLayer.js`), `_resetParaTeste` |
| `isaCore.js` | orquestrador | `processarSolicitacao()` — único ponto de entrada público |
| `index.js` | — | Barrel — único caminho de import esperado para consumidores futuros |

## 3. O que esta missão NÃO fez (por desenho, enunciado seção 15)

Não integrou WhatsApp; não criou IWA operacional; não criou ICRM (nem qualquer outro agente de
domínio novo em código — ICRM/IPAD/ICON/IDOC/IFIN continuam **SPECIFICATION ONLY**); não criou
Marketing/RH/Jurídico/Administrativo; não aumentou autonomia de nenhum agente existente; não criou
HIGH/CRITICAL; não alterou nenhum Engine de negócio; não duplicou nenhuma regra já existente; não
criou nenhuma infraestrutura paralela ao Agent OS (`apps/agent-os-core`) — 100% reuso.

## 4. Zero bypass — como foi garantido

`isaCore.js::processarSolicitacao()` chama `autorizarExecucaoIsa()` (Policy Layer) como a
**primeira** linha de execução, antes de tocar em qualquer conteúdo da solicitação. Se a ISA
estiver inativa ou não registrada, a solicitação é negada ali — nunca chega a IDENTITY/INTENT/
CONTEXT/ROUTING/AGENT INVOCATION. Cada invocação de agente de domínio (`isaOrchestration.js`)
passa, sem exceção, por `executarAcaoDeAgente` (`agent-os-core`), que já impõe Policy Layer + Tool
Registry — nenhum caminho de código chama uma tool ou um Service diretamente. Testado
explicitamente em `test/isaCore.e2e.test.js` ("zero bypass") e `test/isaOrchestration.test.js`
("agente inativo... nunca chama a tool").

## 5. Agentes de domínio ainda não implementados — tratamento honesto

Quando o roteamento aponta para um domínio cujo agente ainda é apenas especificação
(ICRM/IPAD/ICON/IDOC/IFIN), `isaOrchestration.js` **não inventa** uma tool ou contrato — marca o
destino como `AGENTE_NAO_IMPLEMENTADO` sem nenhuma tentativa de chamada, consolidado por
`isaResponse.js` como pendência. Isto preserva literalmente a instrução "não invente contratos" e
"não criar ICRM" ao mesmo tempo em que o mecanismo de orquestração multi-domínio é real e testado
(via IOPS/IESC, os 2 únicos agentes de domínio reais hoje).

## 6. Testes

66 testes novos em 9 arquivos (`test/isa*.test.js`), cobrindo os 16+ cenários do enunciado seção
12 — ver [`ISA-AUDIT.md`](ISA-AUDIT.md) e os demais documentos desta missão para o detalhe por
etapa. Suítes existentes (69 em `agent-runtime`, 62 em `agent-os-core`) reconfirmadas sem nenhuma
alteração — 135 + 62 = **197 testes passando** no total do monorepo após esta missão.

## 7. Estado de implementação

**FUNDAÇÃO IMPLEMENTADA E TESTADA.** Não implantada em nenhum processo real (nenhum servidor HTTP,
nenhum bootstrap `main()` novo) — `isaCore.js::processarSolicitacao()` é uma função pura chamável,
aguardando uma missão futura que a exponha atrás de um adaptador de canal real (API/Portal
primeiro, por menor risco — WhatsApp/IWA fica para depois, condicionado a TD-002).
