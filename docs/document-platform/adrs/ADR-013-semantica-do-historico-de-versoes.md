# ADR-013 — Semântica do Histórico de Versões do Template Registry

> 2026-07-17 · Status: **Aceita** (aprovada conceitualmente pelo PO — originada no Gate 4 da homologação SDP Baseline v1.2, `19_SDP_PUBLISHING.md`). Cláusulas afetadas: CT-09 (snapshot-antes-de-update, `09_TEMPLATE_REGISTRY.md` §3.1) — nenhuma cláusula SC-* é alterada, apenas a implementação de CT-09 é precisada. **Nenhuma linha de código foi alterada por esta ADR.** Implementação liberada — não é condicionada à confirmação de dados da Fase 1 (essa confirmação só decide se existe uma tarefa adicional de saneamento, ver "Plano de migração" abaixo).

## Contexto

Na primeira execução real do Publisher contra o PocketBase de produção, a republicação de `contrato-particular-servicos` falhou com:

```
POST /api/collections/sdp_template_versoes/records → 400
data: { template: "validation_not_unique", versao: "validation_not_unique" }
```

Rastreando o caminho de código (`publisher/index.js` → `SDP.updateTemplate` → `platform/template-registry/index.js:atualizar` → `registry-persistencia/index.js:atualizar` linha 86 → `pocketbase-adapter.js:atualizarTemplatePersistido`), a causa não está em nenhum desses arquivos individualmente — está numa contradição na definição do histórico:

- `registrar` (`platform/template-registry/index.js` linha 191) grava, no momento da CRIAÇÃO do template, uma entrada de histórico `{ versao: 1, motivo: 'registro inicial' }` — ou seja, a versão 1 já nasce dentro de `historico[]`.
- `atualizar` (mesma arquivo, linha 221-222) grava uma NOVA entrada de histórico com `versao: atual.versaoAtual` — ou seja, na primeira vez que `atualizar` roda sobre qualquer template, ele tenta arquivar "a versão 1" de novo, gerando uma segunda entrada com `versao: 1` no mesmo array.

Em memória isso nunca quebrou nada — `historico` é um array JS sem checagem de unicidade — e por isso passou despercebido pelos ~292 testes do núcleo síncrono. O teste que mais se aproxima do cenário real (`registry-persistencia.test.js`, `'publicar e atualizar atualizam a linha persistida; atualizar acrescenta histórico'`) roda exatamente essa sequência (registrar → publicar → atualizar), mas contra um fake de PocketBase (`criarPbFake`) cujo `create` aceita qualquer dado sem validar índice único — o mesmo cenário, contra o schema real (`sdp_template_versoes` com índice único `template+versao`, migrations 126/127), rejeita a escrita. Os seeds de produção (migrations 128/129, e presumivelmente 130) seguem fielmente o padrão de `registrar`: todos os 56 templates hoje persistidos já têm uma linha `versao: 1, motivo: "registro inicial"` — logo, qualquer um deles vai colidir da mesma forma na primeira vez que for atualizado via Publisher.

## A pergunta que esta ADR responde

Duas semânticas de histórico são logicamente possíveis, e o código atual mistura as duas sem decidir por nenhuma:

**Modelo A — histórico = todas as versões já publicadas.** `v1, v2, v3,...` — a versão inicial é, ela mesma, a primeira entrada do histórico. Cada versão recebe exatamente uma entrada, gravada no momento em que aquela versão passa a existir.

**Modelo B — histórico = versões substituídas.** A versão vigente nunca está "no histórico" — ela é apenas `registro.arvore` + `registro.versaoAtual`. Uma versão só entra em `historico[]` no instante em que é substituída pela próxima.

## Decisão

**Adoto o Modelo A** — histórico é o registro append-only de todas as versões já publicadas, incluindo a inicial.

Razões:

