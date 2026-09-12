# ENTITY-RESOLUTION-ENTERPRISE.md — Missão 037C

> **EXTENSÃO, não substituição.** `ENTITY-RESOLUTION-ARCHITECTURE.md` (Missão 034) já define o
> modelo/mecanismo (`RESOLVEDORES`, `ESTADOS_RESOLUCAO`, extração lexical determinística, zero
> bypass, ambiguidade nunca escolhe) — este documento aplica esse MESMO mecanismo à lista
> corporativa de entidades pedida pelo enunciado (seção 8), sem alterar uma linha do mecanismo.

## 1. Princípios já congelados (reafirmados, não reescritos)

- LLM/NLU nunca fabrica ID interno (`extrairReferenciaDeTexto` é 100% lexical/determinístico).
- ID vem sempre de consulta real e autorizada (`invocarAgentes`/`executarAcaoDeAgente`).
- 0 matches → `NOT_FOUND`; 1 match → `RESOLVIDO`; 2+ → `AMBIGUO` — ambiguidade nunca executa.
- Resolução nunca contorna Policy/Permission (mesma cadeia de qualquer outra invocação).
- Cada entidade PODE ter uma política de resolução diferente (`RESOLVEDORES` é uma tabela FECHADA,
 por tipo — nunca uma regra genérica "resolva por nome").
- PII nunca vira critério padrão por conveniência (`ipadAgent.js::localizarPaciente`, princípio
 central da Missão 037B).

## 2. Inventário corporativo de entidades (enunciado seção 8)

| Entidade | Existe no schema real? | Resolvedor hoje (`RESOLVEDORES`) | Identificador não-PII disponível | Status |
|---|---|---|---|---|
| LEAD | sim (`leads.codigo`, único, indexado) | **SIM** — ICRM, critério `codigo` | `codigo` | **IMPLEMENTED** |
| CONTRATO | sim (`contratos.numero`, único, indexado) | **SIM** — ICON, critério `numero` | `numero` | **IMPLEMENTED** |
| PROPOSTA | sim (`propostas.numero_proposta`) | não — hoje só alcançada via derivação `propostaId ← leadId` (`ESTRATEGIAS_DERIVACAO`) | `numero_proposta` (não usado como critério de resolução direta hoje) | PARCIAL (derivação, não resolução direta) |
| PACIENTE | sim (`pacientes`, sem campo `codigo`) | não — **desenhado, não implementado** | nenhum não-PII confiável hoje (`nome`/`cpf`/`telefone` são PII); candidato de Nível 1: `contratos.numero` via derivação | **SPECIFICATION** (Missão 037B, `PATIENT ENTITY RESOLUTION DESIGN`) |
| PROFISSIONAL | sim (`profissional_clientes`, só 1 registro real hoje) | não | não avaliado nesta missão | NOT_SCOPED |
| CUIDADORA | sim (`cuidadoras`) | não | não avaliado nesta missão — provável candidato não-PII: nenhum código confirmado por leitura direta | NOT_SCOPED |
| PAGAMENTO | não avaliado (domínio IFIN, NOT_SCOPED) | não | não avaliado | NOT_SCOPED |
| PLANTÃO | modelado como `atendimentos` (não uma collection própria "plantão") — ver `MAPA.md`/regras de negócio do projeto ("Cuidadora + Data + Turno" define um plantão, nunca uma contagem de registro) | não | plantão não tem um identificador único apresentável — é uma composição (cuidadora+data+turno), não um registro com `codigo` | NOT_SCOPED — precisa de decisão de modelagem antes de qualquer resolução (a definição de negócio já existe: nunca contar por paciente/registro) |
| DOCUMENTO | schema real existe (`documento_vinculos`, usado por IPAD só como leitura vinculada a paciente) | não | não avaliado | NOT_SCOPED |
| CAMPANHA | não avaliado (domínio IMG, NOT_SCOPED) | não | não avaliado | NOT_SCOPED |
| FUNCIONÁRIO | RBAC humano existe (`users`, 8 papéis) — mas nunca é uma entidade de NEGÓCIO resolvida pela ISA (é identidade do operador, não um dado consultado) | N/A — categoria distinta (IDENTITY, não ENTITY de negócio) | N/A | NOT_APLICÁVEL como entidade de resolução — já coberto por `AGENT-SCOPES.md` §1-2 |
| CLIENTE | sim (`profissional_clientes`, `contratos.cliente_id`) | não | não avaliado | NOT_SCOPED |

## 3. Por que a tabela não propõe resolvedores novos além de PACIENTE

O enunciado (seção 8, princípios) e a disciplina já congelada em `isaEntityResolution.js`
(`RESOLVEDORES` é uma tabela FECHADA, "adicionar uma entrada é uma decisão EXPLÍCITA, nunca
automática... exige um caso real e já auditado") proíbem generalizar por simetria. PROFISSIONAL,
CUIDADORA, PAGAMENTO, DOCUMENTO, CAMPANHA e CLIENTE não têm, nesta missão, nenhum caso real
diagnosticado (nenhum pedido de negócio, nenhum erro de piloto, nenhuma mensagem real testada) que
justifique investigação de identificador — diferente de PACIENTE, que teve um caso real completo
(Missão 037A/037B: mensagem real desejada, schema lido, contrato real vinculado encontrado). Abrir
um resolvedor para essas entidades sem esse mesmo rigor seria inventar capacidade, proibido pelo
enunciado (seção 28: "não inventar identificadores").

## 4. PLANTÃO — nota de modelagem (relevante às regras de negócio do projeto)

As instruções gerais do projeto definem explicitamente que um plantão é a combinação
`Cuidadora + Data + Turno`, nunca uma contagem de registros de paciente. Isso significa que
"resolver um plantão" nunca deve virar "resolver um `atendimentoId`" ingenuamente — um plantão pode
corresponder a múltiplos registros de `atendimentos` (um por paciente coberto). Qualquer resolução
futura de PLANTÃO precisa, por desenho, agrupar por `(cuidadora_id, data, turno)` antes de expor
qualquer contagem ou identificador à ISA — registrado aqui como restrição de modelagem para a
missão que eventualmente especificar essa entidade, nunca implementado nesta missão.

## Ver também

`ENTITY-RESOLUTION-ARCHITECTURE.md` (mecanismo, não reescrito), `ENTITY-RESOLUTION-ICRM.md`,
`ENTITY-RESOLUTION-SECURITY.md`, e o relatório de design da Missão 037B ("PATIENT ENTITY RESOLUTION
DESIGN") para o caso PACIENTE em detalhe completo.
