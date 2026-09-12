# Tools do ICON

> Regra do domínio: criar somente as tools necessárias, sem duplicar uma
> equivalente já registrada. Toda tool passa por AGENT → POLICY →
> PERMISSION → TOOL → SERVICE/ENGINE → RESULT → AUDIT. O ICON nunca
> acessa o PocketBase diretamente quando existe Service/Tool apropriado.

## 0. Ausência de duplicação

As 5 tools abaixo são as únicas do domínio CONTRACTS no Tool Registry;
não duplicam as 4 tools de `engineTools.js` (IOPS/IESC, domínios
OPERATIONS/SCALE).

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
- Identificar pendências documentais é **suportado pelo sistema**: o
 checklist já é mantido pelo "documento vivo"; o ICON apenas o expõe de
 forma read-only, nunca o reimplementa.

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
uma consulta direta futura, mas nenhuma das 5 tools o utiliza (todas
passam pelos Services reais).

## 7. Preparação para futuras tools (sem habilitá-las)

O Domain Contract (`ICON-SPECIFICATION.md` §3) acomoda uma futura tool
de escrita (ex.: `gerarDocumentoContrato`, `enviarParaAssinatura`) na
MESMA forma INPUT→PROCESSING→OUTPUT — mas nenhuma delas existe, nem como
stub inerte: o ICON não implementa geração automática de contratos e não
habilita ações HIGH/CRITICAL.
