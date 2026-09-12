# IPAD-SPECIFICATION.md — Especificação do Agente IPAD (Missão 018)

> Enunciado da Missão 018. Segundo agente de domínio real sob a ISA (depois
> de ICON, Missão 015) — e o primeiro cujo objetivo declarado, desde o
> início, é servir de insumo para um fluxo multiagente dependente (ver
> `MULTIAGENT-PATIENT-SCALE-FLOW.md`), não apenas responder sozinho a uma
> consulta da ISA.

## 1. Identidade

| Campo | Valor |
|---|---|
| agentId | `IPAD` |
| nome | Intelligence Patient Agent |
| camada | `dominio` (`CAMADAS_AGENTE.DOMINIO`, agent-os-core) |
| parent | ISA |
| domínio | Pacientes (`PATIENTS`) — cadastro, status, documentos vinculados |
| autonomiaAtual / autonomiaMaxima | **LOW / LOW** (enunciado, seção 2 — "Autonomia inicial: LOW, READ-ONLY") |
| ativo | `true` (kill switch em memória, mesmo padrão de IOPS/IESC/ICON/IWA) |
| actorId | `agente:ipad` |
| papelRbac | `agente_sistema` |
| escopo | `ipadScope.js` — `pacientes` e `documento_vinculos`, ambas `['read']` (ver `IPAD-SECURITY.md` §1) |
| versão | Missão 018 |

Registrado através da MESMA fábrica compartilhada usada por IOPS/IESC/
ICON/IWA (`agent-os-core::criarFundacaoAgente`, Missão 016, estendida na
Missão 017) — nenhuma fundação própria foi criada (enunciado, seção 2:
"usar a fundação compartilhada... não criar foundation própria").

## 2. Responsabilidades (enunciado, seção 5)

1. Consultar paciente (`consultarPaciente`) — resumo não-sensível.
2. Localizar paciente (`localizarPaciente`) — restrito a `pacienteId` já
 resolvido (nunca nome/telefone/CPF/texto, enunciado seção 4).
3. Consultar status do paciente (`consultarStatusPaciente`).
4. Consultar dados autorizados (`consultarDadosAutorizados`) — subconjunto
 ligeiramente maior, ainda não-sensível (data de nascimento, número/
 status de contrato).
5. Consultar pendências (`consultarPendencias`) — vínculos de documento
 (`documento_vinculos`), único conceito real de "pendência" confirmado
 para o domínio Pacientes (ver `IPAD-TOOLS.md` §5).

Todas as 5 tools são `modo: 'read'` — nenhuma escrita, nem como stub
inerte (NÃO FAZER, enunciado seção 14).

## 3. Domain Contract (enunciado, seção 5/6)

```
INPUT -> { identidade, pacienteId } ou { identidade, criterio }
PROCESSING -> Policy Layer (autonomia do IPAD, agent-os-core) já validado
 por executarAcaoDeAgente ANTES da tool ser chamada
 -> Tool Registry (ipadTools.js) despacha para o núcleo puro
 (ipadAgent.js)
 -> ipadAuthorization.js decide, por REGISTRO, se esta
 identidade pode ver ESTE paciente (nunca por agente, nunca
 por nome/telefone/CPF/texto — enunciado seção 4)
 -> Service real (pacientesService.js / documentoVinculosService.js
 — nunca PocketBase direto, nunca reimplementado)
OUTPUT -> resultado ESTRUTURADO para a ISA: { ok, estado,...dados }
 — nunca lança por regra de negócio/não encontrado/não
 autorizado (mesma filosofia de toda a fundação ISA)
```

## 4. DISCOVERY do domínio Pacientes (CONFIRMADO por leitura direta de migrations/Services)

- **Collection `pacientes`** (migration `001_created_pacientes` + várias
 expansões, a mais recente `175_expandir_status_pacientes`): campos base
 (`id`, `nome`, `valor_diario`, `status`, `observacoes`) mais uma
 expansão extensa e SENSÍVEL — `diagnostico` (dado de saúde, LGPD),
 `cpf_responsavel`/`telefone_responsavel`/`email_responsavel` (dado
 pessoal de terceiro), campos financeiros (`valor_*`, `tipo_cobranca`),
 `numero_contrato`/`status_contrato`/datas de vigência,
 `equipamentos_locados`, `historico_alteracoes`.
- **`status`**: `ativo, inativo, alta, obito, suspenso, internado` —
 CONFIRMADO por migration, nunca inventado.
- **API Rules**: `@request.auth.id != ''` para todo CRUD — já
 suficientemente ampla para qualquer conta técnica de agente autenticada;
 nenhuma migration nova de banco foi necessária para o IPAD.
- **Sem "pendência" formal de checklist** (diferente do "documento vivo"
 do ICON) — o dado real mais próximo é o vínculo genérico de documentos
 (`documento_vinculos`, `entidade_colecao = "pacientes"`), reutilizado via
 `documentoVinculosService.listarPorEntidade` (ver `IPAD-TOOLS.md` §5).
- **`clientes` sem relation indexada para `pacientes`** — mesmo achado já
 documentado pelo ICON (Missão 015, `ICON-SECURITY.md` §3), reafirmado e
 NÃO reinvestigado nesta missão (enunciado: "não duplicar regras") — por
 isso identidade tipo `cliente` é negada por padrão pelo IPAD, pela mesma
 razão.

## 5. Autonomia (enunciado, seções 2/14)

IPAD pode SOMENTE: consultar, localizar (por id já resolvido), consultar
status/dados autorizados/pendências. Nunca: alterar cadastro de paciente,
alterar escala, alocar cuidadora, substituir plantão, enviar comunicação,
alterar financeiro — mesmo quando esses dados aparecem no fluxo
multiagente (`MULTIAGENT-PATIENT-SCALE-FLOW.md`), o IPAD nunca os
modifica, apenas os lê.

## 6. Estado de implementação

**IMPLEMENTADO E TESTADO.** 6 módulos novos em `apps/agent-runtime/src/`
(`ipadScope.js`, `ipadAuthorization.js`, `ipadAgent.js`, `ipadFoundation.js`,
`ipadTools.js`, `ipadIndex.js`) — zero alteração em qualquer módulo das
Missões 011-017 relacionado a IOPS/IESC/ICON/IWA. 39 testes novos de
fundação/tools/autorização/domínio (`ipadFoundation.test.js`,
`ipadAuthorization.test.js`, `ipadAgent.test.js`, `ipadTools.test.js`) mais
23 testes de roteamento/fluxo multiagente (`isaRoutingPatients.test.js`,
`patientScaleFlowAgents.test.js`, `isaPatientScaleFlow.test.js`) — ver
`IPAD-IMPLEMENTATION.md` §5 para a contagem completa e
`MULTIAGENT-PATIENT-SCALE-FLOW.md` para o primeiro fluxo real
ISA→IPAD→IESC→IOPS.
