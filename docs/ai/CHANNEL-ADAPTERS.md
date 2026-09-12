# CHANNEL-ADAPTERS.md — Interface Genérica + Primeiro Adaptador Real (Missão 012)

> Módulos: `apps/agent-runtime/src/isa/channel/channelAdapter.js` (interface genérica),
> `apiChannelAdapter.js` (primeiro adaptador real). Testes: `channelAdapter.test.js` (7 casos),
> `apiChannelAdapter.test.js` (14 casos), `channel.e2e.test.js` (8 casos).

## 1. Interface genérica (`channelAdapter.js`)

Fluxo obrigatório do enunciado: **Channel Adapter → Normalizer → ISA**. Nenhuma lógica específica
de canal pode viver dentro da ISA — sempre fica no adaptador. Um adaptador é um objeto simples com:

- `canal` — um dos `CANAIS_SUPORTADOS`.
- `autenticar(contextoRequisicao)` — decide se a REQUISIÇÃO tem credencial válida (nunca decide
 quem é o remetente da mensagem — isso é `isaIdentity`, Missão 011).
- `traduzirEntrada(payloadBrutoDoCanal)` — traduz o formato bruto do canal para o formato aceito
 por `channelContract.normalizarEntradaCanal` (ainda não validado).
- `formatarSaida(respostaCanalConsolidada)` — traduz o contrato de saída comum (`CHANNEL-CONTRACT.md`
 /`channelResponse.js`) para o formato final do canal (JSON HTTP, texto de mensagem, etc.).

`criarAdapter(definicao, {canaisSuportados})` valida a FORMA (fail-closed — nunca aceita um
adaptador incompleto silenciosamente) e devolve um objeto congelado. Nenhum outro módulo monta um
adaptador "à mão" fora desta fábrica.

## 2. Primeiro adaptador real — API/HTTP (`apiChannelAdapter.js`)

Escolha justificada em `OMNICHANNEL-FOUNDATION.md` §2 (CONFIRMADO por leitura do repositório real).

### Fluxo de `processarRequisicao(corpoBruto, contextoRequisicao)`

```
1. AUTENTICAR (Bearer token, comparação em tempo constante) → 401 se negado
2. RATE LIMIT (janela fixa em memória, por token) → 429 se excedido
3. NORMALIZAR/VALIDAR (channelContract.js) → 400 se inválido
4. VERIFICAR DUPLICATA (idempotência) → 409 se replay
5. AUDITAR "RECEBIDO" (channelAudit.js)
6. ISA — isaCore.processarSolicitacao() (Missão 011, inalterada)
7. ATUALIZAR SESSÃO (channelSession.js)
8. AUDITAR "PROCESSADO_ISA"
9. CONSOLIDAR RESPOSTA (channelResponse.js) → 200 sempre (erro de negócio/policy vai no CORPO,
 nunca no status de transporte — mesmo princípio de `isaCore.js`: "nunca lança por falha de
 negócio, sempre retorna envelope estruturado")
```

Nenhum passo lança para fora de `processarRequisicao` — toda falha (auth, rate limit, validação,
duplicata) vira uma resposta estruturada via `channelResponse.respostaRecusadaNoCanal`.

### Least privilege (enunciado, seção 8)

Este adaptador **nunca importa `agent-os-core`/Tool Registry diretamente** — a única chamada que
alcança qualquer agente de domínio é `isaCore.processarSolicitacao`, que já é o único ponto
governado de entrada da fundação (Missão 011). Não existe nenhum caminho de código no adaptador que
contorne Policy/Permission Layer.

### Servidor HTTP (`iniciarServidorApi`)

Wrapper fino em `node:http` puro (mesmo padrão de `index.js::iniciarServidorMetricas`, Missão
004/005) — expõe `POST /isa/mensagens`. **Não é iniciado automaticamente por nenhum bootstrap
existente nesta missão** — a capacidade está em código e testada; colocar este servidor em
produção é uma decisão de deploy fora do escopo desta missão (ver `PRÓXIMA MISSÃO` no relatório
final).

## 3. Estado de implementação

Implementado e testado — interface genérica (7 casos), adaptador API (14 casos unitários + 8 casos
E2E completos canal→ISA→resposta, incluindo autenticação, rate limit, duplicidade, multi-domínio,
falha e timeout de agente de domínio).
