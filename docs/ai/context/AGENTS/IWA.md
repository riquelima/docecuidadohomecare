# IWA — Intelligence WhatsApp Agent (entrada omnichannel)

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)) — **não de [ICRM](ICRM.md)**.
> Fonte de verdade: `docs/ai/OMNICHANNEL-ARCHITECTURE.md`, `docs/ai/IWA-SPECIFICATION.md`,
> `docs/ai/WHATSAPP-ARCHITECTURE.md`. Registrado no Agent Registry como `camada: ESPECIALISTA`,
> `parent: ISA`, `autonomiaAtual/Maxima: LOW`.

## Por que IWA não é subordinado a ICRM

IWA é o **agente de entrada do canal WhatsApp**, capaz de encaminhar a solicitação recebida a
**qualquer domínio autorizado** (CRM, mas também Cobertura/IOPS, Financeiro/IFIN, Documentos/IDOC,
conforme o conteúdo real da mensagem) — não apenas ao CRM. Tratá-lo como subordinado de um único
domínio, justificado por "captação de lead via WhatsApp", misturaria camada de canal (que não deve
determinar domínio, princípio central do Omnichannel, ver `OMNICHANNEL-ARCHITECTURE.md` §1) com
camada de roteamento (responsabilidade de ISA). `docs/ai/AGENT-TOPOLOGY.md` §3 registra IWA nessa
posição.

## Missão

Receber mensagem WhatsApp (texto e, quando aplicável, áudio — capacidade prevista, não implementada),
executar INGRESS → IDENTITY → INTENT → CONTEXT mínimo, e entregar a intenção já triada para
ISA rotear ao agente de domínio correto. IWA não decide o domínio final — apenas identifica e
prepara a intenção; ISA/roteamento decide.

## Fronteiras

Nunca implementa regra de negócio de nenhum domínio (mesma regra herdada de ISA). Nunca escreve
diretamente numa collection de domínio — a escrita, quando autorizada, é sempre feita pelo agente de
domínio de destino, nunca por IWA em nome dele.

## Autonomia atual

Registrada em código como `LOW`/`LOW`. Enviar mensagem proativa a cliente/lead (fora do fluxo
reativo mensagem→resposta desta fundação) é classificado em `AUTONOMY-GOVERNANCE.md` §3 como MEDIUM
(conteúdo informativo) ou HIGH (conteúdo comercial/contratual) — **não implementado**, é um teto
futuro, não uma capacidade atual.

## Estado de implementação

**IMPLEMENTADO (fundação).** Webhook inbound (autenticação/assinatura, zero-bypass,
parsing, dedup/replay, rate limit) e outbound (envio via Graph API, retry classificado, auditoria),
ambos assentados sobre o Channel Adapter genérico e a fundação ISA.
IWA nunca decide o domínio de destino — apenas normaliza e entrega à ISA para roteamento, exatamente
como especificado acima. Provider: WhatsApp Business Platform (Meta Cloud API) — decisão CONFIRMADA
por pesquisa, ver `docs/ai/WHATSAPP-PROVIDER-DECISION.md`. Identidade "conhecida" (wa_id → registro
real de Cliente/Cuidadora), fallback de template fora da janela de 24h, e download automático de
mídia permanecem **PENDENTES** (ver `docs/ai/IWA-SECURITY.md`, `WHATSAPP-OUTBOUND.md`,
`WHATSAPP-INBOUND.md`).
