# Channel Response Integrity

PD-56/PD-57. Como `channelResponse.js` reflete o resultado REAL da ISA, preservando 100% do contrato
público existente: contratos públicos não mudam sem necessidade, e a retrocompatibilidade é
preservada.

## 1. O que mudou — e por quê é suficiente

`channelResponse.js::consolidarRespostaCanal` NUNCA precisou de lógica
de classificação própria — ele sempre foi um espelho fino de
`resposta` (o retorno de `isaResponse.js`). A raiz de PD-56/PD-57 estava
**a montante** (`isaResponse.js`/`isaCore.js`), não neste arquivo. Uma vez
corrigida a origem, a maior parte da correção aqui é **automática**:
`actions = resposta.confirmados.map(...)` agora reflete corretamente
quantas ações foram de fato confirmadas, porque `resposta.confirmados`
agora exclui itens negados/não encontrados.

O que o contrato de saída do canal precisa carregar, além do que já carregava (tudo aditivo):

1. **Dois valores em `STATUS_SAIDA`**: `NAO_ENCONTRADO` (
 `'nao_encontrado'`) e `ACESSO_NEGADO` (`'acesso_negado'`).
 Deliberadamente uma STRING DIFERENTE do `NEGADO`/`'negado'` — aquele é sobre a PRÓPRIA
 solicitação ISA ter
 sido barrada pela Policy Layer ANTES de qualquer resultado de domínio
 (`ESTADOS_PROCESSAMENTO.NEGADO`); `ACESSO_NEGADO` é sobre um agente de
 DOMÍNIO ter negado acesso a um recurso específico DEPOIS de rodar (ex.:
 ICON `ACESSO_NEGADO`). Conflar os dois sob a mesma string apagaria essa
 distinção para qualquer consumidor que inspecione `status`.
2. **Dois mapeamentos** em `MAPA_TIPO_RESPOSTA_PARA_STATUS`
 (`TIPOS_RESPOSTA.NAO_ENCONTRADO`→`STATUS_SAIDA.NAO_ENCONTRADO`,
 `TIPOS_RESPOSTA.NEGADO`→`STATUS_SAIDA.ACESSO_NEGADO`).
3. **Dois `case`** em `resumoLegivel` — um contrato inexistente informa "não encontrado"; um
 acesso negado informa a ausência de autorização adequada, sem revelar dados protegidos.
4. **Dois campos de nível superior, aditivos**: `naoEncontrados` e
 `negados` no corpo devolvido por `consolidarRespostaCanal` (e, com
 arrays vazios, em `respostaRecusadaNoCanal` e no ramo de
 `estado !== PROCESSADO`) — mesmo padrão de `pendencias`, para que um
 consumidor programático veja o resultado sem parsear texto livre.
 Nenhum dos dois inclui `dados` (ver seção 3, segurança).

## 2. O que NÃO mudou

- `messageId`/`correlationId`/`auditRef`/`status`/`response`/`actions`/
 `approvals`/`errors` — mesma forma, mesmo significado para todo item
 que já pertencia a eles.
- `respostaRecusadaNoCanal` (auth negada/duplicata/rate limit/entrada
 inválida) — mesmo comportamento, com os dois campos aditivos
 vazios por consistência de forma.
- Nenhum consumidor (`apiChannelAdapter.js`,
 `whatsappChannelAdapter.js`, `isaConversationalApi.js`) precisa de
 QUALQUER alteração — todos os três reusam `consolidarRespostaCanal`
 sem modificação (ver `IWA-RESPONSE-INTEGRATION.md`).

## 3. Segurança — nunca revelar dados através de mensagens de erro/negação

Nem `negados` nem `naoEncontrados` incluem `dados`: um balde de resultado negativo carrega apenas o
que identifica o item e o motivo, nunca o conteúdo do registro que o usuário não pôde ver.

## 4. HTTP status

`apiChannelAdapter.js::processarRequisicao` devolve `httpStatus: 200`
para QUALQUER `resultadoIsa` processado, independente do `status` do
corpo (`confirmado`/`erro`/`nao_encontrado`/`acesso_negado`/`parcial`/...)
— só falhas de TRANSPORTE do próprio canal (auth 401, rate limit 429,
entrada inválida 400, duplicata 409) usam um código diferente de 200.
Esse é o princípio "HTTP 200 ≠ resultado de negócio": o desfecho de negócio vive no CORPO da
resposta, nunca no código HTTP.

