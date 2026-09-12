# ICON-TOOLS.md — Tools do ICON (Missão 015)

> Enunciado, seção 4: "Criar somente tools necessárias. Antes de criar,
> verificar se existe tool equivalente. Toda tool deve passar por AGENT →
> POLICY → PERMISSION → TOOL → SERVICE/ENGINE → RESULT → AUDIT. Não
> permitir acesso direto ao PocketBase pelo ICON quando houver Service/
> Tool apropriado."

## 0. Tool equivalente já existente? (verificação prévia)

Nenhuma tool de domínio CONTRACTS existia antes desta missão — as únicas
tools registradas no Tool Registry até a Missão 014 eram as 4 de
`engineTools.js` (IOPS/IESC, domínio OPERATIONS/SCALE). Nenhuma
duplicação.

## 1. `consultarContrato`

- **Entrada**: `{ identidade, contratoId }`
- **Serviço real**: `contratosService.contratos.buscarPorId(contratoId)`
- **Saída**: `{ ok, estado, contrato: { id, numero, status, vigenciaInicio, vigenciaFim, pacienteId }, nivelAcesso }`
- **Estados possíveis**: `OK`, `NAO_ENCONTRADO`, `ACESSO_NEGADO`, `CRITERIO_AUSENTE`
- Registrada PRIMEIRO — é a tool que a ISA invoca por padrão quando o
 roteamento genérico (`isaOrchestration.js::escolherToolDeConsulta`)
 escolhe a primeira tool `modo:'read'` do agente.

## 2. `localizarContratos`

- **Entrada**: `{ identidade, criterio: { numero } | { pacienteId } }`
- **Serviço real**: `contratosService.contratos.listar({ filter })`
- **Saída**: `{ ok, estado, contratos: [...], total? }`
- **Estados possíveis**: `OK`, `AMBIGUO` (mais de 1 resultado por número),
 `NAO_ENCONTRADO`, `ACESSO_NEGADO`, `CRITERIO_AUSENTE`,
 `IDENTIDADE_OBRIGATORIA`
- Nunca aceita nome/CPF/telefone como critério (ver `ICON-SECURITY.md` §4).

## 3. `consultarEstado`

- **Entrada**: `{ identidade, contratoId }`
- **Serviço real**: `contratosService.contratos.buscarPorId` (campo `status`)
- **Saída**: `{ ok, estado, status, contratoId }` — `status` é um dos 6
 valores reais do ciclo de vida (`ICON-SPECIFICATION.md` §4).

## 4. `consultarVigencia`

- **Entrada**: `{ identidade, contratoId }`
- **Serviço real**: idem, campos `vigencia_inicio`/`vigencia_fim`
- **Saída**: `{ ok, estado, vigenciaInicio, vigenciaFim, vigente }` —
 `vigente` é derivado (`status === 'vigente'` E hoje dentro do período),
 nunca apenas as datas soltas — evita que o chamador tenha que
 reimplementar essa regra.

## 5. `consultarPendenciasDocumentais`

- **Entrada**: `{ identidade, contratoId }`
- **Serviço real**: `contratoDocumentoService.buscarPorContrato` +
 `obterRevisao`/`checklistCompleto` (SDP real, "documento vivo") — as 6
 chaves de `CHECKLIST_REVISAO_PADRAO` (`dados_cliente`, `valores`,
 `datas`, `clausulas`, `responsavel_financeiro`, `documentacao`)
- **Saída**: `{ ok, estado, workflowStatus, pendencias: [chaves nao marcadas] }`
- **Estados possíveis**: `SEM_DOCUMENTO_VIVO` (nenhum documento gerado
 ainda para este contrato), `PENDENCIAS_ENCONTRADAS`, `SEM_PENDENCIAS`,
 mais os estados de autorização compartilhados com as demais tools.
- Confirma a responsabilidade 5 do enunciado ("identificar pendências
 documentais... quando suportadas pelo sistema") como **CONFIRMADO
 suportado** — o sistema já mantém esse checklist, ICON apenas o expõe
 de forma read-only, nunca reimplementa.

## 6. Cadeia de governança (AGENT → POLICY → PERMISSION → TOOL → SERVICE → RESULT → AUDIT)

```
ISA (isaOrchestration.invocarAgentes)
 -> executarAcaoDeAgente (agent-os-core)
 -> autorizarExecucaoAutomatica [POLICY — autonomia/kill switch]
 -> chamarTool('ICON', nome, args) [TOOL REGISTRY — allowlist]
 -> iconAgent.<funcao>(args, { servicos })
 -> iconAuthorization.autorizarAcessoContrato [PERMISSION de ENTIDADE]
 -> servicos.contratos.* / servicos.contratoDocumento.* [SERVICE real]
 <- resultado estruturado { ok, estado,... } [RESULT]
 <- envelope { ok, dados, correlationId, actorId,... }
 -> isaAudit.registrarAuditoria [AUDIT — nivel ISA, nunca conteudo de contrato]
```

Nenhuma tool chama `pb.collection(...)` diretamente — `iconFoundation.js`
expõe `protegerClienteIcon` (Client Guard) apenas para o caso hipotético de
uma consulta direta futura, mas nenhuma tool desta missão o utiliza (todas
passam pelos Services reais).

## 7. Preparação para futuras tools (sem habilitá-las)

O Domain Contract (`ICON-SPECIFICATION.md` §3) já acomoda uma futura tool
de escrita (ex.: `gerarDocumentoContrato`, `enviarParaAssinatura`) na
MESMA forma INPUT→PROCESSING→OUTPUT — mas nenhuma delas foi criada nesta
missão, nem como stub inerte (NÃO FAZER, item 3: "não implementar geração
automática de contratos"; item 6: "não habilitar ações HIGH/CRITICAL").

## 8. Estado de implementação

5 tools, todas `modo:'read'`, testadas em `iconAgent.test.js` (22 testes)
e `iconTools.test.js` (7 testes, Tool Registry) e exercitadas ponta-a-ponta
em `iconIsaIntegration.test.js`/`iconIsa.e2e.test.js`.
