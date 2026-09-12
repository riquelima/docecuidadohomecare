# CONVERSATIONAL-RESULTS.md — Missão 026 (Response Integrity + Business Outcome Semantics)

Enunciado seção 8 (CONVERSAÇÃO): validação de que uma segunda mensagem
nunca interpreta um resultado TÉCNICO como resultado de NEGÓCIO.

## 1. O risco específico do multi-turno

O runtime conversacional (Missão 025) reusa referências de contexto entre
turnos (`isaConversationContext.js`) — ex.: "Mostre a proposta da Maria"
(turno 1) resolve `contratoId` a partir de `propostas.contrato_id` e
injeta esse id automaticamente no turno 2 ("E o contrato dela?"). Antes
de PD-56 ser corrigido, havia um risco real e concreto: se o `contratoId`
herdado do turno 1 apontasse para um contrato que NÃO existe, a chamada
de turno 2 teria transporte OK (a tool rodou) mas domínio `NAO_ENCONTRADO`
— e `isaResponse.js` classificaria isso como `CONFIRMADO`, fazendo a ISA
"confirmar" um contrato que nunca foi encontrado.

## 2. O teste (enunciado, exemplo literal da seção 8)

`test/isaConversationalApi.e2e.test.js`, describe "Missão 026 (PD-56/
PD-57, enunciado seção 8 — CONVERSAÇÃO) — resultado técnico do turno 1
nunca vira resultado de negócio falso no turno 2":

1. Turno 1 — "Mostre a proposta da Maria." com `propostaId: 'prop-2'`
 (fixture nova: uma proposta REAL cujo `contrato_id` aponta para
 `'ctr-fantasma'`, que não existe no serviço fake do ICON). Sucesso de
 negócio real: `r1.corpo.status === 'confirmado'`.
2. Turno 2 — "E o contrato dela?", mesma sessão, SEM nenhum id explícito
 no texto. O `contratoId` vem do contexto ('ctr-fantasma') — a CHAMADA
 ao ICON de fato acontece (`chamadasIconContrato` prova isso,
 instrumentação honesta do serviço fake — o corpo do canal nunca expõe
 `dados`), mas o contrato não existe.
3. Asserção central: `r2.corpo.status === 'nao_encontrado'`, NUNCA
 `'confirmado'`; `r2.corpo.response.mensagem` nunca contém "confirmad".

Antes da correção de PD-56, este exato cenário produzia `'confirmado'`
no turno 2 — o teste falha deliberadamente se a regressão voltar (é a
prova viva de que o bug está corrigido, não apenas um teste novo
genérico).

## 3. Cenário A/B (Missão 025) — revalidados, não regredidos

Os dois cenários multi-turno pré-existentes (`Cenário A`: proposta→
contrato→"está assinado?"; `Cenário B`: paciente→cobertura de escala,
workflow IPAD→IESC→IOPS) continuam passando sem nenhuma alteração de
asserção de conteúdo — ambos já exercitavam caminhos de sucesso de
negócio REAL (nunca dependiam do bug de PD-56/PD-57 para "passar"). A
asserção solta pré-existente `expect(['confirmado', 'parcial']).toContain(
r2.corpo.status)` no Cenário B permanece válida e agora é, adicionalmente,
DETERMINISTICAMENTE `'confirmado'` (o workflow de exemplo usa tools IESC/
IOPS da convenção antiga, sempre classificadas como sucesso de domínio) —
não estreitada porque não havia necessidade de tocar num teste já
correto.

## 4. Segurança preservada (enunciado seção 9)

A instrumentação honesta (`chamadasIcrmProposta`/`chamadasIconContrato`/
`chamadasIpadPacienteId`) prova que a correção de PD-56/PD-57 não abriu
NENHUM caminho de bypass: os testes "SEGURANÇA — sem sessão" (Cenário A e
B) continuam passando sem alteração — uma sessão nova nunca herda
referência de outra, com ou sem a correção de classificação de negócio.

## 5. Testes

`isaConversationalApi.e2e.test.js`: 5→6 testes (novo cenário de
NOT_FOUND multi-turno); `isaConversationalApiSecurity.test.js` (11,
inalterados); `isaConversationalApiObservability.test.js` (5,
inalterados).
