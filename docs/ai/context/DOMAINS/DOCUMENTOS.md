# Domínio: Documentos

> Herda de [`DOMAINS`](README.md). Agente responsável: [IDOC](../AGENTS/IDOC.md).

## Escopo real (CONFIRMADO — `DISCOVERY-SALUTIS.md` §3-4)

Document Platform (SDP + plataforma legada), geração e gestão documental.

Services principais: `documentEngineService`, serviços do `document-center`/`document-studio`.

## Fronteiras

- IDOC lê de qualquer domínio que gere documento (Contratos, Pacientes, Financeiro) — mesmo padrão
 já real hoje (`MASTER_ARCHITECTURE.md` §4.7) — mas nunca escreve nesses domínios, apenas produz o
 artefato documental.
- Assinatura/envio de documento com efeito contratual é ação **HIGH** (efeito legal) —
 `AUTONOMY-GOVERNANCE.md` §3.

## Estado de automação

Nenhuma automação de agente implementada neste domínio nesta missão — apenas especificação
(`IDOC.md`).
