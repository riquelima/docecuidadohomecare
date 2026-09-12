# IPAD-TOOLS.md — Tools do IPAD (Missão 018)

> Enunciado, seções 5/6: "Criar somente tools necessárias... Antes de
> criar qualquer tool: verificar se já existe Service/Tool equivalente.
> Não duplicar regras... Toda tool deve utilizar: AGENT → POLICY →
> PERMISSION → TOOL → SERVICE → RESULT → AUDIT. Sem bypass."

## 0. Tool equivalente já existente? (verificação prévia)

Nenhuma tool de domínio PATIENTS existia antes desta missão — as tools
registradas até a Missão 017 cobriam OPERATIONS/SCALE (IOPS/IESC),
CONTRACTS (ICON) e o canal (IWA). Nenhuma duplicação.

## 1. `consultarPaciente`

- **Entrada**: `{ identidade, pacienteId }`
- **Serviço real**: `pacientesService.buscarPorId(pacienteId)`
- **Saída**: `{ ok, estado, paciente: { id, nome, status, tipoAtendimento }, nivelAcesso }`
- **Estados possíveis**: `OK`, `NAO_ENCONTRADO`, `ACESSO_NEGADO`, `CRITERIO_AUSENTE`
- Registrada PRIMEIRO — mesma convenção do ICON, é a tool que a ISA invoca
 por padrão quando o roteamento genérico escolhe a primeira tool
 `modo:'read'` do agente. É também a tool usada como ETAPA 1 do primeiro
 fluxo multiagente (`MULTIAGENT-PATIENT-SCALE-FLOW.md`).

## 2. `localizarPaciente`

- **Entrada**: `{ identidade, criterio: { pacienteId } }`
- **Serviço real**: `pacientesService.buscarPorId(pacienteId)`
- **Saída**: igual a `consultarPaciente`
- **Estados possíveis**: `OK`, `CRITERIO_AUSENTE`, `IDENTIDADE_OBRIGATORIA`,
 `ACESSO_NEGADO`, `NAO_ENCONTRADO`
- Aceita SOMENTE `pacienteId` já resolvido — nunca nome/telefone/CPF/texto
 (ver `IPAD-AUTHORIZATION.md` §3, restrição deliberada, não um
 "localizar" incompleto).

## 3. `consultarStatusPaciente`

- **Entrada**: `{ identidade, pacienteId }`
- **Serviço real**: idem, campo `status`
- **Saída**: `{ ok, estado, pacienteId, status }` — `status` é um dos 6
 valores reais confirmados (`IPAD-SPECIFICATION.md` §4).

## 4. `consultarDadosAutorizados`

- **Entrada**: `{ identidade, pacienteId }`
- **Serviço real**: idem, subconjunto ampliado
- **Saída**: `{ ok, estado, dados: { id, nome, status, tipoAtendimento, dataNascimento, numeroContrato, statusContrato }, nivelAcesso }`
- Continua EXCLUINDO diagnóstico/CPF/valores financeiros — mesma
 disciplina de `resumirPaciente` (ver `IPAD-SECURITY.md` §3).

## 5. `consultarPendencias`

- **Entrada**: `{ identidade, pacienteId }`
- **Serviço real**: `documentoVinculosService.listarPorEntidade('pacientes', pacienteId)` (Service já existente, não reimplementado)
- **Saída**: `{ ok, estado, pacienteId, totalDocumentosVinculados }`
- **Estados possíveis**: `SEM_VINCULOS`, `VINCULOS_ENCONTRADOS`, `ERRO`, mais os de autorização
- DISCOVERY (CONFIRMADO): `pacientes` não tem um conceito formal de
 "pendência" (checklist) como o Documento Vivo/SDP do ICON — o dado real
 mais próximo confirmado é o vínculo genérico de documentos, reutilizado
 sem reimplementação. Um conceito de "pendência" mais rico (ex.:
 checklist obrigatório por tipo de atendimento) é **PENDENTE** — não
 inventado nesta missão.

## 6. Cadeia de governança (AGENT → POLICY → PERMISSION → TOOL → SERVICE → RESULT → AUDIT)

```
ISA (isaOrchestration.invocarAgentes OU isa/isaPatientScaleFlow.js)
 -> executarAcaoDeAgente (agent-os-core)
 -> autorizarExecucaoAutomatica [POLICY — autonomia/kill switch]
 -> chamarTool('IPAD', nome, args) [TOOL REGISTRY — allowlist]
 -> ipadAgent.<funcao>(args, { servicos })
 -> ipadAuthorization.autorizarAcessoPaciente [DOMAIN AUTHORIZATION de ENTIDADE]
 -> servicos.pacientes.* / servicos.documentoVinculos.* [SERVICE real]
 <- resultado estruturado { ok, estado,... } [RESULT]
 <- envelope { ok, dados, correlationId, actorId,... }
 -> isaAudit.registrarAuditoria [AUDIT — nível ISA, nunca conteúdo do paciente]
```

Nenhuma tool chama `pb.collection(...)` diretamente — `ipadFoundation.js`
expõe `protegerClienteIpad` (Client Guard) apenas para o caso hipotético de
uma consulta direta futura; nenhuma tool desta missão o utiliza.

## 7. Preparação para futuras tools (sem habilitá-las)

O Domain Contract já acomoda uma futura tool que precise de mais campos
autorizados — mas nenhuma tool de escrita, nem clínica/financeira, foi
criada nesta missão, nem como stub inerte (NÃO FAZER, enunciado seção 14).

## 8. Estado de implementação

5 tools, todas `modo:'read'`, `recebeIdentidade: true`, testadas em
`ipadAgent.test.js` (15 testes) e `ipadTools.test.js` (3 testes, Tool
Registry) e exercitadas ponta-a-ponta como ETAPA 1 do fluxo multiagente em
`isaPatientScaleFlow.test.js`.
