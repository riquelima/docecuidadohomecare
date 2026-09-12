# AGENTS — Especificação e Cadeia de Herança de Cada Agente

> Herda de [`GLOBAL`](../GLOBAL/README.md) e [`SALUTIS`](../SALUTIS/README.md). Fonte de verdade:
> `docs/ai/ARCHITECTURE-IRMA-ISA.md`, `docs/ai/AGENT-TOPOLOGY.md`, `docs/ai/ISA-SPECIFICATION.md`,
> `docs/ai/DOMAIN-AGENTS-SPECIFICATION.md`, `docs/ai/AUTONOMY-GOVERNANCE.md`.

## Mecanismo de herança

Cada arquivo abaixo declara no topo `> **Herda de**: Pai` e o corpo lista **apenas o que é
específico daquele agente** — regra geral definida uma vez no pai vale para todos os descendentes
sem cópia (ver [`../README.md`](../README.md) §"Mecanismo de herança" para limites do mecanismo).

## Árvore

```
IRMA
 └─ ISA
 ├─ ICRM (implementado — leitura + escrita estreita em leads.observacoes)
 ├─ IPAD (implementado — somente leitura)
 ├─ ICON (implementado — somente leitura)
 ├─ IDOC (especificação)
 ├─ IESC (implementado — shadow/read-only)
 ├─ IOPS (implementado — shadow)
 └─ IFIN (especificação)

IWA — agente de entrada omnichannel (WhatsApp), reporta a ISA/roteamento — NÃO subordinado a ICRM
 (ver `AGENT-TOPOLOGY.md` §3 e docs/ai/OMNICHANNEL-ARCHITECTURE.md)
```

## Índice

| Agente | Camada | Arquivo |
|---|---|---|
| IRMA | Master (meta-nível, não operacional) | [`IRMA.md`](IRMA.md) |
| ISA | Mãe operacional | [`ISA.md`](ISA.md) |
| ICRM | Domínio (implementado, LOW) | [`ICRM.md`](ICRM.md) |
| IPAD | Domínio (implementado, somente leitura) | [`IPAD.md`](IPAD.md) |
| ICON | Domínio (implementado, somente leitura) | [`ICON.md`](ICON.md) |
| IDOC | Domínio (especificação) | [`IDOC.md`](IDOC.md) |
| IESC | Domínio (implementado, shadow) | [`IESC.md`](IESC.md) |
| IOPS | Domínio (implementado, shadow) | [`IOPS.md`](IOPS.md) |
| IFIN | Domínio (especificação) | [`IFIN.md`](IFIN.md) |
| IWA | Entrada omnichannel (especialista de canal, não de domínio) | [`IWA.md`](IWA.md) |

Especialistas ainda não obrigatórios (ICOB, ICOBRA) — ver `AGENT-TOPOLOGY.md` §3 — não têm arquivo
próprio até nascerem (regra de nascimento: nenhum especialista antes do Service/feature de negócio
subjacente existir em código real).
