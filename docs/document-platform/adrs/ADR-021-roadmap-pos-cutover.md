# ADR-021 — Roadmap Pós-Cutover: Document Studio Activation → SDP Generator Migration → Legacy Removal

> 2026-07-22 · Status: **Aceita** (decisão do PO, formalizando a reorganização de roadmap proposta na revisão do escopo do EPIC-021). Série oficial da SDP (`13_ADR/`). Numeração seguinte a **ADR-020 — Documento Vivo, Exceção Arquitetural**. **Cláusulas afetadas: nenhuma.** Esta é uma ADR de **governança de roadmap/produto**, não de arquitetura de plataforma — não modifica Registry, Publisher, Document API, DDS, Projection ou qualquer cláusula `SC-*`. **Nenhuma linha de código foi escrita por esta ADR.**
>
> Escopo desta ADR: apenas a **sequência e os portões de transição** entre os épicos do ciclo pós-cutover documental. O escopo funcional de cada épico está nos seus próprios documentos de abertura — `EPIC-021_REGISTRY_MANAGEMENT_UI.md` (título de trabalho, hoje "Document Studio Activation") para o primeiro; os demais, quando priorizados.

---

## Contexto

O `SDP CUTOVER FINAL` foi encerrado em 2026-07-22 (`15_HOMOLOGATION/SDP_CUTOVER_FINAL_ENCERRAMENTO.md`), recomendando a abertura do `EPIC-021` como frente de produto deliberadamente deixada fora daquela campanha (referência interna: tarefa #111), com o pedido original de substituir a aba "Templates (Legado)" por um painel administrativo do Registry SDP.

A auditoria de abertura do `EPIC-021` revelou dois achados que o PO, ao revisar o documento, classificou como estratégicos:

1. **A arquitetura para esse painel já existe, congelada e aprovada**, sob o nome **Document Studio (SDP-5)** — `ADR-015` (aceita, 2026-07-18) e `DOCUMENT_STUDIO_BPS.md` (backlog `DS-01` a `DS-17`, já aprovado) —, incluindo um MVP funcional em código (`DocumentStudioPage.jsx`) já integrado ao Registry persistente, porém fora de qualquer menu. Tratar o `EPIC-021` como a concepção de um módulo novo ("Registry Management UI") duplicaria conceito, duplicaria código e divergiria da documentação já aprovada.
2. **A collection legada `templates` ainda é o motor operacional real de 9 das 11 categorias de documento do sistema** — apenas Contrato e Proposta geram documento hoje via SDP (`gerarDocumentoViaSdp`). Trocar a interface administrativa não substitui o motor de geração: são dois problemas independentes, com riscos, cronogramas e critérios de "pronto" de naturezas diferentes.

## Problema

Sem uma decisão de roadmap explícita e registrada, esses dois achados correm o risco de se perder entre sessões de planejamento futuras. Alguém pode, meses depois, propor reconstruir o painel do zero, ignorando o Document Studio já aprovado — ou tentar remover o legado (`templates`/`templatesService`/`useTemplates`/`template_versoes`) assim que a nova interface estiver no ar, sem verificar se o motor de geração das 9 categorias restantes já foi migrado. Esta ADR fixa a sequência correta, com um critério de saída (gate) explícito entre cada etapa, para que nenhuma sessão futura precise redescobrir esta análise — nem tenha liberdade para reabri-la sem uma nova ADR.

## Decisão

Adota-se a seguinte sequência de roadmap para o ciclo pós-cutover documental. Cada etapa tem objetivo, não-objetivo e critério de saída (gate) próprios; nenhuma etapa é considerada concluída por decisão implícita de cronograma — apenas pelo critério de saída registrado abaixo, verificado e documentado.

**D-01 — O `SDP CUTOVER FINAL` permanece congelado.** Nenhum item desta ADR reabre qualquer decisão já registrada em `SDP_CONSTITUTION.md` ou em qualquer ADR de `001` a `020`.

**D-02 — `EPIC-021` é redefinido como "Document Studio Activation"** (não "Registry Management UI"). *Objetivo:* entregar, em fatias pequenas, o backlog já aprovado do Document Studio (`DS-01`–`DS-04`, `DS-07` parcial, `DS-09` parcial, `DS-10`, mais os itens de produto identificados na auditoria de abertura — duplicar, visualização de Placeholders/Layout, Publicações, Auditoria), promovendo o módulo à navegação principal do sistema. *Não-objetivo:* nenhuma alteração do motor de geração de documento; nenhuma edição da árvore semântica (`DS-05` permanece fora de escopo, por decisão explícita do PO); nenhuma remoção de código ou collection legados. *Critério de saída:* painel navegável a partir da Sidebar, com ciclo de vida completo de Template (publicar/arquivar/restaurar/duplicar/histórico) operando exclusivamente via Document API, e RBAC editorial mínimo aplicado.

**D-03 — `EPIC-022` ("SDP Generator Migration") só é aberto para execução em produção após o `EPIC-021` atingir o critério de saída de D-02.** Discovery técnico e design podem começar em paralelo ao `EPIC-021`, mas nenhuma migração de motor entra em produção antes disso. *Objetivo:* migrar o motor real de geração de documento das 9 categorias ainda dependentes do `DocumentEngine` legado (PAD, Recibo, Declaração, Notificação, Autorização, Evolução, Relatório, Termo, Outro) para o pipeline `gerarDocumentoViaSdp`, uma categoria por vez, cada uma com sua própria regressão — mesmo padrão de homologação incremental já usado no `SDP CUTOVER FINAL`. *Não-objetivo:* remoção de qualquer collection ou serviço legado (isso é `EPIC-023`); alteração da UI entregue pelo `EPIC-021` além do necessário para apontar para o novo motor. *Critério de saída:* as 11 categorias de `CATEGORIAS_TEMPLATE` geram documento real exclusivamente via SDP; nenhum call-site funcional de `DocumentEngine` legado remanescente para geração de documento de negócio.

**D-04 — `EPIC-023` ("Legacy Removal") só é aberto para execução após o `EPIC-022` atingir o critério de saída de D-03 *e* um período de observação de telemetria (definido pelo PO) confirmar zero uso funcional do legado.** *Objetivo:* remover, na ordem definida na auditoria de abertura do `EPIC-021` (aba "Templates (Legado)" → `TemplateFormModal` → `templatesService` → `useTemplates` → collection `template_versoes` → collection `templates` → código morto remanescente em `documentEngine/index.js`), com verificação de call-sites (busca global, mesmo método já usado na Etapa 3 do `SDP Cutover Final`) antes de cada remoção. *Não-objetivo:* qualquer alteração de motor de geração (isso já terminou no `EPIC-022`). *Critério de saída:* nenhuma referência funcional a `templates`/`template_versoes` em `apps/web/src`, confirmada por busca global.

**D-05 — Nenhuma etapa avança sem gate explícito e documentado.** "Pronto para a próxima etapa" nunca é uma inferência de cronograma ou de pressão de prazo — é sempre a verificação registrada do critério de saída da etapa anterior, com evidência (mesmo padrão de homologação/regressão ao vivo já praticado pelo `SDP CUTOVER FINAL`).

## Consequências

- **Elimina o risco de duplicação de conceito/código.** Qualquer sessão futura que revisitar "administração de templates" encontra esta ADR e o Document Studio já aprovado antes de propor um módulo novo.
- **Elimina o risco de remoção prematura do legado.** A remoção deixa de ser uma opção assim que a UI ficar pronta — só é uma opção depois que o motor de geração das 9 categorias restantes migrar e a telemetria confirmar zero dependência.
- **Cronograma mais previsível.** Três épicos pequenos e independentes, cada um com escopo fechado e critério de saída verificável, em vez de um épico grande que mistura produto/UI, engenharia de motor de geração e limpeza de código.
- **Rastreabilidade de decisão.** Qualquer pergunta futura do tipo "podemos remover X agora?" se resolve consultando o critério de saída do épico correspondente nesta ADR — não por julgamento ad-hoc de quem estiver na sessão naquele momento.
- **Governança.** Esta ADR não altera nenhuma ADR existente, nenhum contrato `SC-*` e nenhum engine da plataforma; formaliza apenas a ordem de entrega de produto sobre uma arquitetura já congelada.

## Alternativas descartadas

1. **Manter um único épico grande cobrindo UI + migração de motor + remoção do legado.** Descartada: mistura três riscos e três cronogramas de naturezas muito diferentes (produto/UX, engenharia de dados por categoria de documento, limpeza de código), tornando ambíguo o critério de "pronto" de cada frente.
2. **Nomear o `EPIC-021` mantendo "Registry Management UI" como título técnico.** Descartada: o nome sugere a concepção de um módulo novo onde já existe um módulo aprovado (Document Studio, `ADR-015`) — risco concreto de duplicação de conceito em revisões futuras que não tivessem lido a auditoria completa.
3. **Permitir a remoção do legado assim que a nova UI estiver no ar, sem gate de motor de geração.** Descartada: quebraria a geração real de 9 das 11 categorias de documento do sistema — achado confirmado pela auditoria de abertura do `EPIC-021` (§2.6 daquele documento).
4. **Exigir que o `EPIC-022` só possa começar (mesmo em discovery) depois que o `EPIC-021` terminar 100%.** Descartada por excesso de rigidez: discovery/design não competem por nenhum recurso de plataforma congelada e podem correr em paralelo sem violar D-05, desde que nenhuma migração de motor entre em produção antes do gate.

## Compatibilidade

**Com `ADR-015` (Document Studio).** Esta ADR não altera nenhuma decisão de `ADR-015` — formaliza apenas a ordem de entrega de produto sobre a arquitetura já congelada por ela (D-01 a D-11 de `ADR-015` permanecem integralmente válidas e são a base técnica do `EPIC-021`).

**Com `SDP_CONSTITUTION.md`.** Respeita integralmente a Cláusula de Congelamento (§10) e a regra de estabilidade (§5) — nenhum item desta ADR é uma alteração estrutural do SDP; é, ela própria, um exemplo do processo de extensão por produto que a Constituição prescreve.

**Com `SDP_CUTOVER_FINAL_ENCERRAMENTO.md`.** Consome, sem alterar, a recomendação de abertura do `EPIC-021` registrada ali — apenas precisa o nome, o escopo e a sequência de épicos subsequentes que aquele documento já antecipava como "próxima frente recomendada".

**Com o documento de abertura do `EPIC-021` (`EPIC-021_REGISTRY_MANAGEMENT_UI.md`, título de trabalho revisado para "Document Studio Activation").** Esta ADR é a referência de governança citada por aquele documento; ele, por sua vez, é a fonte de todos os fatos de auditoria (§2) que fundamentam D-02/D-03/D-04 desta ADR — nenhum dos dois documentos duplica o conteúdo do outro.
