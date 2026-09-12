# AGENT-CATALOG.md — Catálogo de Navegação Rápida (Missão 009)

> **NOVO.** Índice enxuto de toda UNIDADE DE INTELIGÊNCIA e frente corporativa já classificada no
> Salutis Agent OS — uma linha por item, para localizar rapidamente onde está o detalhe. Para o
> registro técnico completo (campos por agente), ver [`AGENT-REGISTRY.md`](AGENT-REGISTRY.md). Para a
> diferença entre as categorias abaixo, ver [`AGENT-TAXONOMY.md`](AGENT-TAXONOMY.md). Nenhum dado
> novo é introduzido aqui — cada linha aponta para a fonte de verdade já existente.

## Agentes de domínio e mãe operacional (`tipo: AGENT`)

| Código | Nome expandido | Camada | Status | Autonomia atual | Ficha |
|---|---|---|---|---|---|
| IRMA | Intelligence Resource Master | Master | SPECIFICATION ONLY | N/A (meta-nível) | [`context/AGENTS/IRMA.md`](context/AGENTS/IRMA.md) |
| ISA | Intelligence Service Assistencial | Mãe operacional | SPECIFICATION ONLY | LOW (quando implementada) | [`context/AGENTS/ISA.md`](context/AGENTS/ISA.md) |
| ICRM | Intelligence CRM | Domínio | SPECIFICATION ONLY | — | [`context/AGENTS/ICRM.md`](context/AGENTS/ICRM.md) |
| IPAD | Intelligence Paciente/Assistencial | Domínio | SPECIFICATION ONLY | — | [`context/AGENTS/IPAD.md`](context/AGENTS/IPAD.md) |
| ICON | Intelligence Contratual | Domínio | SPECIFICATION ONLY | — | [`context/AGENTS/ICON.md`](context/AGENTS/ICON.md) |
| IDOC | Intelligence Documental | Domínio | SPECIFICATION ONLY | — | [`context/AGENTS/IDOC.md`](context/AGENTS/IDOC.md) |
| **IESC** | Intelligence Escalas | Domínio | **IMPLEMENTADO (shadow)** | LOW/LOW | [`context/AGENTS/IESC.md`](context/AGENTS/IESC.md) |
| **IOPS** | Intelligence Operações/Cobertura | Domínio | **IMPLEMENTADO (shadow)** | LOW/LOW | [`context/AGENTS/IOPS.md`](context/AGENTS/IOPS.md) |
| IFIN | Intelligence Financeiro | Domínio | SPECIFICATION ONLY | — | [`context/AGENTS/IFIN.md`](context/AGENTS/IFIN.md) |

## Especialistas (`tipo: SUB-AGENT`)

| Código | Nome expandido | Subordinado a | Status | Ficha |
|---|---|---|---|---|
| IWA | Intelligence WhatsApp Agent | ISA (entrada omnichannel — não ICRM) | SPECIFICATION ONLY | [`context/AGENTS/IWA.md`](context/AGENTS/IWA.md) |
| ICOB *(futuro, não obrigatório)* | Intelligence Cobertura via canal | IOPS | NÃO NASCIDO — sem Service subjacente automatizado ainda | `AGENT-TOPOLOGY.md` §3 |
| ICOBRA *(futuro, não obrigatório)* | Intelligence Cobrança | IFIN | NÃO NASCIDO — feature de negócio ainda ausente | `AGENT-TOPOLOGY.md` §3 |

## Frentes corporativas de IRMA (NÃO são `AGENT` — ver `AGENT-TAXONOMY.md` §4)

| Código | Nome expandido | Classificação técnica | Status |
|---|---|---|---|
| IEN | Engenharia & Desenvolvimento | DOMÍNIO LÓGICO | Em atividade (é o próprio trabalho desta missão) |
| IOP | Operação & Suporte | DOMÍNIO LÓGICO | Sem massa de decisão automatizável mapeada |
| IQA | Qualidade | WORKFLOW/SKILL | Aplicado a cada agente novo (shadow + métricas) |
| IMG | Marketing & Growth | DOMÍNIO LÓGICO | Fora do escopo de implementação |
| IRH | Recursos Humanos | DOMÍNIO LÓGICO | Fora do escopo |
| IJUR | Jurídico/Compliance | DOMÍNIO LÓGICO | Fora do escopo — bloqueador PENDENTE (LGPD) |
| IDAT | Dados & Inteligência | DOMÍNIO LÓGICO | Coberto pelas Collections/Services reais |
| ISEC | Segurança | SERVIÇO | Implementado (Permission Model/Policy Layer/Client Guard) |
| IADM | Administrativo | DOMÍNIO LÓGICO | Fora do escopo |

## Legenda de status

- **SPECIFICATION ONLY** — arquitetura/especificação existe; nenhum código de agente implementado.
- **IMPLEMENTADO (shadow)** — código real em produção-piloto, autonomia LOW, zero side effect,
 validado por teste automatizado; validação pontual contra ambiente real feita na Missão 008
 (não é validação estatística — ver `SHADOW-METRICS.md`).
- **NÃO NASCIDO** — nem sequer especificado em detalhe; aguarda pré-requisito de nascimento (Service
 de negócio subjacente em código real, `AGENT-LIFECYCLE.md`).

## Contagem (Missão 009, CONFIRMADO)

9 AGENT (2 implementados: IOPS, IESC), 1 SUB-AGENT especificado (IWA) + 2 futuros não nascidos, 9
frentes corporativas classificadas (0 são AGENT). Total de entradas no Agent Registry V1: 19.