1. **Menor raio de impacto sobre dados já reais.** Sob o Modelo A, as 56 linhas `sdp_template_versoes` com `versao: 1, motivo: "registro inicial"` já seedadas em produção estão exatamente corretas — nenhuma precisa ser alterada ou removida. Sob o Modelo B, seria necessário migrar (apagar) essas 56 linhas retroativamente, porque sob esse modelo a versão 1 não deveria ter entrado em `historico[]` no momento do registro. Este é, sozinho, o argumento decisivo — ver correção abaixo sobre o argumento 2 originalmente apresentado.
2. ~~Alinhamento com o componente `RevisionHistory`~~ — **argumento retirado após a checklist técnica (ver seção seguinte): `RevisionHistory` não tem nenhuma relação com `historico[]` do Template Registry.** Não uso mais este argumento; a decisão se sustenta inteiramente no item 1 e no item 3 abaixo, mais o fato (confirmado na checklist) de que nenhum consumidor de produção depende da semântica antiga.
3. **CT-09 continua satisfeita.** CT-09 exige "nenhuma escrita sobre template existente sem snapshot prévio da versão corrente no histórico" — isso governa a obrigatoriedade de UMA entrada nova a cada `atualizar`, não o número de versão atribuído a ela. O Modelo A continua gravando exatamente uma entrada por `atualizar`, apenas com o número da versão que está sendo criada em vez do número da versão que está sendo deixada para trás.

## Checklist técnica pré-implementação (executada — busca de código, nenhuma linha alterada)

Antes de afirmar que a correção é segura, verifiquei as 4 perguntas que qualquer mudança nesta semântica precisa responder:

1. **Existe código que consulta `historico` assumindo que ele contém só versões substituídas?** Em produção, não — busquei todos os consumidores de `.historico`/`historicoTemplate` no repositório. A fachada (`document-api/index.js`), o Document Studio (`document-studio/templates.js`, `historicoDoStudio`) e `registry-persistencia/index.js` (linha 86, `registro.historico[registro.historico.length - 1]`) apenas repassam o array ou leem o ÚLTIMO elemento — nenhum depende do número de versão específico de uma entrada. Em **testes**, sim: `ct-09-snapshot-antes-de-update.test.js` (linhas 58-60) e `template-registry/index.test.js` (linhas 202-210, com o comentário explícito `// snapshot da versão QUE SAIU (v1), antes de virar v2`) fixam o Modelo B como asserção. Esses testes precisam ser atualizados junto com a correção (listados abaixo).
2. **`RevisionHistory` ordena/exibe corretamente a versão recém-publicada?** Pergunta baseada numa premissa errada de minha parte, corrigida agora: `RevisionHistory` (renderizado em `engine/render/renderers/html.js` linha 273) exibe revisões do **documento gerado** (ex.: aditivos de um contrato já assinado), a partir de `no.conteudo.celulasFormatadas` — dado de negócio resolvido via placeholder/contexto, sem NENHUMA relação com `historico[]` do Template Registry. Removi esse argumento da Decisão acima; não é afetado pela mudança e não sustenta mais nada nesta ADR.
3. **O Publisher usa `versaoAtual` ou lê o histórico em algum ponto?** `publisher/index.js` só lê `registro.versaoAtual` (nunca `.historico`). Quem lê `.historico` é exclusivamente o wrapper `registry-persistencia/index.js` linha 86, e sempre pega o último elemento independentemente do número — funciona identicamente sob os dois modelos.
4. **Existe teste que compare `historico.length` com `versaoAtual`?** Não uma comparação direta, mas várias asserções esperam os dois crescendo juntos (`template-registry/index.test.js` linhas 42, 159, 192; `document-api/index.test.js` linha 124) — isso **continua batendo** sob o Modelo A com a correção proposta, porque `atualizar` continua adicionando exatamente 1 entrada por chamada; só o conteúdo (`versao`/`arvore`) dessa entrada muda.

**Conclusão da checklist:** não há dependência de produção problemática. Há, sim, 3 arquivos de teste cujas asserções/comentários encodam o Modelo B explicitamente e que fazem parte do escopo real da implementação — a frase "a correção fica isolada em `atualizar`" da minha mensagem anterior estava incompleta; a implementação de código fica isolada em `atualizar`, mas o escopo completo do Gate 3 (Fase 3) inclui atualizar também estes testes:

- (linhas 58-60)
- (linhas 159, 202-210)
- (linha 49 — só o comentário está errado, a asserção em si, `historico[0].versao === 1`, continua válida sob o Modelo A)

## Mudança de arquitetura proposta (não implementada por esta ADR)

- **`registrar`** (`platform/template-registry/index.js`) — **sem alteração.** Continua gravando `historico: [{ versao: 1,... }]` no momento da criação; sob o Modelo A isso já está correto.
- **`atualizar`** (mesmo arquivo, linhas 220-224) — a entrada gravada em `historico[]` passa a descrever a versão **nova** sendo criada, não a versão antiga sendo retirada:
 - `versao: atual.versaoAtual + 1` (hoje: `atual.versaoAtual`)
 - `arvore: novaArvore` (hoje: `atual.arvore`)
 - `motivo`/`autor`/`data` continuam como já estão (já descrevem a mudança atual).
