# DOMAINS — Domínios de Negócio Reais

> Herda de [`SALUTIS`](../SALUTIS/README.md). Fonte de verdade: `docs/ai/AGENT-TOPOLOGY.md` §2
> (mapa Domínio Real → Agente), `docs/governanca/ENGINE_BOUNDARIES.md` e
> `docs/pocketbase/anexos/SERVICES_MASTER.md` (Engines/Services). Cada arquivo aqui é
> o contexto de UM domínio de negócio — não do agente que o opera (isso é `AGENTS/`).

## Por que domínio e agente são arquivos separados

Um domínio existe independente de ter ou não um agente maduro operando sobre ele (ex.: o domínio
Financeiro existe desde antes de IFIN ser sequer uma ideia). Separar os dois evita que a
documentação do domínio (regras de negócio, Services, Engines) fique presa ao ciclo de vida — mais
volátil — da especificação do agente.

## Índice

| Domínio | Agente responsável | Arquivo |
|---|---|---|
| CRM (Leads → Cliente → Proposta) | [ICRM](../AGENTS/ICRM.md) | [`CRM.md`](CRM.md) |
| Pacientes / Plano Assistencial | [IPAD](../AGENTS/IPAD.md) | [`PACIENTES-ASSISTENCIAL.md`](PACIENTES-ASSISTENCIAL.md) |
| Contratos / Aditivos / Reajustes | [ICON](../AGENTS/ICON.md) | [`CONTRATOS.md`](CONTRATOS.md) |
| Documentos (SDP + legado) | [IDOC](../AGENTS/IDOC.md) | [`DOCUMENTOS.md`](DOCUMENTOS.md) |
| Escalas (grade/catálogo) | [IESC](../AGENTS/IESC.md) | [`ESCALAS.md`](ESCALAS.md) |
| Cobertura (substituição/exceção) | [IOPS](../AGENTS/IOPS.md) | [`COBERTURA.md`](COBERTURA.md) |
| Financeiro (competência, pagamento) | [IFIN](../AGENTS/IFIN.md) | [`FINANCEIRO.md`](FINANCEIRO.md) |

Domínios sem agente dedicado nesta topologia (Dashboard, Configurações, Segurança/RBAC,
Autenticação) — motivo em `AGENT-TOPOLOGY.md` §2 — não têm arquivo próprio aqui; permanecem
documentados nas pastas de domínio de `docs/` (`docs/dashboard/`, `docs/configuracoes/`,
`docs/seguranca/`, `docs/autenticacao/`).
