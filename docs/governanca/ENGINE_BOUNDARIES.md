# ENGINE_BOUNDARIES.md — Fronteiras oficiais dos motores do Salutis Care OS

> ✅ **ESTADO VERIFICADO — Fase 7, 11/09/2026 (HEAD `228556a`).**
> A tabela abaixo nomeia **24 motores** e cobre os 21 nomes reais de
> `apps/web/src/lib/` **sem nenhuma lacuna** — isso foi confirmado motor a
> motor. O inventário completo da Fase 7 encontrou **39 unidades com forma de
> motor**, porque conta também os motores internos que este documento não
> endereça: `sdp/engine/*`, `sdp/platform/*`, `smartHeader/{SmartHeader,Priority,Rotation}Engine`,
> `academy/{assessment,certification,progress}Engine` e `globalSearch/GlobalSearchEngine`.
>
> **Correção de estado 1:** a dívida **R4.1 item 2** ainda descrita aqui como
> pendente — "escreve estado de atendimento no banco" — **já foi paga**.
> Confirmado linha a linha por verificação adversarial independente.
>
> **Correção de estado 2:** a nota "Preservado deliberadamente […] os efeitos de
> evento em `operationalStateEngine/validator.js:38`" está errada nas duas
> pontas. No HEAD atual, `:38` é comentário, e **os efeitos de evento não existem
> mais nesse arquivo**: sobrou um import morto em `:41`
> (`eventBus`, `atendimentoFinalizado`, `escalaCancelada`), cujos três símbolos
> aparecem **uma única vez cada um no arquivo inteiro — na própria linha de
> import**. Os comentários C25 em `:38-40` registram a aposentadoria de
> `alterarEstadoPaciente` que levou os eventos embora.
>
> **Sete motores existem sem linha nesta tabela**, contra a regra escrita acima:
> `academy/{assessment,certification,progress}Engine`,
> `smartHeader/{SmartHeader,Priority,Rotation}Engine`, `sdp/platform/smart-layout`
> (que se autodenomina "SDP · Smart Layout Engine" e tem família de erro própria)
> e `sdp/platform/template-registry`.
>
> **O `businessRulesEngine` tem 11 referências em teste e nenhuma o exercita** —
> todas são `vi.mock` que o substituem, comentário ou string. Seu caminho real
> existe (`escalaEngine/validator.js:592,632,647` e
> `operationalStateEngine/validator.js:114` chamam `bre.avaliar`), mas nenhum
> teste o percorre.
>
> Sobre R4.1 em geral: das 39 unidades, **10 tocam IO**, e **7 delas são
> arquivos `resolver.js`** — ou seja, a convenção `<engine>/resolver.js` já
> É a fronteira R4.1 implementada, não uma violação dela. As exceções reais
> são `workflowEngine/workflowExecutor.js` (264 KB, 134 chamadas
> `pb.collection(`, 76 de escrita) e `configurationEngine.js` (3 sítios de
> `localStorage`, incluindo `:884`).
>
> Medição completa: REESTRUTURACAO_FASE7_2026-09.md §G.

> 2026-07-13 · Criado na consolidação pré-E2 (EPIC CRM-002) por diretriz do product owner.
> Regra-mãe: **R4.1** (`DECISOES_ARQUITETURAIS_CENARIOS.md`) — Engine = só regra pura/predicados/máquinas de estado/payloads; Service = só orquestração/IO/timeline/auditoria. Nenhum engine novo nasce sem linha nesta tabela.

