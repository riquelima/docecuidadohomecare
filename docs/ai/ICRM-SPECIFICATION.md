# Especificação do Agente ICRM

> **IMPLEMENTADO (LOW)**. Agente de domínio sob a ISA, ao lado de ICON e IPAD. Ver também
> `ICRM-IMPLEMENTATION.md`, `ICRM-IDENTITY.md`, `ICRM-AUTHORIZATION.md`, `ICRM-TOOLS.md`,
> `ICRM-SECURITY.md`, `ISA-ICRM-INTEGRATION.md`, `CRM-DOMAIN-MAP.md`.

## 1. Objetivo

O ICRM — Intelligence CRM Agent — é responsável pelo domínio comercial: Leads, qualificação,
Estudo Comercial, Propostas e follow-up. Autonomia **LOW** — mesma disciplina de todo agente de
domínio (IOPS/IESC em Shadow; ICON/IPAD em LOW/LOW).

## 2. Topologia

```
IRMA → ISA → ICRM → Tools/Services → Salutis Core
```

IWA é o agente de entrada omnichannel e **não pertence ao ICRM** (`AGENT-TOPOLOGY.md` §3). Entrada
futura (WhatsApp/Telegram/E-mail/SMS/Formulário/Portal/API) chega sempre via Omnichannel → ISA →
ICRM, nunca diretamente.

## 3. Escopo de leitura — as 7 tools

| Tool | Responsabilidade |
|---|---|
| `consultarLead` | Consulta um lead por id, resumo não-sensível |
| `localizarLead` | Localiza lead por código (não-pessoal) ou id — restrito a identidade interna |
| `consultarStatusLead` | Retorna apenas o status do pipeline do lead |
| `consultarEstudoComercial` | Consulta um estudo comercial por id, resumo não-sensível |
| `consultarProposta` | Consulta uma proposta por id — única tool com caminho PROPRIO externo |
| `consultarHistoricoComercial` | Contagem de eventos de timeline de uma entidade comercial |
| `localizarPropostasPorLead` | Propostas de um lead — restrito a identidade interna |

Nenhuma destas 7 escreve, gera, envia ou altera nada — ver `ICRM-SECURITY.md` §1 e
`ICRM-TOOLS.md` para o detalhe de cada uma. A única escrita do agente está descrita no §6.

## 4. Fluxo comercial real confirmado

`Lead → Estudo Comercial → Proposta → Contrato`, confirmado por leitura direta de
`leadEngine/index.js` (8 estados oficiais do pipeline de Lead), `estudos_comerciais` (migration
034, 7 estados) e `propostasShared.js::STATUS_PROPOSTA` (9 estados canônicos, fonte de verdade
mais atual que a migration base). Ver `CRM-DOMAIN-MAP.md` para o mapeamento completo,
CONFIRMADO/INFERIDO/PENDENTE.

**Divergência conhecida com uma descrição antiga do agente**: uma ficha anterior do ICRM descrevia
um fluxo `Lead → Cliente → Estudo Comercial → Simulação → Proposta` e citava `clienteService`/
`simulacaoService` como tools do agente. A leitura direta de migrations/Services mostra que:
(a) `clientes` não é uma etapa intermediária do funil comercial
propriamente dito — é criado a partir de um Lead convertido, mas o CRM (Leads/EC/Propostas) não
depende de ler `clientes` para nenhuma das 6 tools; (b) não existe `simulacaoService` como módulo
próprio — simulação é um sub-estado de `estudos_comerciais.status` (`simulacao`) e de
`estudos_comerciais.simulacoes` (JSON), não uma collection/Service separado. A ficha do agente em
`AGENT-REGISTRY.md` reflete o código real.

## 5. Autonomia

**LOW / LOW** — nasce no teto, nunca acima (`AUTONOMY-MATRIX.md` §10). Elevar exige trabalho de
arquitetura + decisão explícita do PO.

## 6. Limites do agente

O ICRM não integra WhatsApp; não substitui o IWA; não envia mensagens; não gera nem envia
proposta; não cria contrato; não altera cliente; não executa cobrança; não implementa IFIN; não
aumenta a própria autonomia; não altera engines; não altera BPS-005; não cria regras paralelas.

Sobre alteração de lead existe **uma exceção única, explícita e governada**:
`icrmTools.js::atualizarObservacoesLead` grava **apenas** o campo `leads.observacoes`, com
`nivelAcao: 'LOW'`, idempotência de escrita e rollback manual — nunca qualquer outro campo, nunca
criação/exclusão de lead. É executada contra um PocketBase real e é roteável por linguagem
natural. Detalhe completo em `ISA-GOVERNED-WRITE.md`.
