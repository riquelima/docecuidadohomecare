# OPERATIONAL STATE SECURITY — Missão 030

## Checklist do enunciado §13

| Item | Como é garantido |
|---|---|
| Acesso por agente | Todas as 7 collections usam `@request.auth.is_agente_isa = true` em `listRule`/`viewRule`/`createRule`/`updateRule` — só a conta técnica `agente:isa` (reuso, migrations 231/232) tem acesso. Nenhuma outra conta técnica (IOPS/IESC/futuras) nem usuário humano é autorizado. |
| Least privilege | Nenhuma collection nova concede mais do que o estritamente necessário: `agent_audit`/`handoff`/`approval` têm `updateRule`/`deleteRule: null` onde a semântica exige (append-only ou histórico imutável); `rate_limit_state` é a única com `deleteRule` não-nulo (linhas são podáveis por design). |
| Isolamento | Reuso da MESMA conta técnica `agente:isa` para as 7 collections é uma decisão deliberada (enunciado §3: "reutilizar estruturas existentes") — o isolamento real está entre `agente:isa` e as DEMAIS contas técnicas (IOPS/IESC), nunca entre as 7 collections novas entre si (todas pertencem à mesma camada de infraestrutura ISA/IWA). |
| Auditoria | A própria fundação desta missão (`agent_audit`) é o mecanismo de auditoria — nenhuma escrita a qualquer uma das 7 collections passa despercebida: `agent_audit` registra a trilha de decisão que leva a cada escrita operacional. |
| Concorrência | Ver `MULTI-INSTANCE-READINESS.md` — índices únicos como mecanismo de atomicidade em toda escrita que precisa de exclusividade. |
| Tampering | Nenhuma das 7 collections é gravável por nenhum usuário humano nem por nenhuma outra conta técnica — só `agente:isa`, autenticado via senha lida de variável de ambiente (`AGENT_ISA_TECH_PASSWORD`), nunca hardcoded. |
| Cross-agent state | **Provado empiricamente** contra um PocketBase 0.38.0 real: um registro criado com o token de `agente:isa` retorna HTTP 200 quando consultado por ID pelo PRÓPRIO `agente:isa`; o MESMO registro consultado por ID com o token de `agente:iops` retorna HTTP **404** (nunca 403 — PocketBase aplica a regra como filtro, não como gate do endpoint; um `list` com regra negada retorna 200 com lista vazia, não 403 — comportamento documentado do PocketBase, verificado nesta missão para não ser mal-interpretado como falha de segurança). |
| Cross-user state | Nenhuma das 7 collections é acessível por nenhuma conta de usuário humano (`users`) — só contas técnicas via `agentes_tecnicos`, e só `agente:isa` entre elas. |

## Garantia central preservada (enunciado §10): approval nunca cria autorização por si só

A persistência de `approval` é **puramente informativa**. Nenhum teste, nenhuma função de
`approvalStore.js`/`approvalLayer.js` lê da collection `approval` para decidir se uma ação é
autorizada — `policyLayer.js::autorizarExecucaoAutomatica` continua sendo o **único** ponto de
decisão de autonomia, exatamente como antes desta missão. `test/approvalPersistence.test.js`
documenta explicitamente esta garantia (nenhuma chamada a `policyLayer` em nenhum dos testes de
persistência de approval).

## Por que a nova infraestrutura nunca aumenta autonomia (enunciado §18)

Nenhuma das 7 collections, nenhum dos hooks (`definirSinkPersistente`,
`definirStoreExecucaoPersistente`, `definirIdempotencyStore`, `definirMirrorPersistente`,
`config.rateLimiter`) concede a nenhum agente uma capacidade nova de escrita de negócio, pagamento,
contrato, escala, ou mensagem externa. Todos os 7 agentes de domínio permanecem LOW/LOW — nenhum
`autonomiaAtual`/`autonomiaMaxima` foi alterado nesta missão. A infraestrutura de persistência é
estritamente **observacional e de recuperação**: ela registra o que os agentes já faziam e permite
retomar workflows já autorizados, nunca autoriza algo novo.

## Metodologia de validação (honestidade sobre o que foi e não foi testado contra infraestrutura real)

Toda alegação de segurança neste documento marcada "provado empiricamente" foi validada contra um
binário PocketBase 0.38.0 real, rodando em um diretório de dados descartável (nunca `pb_data`/
`pb_data_test` originais — confirmado intocado via `stat` de mtime antes/depois de cada validação).
Alegações não marcadas como empíricas (ex.: comportamento sob um cluster real de múltiplos
processos) são inferências do modelo, não observações diretas — ver `MULTI-INSTANCE-READINESS.md`
para a distinção explícita.