| Engine | Responsabilidade ÚNICA | Nunca faz |
|---|---|---|
| **pricingEngine** | Calcular preços/quantidades de plantões (fonte única de TODO cálculo comercial) | Persistir; conhecer Proposta/Cenário como entidades |
| **commercialProjectionEngine** ⭐ **CORE ENGINE** | Projetar dados comerciais por TODA a cadeia: `Scenario → ScenarioProjection` (E0), `buildNegotiationSnapshot` (E2.3, com **Projection Schema Version**), `espelharPropostaNoContrato` e `espelharContratoNoFinanceiro` (E2.4). Extensões planejadas (padrão `espelharOrigemNoDestino`): `espelharContratoNoPAD / espelharContratoNoDocumento / espelharContratoNaEscala`. **Mapa visual completo: `PROJECTION_CHAIN.md`** | Calcular preço (recebe `resultado_pricing`); IO; projetar identidade do cenário |
| **simulacaoEngine** (Cenário) | Máquina de estados do Cenário Comercial, predicados (`podeEditar/Duplicar/Arquivar/Excluir`), payloads de duplicação/versão, favorito único, Cenário Base | IO; timeline; decidir aprovação da Proposta |
| **propostaVersioningEngine** | Decidir ATUALIZAR/NOVA_VERSAO/BLOQUEAR sobre status persistido; `exigeNovaVersao`; validações do workflow de versionamento | Executar o versionamento (service); montar payload comercial (projeção) |
| **workflowEngine** | Orquestrar jornadas multi-collection (20 workflows) com rollback/estados | Conter regra de negócio própria (delega aos engines) |
| **documentEngine** → **SDP** | Gerar/materializar documentos (templates, placeholders, layouts, documento vivo). **Não existe mais módulo com esse nome**: a responsabilidade vive hoje em `lib/sdp/engine/{document-api,placeholder,render,formatting,validation}` e `lib/sdp/platform/{export-engine,print-engine}` | Regra comercial; conhecer Cenário |
| **financialEngine** | Cálculos financeiros (pagamentos/recebimentos/fluxo) | Pricing comercial; conhecer Cenário |
| **competenciaEngine** (+ apuração/conferência/resolver/snapshot/geração) | Fechamento mensal: apurar, conferir, resolver e gerar financeiro por competência | Ler Proposta/Cenário (lê contrato+config) |
| **comercialEngine** | Contrato + Config de Faturamento (criação/sincronização/validação) | Pricing; conhecer Cenário (consome espelho via proposta) |
| **escalaEngine / coverageEngine** | Geração de escala e resolução de coberturas | Valores comerciais; conhecer Cenário |
| **operationalStateEngine** | Catálogo de estados (`estados_*`) e avaliação das flags `permite_*`. **NÃO** é a máquina de estados do Paciente — quem executa alta/óbito/suspensão é o `workflowEngine`, escrevendo `pacientes.status` (C23/C24) | Comercial; escrever estado de paciente |
| **leadEngine / clienteEngine / estudoComercialEngine** | Regras de Lead/Cliente/EC (status, validações, publicação) | IO |
| **atividadeEngine / timelineEngine** | Regras de atividades comerciais e eventos de timeline | Decidir domínio dos consumidores |
| **dashboardEngine** | Agregação de indicadores | Fonte de verdade de qualquer regra |
| **businessRulesEngine** | Registry de regras declarativas (hoje hardcoded — MASTER §6.4) | — (congelado) |
| **configurationEngine** | Cadeia de preferências/temas (defaults←system←org←profile←user) | Regra de negócio |
| **alertEngine** | Consolidar e priorizar alertas JÁ PRODUZIDOS por cada motor de origem (coverage, escala, financeiro, documento), devolvendo lista única normalizada por severidade | Recalcular ou reinterpretar a regra de origem; IO; ler estado operacional de coleção de workflow |
| **objetivoAtendimentoEngine** | Interpolação determinística do parágrafo de Objetivo do Atendimento a partir de dados estruturados do Lead, com bloqueio explícito (*fail-closed*) em estado ambíguo | Gerar texto comercial novo; adivinhar dado ausente; IO |
| **SmartHeaderEngine** (o ARQUIVO `lib/smartHeader/SmartHeaderEngine.js`) | Fonte única do Smart Header Center: recebe dados brutos já buscados e preferências já resolvidas e devolve a lista final de widgets, priorizada e filtrada | IO; buscar dado; ser contornado (o Header nunca consome `widgets/*.js` nem o PriorityEngine direto) |
| **GlobalSearchEngine** (`lib/globalSearch/GlobalSearchEngine.js`) | Orquestrar a Busca Global: dispara os Providers registrados, agrega por categoria na ordem de registro e tolera Provider que falhe (`Promise.allSettled`) | Consultar o banco por conta própria; decidir o que cada domínio considera "resultado" (é do Provider) |

