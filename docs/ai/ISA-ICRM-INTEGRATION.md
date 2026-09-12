# ISA-ICRM-INTEGRATION.md — Missão 019

## 1. Zero mudança na fundação ISA

`isaRouting.js` já continha `CRM: 'ICRM'` e as palavras-chave (`lead`, `proposta`, `estudo comercial`, `simulacao comercial`, `cliente novo`) desde a Missão 011.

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
