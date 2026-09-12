# IDOC — Intelligence Documental

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)). Domínio:
> [`DOMAINS/DOCUMENTOS.md`](../DOMAINS/DOCUMENTOS.md).

## Domínio

Document Platform (SDP + legado) — geração/gestão documental.

## Tools (Services)

Escrita: `documentEngineService`. Leitura cross-domínio permitida: qualquer domínio que gere
documento (Contratos, Pacientes, Financeiro) — mesmo padrão real hoje.

## Fronteiras específicas

Produz artefato documental a partir de dado de outro domínio, nunca escreve nesse domínio de origem
(herdado de `DOMAINS/DOCUMENTOS.md`).

## Autonomia atual

Não implementado. Mapeado em `AUTONOMY-GOVERNANCE.md` §3: gerar documento a partir de evento
confirmado = LOW/MEDIUM; envio automático ao cliente = MEDIUM; assinar/enviar documento com efeito
contratual = HIGH.

## Estado de implementação

**DESIGN.** Nenhum código implementado nesta missão.