### Camadas de IO que acompanham um engine (não são engine)

Existem por decisão, e existem **fora** do contrato de pureza:

| Camada | Onde | Papel |
|---|---|---|
| Providers do Smart Header | `lib/smartHeader/providers/` | Buscam o dado bruto (services + `pb`) que o `SmartHeaderEngine` consome já pronto |
| Providers da Busca Global | `lib/globalSearch/providers/` | Idem, por domínio, para o `GlobalSearchEngine` |

> **Sincronização 2026-09 — segunda passagem (Fase 2).** A primeira passagem
> desta reestruturação adicionou três engines à tabela e **errou ao justificar
> um deles**. A correção vem antes do resto, porque a afirmação errada está
> commitada:
>
> - **ERRO CORRIGIDO.** A nota anterior dizia que `alertEngine` tinha "6
> consumidores reais, entre eles `SmartHeaderEngine`, `AlertProvider` e
> `AlertWidget`". **`SmartHeaderEngine` e `AlertWidget` NÃO o importam** — só o
> citam em comentário (`SmartHeaderEngine.js:91`, `AlertWidget.jsx:11`). A
> contagem saiu de um `grep` por arquivos que MENCIONAM o nome, incluindo
> comentários e testes — a mesma falha de método que esta reestruturação
> apontou em auditorias anteriores. Os importadores de produção são **três**:
> `pages/AlertasPage.jsx:20`, `lib/dashboardGL003/filaAcao.js:17-18` e
> `lib/smartHeader/providers/AlertProvider.js:124-125` (mais dois arquivos de
> teste). A conclusão — o engine existe e está em uso — continua válida; a
> prova é que estava errada.
> - `GlobalSearchEngine` era a **quarta** violação da regra-mãe e passou batido
> na primeira passagem: existe, é consumido por `hooks/useGlobalSearch.js:38` e
> não tinha linha. Agora tem.
> - A linha do `SmartHeaderEngine` apontava para o diretório
> `lib/smartHeader/` inteiro e declarava "nunca faz IO". O ARQUIVO é puro, mas
> `providers/` dentro dele faz IO pesado (`CoverageProvider.js:91-96`,
> `AlertProvider.js:127-129`) — lido ao pé da letra, o contrato declarava falsa
> uma parte do disco. A linha foi reescopada ao arquivo, e `providers/` passa a
> estar registrado acima como a camada de IO que é.
> - `documentEngine` continuava na tabela, mas **não existe módulo com esse nome**
> desde a migração para a SDP; a linha aponta para onde a responsabilidade mora.
>
> **A exceção do `workflowEngine`, agora nomeada.** A linha 12 autoriza
> "orquestrar jornadas multi-collection", o que na prática são 134 chamadas
> `pb.collection(...)` em `workflowExecutor.js` (create/update/delete inclusos).
> Isso contradiz textualmente a regra-mãe. O código está certo — um orquestrador
> com rollback precisa de IO —, o texto é que concedia a exceção sem nomeá-la,
> enfraquecendo a regra para todos os outros ("se o workflowEngine pode…").
> **É exceção explícita e única**, justificada pelo rollback transacional.
>
> As travas automáticas abaixo verificam ESPELHAMENTO e valores comerciais, não
> a completude desta tabela nem a pureza R4.1 — por isso a deriva passou
> despercebida duas vezes. Ver `BACKLOG` de dívidas de pureza logo abaixo.

**Travas automáticas:** `lib/__tests__/arquitetura-espelhamento.test.js` (Princípio do Espelhamento — domínio operacional nunca toca Cenário) e `lib/commercialProjectionEngine/index.test.js` (valores comerciais congelados). Violações quebram `npm test`.

---

## Dívida de pureza R4.1 — inventário verificado (2026-09-11)

