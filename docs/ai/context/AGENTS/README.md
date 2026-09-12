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
 ├─ ICRM
 ├─ IPAD
 ├─ ICON
 ├─ IDOC
 ├─ IESC
 ├─ IOPS (único com implementação real — Missão 004, preservada)
 └─ IFIN

IWA — agente de entrada omnichannel (WhatsApp), reporta a ISA/roteamento — NÃO subordinado a ICRM
 (correção explícita da Missão 005 sobre o desenho original de `AGENT-TOPOLOGY.md` §3;
 ver docs/ai/OMNICHANNEL-ARCHITECTURE.md)
```

## Índice

| Agente | Camada | Arquivo |
|---|---|---|
| IRMA | Master (meta-nível, não operacional) | [`IRMA.md`](IRMA.md) |
| ISA | Mãe operacional | [`ISA.md`](ISA.md) |
| ICRM | Domínio | [`ICRM.md`](ICRM.md) |
| IPAD | Domínio | [`IPAD.md`](IPAD.md) |
| ICON | Domínio | [`ICON.md`](ICON.md) |
| IDOC | Domínio | [`IDOC.md`](IDOC.md) |
| IESC | Domínio | [`IESC.md`](IESC.md) |
| IOPS | Domínio (único implementado) | [`IOPS.md`](IOPS.md) |
| IFIN | Domínio | [`IFIN.md`](IFIN.md) |
| IWA | Entrada omnichannel (especialista de canal, não de domínio) | [`IWA.md`](IWA.md) |

Especialistas futuros não obrigatórios nesta fase (ICOB, ICOBRA) — ver `AGENT-TOPOLOGY.md` §3 —
não têm arquivo próprio até nascerem (regra de nascimento: nenhum especialista antes do
Service/feature de negócio subjacente existir em código real).
