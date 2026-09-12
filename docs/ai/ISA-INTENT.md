# ISA-INTENT.md — Intent Classification (Missão 011)

> **NOVO.** Código: `apps/agent-runtime/src/isa/isaIntent.js`. Testes:
> (11 testes). Implementa o enunciado seção 4.

## 1. Desenho: lexical, sem LLM, sem regra de negócio

Classificação por casamento de palavra-chave (`\bpalavra\b`, com normalização de acento/caixa) —
nenhum modelo de linguagem (enunciado: "não precisa utilizar LLM nesta fase"). O classificador
**não conhece nenhuma regra de negócio de nenhum domínio** — ele só decide que TIPO de ação uma
mensagem parece pedir (consultar, criar,...), nunca o que fazer com ela. O que fazer é sempre
responsabilidade do agente de domínio, depois do roteamento.

## 2. Catálogo de intenções (11 + DESCONHECIDA)

`CANCELAR · ALTERAR · CRIAR · APROVAR · PAGAR · ENVIAR · GERAR · ANALISAR · EXECUTAR · INFORMAR ·
CONSULTAR` — nesta ordem de prioridade de casamento (primeira correspondência vence). `DESCONHECIDA`
quando nenhuma palavra-chave do catálogo casa, ou a mensagem está vazia (entrada só com anexos).

Extensível por dado, nunca por lógica: `CATALOGO_INTENCOES` é um array de
`{ intent, palavrasChave }` — adicionar uma intenção nova ou uma palavra-chave a uma existente é
uma alteração de dado.

## 3. Pré-classificação explícita tem precedência

Se o envelope já trouxer `intent` (ex.: um futuro canal que já fez sua própria triagem, como o
IWA quando implementado), esse valor é usado como está (`origem: 'PRE_CLASSIFICADA'`,
`confianca: 'CONFIRMADA'`) — a heurística lexical não roda. Um `intent` inválido (fora do
catálogo) é ignorado silenciosamente, caindo de volta para a classificação lexical.

## 4. Limitação conhecida (honesta, não escondida)

Casamento lexical simples não distingue negação/contexto ("não quero cancelar" ainda casaria
CANCELAR) nem múltiplas intenções na mesma mensagem (a primeira do catálogo que casar vence).
Aceitável para uma fundação LOW que nunca executa nada sozinha com base só na intenção — a
classificação é metadado para roteamento/auditoria, nunca o gatilho direto de uma ação real (essa
decisão é sempre do agente de domínio, via Policy Layer). Melhorias (múltiplas intenções, negação,
eventualmente um classificador estatístico) ficam para uma missão futura, se justificado por caso
de uso real.
