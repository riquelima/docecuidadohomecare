# CHANNEL-RESPONSE-INTEGRITY.md — Missão 026 (Response Integrity + Business Outcome Semantics)

PD-56/PD-57, enunciado seção 5. Como `channelResponse.js` foi corrigido
para refletir o resultado REAL da ISA, preservando 100% do contrato
público existente (enunciado: "não alterar contratos públicos
desnecessariamente. Preservar retrocompatibilidade").

## 1. O que mudou — e por quê é suficiente

`channelResponse.js::consolidarRespostaCanal` NUNCA precisou de lógica
de classificação própria — ele sempre foi um espelho fino de
`resposta` (o retorno de `isaResponse.js`). A raiz de PD-56/PD-57 estava
**a montante** (`isaResponse.js`/`isaCore.js`), não neste arquivo. Uma vez
corrigida a origem, a maior parte da correção aqui é **automática**:
`actions = resposta.confirmados.map(...)` agora reflete corretamente
quantas ações foram de fato confirmadas, porque `resposta.confirmados`
agora exclui itens negados/não encontrados.

O que este arquivo precisou, de fato, mudar (tudo aditivo):

1. **Dois valores novos em `STATUS_SAIDA`**: `NAO_ENCONTRADO` (
 `'nao_encontrado'`) e `ACESSO_NEGADO` (`'acesso_negado'`).
 Deliberadamente uma STRING DIFERENTE do `NEGADO`/`'negado'` já
 existente (Missão 011) — aquele é sobre a PRÓPRIA solicitação ISA ter
 sido barrada pela Policy Layer ANTES de qualquer resultado de domínio
 (`ESTADOS_PROCESSAMENTO.NEGADO`); `ACESSO_NEGADO` é sobre um agente de
 DOMÍNIO ter negado acesso a um recurso específico DEPOIS de rodar (ex.:
 ICON `ACESSO_NEGADO`). Conflar os dois sob a mesma string apagaria essa
 distinção para qualquer consumidor que inspecione `status`.
2. **Dois mapeamentos novos** em `MAPA_TIPO_RESPOSTA_PARA_STATUS`
 (`TIPOS_RESPOSTA.NAO_ENCONTRADO`→`STATUS_SAIDA.NAO_ENCONTRADO`,
 `TIPOS_RESPOSTA.NEGADO`→`STATUS_SAIDA.ACESSO_NEGADO`).
3. **Dois `case` novos** em `resumoLegivel` — mensagens alinhadas aos
 exemplos explícitos do enunciado seção 3 ("Contrato inexistente →
 informar não encontrado"; "Acesso negado → informar ausência de
 autorização adequada, sem revelar dados protegidos").
4. **Dois campos de nível superior novos, aditivos**: `naoEncontrados` e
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
 inválida) — comportamento inalterado, só ganhou os dois campos aditivos
 vazios para consistência de forma.
- Nenhum consumidor existente (`apiChannelAdapter.js`,
 `whatsappChannelAdapter.js`, `isaConversationalApi.js`) precisou de
 QUALQUER alteração — todos os três já reusam `consolidarRespostaCanal`
 sem modificação (ver `IWA-RESPONSE-INTEGRATION.md`).

## 3. Segurança (enunciado seção 9) — nunca revelar dados através de mensagens de erro/negação

Testado explicitamente em `isaResponseIntegrity.e2e.test.js` (cenário 4):
um item em `negados` no corpo do canal nunca inclui `dados` — a mensagem
de `resumoLegivel` para `NEGADO` é sempre o texto genérico "acesso
negado: autorização insuficiente para esta consulta", nunca interpolando
qualquer campo do recurso negado (ex.: número de contrato). O mesmo vale
para `naoEncontrados` — nunca inclui `dados`.

## 4. HTTP status — confirmação de que já estava correto

`apiChannelAdapter.js::processarRequisicao` devolve `httpStatus: 200`
para QUALQUER `resultadoIsa` processado, independente do `status` do
corpo (`confirmado`/`erro`/`nao_encontrado`/`acesso_negado`/`parcial`/...)
— só falhas de TRANSPORTE do próprio canal (auth 401, rate limit 429,
entrada inválida 400, duplicata 409) usam um código diferente de 200.
Isto já implementava corretamente o princípio "HTTP 200 ≠ resultado de
negócio" ANTES desta missão — confirmado, não alterado. A correção desta
missão foi inteiramente no CORPO da resposta.

## 5. Testes

`channelResponse.test.js` (8, inalterados), `apiChannelAdapter.test.js`
(14, inalterados), `isaResponseIntegrity.e2e.test.js` (10 novos,
cenários 1-4 e 10-11 exercitam `consolidarRespostaCanal`/
`criarAdapterApi` de ponta a ponta, incluindo a asserção explícita
`httpStatus === 200` combinada com `corpo.status` de negócio negativo).

## 6. Missão 036 (Response Delivery Integrity) — o gap NÃO estava mais na origem

A Missão "035 — Correção Final" corrigiu a origem (`isaCore.js`) e este
arquivo já preservava/repassava `resposta` corretamente para a maioria
dos casos (seção 1 acima). Mas o piloto real (relatório "PILOT BUSINESS
RESPONSE GAP DIAGNOSED") mostrou que a frase de negócio nova daquela
missão (`mensagemNegocio`, calculada em
`isaCore.js::construirMensagemNegocioPrecondicao`) NUNCA chegava ao
usuário final, por DOIS gaps distintos e empilhados, nenhum deles na
origem (ISA):

1. **`channelResponse.js` descartava o campo na fronteira do canal** —
 `naoEncontrados`/`negados`/`erros`/`pendencias` só copiavam
 `dominio`/`agentId`/`tool`/`motivo` (este último já existia desde a
 Missão 011 só para `pendencias`) — nunca `mensagemNegocio` nem
 `workflowCandidate`. `resumoLegivel()` (a função que produz
 `response.mensagem`, o único campo que o piloto de fato exibia até
 esta missão) tinha um texto genérico por contagem HARDCODED para cada
 `tipo`, sem nunca olhar para o item que causou o resultado.
2. **`isaConversationalApi.js::corpoFinal` nunca encaminhava os baldes de
 nível superior** — mesmo depois de (1) corrigido, `naoEncontrados`/
 `negados`/`errors`/`ambiguidades` que `consolidarRespostaCanal` já
 calculava corretamente eram descartados ANTES de chegar ao corpo HTTP
 real (só `response`/`status`/`auditRef`/`sessionId`/`turn` sobreviviam).

Correção (ambas ADITIVAS, nenhum campo/valor anterior renomeado, removido
ou teve seu significado alterado):

- `extrairCamposSeguros(item)` (função nova, única fonte de verdade sobre
 o que é seguro expor) passa a preservar `motivo`/`mensagemNegocio`/
 `workflowCandidate` — nunca `dados`/`erro` bruto/`candidatos` — em
 TODOS os baldes (`naoEncontrados`/`negados`/`erros`/`pendencias`/
 `ambiguidades`, este último também novo — ver item abaixo).
- `resumoLegivel()` agora prefere, via `primeiraMensagemNegocio(itens)`,
 a `mensagemNegocio` do item que causou o resultado ao texto genérico
 por contagem — o texto genérico permanece como fallback quando não há
 `mensagemNegocio` (retrocompatibilidade total com os 7 testes
 pré-existentes de `channelResponse.test.js`, nenhum deles usa itens com
 `mensagemNegocio`).
- Balde `ambiguidades` — NOVO. `TIPOS_RESPOSTA.AMBIGUIDADE` nunca tinha
 representação própria no contrato do canal (caía no fallback genérico
 `STATUS_SAIDA.ERRO`, indistinguível de uma falha técnica). Agora tem
 `STATUS_SAIDA.AMBIGUO` próprio e um balde de nível superior, mesmo
 padrão de `naoEncontrados`/`negados`.
- `isaConversationalApi.js::corpoFinal` agora inclui
 `naoEncontrados`/`negados`/`errors`/`ambiguidades` (os MESMOS objetos
 que `consolidarRespostaCanal` já produzia, já seguros — nenhuma
 transformação nova nesta camada). `actions`/`approvals` permanecem
 FORA do escopo desta correção (carregam `dados` por desenho, Missão
 026) — expor resultado de sucesso é uma decisão separada, não pedida
 nesta missão.

`isaRealPilotCli.mjs` — terceira e última camada do mesmo gap: o CLI só
lia `response.mensagem`/`response.pendencias`, nunca os baldes de nível
superior (que antes desta missão nem chegavam ao corpo HTTP mesmo). Nova
função `formatarItem(item)` (única, reusada por todos os baldes: prefere
`mensagemNegocio` > `motivo` > `erro.mensagem`/`erro.nome` > fallback
`dominio/agentId`) — `formatarResposta` agora imprime, na ordem exigida
(mensagem principal, pendências, não encontrados, negados, erros,
ambiguidades), cada balde quando presente. Nunca imprime `dados`/token/
apiKey/payload bruto de tool — provado em
`test/isaRealPilotCliFormatting.test.js`.

Também corrigido (Missão 036, seção 4 do enunciado): o texto residual "...
ambiente de PILOTO, somente leitura, dados fictícios — nunca produção."
em `isaRealPilotCli.mjs` era FALSO para este CLI especificamente (ele
conecta ao PocketBase REAL do responsável do projeto desde a Missão 033
— `pilotCli.mjs`, Missão 032, é quem de fato usa um `pb_data_pilot`
isolado/fictício). Novo texto: "ambiente de DESENVOLVIMENTO/PILOTO,
conectado ao PocketBase REAL (dados reais), somente LEITURA — nenhuma
ação de escrita de negócio é exposta por este CLI, nunca produção
pública."

Testes novos: `channelResponse.test.js` (+8, preservação de
`mensagemNegocio`/`motivo`/`workflowCandidate` em cada balde, preferência
de `resumoLegivel`, balde/status `ambiguidades`/`AMBIGUO` novo, nunca
expõe `dados`), `test/isaResponseDeliveryIntegrity.e2e.test.js` (novo, 3
testes — TESTE PRINCIPAL/seção 5 e TESTES API/seção 6 do enunciado, prova
de ponta a ponta via `criarAdapterConversacional.processarMensagem`, o
MESMO nível que o piloto real usa via HTTP), `test/
isaRealPilotCliFormatting.test.js` (novo, 12 testes — TESTES CLI/seção 7,
extrai o código-fonte real de `formatarItem`/`formatarResposta` do
arquivo em disco para testar sem nunca disparar `main()`/rede/PocketBase
reais). Regressão completa: agent-os-core 120/120 (inalterado), agent-
runtime 111 arquivos / 1197 passed + 1 skip (era 109/1174+1 antes desta
missão — 23 testes novos, nenhum pré-existente removido/enfraquecido).
Ver `MAPA.md` entrada 244 e `DECISIONS.md` §93.

Nenhuma alteração em Decision Engine, Workflow Engine, Entity Resolution,
Preconditions, NLU, provider Anthropic, Policy Layer, Permission Model,
Network Identity, Session, Operational State ou Agent Registry — escopo
estritamente limitado a `channelResponse.js`/`isaConversationalApi.js`/
`isaRealPilotCli.mjs` (a camada de ENTREGA da resposta, nunca a semântica
de negócio já corrigida pela Missão "035 — Correção Final").
