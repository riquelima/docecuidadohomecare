# Domínio: Documentos

> Herda de [`DOMAINS`](README.md). Agente responsável: [IDOC](../AGENTS/IDOC.md).

## Escopo real (CONFIRMADO)

Document Platform (SDP + plataforma legada), geração e gestão documental.

Services principais: `documentEngineService`, serviços do `document-center`/`document-studio`.

## Fronteiras

- IDOC lê de qualquer domínio que gere documento (Contratos, Pacientes, Financeiro) — mesmo padrão
 já real hoje na Document Platform — mas nunca escreve nesses domínios, apenas produz o
 artefato documental.
- Assinatura/envio de documento com efeito contratual é ação **HIGH** (efeito legal) —
 `AUTONOMY-GOVERNANCE.md` §3.

## Estado de automação

Nenhuma automação de agente implementada neste domínio — apenas especificação
([`IDOC.md`](../AGENTS/IDOC.md)).
