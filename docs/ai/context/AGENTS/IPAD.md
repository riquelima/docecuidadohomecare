# IPAD — Intelligence Paciente/Assistencial e Documentação

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)). Domínio:
> [`DOMAINS/PACIENTES-ASSISTENCIAL.md`](../DOMAINS/PACIENTES-ASSISTENCIAL.md).

## Domínio

Pacientes, Plano Assistencial, Eventos Assistenciais.

## Tools (Services)

Escrita: `pacientesService`, `eventosAssistenciaisService`. Leitura cross-domínio permitida:
`contratosService` (vigência do Plano Assistencial).

## Fronteiras específicas

Dado de paciente é dado pessoal sensível — nenhuma escrita cross-domínio de outro agente sobre este
domínio; leitura de outros agentes (ex.: IOPS) é estritamente somente-leitura
(herdado de `DOMAINS/PACIENTES-ASSISTENCIAL.md`).

## Autonomia atual

Não implementado. Nenhuma ação deste agente está na matriz de exemplos de `AUTONOMY-GOVERNANCE.md`
§3 ainda — a definir em especificação futura, sempre nascendo em LOW.

## Estado de implementação

**DESIGN.** Nenhum código implementado nesta missão.
