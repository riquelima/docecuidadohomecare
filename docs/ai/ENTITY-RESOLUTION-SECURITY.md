# ENTITY-RESOLUTION-SECURITY.md — Missão 034 (Entity Resolution Foundation)

Prova, propriedade por propriedade, das 5 garantias de segurança exigidas pelo
enunciado da Missão 034 (seção correspondente do pedido original) para o novo mecanismo
de resolução de entidade (`isaEntityResolution.js`).

## 1. NLU nunca fabrica ID

`extrairReferenciaDeTexto` (a única função que produz uma "referência candidata") é
puramente lexical sobre `envelope.message` — nunca lê `structuredRequest`, nunca lê
qualquer campo produzido por `isaNluAdapter.js`/`isaNluProviderAnthropic.js`. O ID final
devolvido por `resolverReferenciaParaDestino` (`entityId`) vem SEMPRE de
`resultado.dados[campoResultado][0].id`, ou seja, de um registro real devolvido pelo
Service de domínio (`servicos.leads.listar`/`servicos.contratos.listar`), nunca de um
valor derivado do texto. Testado explicitamente: `isaEntityResolution.test.js` ("entityId
vem do Service real, nunca do texto") verifica que o `id` resolvido (`lead-real-id-002`)
não é igual, nem deriva de, nenhuma substring da mensagem original.

## 2. Resolução nunca escapa do escopo do agente/domínio

`resolverReferenciaParaDestino` recusa a tentativa (`NAO_TENTADO`) sempre que
`destino.agentId !== resolvedor.agentId` — ou seja, uma entidade `LEAD` só é resolvida
para um destino já roteado a `ICRM`; uma entidade `CONTRATO`, só para `ICON`. Não existe
nenhum caminho em que a resolução "empreste" a tool de outro domínio ou tente localizar
uma entidade fora do domínio para o qual a mensagem foi roteada
(`isaRouting.js::rotear`, INALTERADO). Testado: "tipo resolvível mas destino de OUTRO
agente -> nunca escapa do escopo do agente".

Adicionalmente, `ENTIDADES.PACIENTE` está PERMANENTEMENTE fora de `RESOLVEDORES` (ver
`ENTITY-RESOLUTION-ICRM.md` seção 4) — mesmo que uma mensagem sobre paciente contenha
dígitos, a resolução nunca é tentada para IPAD. Testado explicitamente.

## 3. Ambiguidade nunca executa a tool de negócio

Quando a resolução devolve `AMBIGUO` (ou `NAO_ENCONTRADO`/`ACESSO_NEGADO`/
`IDENTIDADE_OBRIGATORIA`/`ERRO`), o destino correspondente é REMOVIDO da lista de destinos
que serão de fato invocados (`destinosParaInvocacao`) — o resultado real da tentativa de
resolução (já obtido pela cadeia autorizada) é usado DIRETO como o resultado final
daquele destino, via `resultadosResolucaoFalha`. Não existe nenhum código que, diante de
uma ambiguidade, escolha a primeira candidata, tente novamente com um valor truncado, ou
chame a tool de negócio original com um ID ausente/parcial. Testado: "FALHOU/AMBIGUO:
mais de um match -> nunca escolhe arbitrariamente" (unidade) e "referência ambígua (mais
de um lead) -> tipo AMBIGUIDADE, ISA nunca escolhe sozinha" (E2E).

## 4. Usuário não autorizado não consegue usar a resolução como acesso indireto

A chamada de resolução passa pela MESMA cadeia de autorização de qualquer outra
invocação: `invocarAgentes` -> `executarAcaoDeAgente` (Policy Layer, kill switch, nível
de autonomia) -> autorização de ENTIDADE dentro do agente de domínio
(`buscarEAutorizar`/regras de `icrmAuthorization.js`/`iconAuthorization.js`). Uma
identidade externa sem vínculo (ex.: `cliente` tentando localizar lead por código) recebe
`ACESSO_NEGADO` **antes de qualquer lead ser lido do banco** — a mesma garantia que já
existia para `consultarStatusLead`/`consultarLead`, agora também verdadeira para o passo
de resolução em si. Testado: "FALHOU/ACESSO_NEGADO: identidade sem vínculo interno ->
nega antes de expor qualquer lead" e, fim a fim, "sem identidade confirmada -> resolução
nega (IDENTIDADE_OBRIGATORIA), nunca vaza lead algum". Um agente inativo (kill switch)
também nega a resolução antes de qualquer tentativa de leitura — testado.

## 5. Nenhuma exposição desnecessária de campo sensível

- **Na resposta ao usuário**: o `entityId` resolvido só entra em `argsPorAgente` como
 argumento interno para a PRÓXIMA chamada (`consultarStatusLead`, etc.) — nunca é
 devolvido como um campo próprio na resposta consolidada da ISA.
- **Na auditoria**: o campo aditivo `resolucoesEntidade` guarda `{tipo, agentId,
 referenciaResolvida, estado, entityIdResolvido?}` — a referência JÁ NORMALIZADA (mesma
 categoria de dado que um `leadId` isolado, já auditado em outros campos existentes),
 **nunca a mensagem de texto original do usuário**. Testado: `isaCoreEntityResolution.
 e2e.test.js` confirma `JSON.stringify(auditoria)` não contém o texto da mensagem
 original ("isa me mostre...").
- **No log de erro do provider Anthropic (Problema C)**: ver `PILOT-NOTES-034.md` seção
 2 — o corpo de erro HTTP nunca inclui a API key (enviada só no header `x-api-key`,
 nunca ecoada pela API), e o código já trunca qualquer corpo de resposta a 200
 caracteres por defesa em profundidade, sem alteração nesta missão.

## Resumo de rastreabilidade (testes que provam cada propriedade)

| Propriedade | Arquivo de teste | Cenário |
|---|---|---|
| NLU nunca fabrica ID | `isaEntityResolution.test.js` | "RESOLVIDO:... entityId vem do Service real" |
| Nunca escapa do escopo | `isaEntityResolution.test.js` | "NAO_TENTADO:... PACIENTE" / "... destino de OUTRO agente" |
| Ambiguidade nunca executa | `isaEntityResolution.test.js`, `isaCoreEntityResolution.e2e.test.js` | "FALHOU/AMBIGUO" / "referência ambígua" |
| Zero bypass de autorização | `isaEntityResolution.test.js`, `isaCoreEntityResolution.e2e.test.js` | "ACESSO_NEGADO" / "policy deny" / "sem identidade confirmada" |
| Zero exposição desnecessária | `isaCoreEntityResolution.e2e.test.js` | "AUDIT/TRACE E2E completo... sem PII" |
