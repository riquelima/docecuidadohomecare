# ISA-ICRM-INTEGRATION.md — Missão 019

## 1. Zero mudança na fundação ISA

`isaRouting.js` já continha `CRM: 'ICRM'` e as palavras-chave (`lead`, `proposta`, `estudo
comercial`, `simulacao comercial`, `cliente novo`) desde a Missão 011. Registrar o ICRM no Agent
Registry é suficiente para o roteamento passar de SPECIFICATION ONLY para funcional — provado por
`isaRoutingCrm.test.js`, sem tocar em `isaRouting.js`.

## 2. Invocação simples (independente) — `invocarAgentes`

`icrmIsaIntegration.test.js` exercita `isaOrchestration.js::invocarAgentes` diretamente: caminho
feliz (correlationId/actorId próprios), erro de tool nunca derruba o pipeline (`ERRO` estruturado,
nunca exceção), timeout, policy deny (kill switch), agente não registrado
(`AGENTE_NAO_IMPLEMENTADO`), autonomia excedida (`nivelAcao: 'HIGH'`), identidade externa sem
vínculo (ACESSO_NEGADO como resultado de negócio, nunca bypass).

## 3. Pipeline completo — `processarSolicitacao`

`icrmIsa.e2e.test.js` exercita o pipeline inteiro (API → ISA → ICRM → Service/Tool → resultado →
ISA → resposta): roteamento automático, identidade ausente (nega, nunca vaza dado), identidade
externa sem vínculo, lead inexistente, agente não implementado (PENDÊNCIA, nunca ERRO), auditoria
sem dado sensível, multi-domínio (CRM + CONTRACTS, ICON deliberadamente não registrado no teste —
mecanismo do enunciado seção 7, nenhuma cadeia real construída).

## 4. Achado herdado (mesmo de ICON/IPAD, não corrigido aqui)

O roteamento GENÉRICO da ISA sempre invoca a PRIMEIRA tool `read` do agente
(`escolherToolDeConsulta`) — para o ICRM, `consultarLead`. Uma pergunta sobre proposta/estudo
comercial roteada genericamente ainda assim invoca `consultarLead` (que nega por
`CRITERIO_AUSENTE` se não houver `leadId`). As demais 5 tools são alcançáveis hoje apenas por
`argsPorAgente`/`chamarTool` explícito. Registrado como pendência (PD-49) — mesma limitação
estrutural de ICON e IPAD, nunca corrigida por nenhuma das duas missões anteriores.

## 5. Identidade propagada automaticamente

Mesmo mecanismo da Missão 016 (`recebeIdentidade: true`) — nenhum código novo na ISA foi
necessário; as 6 tools do ICRM já aceitam `{ identidade,... }` como primeiro argumento desde o
primeiro dia.
