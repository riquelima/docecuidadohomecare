# ICRM — Intelligence CRM

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)). Domínio: [`DOMAINS/CRM.md`](../DOMAINS/CRM.md).
> Fonte de verdade: `docs/ai/AGENT-TOPOLOGY.md` §2/§6, `docs/ai/DOMAIN-AGENTS-SPECIFICATION.md`.

## Domínio

CRM: Leads → Cliente → Estudo Comercial → Simulação → Proposta.

## Tools (Services)

Tools registradas (`icrmTools.js`): `consultarLead`, `localizarLead`, `consultarStatusLead`,
`consultarEstudoComercial`, `consultarProposta`, `consultarHistoricoComercial`,
`localizarPropostasPorLead` e `atualizarObservacoesLead` — todas delegam ao Service real
(`leadService`, `estudoComercialService`, `proposalsService`, `timelineService`), nunca
reimplementam a regra. Ver `docs/ai/ICRM-TOOLS.md`.

O escopo em `icrmScope.js` é quase todo de leitura: a única escrita de domínio é
`leads: ['read', 'update']`, usada apenas por `atualizarObservacoesLead` (campo `observacoes`), mais
`timeline_events: ['read', 'create']` para a própria auditoria. Leitura cross-domínio permitida:
`pacientesService` (quando o Estudo Comercial referencia paciente existente).

## Fronteiras específicas

Nunca decide Escala/Cobertura (regra herdada de `DOMAINS/CRM.md`). Recebe intenção triada de
[IWA](IWA.md) quando o canal é WhatsApp — IWA não é subordinado a ICRM.

## Autonomia atual

**LOW** (`autonomiaAtual = autonomiaMaxima = LOW`, `icrmFoundation.js`). Ações mapeadas em
`AUTONOMY-GOVERNANCE.md` §3: registrar interação comercial = LOW; qualificar Lead para Estudo
Comercial = MEDIUM (requer TD-001/TD-002 resolvidos antes de automação real) — MEDIUM não está
implementado.

## Estado de implementação

**IMPLEMENTADO (leitura + uma escrita estreita).** Núcleo puro em
`apps/agent-runtime/src/icrmAgent.js` (Services chegam por injeção de dependência, nunca por import
direto), autorização de entidade em `icrmAuthorization.js`, escopo em `icrmScope.js`, tools em
`icrmTools.js`, bootstrap em `icrmIndex.js`, registro no Agent Registry em `icrmFoundation.js`
(`camada: 'dominio'`, `parent: 'ISA'`). Conta técnica, flag `is_agente_icrm`, regras de leitura e as
duas regras de escrita (`leads.observacoes`, `timeline_events`) nas migrations 242/245/248/252/253.
Ver `docs/ai/ICRM-IMPLEMENTATION.md`, `docs/ai/ICRM-SPECIFICATION.md`,
`docs/ai/ICRM-AUTHORIZATION.md`, `docs/ai/ICRM-SECURITY.md`.
