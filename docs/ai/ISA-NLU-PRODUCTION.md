# ISA NLU — Guia de Ativação em Produção (Missão 024)

> Este é um guia OPERACIONAL: como um operador liga o provider real, não
> uma decisão de arquitetura (ver `LLM-PROVIDER-ARCHITECTURE.md`) nem uma
> definição de variável (ver `LLM-CREDENTIALS.md`). Nenhuma implantação de
> produção real foi feita nesta missão — este documento descreve os
> passos que uma implantação futura seguiria.

## 1. Pré-requisitos

- Uma chave de API válida da Anthropic (Console > API Keys), com acesso
 ao modelo `claude-haiku-4-5-20251001` (ou o que estiver configurado em
 `ISA_NLU_ANTHROPIC_MODEL`).
- Decisão organizacional de desabilitar a opção "Rate chats" (feedback
 opt-in de thumbs up/down) no nível da organização Anthropic, conforme a
 postura de privacidade documentada em `LLM-PROVIDER-DECISION.md` — esse
 é um ajuste de conta Anthropic, fora do código deste repositório.
- Confirmar que o ambiente de implantação tem um mecanismo de secret
 management capaz de expor `ISA_NLU_ANTHROPIC_API_KEY` como variável de
 ambiente ao processo Node (nunca em arquivo versionado).

## 2. Passo a passo

1. Definir `ISA_NLU_ANTHROPIC_API_KEY` no ambiente do processo (e,
 opcionalmente, sobrescrever `ISA_NLU_ANTHROPIC_MODEL`,
 `ISA_NLU_ANTHROPIC_TIMEOUT_MS`, `ISA_NLU_ANTHROPIC_MAX_TOKENS`,
 `ISA_NLU_ANTHROPIC_MAX_RETRIES`, `ISA_NLU_ANTHROPIC_MAX_CHAMADAS_MINUTO`
 — ver `LLM-CREDENTIALS.md` para os defaults).
2. No composition root do processo (ainda a ser criado — nenhum servidor
 de canal real está ligado em produção nesta missão), chamar uma única
 vez, antes de aceitar tráfego:
 ```js
 import { configurarProviderAnthropicSeDisponivel } from './isa/index.js';
 const resultado = configurarProviderAnthropicSeDisponivel();
 // resultado: {configurado: true, providerId: 'anthropic', modelo: '...'}
 // ou {configurado: false, motivo: '...'} (nunca lança)
 ```
3. Ao chamar `processarSolicitacao` por requisição (via
 `apiChannelAdapter.js`, que já repassa `config.isaOpts` — ver
 `apps/agent-runtime/src/isa/channel/apiChannelAdapter.js` linha ~95),
 passar `usarNlu: true` (e, se desejado, `nluTimeoutMs`) em `isaOpts`:
 ```js
 iniciarApiChannelAdapter({
...outrasConfigs,
 isaOpts: { usarNlu: true, usarDecisionEngine: true, nluTimeoutMs: 15000 },
 });
 ```
4. Nenhuma outra mudança de código é necessária — `isaCore.js` já trata
 `usarNlu` como opt-in desde a Missão 023, com fallback determinístico
 automático em qualquer falha do provider.

## 3. Como confirmar que está funcionando

- Verificar nos registros de auditoria (`isaAudit.js`) que `nluEstado`
 aparece como `'OK'` e `nluProvider` como `'anthropic'` para solicitações
 processadas após a ativação.
- Se `nluEstado` aparecer como `'INDISPONIVEL'`/`'FALHA'`/`'INVALIDO'`
 consistentemente, o sistema está corretamente caindo no fallback
 determinístico (comportamento seguro, não um bug) — investigar
 `nluMotivo` para a causa (rede, quota, credencial).

## 4. Como desativar (rollback instantâneo)

Remover ou invalidar `ISA_NLU_ANTHROPIC_API_KEY` do ambiente e reiniciar o
processo — `configurarProviderAnthropicSeDisponivel()` volta a devolver
`{configurado: false}`, nenhum provider é registrado, e o sistema opera
exatamente como antes da Missão 024 (fallback lexical determinístico da
Missão 023, sem nenhuma dependência residual do provider). Alternativa
ainda mais rápida, sem reiniciar o processo: chamar
`definirProviderAtivo(null)` (Missão 023,
`isaNluProviderRegistry.js`) para desativar o provider ativo em runtime.

## 5. O que este guia explicitamente NÃO cobre (fora de escopo desta missão)

- Qualquer integração de canal real (WhatsApp, Evolution API, n8n) — enunciado 14 proíbe explicitamente produção de WhatsApp nesta missão.
- Qualquer aumento de autonomia — a ativação do NLU real não altera em nada os níveis de autonomia (permanece LOW/READ-ONLY, ver `LLM-PROVIDER-DECISION.md`/`DECISIONS.md`).
- Rotação automática de credencial, alerta de custo, dashboard de observabilidade — PENDÊNCIAS explícitas para missões futuras (ver `LLM-CREDENTIALS.md` §5 e `LLM-OBSERVABILITY.md` §3).

## 6. Referências cruzadas

`LLM-PROVIDER-DECISION.md` (por que Anthropic) · `LLM-PROVIDER-ARCHITECTURE.md`
(como o adapter funciona) · `LLM-CREDENTIALS.md` (variáveis) ·
`LLM-COST-CONTROL.md` (limites) · `LLM-OBSERVABILITY.md` (o que é
registrado) · `LLM-SECURITY.md` (defesas) · `NLU-FALLBACK.md` (o que
acontece quando o provider falha) · `NLU-TESTING.md` (suíte de testes).

## 7. Ativação junto ao runtime conversacional (Missão 025)

Tudo em §1-6 continua valendo sem alteração para `apiChannelAdapter.js`
(síncrono, sem sessão). Para o adaptador conversacional novo
(`isaConversationalApi.js::criarAdapterConversacional`, ver `ISA-API.md`),
`usarNlu: true` já é o **default** de `isaOpts` — não é preciso
configurá-lo explicitamente:

```js
criarAdapterConversacional({
 tokensValidos: [...],
 pb: clientePocketBaseAutenticadoComoAgenteIsa, // ver isaSessionBootstrap.js
 // isaOpts: { usarDecisionEngine: true, usarNlu: true } — já é o default
});
```

O provider ativo (configurado via §1-2 deste documento,
`configurarProviderAnthropicSeDisponivel`) é automaticamente usado em
TODO turno de TODA sessão — não há configuração por sessão. O fallback
determinístico da Missão 023 permanece idêntico: ausência de provider,
falha do provider, ou resposta inválida nunca impedem um turno de
avançar (`test/isaConversationalApiObservability.test.js`).

Novo nesta missão: `nluEstado`/`nluProvider`/`nluModelo`/`nluLatenciaMs`
(por turno) agora são correlacionáveis com `sessionId`/`turn` via
`channelAudit.js` — ver `CONVERSATIONAL-OBSERVABILITY.md`.
