# Domínio: Pacientes / Plano Assistencial

> Herda de [`DOMAINS`](README.md). Agente responsável: [IPAD](../AGENTS/IPAD.md).

## Escopo real (CONFIRMADO)

Pacientes, Plano Assistencial (`planos_assistenciais`/`plano_itens`), Eventos Assistenciais.

Services principais: `pacientesService`, `eventosAssistenciaisService`.

## Sensibilidade de dado (herdada por qualquer agente que leia este domínio)

Dado de paciente é dado pessoal sensível (saúde). Qualquer agente de OUTRO domínio que precise ler
dado de paciente (ex.: IOPS lendo estado do paciente para decidir cobertura) faz isso em modo
leitura estrita, nunca escrita, e nunca expõe esse dado por canal externo sem avaliação jurídica/DPO
(`AUTONOMY-GOVERNANCE.md` §6 — PENDENTE, fora do escopo técnico do Agent OS).

## Fronteiras

- Vigência do Plano Assistencial é lida de Contratos (`ICON`), nunca duplicada aqui.
- Este domínio nunca decide Escala/Cobertura — apenas fornece contexto de leitura.

## Estado de automação

[IPAD](../AGENTS/IPAD.md) está implementado em `apps/agent-runtime/src/ipad*.js` com escopo
**somente leitura** sobre `pacientes` e `documento_vinculos`, e devolve apenas o subconjunto
não-sensível do registro. Nenhuma escrita automatizada existe neste domínio.