Auditoria dos 26 módulos da camada contra a regra-mãe. **Nenhum destes é
código morto ou erro de quem escreveu** — são endereços errados, não lógica
errada. Registrados aqui para que a régua deixe de ser aspiracional.

> **CORREÇÃO DE EVIDÊNCIA (Fase 3, 2026-09-11) — o mesmo erro, pela segunda
> vez.** A linha do item 2 citava `validator.js:39,264,275-277,339,374` e
> afirmava um `pacientes.update`. Conferido contra o arquivo: **as seis linhas
> citadas são comentário ou JSDoc**, e `pacientes.update` **não existe** no
> arquivo. O IO real são três linhas — `:42` (o import), `:356` e `:391` —
> todas sobre `atendimentos`, todas dentro de uma única função.
>
> A causa é a mesma que a nota da seção anterior já registrava sobre o
> `alertEngine`: **contar linhas que MENCIONAM um símbolo em vez de linhas que
> o EXECUTAM.** Errar assim uma vez é descuido; errar duas, no mesmo documento,
> é método. Fica a régua, que vale para a próxima auditoria: um `grep` por nome
> produz CANDIDATOS; evidência é a linha de código lida, com a chamada visível.
>
> `alterarEstadoPaciente` foi aposentada no CICLO 25 e hoje só devolve
> `resultadoBloqueado` (`validator.js:270-318`) — não tem IO para mover nem
> call site de produção. Não entra em refatoração nenhuma.
>
> Acrescentado ao item 4 o `operationalStateEngine/resolver.js`, que tem
> exatamente a mesma forma dos outros dois (o próprio arquivo admite a cópia
> em `:11`) e não estava na tabela.

| # | Módulo | Violação | Evidência |
|---|---|---|---|
| 1 | `financialEngine` | **escreve dinheiro no banco** | `index.js:420-439` (`pagamentos_cuidadoras.update`), `:337-346`, `resolver.js:52,104-280` |
| 2 | `operationalStateEngine` | **escreve estado de atendimento no banco** | `validator.js:42` (`import pb`), `:356` (`atendimentos.getOne`), `:391` (`atendimentos.update`) — **3 linhas, todas dentro de `alterarEstadoAtendimento`** |
| 3 | `comercialEngine` | é Service com nome de Engine; inverte `lib→services` | `index.js:34-35`, `leitura.js:37-38` importam `@/services/{financeiro,contratos}Service` |
| 4 | `escalaEngine`, `businessRulesEngine`, `operationalStateEngine` | leitura com cache de módulo | `escalaEngine/resolver.js:21,60-72`; `businessRulesEngine/resolver.js:37,73`; `operationalStateEngine/resolver.js:18,24-25,57-61` |
| 5 | `configurationEngine` | IO de browser (DOM + `localStorage`) | `configurationEngine.js:606-618, 650-662, 855-859` |
| 6 | `businessRulesEngine/migration_seed.js` | órfão **e** escreve no banco | `:88-122` (`create`/`update`); zero importadores |

### A causa comum: a camada Service é fachada vazia

O que faz os itens 1 e 2 serem difíceis de corrigir não é o engine — é não
haver para onde mover o IO:

```
services/financialService.js:19-20 → export * from '@/lib/financialEngine'
services/coverageService.js:17-18 → export * from '@/lib/coverageEngine'
services/workflowService.js:19-20 → export * from '@/lib/workflowEngine'
services/operationalStateService.js:15 → export * (sem corpo)
services/escalaEngineService.js:19 → export * from '@/lib/escalaEngine'
```

Os cabeçalhos declaram a intenção: *"criado exclusivamente para eliminar os
imports diretos `@/lib/<engine>`"*. A TASK-ARCH-002 resolveu o eixo de
**camada** (UI não importa `lib/`) e não o eixo **R4.1** (IO não mora no
engine). O sistema tem o nome da separação sem a separação.