- **`registry-persistencia/index.js`** e **`pocketbase-adapter.js`** — nenhuma alteração de lógica. Ambos apenas transportam a entrada que o núcleo decide; corrigido o núcleo, o restante do fluxo passa a funcionar sem tocar em nada.
- **Publisher** (`documentos-sdp/publisher/index.js`) — nenhuma alteração. Já delega inteiramente a `SDP.updateTemplate`/`atualizar`; o comportamento observado (`versaoNova: registro.versaoAtual`) não muda.
- **3 arquivos de teste** (listados na checklist acima) — asserções/comentários atualizados para refletir o Modelo A. Isto é esperado e faz parte da Fase 3, não um efeito colateral escondido.

## Plano de migração dos templates já publicados

**Nenhuma migration de dados é necessária** para os 56 templates já seedados — sob o Modelo A, a linha `versao: 1` de cada um já é exatamente o que o modelo exige. O primeiro `atualizar` real sobre qualquer um deles, após a correção, vai gravar corretamente a versão 2 (em vez de tentar reescrever a versão 1).

**Importante: a confirmação de `sdp_templates.versao_atual` (Fase 1, ver `19_SDP_PUBLISHING.md`) não decide SE a implementação pode acontecer — decide apenas se existe uma tarefa ADICIONAL de saneamento de dados antes dela.** A implementação em si (correção de `atualizar` + testes) é a mesma nos dois cenários:

- **Cenário A — `versao_atual = 1` (nenhuma escrita parcial).** Implementar → atualizar os 3 testes → adicionar o teste de integração (critério de aceitação abaixo) → reexecutar o Publisher.
- **Cenário B — `versao_atual = 2` (escrita parcial confirmada).** Registrar a ocorrência → executar o procedimento de reparo pontual sobre a linha de `contrato-particular-servicos` (reverter `versao_atual` para 1, ou gravar a linha de histórico v2 que faltou — decisão a tomar com base no estado exato observado) → **em seguida**, os mesmos passos do Cenário A (implementar → atualizar testes → teste de integração → reexecutar Publisher).

Ou seja: em ambos os cenários a mudança de código é implementada; o que muda é a existência (ou não) de uma etapa prévia de recuperação de dado para esta linha específica.

## Impacto em Publisher / Registry / Adapter

| Componente | Impacto |
|---|---|
| Template Registry (núcleo síncrono) | Único ponto de mudança real — 3 linhas em `atualizar`. |
| Registry Persistência (wrapper + Adapter) | Nenhuma mudança de código; passam a receber uma entrada de histórico com `versao` correta. |
| Publisher | Nenhuma mudança de código; deixa de falhar na primeira republicação de qualquer template já existente. |
| Document API (fachada) | Nenhuma mudança de contrato — `historicoTemplate(id)` continua retornando a mesma forma de array. |
| Document Studio / Document Center (consumidores futuros de `historico`) | Nenhum impacto de contrato; passam a ver uma lista de versões sem números repetidos. |
| Dados já persistidos (56 templates) | Nenhuma migration, exceto a exceção pontual acima, condicionada à Fase 1. |

## Critério de aceitação

A implementação só está pronta quando o cenário abaixo — exatamente o que esta homologação revelou — passa a funcionar de ponta a ponta contra um ambiente que respeite os índices únicos reais do schema (PocketBase real de teste, ou o fake corrigido conforme a seção seguinte):

> Publicar um template novo e republicá-lo duas vezes consecutivas deve produzir:
> - `sdp_templates.versao_atual = 3`;
> - três registros distintos em `sdp_template_versoes` (v1, v2 e v3), cada um com seu próprio `versao` e `arvore`, nenhum repetido;
> - nenhuma violação de unicidade em nenhuma das duas republicações;
> - nenhuma escrita parcial em caso de falha simulada (ex.: se a criação da linha de histórico falhar de propósito no teste, `sdp_templates.versao_atual` não pode ter avançado sozinho — mesmo espírito de CT-08/rollback já usado em `criarTemplatePersistido`/`reverterCriacao`).

Este critério cobre tanto a causa raiz (duplicação de `versao` na primeira atualização) quanto o achado secundário do Gate 4 (risco de escrita parcial entre `sdp_templates.update` e `sdp_template_versoes.create` em `atualizarTemplatePersistido`) — a última linha do critério exige que esse segundo ponto também seja verificado, não só o versionamento.

