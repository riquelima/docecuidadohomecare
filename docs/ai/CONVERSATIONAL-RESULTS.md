# Resultados em Conversa Multi-Turno

Garantia: uma segunda mensagem nunca interpreta um resultado TÉCNICO como resultado de NEGÓCIO.

## 1. O risco específico do multi-turno

O runtime conversacional reusa referências de contexto entre
turnos (`isaConversationContext.js`) — ex.: "Mostre a proposta da Maria"
(turno 1) resolve `contratoId` a partir de `propostas.contrato_id` e
injeta esse id automaticamente no turno 2 ("E o contrato dela?"). O risco concreto, nomeado como
PD-56: se o `contratoId` herdado do turno 1 apontar para um contrato que NÃO existe, a chamada
de turno 2 tem transporte OK (a tool rodou) mas domínio `NAO_ENCONTRADO` — e uma classificação
ingênua registraria isso como `CONFIRMADO`, fazendo a ISA "confirmar" um contrato que nunca foi
encontrado.

## 2. O cenário de referência

1. Turno 1 — "Mostre a proposta da Maria.", com uma proposta REAL cujo `contrato_id` aponta para
 um contrato que não existe. Sucesso de negócio real: `status === 'confirmado'`.
2. Turno 2 — "E o contrato dela?", mesma sessão, SEM nenhum id explícito
 no texto. O `contratoId` vem do contexto — a CHAMADA ao ICON de fato acontece, mas o contrato
 não existe.
3. Resultado obrigatório: `status === 'nao_encontrado'`, NUNCA
 `'confirmado'`; a mensagem devolvida ao usuário nunca contém "confirmad".

É a classificação de negócio de `isaResultModel.js` (transporte OK + domínio `NOT_FOUND` →
`BUSINESS_OUTCOME.NOT_FOUND`) que garante isso, nunca uma regra especial do caminho conversacional.

## 3. Caminhos de sucesso real permanecem sucesso

Dois cenários multi-turno de sucesso de negócio REAL não mudam de classificação: proposta →
contrato → "está assinado?", e paciente → cobertura de escala pelo workflow IPAD→IESC→IOPS. Este
segundo é `'confirmado'` de forma determinística, porque as tools IESC/IOPS seguem a convenção sem
`estado` e são sempre classificadas como sucesso de domínio (ver `BUSINESS-OUTCOME-MODEL.md` §3).

## 4. Segurança preservada

A classificação correta de resultado de negócio não abre nenhum caminho de bypass de sessão: uma
sessão nova nunca herda referência de outra. O isolamento entre sessões é responsabilidade de
`isaConversationContext.js` e independe de como o desfecho de cada turno é classificado.
