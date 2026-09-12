# Operational State Security

## Garantias, item a item

| Item | Como é garantido |
|---|---|
| Acesso por agente | Todas as 7 collections usam `@request.auth.is_agente_isa = true` em `listRule`/`viewRule`/`createRule`/`updateRule` — só a conta técnica `agente:isa` (migrations 231/232) tem acesso. Nenhuma outra conta técnica (IOPS/IESC/futuras) nem usuário humano é autorizado. |
| Least privilege | Nenhuma collection concede mais do que o estritamente necessário: `agent_audit`/`handoff`/`approval` têm `updateRule`/`deleteRule: null` onde a semântica exige (append-only ou histórico imutável); `rate_limit_state` é a única com `deleteRule` não-nulo (linhas são podáveis por design). |
| Isolamento | Usar a MESMA conta técnica `agente:isa` para as 7 collections é deliberado — o isolamento real está entre `agente:isa` e as DEMAIS contas técnicas (IOPS/IESC), nunca entre as 7 collections entre si (todas pertencem à mesma camada de infraestrutura ISA/IWA). |
| Auditoria | `agent_audit` é o próprio mecanismo de auditoria — nenhuma escrita a qualquer uma das 7 collections passa despercebida: ele registra a trilha de decisão que leva a cada escrita operacional. |
| Concorrência | Ver `MULTI-INSTANCE-READINESS.md` — índices únicos como mecanismo de atomicidade em toda escrita que precisa de exclusividade. |
| Tampering | Nenhuma das 7 collections é gravável por nenhum usuário humano nem por nenhuma outra conta técnica — só `agente:isa`, autenticado via senha lida de variável de ambiente (`AGENT_ISA_TECH_PASSWORD`), nunca hardcoded. |
| Cross-agent state | Um registro criado com o token de `agente:isa` retorna HTTP 200 quando consultado por ID pelo PRÓPRIO `agente:isa`; o MESMO registro consultado por ID com o token de `agente:iops` retorna HTTP **404** — nunca 403, porque o PocketBase aplica a regra como filtro, não como gate do endpoint. Pelo mesmo motivo, um `list` com regra negada retorna 200 com lista vazia, não 403; é comportamento documentado do PocketBase, não uma falha de segurança. |
| Cross-user state | Nenhuma das 7 collections é acessível por nenhuma conta de usuário humano (`users`) — só contas técnicas via `agentes_tecnicos`, e só `agente:isa` entre elas. |

## Garantia central: approval nunca cria autorização por si só

A persistência de `approval` é **puramente informativa**. Nenhuma função de `approvalStore.js`/`approvalLayer.js` lê da collection `approval` para decidir se uma ação é autorizada — `policyLayer.js::autorizarExecucaoAutomatica` é o **único** ponto de decisão de autonomia.

## Por que esta infraestrutura nunca aumenta autonomia

Nenhuma das 7 collections, nenhum dos hooks (`definirSinkPersistente`,
`definirStoreExecucaoPersistente`, `definirIdempotencyStore`, `definirMirrorPersistente`,
`config.rateLimiter`) concede a nenhum agente uma capacidade nova de escrita de negócio, pagamento,
contrato, escala, ou mensagem externa. Todos os 7 agentes de domínio permanecem LOW/LOW — nenhum
`autonomiaAtual`/`autonomiaMaxima` depende da persistência. A infraestrutura é estritamente
**observacional e de recuperação**: ela registra o que os agentes já faziam e permite retomar
workflows já autorizados, nunca autoriza algo novo.

## Limite do que este documento afirma

As garantias acima decorrem das regras de acesso declaradas nas migrations e do comportamento
documentado do PocketBase. Afirmações sobre o comportamento sob um cluster real de múltiplos
processos são inferências do modelo, não observações diretas — ver `MULTI-INSTANCE-READINESS.md`
para a distinção explícita.