**Ordem de correção, se e quando for priorizado:** dar corpo a um Service
primeiro (ex.: `operationalStateService`, o menor), mover o IO do `validator.js`
para lá mantendo `rules.js` puro, e só então repetir para o `financialEngine`.
Trocar a ordem — mexer no engine antes de haver destino — só move o problema.

> Preservado deliberadamente: `workflowEngine` (exceção nomeada acima) e os
> efeitos de evento em `@/lib/domainEvents` (`coverageEngine/index.js:295`,
> `financialEngine/events.js`, `operationalStateEngine/validator.js:38`) — que
> são publicação de evento de domínio, classe distinta de IO de persistência e
> tolerada pelo contrato.

---

## ⭐ Cadeia central de projeção da plataforma (homologação E2.3, 2026-07-13)

O **CommercialProjectionEngine** é formalmente um **CORE ENGINE** — não um helper do Comercial: ele é o transporte oficial de dados comerciais por toda a plataforma.

```
PricingEngine → CommercialProjectionEngine → Proposta → Contrato → Financeiro → PAD → Escalas → Documento Vivo
```

### REGRA PROIBITIVA (executável — ADT + arquitetura-espelhamento)

> **É PROIBIDO copiar manualmente qualquer campo comercial** entre Cenário → Proposta → Contrato → Financeiro → PAD → Documento. **Sempre pelo Projection Engine** (`buildScenarioProjection` / `espelharCenarioNaProposta` / `buildNegotiationSnapshot` / `espelharPropostaNoContrato` / extensões futuras). Montagem manual de payload comercial = violação arquitetural — o ADT (campo-sonda) e o teste de arquitetura quebram o build.

Contrato oficial da cadeia: **`ScenarioProjection`** `{ campos, itens, origem, pricingAtivo }` (congelado pelo Projection Contract Test) — o mesmo contrato que a ISA consumirá.

### Projection Schema Version (nomenclatura oficial — homologação E2.4)

O campo persistido `projection_version` versiona o **SCHEMA da projeção**, não a projeção em si. Documentar/comunicar sempre como **"Projection Schema Version = 1"** para nunca confundir com a versão da Proposta (DEC-005), a versão do Cenário (`versao`) ou a fotografia da negociação (o snapshot). Incrementa apenas com mudança real de shape/semântica + revisão do Projection Contract Test.

### Padrão oficial de nomenclatura da cadeia (homologação E2.4)

Toda função de espelhamento nasce como **`espelharOrigemNoDestino()`**: `espelharCenarioNaProposta` · `espelharPropostaNoContrato` · (futuras) `espelharContratoNoFinanceiro` · `espelharContratoNoPAD` · `espelharContratoNoDocumento` · `espelharContratoNaEscala`. Nome fora do padrão em code review = recusar.

### `decision_id` — IMUTÁVEL para sempre

O `decision_id` identifica UMA decisão comercial do cliente e **nunca muda depois de gravado** — em nenhuma entidade da cadeia (`propostas.decision_id`, `contratos.decision_id`, snapshot, timeline). **Aditivo não altera o `decision_id` existente: um aditivo é uma NOVA decisão comercial e aponta para um NOVO `decision_id`** (o vínculo entre as decisões vive na linhagem do aditivo, não na sobrescrita do identificador). Regra vale mesmo para correções: errou-se a decisão → nova decisão, nunca edição.

### ✅ Code Review Checklist — cadeia comercial (obrigatório em todo PR que toca Comercial)

1. Nenhum mapeamento manual de campo comercial (Cenário/Proposta/Contrato) fora do `commercialProjectionEngine` — payloads comerciais SEMPRE via `espelhar*`/`build*`.
2. Nenhum módulo operacional importa/consulta Cenário diretamente (Princípio do Espelhamento).
3. Função de espelhamento nova segue `espelharOrigemNoDestino()` e recebe linha na tabela deste documento.
4. `decision_id` jamais reatribuído/sobrescrito; aditivo = novo `decision_id`.
5. Mudança de shape na projeção ⇒ incrementar Projection Schema Version + atualizar Projection Contract Test + teste de serialização.
6. Toda regra estrutural nova nasce com teste permanente no `npm test`.