## 5. Entrega da resposta até o usuário final

A frase de negócio calculada na origem
(`mensagemNegocio`, em `isaCore.js::construirMensagemNegocioPrecondicao`) não chegava ao
usuário final por DOIS gaps empilhados, nenhum deles na origem (ISA):

1. **`channelResponse.js` descartava o campo na fronteira do canal** —
 `naoEncontrados`/`negados`/`erros`/`pendencias` só copiavam
 `dominio`/`agentId`/`tool`/`motivo` (este último só para `pendencias`) — nunca
 `mensagemNegocio` nem `workflowCandidate`. `resumoLegivel()` (a função que produz
 `response.mensagem`, o único campo que o CLI do piloto exibia) tinha um texto genérico por
 contagem, HARDCODED para cada `tipo`, sem nunca olhar para o item que causou o resultado.
2. **`isaConversationalApi.js::corpoFinal` nunca encaminhava os baldes de
 nível superior** — mesmo depois de (1) corrigido, `naoEncontrados`/
 `negados`/`errors`/`ambiguidades` que `consolidarRespostaCanal` já
 calculava corretamente eram descartados ANTES de chegar ao corpo HTTP
 real (só `response`/`status`/`auditRef`/`sessionId`/`turn` sobreviviam).

Correção (ambas ADITIVAS — nenhum campo ou valor anterior é renomeado, removido ou tem seu
significado alterado):

- `extrairCamposSeguros(item)` (função nova, única fonte de verdade sobre
 o que é seguro expor) passa a preservar `motivo`/`mensagemNegocio`/
 `workflowCandidate` — nunca `dados`/`erro` bruto/`candidatos` — em
 TODOS os baldes (`naoEncontrados`/`negados`/`erros`/`pendencias`/
 `ambiguidades`, este último também novo — ver item abaixo).
- Balde `ambiguidades`. Sem ele, `TIPOS_RESPOSTA.AMBIGUIDADE` não tinha
 representação própria no contrato do canal (caía no fallback genérico
 `STATUS_SAIDA.ERRO`, indistinguível de uma falha técnica). Tem
 `STATUS_SAIDA.AMBIGUO` próprio e um balde de nível superior, mesmo
 padrão de `naoEncontrados`/`negados`.
- `isaConversationalApi.js::corpoFinal` inclui
 `naoEncontrados`/`negados`/`errors`/`ambiguidades` (os MESMOS objetos
 que `consolidarRespostaCanal` produz, já seguros — nenhuma
 transformação nesta camada). `actions`/`approvals` permanecem
 FORA deste escopo: carregam `dados` por desenho, e expor resultado de sucesso é uma decisão
 separada.

`isaRealPilotCli.mjs` é a terceira camada do mesmo gap: o CLI só lia `response.mensagem`/`response.pendencias`, nunca os baldes de nível superior. A função `formatarItem(item)` (única, reusada por todos os baldes: prefere `mensagemNegocio` > `motivo` > `erro.mensagem`/`erro.nome` > fallback `dominio/agentId`) resolve isso — `formatarResposta` imprime, na ordem definida (mensagem principal, pendências, não encontrados, negados, erros, ambiguidades), cada balde quando presente.

O aviso de contexto do `isaRealPilotCli.mjs` diz "ambiente de DESENVOLVIMENTO/PILOTO,
conectado ao PocketBase REAL (dados reais), somente LEITURA — nenhuma
ação de escrita de negócio é exposta por este CLI, nunca produção
pública." Isso é literal: este CLI conecta ao PocketBase REAL do responsável do projeto;
quem usa um `pb_data_pilot` isolado, com dados fictícios, é o `pilotCli.mjs`. Um aviso de "dados
fictícios" aqui seria falso.

Ver `DECISIONS.md` §93.

Nenhuma alteração em Decision Engine, Workflow Engine, Entity Resolution,
Preconditions, NLU, provider Anthropic, Policy Layer, Permission Model,
Network Identity, Session, Operational State ou Agent Registry — escopo
estritamente limitado a `channelResponse.js`/`isaConversationalApi.js`/
`isaRealPilotCli.mjs`: a camada de ENTREGA da resposta, nunca a semântica de negócio.
