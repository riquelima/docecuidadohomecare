# Proposta — o cache de idempotência serve resultado sem passar pela Policy Layer

**Status:** PROPOSTA · aguarda decisão de IRMA em `docs/governanca/DECISIONS.md`
**Data:** 11/09/2026 (Fase 3 da reestruturação)
**Módulo:** `apps/agent-os-core/src/salutisAgentAdapter.js`
**Por que é proposta e não correção:** a mudança altera comportamento de um
módulo cuja governança é **congelada** (`docs/ai/GOVERNANCE-FREEZE.md` §1), e
uma das opções envolve uma decisão de produto, não uma escolha mecânica. O
próprio congelamento manda registrar a decisão antes de mexer.

---

## 1. O defeito

`executarAcaoDeAgente()` tem **dois** caminhos que devolvem resultado sem
chamar a Policy Layer:

```
executarAcaoDeAgente()
 ├─:298-311 cache de chamadas EM VOO → return ← sem policy
 └─ executarNucleo()
 ├─:340-354 cache de idempotência → return ← sem policy
 └─:361+ laço de tentativas
 └─:368 autorizarExecucaoAutomatica(...) ← ÚNICO ponto de decisão
```

`autorizarExecucaoAutomatica` é o único lugar onde se verifica:
agente existe · **agente está ativo (kill switch)** · `nivelAcao` ≤
`autonomiaAtual` · aprovação humana, quando exigida.

## 2. Por que isso contradiz o próprio desenho

O comentário imediatamente acima da chamada, em `:362-364`, declara a intenção:

> *"Autoriza a CADA tentativa (nunca reusa uma autorizacao antiga — uma
> desativacao do agente entre tentativas deve ser respeitada imediatamente)."*

A re-autorização por tentativa foi deliberada, para que um kill switch acionado
no meio de um retry valha na hora. O cache de idempotência, introduzido depois
(Missão 042, Gate 2; persistido no PocketBase na ISA-055 Frente R), foi
colocado **antes** dessa barreira. O resultado é que a garantia que o comentário
descreve vale entre tentativas, mas não vale para um replay.

Consequência prática, no caminho **LOW**, que é o que executa hoje:

> Desative um agente com `definirAtivo(id, false)`. Uma chamada repetida com a
> mesma `idempotencyKey` **continua devolvendo sucesso**, servida do cache, sem
> nunca consultar o registro. O kill switch não é consultado.

`GOVERNANCE-FREEZE.md` §3 afirma que o `policyLayer` "recusa estruturalmente
qualquer ação cujo `nivelAcao` exceda a `autonomiaAtual` registrada, mesmo que
o código do agente tente executá-la — a garantia não depende de disciplina de
quem escreve o agente". No caminho de cache, essa garantia não é exercida.

**Gravidade hoje: latente-mas-real.** Exige um cache hit após uma desativação.
Não é explorável por um agente (nenhum eleva a própria autonomia), mas anula o
kill switch, que é justamente o controle de emergência.

## 3. A correção ingênua está errada

Chamar `autorizarExecucaoAutomatica(...)` antes de servir do cache **quebra o
caso HIGH/CRITICAL**: essa função *consome* a aprovação (`policyLayer.js:119-124`
marca `consumida`). Um replay legítimo passaria a falhar por "aprovação já
consumida" — trocando um defeito por outro.

A separação necessária é entre:

| Verificação | Idempotente? | Deve rodar no replay? |
|---|---|---|
| agente existe · **ativo (kill switch)** · `nivelAcao` ≤ `autonomiaAtual` | sim | **sim** |
| resgate/consumo de aprovação humana | **não** (uso único) | **não** |

## 4. Patch proposto

Existe um predicado sem efeito colateral quando chamado **sem** `approvalId`:
`policyLayer.js:191 autorizado({ agentId, acao, nivelAcao })`.

Em `salutisAgentAdapter.js`, antes de **cada** um dos dois retornos de cache:

