# Implementação do ICON

## 1. Módulos (todos novos, `apps/agent-runtime/src/`)

| Arquivo | Responsabilidade |
|---|---|
| `iconScope.js` | Escopo de permissão (Client Guard) — 6 collections, todas `read` |
| `iconAuthorization.js` | Autorização de ENTIDADE (identidade × contrato) — distinta do Policy Layer |
| `iconAgent.js` | Núcleo puro — as 5 tools, testável sem PocketBase (DI de `servicos`) |
| `iconFoundation.js` | Registro no Agent Registry, kill switch, Policy Layer (`autorizarExecucaoIcon`) |
| `iconTools.js` | Wiring das 5 tools no Tool Registry (agent-os-core) |
| `iconIndex.js` | Bootstrap real (conta técnica própria + Services reais) — nunca exercitado contra um PocketBase real (ver `ICON-SECURITY.md` §2/§5) |

O ICON se encaixa na fundação ISA sem exigir alteração nela.
`isaRouting.js::MAPA_DOMINIO_AGENTE.CONTRACTS = 'ICON'` já faz parte da
fundação — o roteamento de CONTRACTS para ICON não exige nenhuma linha
adicional; `obterAgente('ICON')` retorna um registro real assim que
`registrarICON()` roda, e `rotear()` marca `registrado: true` para o
domínio CONTRACTS. Da mesma forma,
`isaOrchestration.js::invocarAgentes`/`escolherToolDeConsulta` já sabem
escolher e invocar a primeira tool `modo:'read'` de qualquer agente
registrado.

## 2. O domínio Contratos (CONFIRMADO por leitura direta)

| Item | Achado | Fonte |
|---|---|---|
| Collection `contratos` | 6 estados (`rascunho→enviado→assinado→vigente→suspenso→encerrado`); `paciente_id` é RELATION indexada (`idx_contratos_pac`); `cliente_pagador` é TEXTO livre, nunca uma relation | `pb_migrations/1781321012_006_created_contratos.js`, `.../1782700016_056_contrato_ciclo_vida_completo.js` |
| Collection `clientes` | Sem NENHUMA relation (FK) para `pacientes`/`contratos` — apenas texto livre (`lead_id`, `parentesco_paciente`) | `pb_migrations/1782700000_040_created_clientes.js` |
| Service `contratosService.js` (`apps/web/src/services/`) | Data Access Layer real — `contratos.buscarPorId/listar/listarPaginado`, mais `planos`/`planoItens`/`reajustes`/`aditivos`. Roda no navegador via `@/lib/pocketbaseClient` (Vite) | leitura direta do arquivo |
| Service `contratoDocumentoService.js` | "Documento vivo" do contrato — SDP real (`contratos_documento`/`contratos_documento_versoes`), workflow de 8 estados, checklist de revisão (`CHECKLIST_REVISAO_PADRAO`, `obterRevisao`, `checklistCompleto`) | leitura direta do arquivo |
| Alias `@/` no Agent Runtime | `aliasLoader.mjs` mapeia `@/services/...`/`@/lib/...` para `apps/web/src/...` (mesmo mecanismo que roda `coverageEngine`/`escalaEngine` fora do navegador) — nenhuma linha adicional é necessária para importar `contratosService.js`/`contratoDocumentoService.js` de dentro do Agent Runtime | leitura direta de `aliasLoader.mjs` |
| Conta técnica de PocketBase | `@/lib/pocketbaseClient` SEMPRE resolve para o singleton de `pocketbaseClientOverride.js` (autenticado hoje como a conta técnica do IOPS) — reaproveitar `contratosService.js` sem modificação significa que a leitura de REDE, em produção real, viajaria autenticada como IOPS, não como uma conta própria do ICON. Ver `ICON-SECURITY.md` §5 (decisão + pendência) | leitura direta de `aliasLoader.mjs`/`pocketbaseClientOverride.js` |

## 3. As 5 tools (todas `modo: 'read'`, registradas nesta ordem)

| # | Tool | Entrada | Serviço real reutilizado |
|---|---|---|---|
| 1 | `consultarContrato` | `{ identidade, contratoId }` | `contratosService.contratos.buscarPorId` |
| 2 | `localizarContratos` | `{ identidade, criterio: { numero \| pacienteId } }` | `contratosService.contratos.listar` |
| 3 | `consultarEstado` | `{ identidade, contratoId }` | `contratosService.contratos.buscarPorId` (campo `status`) |
| 4 | `consultarVigencia` | `{ identidade, contratoId }` | idem (campos `vigencia_inicio`/`vigencia_fim` + `status`) |
| 5 | `consultarPendenciasDocumentais` | `{ identidade, contratoId }` | `contratoDocumentoService.buscarPorContrato` + `obterRevisao`/`checklistCompleto` (SDP real, nunca reimplementado) |

`consultarContrato` é registrada PRIMEIRO deliberadamente — é a que
`isaOrchestration.js::escolherToolDeConsulta` invoca quando a ISA roteia
uma solicitação de forma genérica para CONTRACTS (sem `argsPorAgente`
específico), mesma convenção já usada por IOPS/IESC (`buscarDisponiveis`
primeiro em `engineTools.js`).

## 4. Limitação de integração conhecida

`isaCore.js` resolve a identidade do remetente na ETAPA 2 (`isaIdentity.resolverIdentidade`) mas **não a repassa automaticamente** para `argsPorAgente` na ETAPA 6/7 (invocação de agente) — confirmado por leitura direta de `isaCore.js`/`isaOrchestration.js`. É uma característica da fundação, não do ICON, mas importa aqui porque o ICON precisa da identidade para autorizar acesso a um registro específico. Nenhuma tool do ICON falha silenciosamente sem identidade — sem ela, o resultado é sempre `ACESSO_NEGADO`/`IDENTIDADE_OBRIGATORIA`, nunca dado algum.
