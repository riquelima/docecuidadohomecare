# ICON-IMPLEMENTATION.md — Implementação Real do ICON (Missão 015)

## 1. Módulos (todos novos, `apps/agent-runtime/src/`)

| Arquivo | Responsabilidade |
|---|---|
| `iconScope.js` | Escopo de permissão (Client Guard) — 6 collections, todas `read` |
| `iconAuthorization.js` | Autorização de ENTIDADE (identidade × contrato) — distinta do Policy Layer |
| `iconAgent.js` | Núcleo puro — as 5 tools, testável sem PocketBase (DI de `servicos`) |
| `iconFoundation.js` | Registro no Agent Registry, kill switch, Policy Layer (`autorizarExecucaoIcon`) |
| `iconTools.js` | Wiring das 5 tools no Tool Registry (agent-os-core) |
| `iconIndex.js` | Bootstrap real (conta técnica própria + Services reais) — nunca exercitado contra PocketBase real nesta missão (ver `ICON-SECURITY.md` §2/§5) |

Nenhum módulo das Missões 011-014 foi alterado. Em particular:
`isaRouting.js::MAPA_DOMINIO_AGENTE.CONTRACTS = 'ICON'` **já existia desde
a Missão 011** — o roteamento de CONTRACTS para ICON não precisou de
NENHUMA linha nova; `obterAgente('ICON')` passa a retornar um registro
real assim que `registrarICON()` roda, e `rotear()` automaticamente marca
`registrado: true` para o domínio CONTRACTS. Da mesma forma,
`isaOrchestration.js::invocarAgentes`/`escolherToolDeConsulta` já sabiam
escolher e invocar a primeira tool `modo:'read'` de qualquer agente
registrado — zero mudança também. **Esta é a evidência mais forte de que
a fundação da Missão 011 foi desenhada corretamente para este momento.**

## 2. DISCOVERY do domínio Contratos (CONFIRMADO por leitura direta)

| Item | Achado | Fonte |
|---|---|---|
| Collection `contratos` | 6 estados (`rascunho→enviado→assinado→vigente→suspenso→encerrado`); `paciente_id` é RELATION indexada (`idx_contratos_pac`); `cliente_pagador` é TEXTO livre, nunca uma relation | `pb_migrations/1781321012_006_created_contratos.js`, `.../1782700016_056_contrato_ciclo_vida_completo.js` |
| Collection `clientes` | Sem NENHUMA relation (FK) para `pacientes`/`contratos` — apenas texto livre (`lead_id`, `parentesco_paciente`) | `pb_migrations/1782700000_040_created_clientes.js` |
| Service `contratosService.js` (`apps/web/src/services/`) | Data Access Layer real — `contratos.buscarPorId/listar/listarPaginado`, mais `planos`/`planoItens`/`reajustes`/`aditivos`. Roda no navegador via `@/lib/pocketbaseClient` (Vite) | leitura direta do arquivo |
| Service `contratoDocumentoService.js` | "Documento vivo" do contrato — SDP real (`contratos_documento`/`contratos_documento_versoes`), workflow de 8 estados, checklist de revisão (`CHECKLIST_REVISAO_PADRAO`, `obterRevisao`, `checklistCompleto`) | leitura direta do arquivo |
| Alias `@/` no Agent Runtime | `aliasLoader.mjs` já mapeia `@/services/...`/`@/lib/...` para `apps/web/src/...` (mesmo mecanismo que já roda `coverageEngine`/`escalaEngine` fora do navegador desde a Missão 004) — nenhuma linha nova necessária para importar `contratosService.js`/`contratoDocumentoService.js` de dentro do Agent Runtime | leitura direta de `aliasLoader.mjs` |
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

## 4. Achado de integração (honesto, não um bug do ICON)

`isaCore.js` (Missão 011) resolve a identidade do remetente na ETAPA 2
(`isaIdentity.resolverIdentidade`) mas **não a repassa automaticamente**
para `argsPorAgente` na ETAPA 6/7 (invocação de agente) — confirmado por
leitura direta de `isaCore.js`/`isaOrchestration.js`: os únicos testes
pré-existentes (Missões 011-014) sempre invocam tools de domínio com ZERO
argumentos reais. Isto é uma característica PRÉ-EXISTENTE da fundação,
não introduzida por esta missão — mas é o primeiro momento em que ela
importa de verdade, porque ICON precisa da identidade para autorizar
acesso a um registro específico. Solução adotada (sem tocar em
`isaCore.js`/`isaOrchestration.js`, ambos congelados desde a Missão 011):
quem chama `processarSolicitacao` deve popular
`argsPorAgente.ICON = [{ identidade, contratoId }]` explicitamente — os
testes E2E desta missão (`iconIsa.e2e.test.js`) fazem exatamente isso,
documentado como o padrão de uso real até uma missão futura decidir
propagar a identidade resolvida automaticamente (ver `DECISIONS.md`,
pendência nova). Nenhuma tool do ICON falha silenciosamente sem
identidade — sem ela, o resultado é sempre `ACESSO_NEGADO`/
`IDENTIDADE_OBRIGATORIA`, nunca dado algum.

## 5. Testes — evidência de execução real

61 testes novos, 6 suítes:

| Suíte | Testes | Cobre |
|---|---|---|
| `iconFoundation.test.js` | 7 | Registro, kill switch, Policy Layer, Client Guard (isolamento) |
| `iconAuthorization.test.js` | 12 | Matriz de acesso por tipo de identidade (interno/próprio/cruzado/não reconhecido) |
| `iconAgent.test.js` | 22 | As 5 tools com Services FAKE — consulta válida, não encontrado, ambíguo, não autorizado, acesso cruzado, critério ausente, pendências documentais (3 cenários), vigência (3 cenários) |
| `iconTools.test.js` | 7 | Tool Registry — registro, ordem, idempotência, isolamento entre agentes, tool deny |
| `iconIsaIntegration.test.js` | 6 | `invocarAgentes` real — correlationId/actorId, erro de tool, timeout, policy deny (kill switch + nível acima de LOW), zero bypass |
| `iconIsa.e2e.test.js` | 7 | Pipeline completo `processarSolicitacao` — roteamento automático, identidade ausente, acesso cruzado, contrato inexistente, agente não implementado (regressão), auditoria sem vazamento de dado, multi-domínio (CONTRACTS+FINANCE) |

Suíte pré-existente (32 arquivos, Missões 002-014) reconfirmada sem
regressão, executada em 5 lotes (limite de tempo do shell do dispositivo):
57+64+52+59+78 = **310 testes**. **Total: 61 + 310 = 371 testes passando
no monorepo** (`apps/agent-runtime`; `agent-os-core` roda como dependência
interna do mesmo pacote de testes, não uma suíte separada nesta contagem).
