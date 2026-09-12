# Especificação da Estrutura de Contexto

> **IMPLEMENTADO** (estrutura documental completa, `docs/ai/context/`). Este arquivo é a
> especificação do mecanismo; o conteúdo em si vive em `context/` e não é duplicado aqui.

## 1. Problema que resolve

Sem esta estrutura, o contexto que um agente (ou um IRMA humano) precisa para operar fica
espalhado por dezenas de documentos de `docs/ai/*.md`, sem ordem de leitura nem hierarquia de
herança explícita — cada novo agente exigiria releitura completa de todos eles para separar "regra
geral" de "regra específica do meu domínio". Isso não escala com o número de agentes.

## 2. Estrutura

`docs/ai/context/{GLOBAL,SALUTIS,DOMAINS,AGENTS,GOVERNANCE,HISTORY}/`, cada pasta com um `README.md`
(ou um arquivo por item, em `DOMAINS/` e `AGENTS/`). Ver [`context/README.md`](context/README.md)
para o mapa completo e a tabela pasta → fonte de verdade primária.

## 3. Mecanismo de herança documental

Convenção, não automação: cada `AGENTS/<agente>.md` declara `> **Herda de**: Pai` no topo
e lista no corpo **apenas o que é específico** daquele agente. Regra geral definida uma vez no pai
(ex.: "nenhum agente nasce acima de LOW", em `IRMA.md`) vale para toda a árvore sem cópia.

**Limite explícito do mecanismo**: é uma convenção de leitura para humanos (e para um futuro agente
que processe texto), não um sistema de resolução automática de herança em tempo de execução. Um
leitor de `IOPS.md` precisa seguir manualmente a cadeia até `ISA.md`/`IRMA.md` para ter o contexto
completo — não há "merge" automático de campos. Formalizar isso como resolução automática (ex.: um
serviço que resolve `AGENT.escopo_efetivo = merge(escopo_proprio, escopo_herdado)`) é candidato a
trabalho futuro.

## 4. Regra de fonte única

Cada fato tem exatamente um lugar onde é a verdade. Os arquivos de `context/` são majoritariamente
**ponteiros** (referência a `docs/ai/*.md` já existente ou a código real) mais uma **consolidação
curta** no nível certo da hierarquia — nunca uma cópia integral. Exceção: `HISTORY/` é a própria
fonte de verdade (não existe em nenhum outro lugar de forma consolidada).

## 5. Convenção CONFIRMADO/INFERIDO/PENDENTE

Todo fato registrado em `context/` é marcado como **CONFIRMADO** (verificado por leitura direta de
código real), **INFERIDO** (deduzido do que existe, mas não verificado ponto a ponto) ou
**PENDENTE** (ainda não resolvido). A convenção vale para todos os arquivos de `context/`.

## 6. Como estender

Novo domínio → um arquivo em `DOMAINS/`. Novo agente → um arquivo em `AGENTS/` com `Herda de`
apontando para o pai correto na topologia (ver `AGENT-TOPOLOGY.md`). Nova regra de governança global
→ `GOVERNANCE/README.md` (nunca duplicada em cada agente). Marco concluído → uma seção em
`HISTORY/README.md`.