## Testes de integração obrigatórios (novos — pré-requisito para a implementação)

O gap que permitiu este defeito não é só de lógica — é de cobertura: `criarPbFake` (`registry-persistencia.test.js`) aceita qualquer `create` sem validar unicidade, então nenhum teste em memória seria capaz de detectar essa colisão, mesmo antes desta ADR. Antes de implementar a correção (Fase 3), é preciso:

1. Adicionar uma verificação de índice único ao fake (`criarPbFake`) para as chaves compostas reais do schema (`sdp_template_versoes.template+versao`) — fazendo o fake rejeitar o que o PocketBase real rejeitaria.
2. Escrever um teste permanente cobrindo o ciclo completo **registrar → publicar → atualizar → publicar → atualizar** (duas atualizações, não uma) — este é o teste que verifica o critério de aceitação acima.
3. **Teste de regressão específico do defeito encontrado**: um template já existente com `versaoAtual = 1` e `historico = [{versao: 1,...}]` (exatamente o estado de todos os 56 templates seedados) é atualizado uma vez; o resultado deve ter `versaoAtual = 2` e `historico` com exatamente 2 entradas — `historico[0]` preservada (`versao: 1`, arvore original, intacta e sem duplicação) e `historico[1]` nova (`versao: 2`, arvore nova). Este teste reproduz literalmente o cenário do Gate 1 (template seedado por migration + primeira atualização via Publisher) e é o que mais reduz risco de regressão futura.
4. Manter (não remover) o teste de comportamento em memória já existente (linha 99) — ele continua válido para verificar que `atualizar` incrementa `versaoAtual` e adiciona uma entrada; passa a ganhar a asserção adicional de unicidade do item 2.
5. Registrar esses testes como sentinela obrigatória em qualquer PR futuro que toque `platform/template-registry/index.js` ou `registry-persistencia/*` — mesmo padrão de "suíte-sentinela" já usado para Ata/Contrato/Proposta/PAD/Recibo (`00_INDEX.md`).

## Ordem de execução acordada

1. ~~Aprovar a ADR-013 conceitualmente.~~ ✅ feito (PO, 2026-07-17).
2. Confirmar o estado de `sdp_templates` para `contrato-particular-servicos` (Fase 1) e documentar o resultado — determina se o Cenário B (reparo de dado) entra na sequência antes do passo 3.
3. Implementar a correção em `atualizar` (`platform/template-registry/index.js`).
4. Atualizar os 3 arquivos de teste identificados na checklist.
5. Adicionar o teste de integração do critério de aceitação (índice único no fake + ciclo de 2 republicações).
6. Reexecutar o Publisher e retomar os Gates da homologação (Gate 1 → Gate 5).

## Alternativas rejeitadas

1. **Modelo B (histórico = versões substituídas).** Rejeitado por exigir migration retroativa nas 56 linhas de "registro inicial" já em produção, sem ganho funcional evidente — e sem nenhum consumidor de produção hoje dependendo dessa semântica (checklist acima).
2. **Capturar a exceção no Publisher e seguir em frente.** Rejeitado — trataria o sintoma (o Publisher falha) sem corrigir a causa (o núcleo ainda tentaria duplicar `versao: 1` em qualquer consumidor futuro que chame `atualizar` pela primeira vez sobre um template já existente, dentro ou fora do Publisher).
3. **Adicionar deduplicação no Adapter (ignorar erro de unicidade em `sdp_template_versoes` e seguir).** Rejeitado — mascararia a inconsistência em vez de resolvê-la, e deixaria `historico[]` em memória (com a entrada duplicada) permanentemente divergente do que está persistido.

## Consequências

- Toda "primeira atualização" de um template — já existente hoje ou registrado no futuro — passa a gravar a versão seguinte corretamente, em vez de colidir com a versão inicial.
- `historico[]` se torna, na prática (não só na intenção documentada em CT-09), um log append-only onde nenhum número de versão é reescrito — a invariante que o schema do PocketBase já impunha por índice único passa a ser respeitada pelo núcleo síncrono antes mesmo de chegar ao banco.
- Nenhum contrato público muda: `historicoTemplate(id)`, `SDP.updateTemplate`, o Publisher e os wireframes já desenhados para o Document Center continuam válidos sem alteração.
- Fica estabelecido, para qualquer trabalho futuro sobre o Template Registry, que testes contra um fake de PocketBase devem simular os índices únicos reais do schema — não apenas o comportamento "feliz" de create/update.
