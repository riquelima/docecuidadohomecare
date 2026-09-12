# MULTI-TURN-CONTEXT.md — Missão 025 (ISA Conversational Runtime + Session Real)

## 1. Objetivo (enunciado secão 2/3)

Permitir referências como "a proposta da Maria" → resultado → "e o
contrato dela?" sem: inferir identidade sem evidência; carregar contexto
de outro usuário; misturar sessões; ou criar memória semântica/RAG
(enunciado secão 3 — explicitamente proibido nesta missão).

## 2. O que É uma referência de contexto

Um par opaco `{tipo, id, agentId, turno, resolvidoEm}` — nunca texto
livre, nunca um nome, nunca um dado extraído da MENSAGEM do usuário. Só
entra no contexto de sessão se veio de `resultadosInvocacao[i].dados` com
`ok: true` **e** `dados.ok === true` (sucesso de transporte E de negócio)
— uma tool que negou acesso, ou que só foi chamada mas falhou no nível de
negócio, nunca produz uma referência (`isaConversationContext.js::extrairReferencias`).

## 3. Extração — tabela estática, nunca um scan genérico

```js
const CAMINHOS_EXTRACAO = {
 'ICRM.consultarProposta': [
 (d) => (d.proposta?.id ? { tipo: PROPOSTA, id: d.proposta.id }: null),
 (d) => (d.proposta?.contratoId ? { tipo: CONTRATO, id: d.proposta.contratoId }: null),
 ],
 //... IPAD.consultarPaciente, ICON.consultarContrato, etc.
};
```

Uma tool/agente NÃO listada aqui simplesmente nunca contribui para o
contexto — nenhuma capacidade nova é "inventada" por este módulo. A
dupla extração de `ICRM.consultarProposta` (PROPOSTA + CONTRATO derivado
de `propostas.contrato_id`, já uma relação real e pré-existente desde a
Missão 019) é o que torna "a proposta da Maria" → "e o contrato dela?"
possível sem NENHUMA capacidade de busca por nome — o ICRM continua
nunca localizando por nome (`icrmAgent.js::localizarLead`).

## 4. Injeção — só preenche o que a mensagem ATUAL já pediu

`resolverArgsComContexto` só usa uma referência da sessão para preencher
`argsPorAgente`/`entradaWorkflow` quando:
1. O `agentId` de destino desta solicitação (do roteamento REAL do turno
 atual) tem uma tool que aceita aquele `tipo` (`NOME_ARGUMENTO_POR_TIPO`);
2. `entidadesDetectadas` desta MENSAGEM (classificação léxica do texto
 atual, `isaEntity.js`) já inclui aquele `tipo`;
3. O chamador não informou o argumento explicitamente (nunca sobrescreve
 um valor explícito).

Isso significa: a referência nunca é aplicada "porque existe" — só
porque o turno atual já demonstrou, pelas próprias palavras, que está
falando sobre aquele tipo de entidade.

## 5. Reautorização SEMPRE (garantia estrutural, não só política)

Reusar `contratoId: 'ctr-1'` da sessão é EXATAMENTE equivalente a o
usuário ter digitado `'ctr-1'` neste turno — a chamada resultante passa
pelo MESMO `executarAcaoDeAgente` → Policy Layer → `buscarEAutorizar` de
sempre. Nenhum atalho de autorização existe para dados de sessão.

## 6. Limitação conhecida, documentada por desenho: roteamento é
 por palavra-chave do turno ATUAL, nunca da sessão

`isaRouting.js`/`isaEntity.js` são puramente léxicos sobre a mensagem do
turno atual (propriedade de segurança "zero bypass" já verificada e
preservada — nenhum turno pode rotear para um domínio que a própria
mensagem não menciona). Consequência prática, confirmada por script
`node -e` contra o classificador real ANTES de escrever os testes desta
missão: cada turno ainda precisa conter a(s) palavra(s)-chave de domínio
correspondente(s) (ex.: "contrato", "paciente", "escala"/"cobertura"),
mesmo quando o IDENTIFICADOR específico vem do contexto de sessão, nunca
do texto. "E o contrato dela?" funciona (menciona "contrato"); "E ele?"
sozinho NÃO seria roteado a lugar nenhum — não porque o contexto falhou,
mas porque nenhum domínio foi detectado no turno atual. Isto é uma
propriedade de segurança preservada, não uma limitação a corrigir.

## 7. Merge e limite de referências

`mesclarReferencias`: dedup por `tipo` (a mais recente por `turno`
vence — nunca duas referências do mesmo tipo simultaneamente, o que
eliminaria ambiguidade de "qual proposta" ao reusar), capado em
`MAX_REFERENCIAS = 5` (as mais antigas são descartadas primeiro).

## 8. Cenários obrigatórios (enunciado secão 11) — status

- **Cenário A** (proposta → contrato → status assinatura): 3 turnos, 1
 sessão, `PR-001`→`CT-001` provados via instrumentação do serviço fake
 (não via corpo de resposta — ver `CONVERSATIONAL-TESTING.md` §3).
 `test/isaConversationalApi.e2e.test.js`.
- **Cenário B** (paciente → cobertura de escala, IPAD→IESC→IOPS): 2
 turnos, o segundo aciona o workflow `PATIENT_SCALE_COVERAGE_CHAIN`
 (Missão 022) via `entradaWorkflow.pacienteId` injetado do turno 1 —
 todos os 3 steps completam com o MESMO `pacienteId`. Mesmo arquivo.

## 9. Arquivos

`apps/agent-runtime/src/isa/isaConversationContext.js` (extração/merge/
injeção) · `test/isaConversationContext.test.js` (15 testes unitários) ·
`test/isaConversationalApi.e2e.test.js` (Cenários A/B ponta-a-ponta).