```js
// Guarda de kill switch / autonomia ANTES de servir do cache.
// Sem approvalId de propósito: esta checagem precisa ser idempotente, e o
// resgate de aprovação é uso único (policyLayer.js:119-124). Ver
// docs/seguranca/PROPOSTA_AGENTOS_CACHE_ANTES_DA_POLICY.md
if (!autorizado({ agentId, acao, nivelAcao })) {
 throw new PolicyDenyError(
 `replay recusado: agente ${agentId} nao esta autorizado a executar ${acao} (${nivelAcao}) neste momento`);
}
```

`PolicyDenyError` já é importado no arquivo (`:32`); falta importar `autorizado`
do mesmo módulo.

### A decisão que não é minha

Para `nivelAcao` **HIGH/CRITICAL**, `autorizado()` devolve `false` (não há
`approvalId`), então **todo replay de ação aprovada passaria a ser recusado**.
Duas leituras defensáveis:

- **(A) Recusar.** Uma aprovação humana é de uso único; um replay é uma execução
 nova e deve exigir aprovação nova. Mais seguro, e coerente com "uso único".
- **(B) Permitir.** O replay devolve o resultado *daquela* execução já aprovada,
 não executa nada de novo; recusar quebraria a idempotência que o cache existe
 para dar.

Hoje a escolha é teórica — **não há nenhum chamador de produção que informe
`approvalId`** (0 chamadores reais de `decidirAprovacaoGovernada`,
`consumirAprovacao` e `listarAprovacoesPendentes` fora de testes e do barrel).
Mas ela precisa estar decidida **antes** de qualquer agente subir de LOW.

Se a decisão for (B), o patch precisa distinguir os níveis: aplicar a guarda só
quando `nivelAcao` for LOW/MEDIUM, e registrar o porquê.

## 5. Testes que a correção exige

Não existe hoje um teste que exercite "kill switch + cache hit". A correção deve
vir com, no mínimo:

1. `definirAtivo(id, false)` + chamada repetida com a mesma `idempotencyKey`
 → espera `PolicyDenyError`, **não** resultado de cache.
2. Mesmo cenário no cache de chamadas **em voo** (`:298-311`) — é o segundo
 caminho e é fácil esquecer dele.
3. Caso de regressão: agente ativo + replay LOW → continua devolvendo
 `deCache: true` como hoje.
4. Conforme a decisão §4, o caso HIGH.

Suíte de referência: `apps/agent-os-core/test/salutisAgentAdapter*.test.js`
(hoje 13 arquivos / 188 testes, todos verdes).

## 6. Achados vizinhos, do mesmo levantamento

Registrados aqui para não se perderem; nenhum foi alterado.

- **`(a)` o ALVO nunca é comparado no resgate.** `policyLayer.js:119-124`
 compara `status`, `agentId`, `acao` e `consumida` — **não** compara `alvo`.
 Uma aprovação para "cancelar atendimento X" poderia ser resgatada para
 "cancelar atendimento Y", desde que a ação e o agente sejam os mesmos. A Fase 2
 descreveu isto como "a ação não é comparada", o que estava errado: a ação **é**
 comparada. É o alvo que não é.
- **`(c)` a camada de aprovação HIGH/CRITICAL não tem consumidor de produção.**
 Fundação testada, sem uso — o que explica por que (a) e (b) nunca apareceram.
- **Dois controles CRITICAL congelados em `GOVERNANCE-FREEZE.md` §2 não têm
 implementação**: dupla aprovação (dois papéis humanos distintos) e proibição
 de retry automático. Estão escritos como garantia e não existem em código.
- **Comentário de segurança desatualizado** em `icrmAgent.js`, descrevendo uma
 garantia removida na Missão 045.

## 7. Recomendação

1. Decidir §4 (A ou B) e registrar em `docs/governanca/DECISIONS.md`.
2. Aplicar o patch com os testes de §5, em commit próprio.
3. Tratar `(a)` como **pré-requisito de elevação de autonomia**: enquanto o alvo
 não for comparado, nenhuma ação HIGH/CRITICAL deveria ser liberada por
 aprovação.
4. Reconciliar `GOVERNANCE-FREEZE.md` §2 com a realidade — ou implementar os
 dois controles, ou marcá-los explicitamente como "congelado, não
 implementado", para que o documento não prometa o que o código não entrega.
