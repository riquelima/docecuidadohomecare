# Especificação do Agente IPAD

> Agente de domínio sob a ISA, desenhado para servir de insumo a um fluxo
> multiagente dependente (ver `MULTIAGENT-PATIENT-SCALE-FLOW.md`), não
> apenas para responder sozinho a uma consulta da ISA.

## 1. Identidade

| Campo | Valor |
|---|---|
| agentId | `IPAD` |
| nome | Intelligence Patient Agent |
| camada | `dominio` (`CAMADAS_AGENTE.DOMINIO`, agent-os-core) |
| parent | ISA |
| domínio | Pacientes (`PATIENTS`) — cadastro, status, documentos vinculados |
| autonomiaAtual / autonomiaMaxima | **LOW / LOW** (READ-ONLY) |
| ativo | `true` (kill switch em memória, mesmo padrão de IOPS/IESC/ICON/IWA) |
| actorId | `agente:ipad` |
| papelRbac | `agente_sistema` |
| escopo | `ipadScope.js` — `pacientes` e `documento_vinculos`, ambas `['read']` (ver `IPAD-SECURITY.md` §1) |

Registrado através da MESMA fábrica compartilhada usada por IOPS/IESC/
ICON/IWA (`agent-os-core::criarFundacaoAgente`) — sem fundação própria.

## 2. Responsabilidades

1. Consultar paciente (`consultarPaciente`) — resumo não-sensível.
2. Localizar paciente (`localizarPaciente`) — restrito a `pacienteId` já
 resolvido (nunca nome/telefone/CPF/texto).
3. Consultar status do paciente (`consultarStatusPaciente`).
4. Consultar dados autorizados (`consultarDadosAutorizados`) — subconjunto
 ligeiramente maior, ainda não-sensível (data de nascimento, número/
 status de contrato).
5. Consultar pendências (`consultarPendencias`) — vínculos de documento
 (`documento_vinculos`), único conceito real de "pendência" confirmado
 para o domínio Pacientes (ver `IPAD-TOOLS.md` §5).

Todas as 5 tools são `modo: 'read'` — nenhuma escrita, nem como stub
inerte.

## 3. Domain Contract

```
INPUT -> { identidade, pacienteId } ou { identidade, criterio }
PROCESSING -> Policy Layer (autonomia do IPAD, agent-os-core) já validado
 por executarAcaoDeAgente ANTES da tool ser chamada
 -> Tool Registry (ipadTools.js) despacha para o núcleo puro
 (ipadAgent.js)
 -> ipadAuthorization.js decide, por REGISTRO, se esta
 identidade pode ver ESTE paciente (nunca por agente, nunca
 por nome/telefone/CPF/texto)
 -> Service real (pacientesService.js / documentoVinculosService.js
 — nunca PocketBase direto, nunca reimplementado)
OUTPUT -> resultado ESTRUTURADO para a ISA: { ok, estado,...dados }
 — nunca lança por regra de negócio/não encontrado/não
 autorizado (mesma filosofia de toda a fundação ISA)
```

## 4. O domínio Pacientes (CONFIRMADO por leitura direta de migrations/Services)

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
- **API Rules**: `@request.auth.id != ''` para todo CRUD — suficientemente
 ampla para qualquer conta técnica de agente autenticada; o IPAD não
 exige migration de banco própria.
- **Sem "pendência" formal de checklist** (diferente do "documento vivo"
 do ICON) — o dado real mais próximo é o vínculo genérico de documentos
 (`documento_vinculos`, `entidade_colecao = "pacientes"`), reutilizado via
 `documentoVinculosService.listarPorEntidade` (ver `IPAD-TOOLS.md` §5).
- **`clientes` sem relation indexada para `pacientes`** — mesmo achado
 documentado pelo ICON (`ICON-SECURITY.md` §3). Por isso identidade tipo
 `cliente` é negada por padrão pelo IPAD, pela mesma razão.

## 5. Autonomia

IPAD pode SOMENTE: consultar, localizar (por id já resolvido), consultar
status/dados autorizados/pendências. Nunca: alterar cadastro de paciente,
alterar escala, alocar cuidadora, substituir plantão, enviar comunicação,
alterar financeiro — mesmo quando esses dados aparecem no fluxo
multiagente (`MULTIAGENT-PATIENT-SCALE-FLOW.md`), o IPAD nunca os
modifica, apenas os lê.
