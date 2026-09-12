# IPAD — Intelligence Paciente/Assistencial e Documentação

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)). Domínio:
> [`DOMAINS/PACIENTES-ASSISTENCIAL.md`](../DOMAINS/PACIENTES-ASSISTENCIAL.md).

## Domínio

Pacientes, Plano Assistencial, Eventos Assistenciais.

## Tools (Services)

Tools registradas (`ipadTools.js`, todas de consulta): `consultarPaciente`, `localizarPaciente`,
`consultarStatusPaciente`, `consultarDadosAutorizados`, `consultarPendencias` — delegam a
`pacientesService` e `documentoVinculosService`, nunca reimplementam a regra. Ver
`docs/ai/IPAD-TOOLS.md`. O escopo em `ipadScope.js` é **somente leitura** sobre `pacientes` e
`documento_vinculos`; `consultarDadosAutorizados` devolve apenas o subconjunto não-sensível do
registro. Leitura cross-domínio permitida: `contratosService` (vigência do Plano Assistencial).

## Fronteiras específicas

Dado de paciente é dado pessoal sensível — nenhuma escrita cross-domínio de outro agente sobre este
domínio; leitura de outros agentes (ex.: IOPS) é estritamente somente-leitura
(herdado de `DOMAINS/PACIENTES-ASSISTENCIAL.md`).

## Autonomia atual

**LOW** (`autonomiaAtual = autonomiaMaxima = LOW`, `ipadFoundation.js`). Como o escopo é
somente-leitura, nenhuma ação do IPAD escreve em collection de negócio.

## Estado de implementação

**IMPLEMENTADO (somente leitura).** Núcleo puro em `apps/agent-runtime/src/ipadAgent.js` (Services
chegam por injeção de dependência), autorização de entidade em `ipadAuthorization.js`, escopo em
`ipadScope.js`, tools em `ipadTools.js`, bootstrap em `ipadIndex.js`, registro no Agent Registry em
`ipadFoundation.js` (`camada: 'dominio'`, `parent: 'ISA'`). Conta técnica, flag `is_agente_ipad` e
regras de leitura nas migrations 244/247/250. Ver `docs/ai/IPAD-IMPLEMENTATION.md`,
`docs/ai/IPAD-SPECIFICATION.md`, `docs/ai/IPAD-SECURITY.md`.
