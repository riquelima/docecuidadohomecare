# ICRM-SPECIFICATION.md — Missão 019 (ICRM Foundation + Domínio Comercial)

> **IMPLEMENTADO (fundação — LOW, READ-ONLY)**. Terceiro agente de domínio real sob a ISA, depois
> de ICON (Missão 015) e IPAD (Missão 018). Ver também `ICRM-IMPLEMENTATION.md`,
> `ICRM-IDENTITY.md`, `ICRM-AUTHORIZATION.md`, `ICRM-TOOLS.md`, `ICRM-SECURITY.md`,
> `ISA-ICRM-INTEGRATION.md`, `CRM-DOMAIN-MAP.md`.

## 1. Objetivo

Criar o ICRM — Intelligence CRM Agent — responsável pelo domínio comercial real: Leads,
qualificação, Estudo Comercial, Propostas e follow-up. Autonomia inicial **LOW, READ-ONLY** —
mesma disciplina de todo agente de domínio nesta fundação (IOPS/IESC em Shadow; ICON/IPAD em
LOW/LOW).

## 2. Topologia

```
IRMA → ISA → ICRM → Tools/Services → Salutis Core
```

IWA continua sendo o agente de entrada omnichannel e **não pertence ao ICRM** (correção já
registrada desde a Missão 005 — `AGENT-TOPOLOGY.md` §3). Entrada futura (WhatsApp/Telegram/
E-mail/SMS/Formulário/Portal/API) chega sempre via Omnichannel → ISA → ICRM, nunca diretamente.

## 3. Escopo desta missão

Somente LEITURA. As 6 tools reais:

| Tool | Responsabilidade |
|---|---|
| `consultarLead` | Consulta um lead por id, resumo não-sensível |
| `localizarLead` | Localiza lead por código (não-pessoal) ou id — restrito a identidade interna |
| `consultarStatusLead` | Retorna apenas o status do pipeline do lead |
| `consultarEstudoComercial` | Consulta um estudo comercial por id, resumo não-sensível |
| `consultarProposta` | Consulta uma proposta por id — única tool com caminho PROPRIO externo |
| `consultarHistoricoComercial` | Contagem de eventos de timeline de uma entidade comercial |

Nenhuma tool escreve, gera, envia ou altera nada — ver `ICRM-SECURITY.md` §1 (NÃO FAZER) e
`ICRM-TOOLS.md` para o detalhe de cada uma.

## 4. Discovery — fluxo comercial real confirmado

`Lead → Estudo Comercial → Proposta → Contrato`, confirmado por leitura direta de
`leadEngine/index.js` (8 estados oficiais do pipeline de Lead), `estudos_comerciais` (migration
034, 7 estados) e `propostasShared.js::STATUS_PROPOSTA` (9 estados canônicos, fonte de verdade
mais atual que a migration base). Ver `CRM-DOMAIN-MAP.md` para o mapeamento completo,
CONFIRMADO/INFERIDO/PENDENTE.

**Divergência entre documentação e código (registrada, não corrigida nesta missão)**: a ficha
anterior do ICRM em `AGENT-REGISTRY.md` (Missão 005, v0) descrevia um fluxo
`Lead → Cliente → Estudo Comercial → Simulação → Proposta` e citava `clienteService`/
`simulacaoService` como tools do agente. O discovery real desta missão (leitura direta de
migrations/Services) mostra que: (a) `clientes` não é uma etapa intermediária do funil comercial
propriamente dito — é criado a partir de um Lead convertido, mas o CRM (Leads/EC/Propostas) não
depende de ler `clientes` para nenhuma das 6 tools; (b) não existe `simulacaoService` como módulo
próprio — simulação é um sub-estado de `estudos_comerciais.status` (`simulacao`) e de
`estudos_comerciais.simulacoes` (JSON), não uma collection/Service separado. A ficha do
`AGENT-REGISTRY.md` foi atualizada para refletir o código real (ver `AGENT-REGISTRY.md` — seção
ICRM, "Atualização Missão 019").

## 5. Autonomia

**LOW / LOW** — nasce no teto, nunca acima (`AUTONOMY-MATRIX.md` §10). Elevar exige uma nova
missão de arquitetura + decisão explícita do PO.

## 6. Não fazer (herdado do enunciado, seção 12)

Não integrar WhatsApp; não criar novo IWA; não implementar envio de mensagens; não gerar proposta
automaticamente; não enviar proposta; não criar contrato; não alterar lead; não alterar cliente;
não executar cobrança; não implementar IFIN; não aumentar autonomia; não alterar engines; não
alterar BPS-005; não criar regras paralelas.

## Atualização (Missão 047) — "não alterar lead" e "somente leitura" ficaram obsoletos

> Aditivo — nada acima foi apagado ou reescrito; era o estado real e a restrição válida na Missão
> 019, quando este documento foi escrito.

Desde a Missão 041 (Frente B, aprovada e implementada) existe uma exceção única, explícita e
governada a "não alterar lead": `icrmTools.js::atualizarObservacoesLead` grava **apenas** o campo
`leads.observacoes`, com `nivelAcao: 'LOW'`, idempotência de escrita e rollback manual — nunca
qualquer outro campo, nunca criação/exclusão de lead. Executada de fato contra um PocketBase real
(Gate 5, Missão 042) e, desde a Missão 045, roteável por linguagem natural. Este documento
continua correto quanto a tudo o mais que lista como "não fazer" — apenas a alteração de
`observacoes` deixou de ser proibida, por decisão explícita e aprovada, não por desvio. Detalhe
completo em `ISA-GOVERNED-WRITE.md` e `MISSAO-047-RELATORIO-FINAL.md` § AGENT MAP.
