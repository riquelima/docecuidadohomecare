# Telegram Channel — Design (Missão 040)

> DESIGN ONLY — nenhum código criado. Integração externa com efeito real (webhook público, bot
> token) é explicitamente uma condição de PARADA do enunciado master ("integração externa com
> efeito real" — seção 28). Este documento prepara a decisão, não a executa.

## 1. Por que reusar, não recriar

O canal WhatsApp (Missão 013) já provou o padrão completo: `channelAdapter.js` (interface genérica,
Missão 012) → implementação concreta por canal (`whatsappChannelAdapter.js`) → `channelSession.js`
(sessão) → `iwaIdentity.js`-equivalente (resolução de identidade por canal) → mesma ISA central.
Telegram entra como uma SEGUNDA implementação da MESMA interface — nunca uma segunda ISA, nunca uma
segunda Session/Decision Engine (proibição explícita do enunciado, seção 19: "nunca criar uma ISA
para WhatsApp").

## 2. Peças que Telegram precisaria (mapeadas 1:1 ao padrão WhatsApp)

| Peça | Equivalente WhatsApp real | Peça Telegram (a construir) |
|---|---|---|
| Provider boundary | `whatsappProvider.js` (auth, envio, `fetchImpl` injetável) | `telegramProvider.js` — mesmo padrão, API HTTP do Bot API do Telegram |
| Channel Adapter | `whatsappChannelAdapter.js` (inbound+outbound, webhook signature) | `telegramChannelAdapter.js` — implementa `channelAdapter.js` |
| Identidade de canal | `iwaIdentity.js` (número de telefone → identidade) | Equivalente: `chatId`/`username` do Telegram → identidade — mesmo cuidado de RT-014 (não confiar só no identificador de canal sem vínculo formal) |
| Webhook auth | HMAC-SHA256 (RT-019, ponto forte confirmado) | Telegram usa `secret_token` no header — verificação análoga, tempo constante |
| Handoff/Alert | `iwaHandoffAlert.js` (dispatcher genérico via webhook) | Reusa o MESMO dispatcher — Telegram pode ser o próprio destino do webhook de alerta, sem módulo novo |

## 3. O que NÃO fazer

Nenhuma lógica de negócio no adapter — mesma disciplina do WhatsApp: o adapter só traduz
formato de canal ⇄ envelope `channelContract.js`, nunca decide nada. Nenhuma segunda cópia de
`isaCore.js`/`isaOrchestration.js`. Nenhum bot token real configurado nesta missão — isso é uma
decisão operacional (criar o bot, obter o token) do responsável do projeto, fora do escopo técnico.

## 4. Pré-requisitos antes de implementar (não apenas técnicos)

1. Decisão de produto: Telegram é prioridade real, ou WhatsApp em produção (P3 do roadmap) vem
 primeiro? Nenhuma evidência de demanda de usuário para Telegram foi encontrada nesta missão.
2. Bot token real (credencial nova — nunca commitada, seguir `.gitignore` já verificado).
3. Identidade multiusuário por canal (seção 19 do enunciado) — que já é uma dependência
 compartilhada com a evolução do próprio WhatsApp para produção, não algo exclusivo do Telegram.

## 5. Rastreabilidade

- Base: `channelAdapter.js`/`whatsappChannelAdapter.js`/`whatsappProvider.js` (Missões 012/013).
- Autorização: Master Prompt (Missão 040) seção 19 — design apenas, integração real é condição de
 parada (seção 28).
- Decisão: `DECISIONS.md` §97.
