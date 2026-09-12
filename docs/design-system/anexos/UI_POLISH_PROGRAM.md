
---

# UI Polish Program — Roadmap Oficial

**Criado em:** 2026-07-30 · **Decisão de PO/PMO:** referência executiva
única do programa de UI Polish, homologado a partir da Auditoria Global
de UI/UX Fase 1 (`UI_UX_AUDIT_FASE1.md`, homologada pelo Product Owner
nesta mesma data). Mesmo papel que `DS_MIGRATION_MASTER_TRACKER.md`
cumpriu para a migração do Design System — substitui a necessidade de
abrir o relatório de auditoria inteiro para saber o estado do programa.

**Natureza deste documento:** exclusivamente de governança. Nenhum
arquivo de código, CSS ou componente foi criado, editado ou alterado
nesta rodada — este é o único artefato produzido.

---

## 1. Objetivo do programa

Transformar os achados da Auditoria Global de UI/UX Fase 1 (10 itens
Crítico, 21 Alto, 18 Médio, 10 Baixo, catalogados em
`UI_UX_AUDIT_FASE1.md`) num programa de execução formal, com o mesmo
rigor de governança que certificou o programa de Migração do Design
System (7/7 domínios, 100%, `DS_MIGRATION_MASTER_TRACKER.md`).

O objetivo final é eliminar a fragmentação estrutural identificada na
auditoria — múltiplas implementações independentes do mesmo padrão
visual (tabela, cartão de KPI, confirmação destrutiva, indicação de
campo obrigatório, chrome de navegação) — e elevar o sistema a um estado
onde toda nova tela **copia um padrão de referência único**, em vez de
reinventar um a cada arquivo.

Este NÃO é um programa de correção de bugs funcionais isolados, nem de
nova arquitetura de dados/backend. É estritamente um programa de
consistência visual e de interação (UI/UX), apoiado no Design System já
certificado.

---

## 2. Escopo

**Dentro do escopo:**
- Todos os 55 itens do backlog priorizado de `UI_UX_AUDIT_FASE1.md` §2
 (Crítico/Alto/Médio/Baixo).
- Novos primitivos de Design System estritamente necessários para
 resolver achados já catalogados (ex.: Família Table, formalização de
 `Dropdown`/`Popover`).
- Padronização de convenções (indicação de obrigatoriedade, exibição de
 erro, espaçamento/raio/sombra de card) documentadas como decisão
 oficial, não apenas como correção pontual.
- Responsividade do chrome global (Sidebar) e dos formulários (grids
 não-responsivos identificados na auditoria).
- Validação funcional em ambiente live (PocketBase ativo) — pendência já
 registrada e não bloqueante para os domínios de negócio, mas
 **bloqueante para o encerramento deste programa** (ver §4, Fase 6).

**Fora do escopo (explicitamente):**
- Qualquer alteração de regra de negócio, cálculo, integração ou fluxo
 de dados — mesma restrição que vigorou durante toda a Migração DS.
- Novos módulos ou funcionalidades de produto (busca/command palette,
 drag-to-reschedule, etc. — citados na auditoria como "oportunidade de
 modernização", não como polish).
- Decisões de produto já registradas como pendências independentes:
 destino de `UsuariosPage.jsx`/`BackupPage.jsx` (§4 Fase 3, item A21 da
 auditoria) — este programa executa a decisão quando tomada, não a
 toma.
- Reabertura de qualquer domínio já certificado na Migração DS (Label→
 Field, ModalField, GroupLabel, Layout Composto) — essas decisões
 permanecem congeladas; este programa não reclassifica Tipo A/B/C.

---

## 3. Critérios de entrada

O programa só pode iniciar a Fase 1 quando **todos** os itens abaixo
estiverem satisfeitos — todos já o estão nesta data:

1. Programa de Migração do Design System oficialmente encerrado e
 homologado (7/7 domínios, 100% — `DS_MIGRATION_MASTER_TRACKER.md`
 §8). ✅
2. Auditoria Global de UI/UX Fase 1 entregue e homologada pelo Product
 Owner (`UI_UX_AUDIT_FASE1.md`). ✅
3. Baseline de testes automatizados conhecida e estável: `npx vitest run`
 → 239 arquivos passam / 4 falham, 3428 testes passam / 8 falham
 (falhas pré-existentes documentadas, não relacionadas a UI). ✅
4. Nenhuma pendência operacional bloqueante em aberto que impeça o
 ambiente de build/lint/teste de rodar (ESLint 0 erros, build
 funcional). ✅

**Sem autorização explícita do PO para iniciar a Fase 1, este documento
é apenas o roadmap — nenhuma implementação começa automaticamente.**

---

## 4. Critérios de saída (por fase, visão geral)

Cada fase só é dada como concluída quando:
1. Todos os itens do backlog atribuídos àquela fase (ver §7) foram
 corrigidos ou explicitamente adiados com justificativa registrada.
2. `ESLint`, `Build` e `Vitest` executados sem novas falhas em relação à
 baseline (§3, item 3).
3. MD5 de cada arquivo alterado conferido no dispositivo real
 (mesmo protocolo usado na Migração DS).
4. Nenhuma alteração de comportamento/lógica de negócio — confirmado
 por leitura de diff antes de cada entrega.
5. Relatório de fase entregue ao PO no mesmo formato usado nas
 certificações de domínio da Migração DS (Diagnóstico → Arquivos
 alterados → Alterações realizadas → Validação).
6. Homologação explícita do PO antes de iniciar a fase seguinte.

Critérios específicos de saída de cada fase estão detalhados em §8.

---

## 5. Princípios

Os mesmos princípios de governança que regeram a Migração DS se aplicam
integralmente a este programa:

1. **Causa raiz antes de sintoma.** Nenhuma correção paralela/atalho —
 quando um achado aponta para a ausência de um primitivo (ex.: Família
 Table), a correção é construir o primitivo, não maquiar cada tela
 isoladamente.
2. **Homologação por fase, não por lote.** Nenhuma fase inicia sem
 autorização explícita do PO; nenhuma fase é dada como concluída sem
 homologação explícita.
3. **Não alterar lógica de negócio.** UI Polish é estritamente visual/
 estrutural — cálculos, integrações, workflows e regras permanecem
 bit-a-bit intactos. Validado a cada entrega via `Vitest` (baseline
 estável) e leitura de diff.
4. **Padrão único, não preferência pessoal.** Toda decisão de convenção
 (ex.: qual mecanismo de "campo obrigatório" vira oficial) é registrada
 como decisão formal, documentada, e aplicada de forma consistente —
 nunca decidida ad hoc arquivo a arquivo.
5. **Evidência, não impressão.** Toda alteração remete a um achado
 específico, com `arquivo:linha`, já catalogado em
 `UI_UX_AUDIT_FASE1.md`. Nenhuma "melhoria" fora do backlog auditado
 entra no escopo sem antes ser registrada e classificada.
6. **Reuso antes de criação.** Sempre que um componente compartilhado já
 existe e resolve o achado (ex.: `BaseConfirmDialog`, `Checkbox`,
 `Tabs`), a correção é adotá-lo — não criar um novo.
7. **Segurança de dados em primeiro lugar.** Achados com risco funcional
 real (ex.: exclusão sem confirmação) têm prioridade sobre achados
 puramente estéticos, independentemente da fase em que estariam
 classificados por padrão.
8. **Verificação de dispositivo real.** Todo arquivo alterado é entregue
 e conferido por MD5 no dispositivo real do usuário — mesmo protocolo
 rigoroso usado do início ao fim da Migração DS.

---

## 6. Estratégia de execução

O programa segue o mesmo modelo fásico e auditável que certificou a
Migração DS, adaptado para UI Polish:

- **Fases sequenciais, gate de homologação entre cada uma.** Nenhuma
 fase começa sem autorização explícita do PO à fase anterior encerrada
 (ver §7-§8).
- **Dentro de cada fase, execução por domínio ou por item, nunca em
 lote silencioso.** Itens estruturais grandes (ex.: Família Table)
 seguem o padrão de "mini-certificação módulo a módulo" já usado com
 sucesso em `MotorEscalasAdmin.jsx` durante a Migração DS — cada
 variante/consumidor do novo primitivo é certificado individualmente.
 Itens de correção mecânica (hex hardcoded, `window.confirm` →
 `BaseConfirmDialog`) podem ser agrupados em lotes pequenos e
 homogêneos (mesma classe de correção, mesmo risco), sempre com
 relatório e MD5 por arquivo.
- **Convenção antes de rollout.** Itens que exigem uma decisão de padrão
 (obrigatoriedade de campo, exibição de erro, raio/sombra de card) têm
 a decisão registrada formalmente **antes** de qualquer arquivo ser
 tocado (Fase 2) — o rollout por domínio (Fase 3) aplica uma decisão já
 tomada, nunca decide caso a caso.
- **Validação idêntica à Migração DS em cada entrega:** Auditoria do
 arquivo → Classificação do achado (referenciando `UI_UX_AUDIT_FASE1.md`)
 → Correção mínima necessária → ESLint → Build → Vitest → MD5 →
 Relatório → Homologação.
- **Nenhuma fase avança com pendência crítica em aberto** dentro do seu
 próprio escopo — pendências Médio/Baixo podem, por decisão do PO,
 transitar para a fase seguinte ou para o backlog de manutenção
 contínua, desde que registradas explicitamente (mesmo tratamento dado
 às "pendências operacionais não bloqueantes" da Migração DS).

---

## 7. Estrutura por fases

### Fase 0 — Inventário homologado

**Conteúdo:** a própria Auditoria Global de UI/UX Fase 1
(`UI_UX_AUDIT_FASE1.md`) e este roadmap (`UI_POLISH_PROGRAM.md`).
**Status:** ✅ concluída — inventário entregue e homologado; este
documento é a formalização do roadmap decorrente da homologação.

### Fase 1 — Hardening crítico

**Itens do backlog:** C1, C2, C6, C10, A2, A6, A12, A17, B1-B10 (todos os
itens classificados como "Onda 1" em `UI_UX_AUDIT_FASE1.md` §3 —
correções mecânicas ou de risco funcional, sem dependência de primitivo
novo).

**Foco:** eliminar os achados com risco funcional real (C2 — exclusão
sem confirmação) e os achados Críticos/Altos de menor esforço e maior
visibilidade (padronização de confirmação destrutiva, remoção de cores
hex hardcoded reincidentes, correção da paginação bespoke de
`EscalaPage.jsx`). Nenhum destes depende de decisão de convenção nova
nem de primitivo de DS ainda não desenhado.

A auditoria técnica realizada na própria Wave 1.3 confirmou, porém, que **não existe hoje uma migração 1:1** entre os cartões de estatística hand-rolled de `EscalaPage.jsx` e os componentes oficiais da Component Library (`Card`/`KpiCard`) — migrar forçaria perda de tom semântico condicional do valor, de tipografia e de compactação, violando a restrição de "não alterar comportamento" da própria Wave. **Transferido para a Fase 2 por não existir migração 1:1 disponível.** Decisão do PO registrada em "Histórico de atualizações" (2026-07-30). A3 deixa de pertencer à Fase 1 e passa a constar exclusivamente na Fase 2, abaixo.

### Fase 2 — Fundação visual (Tables, Sidebar, padrões)

**Itens do backlog:** C7 (Família Table), C8 (Sidebar responsiva), C9
(consolidação das 3 linhagens de tabela crua, executado **depois** do
desenho de C7 para não haver retrabalho), A16 (formalizar
`Dropdown`/`Popover` como parte do DS ou substituto oficial), A18, A19
(preview do Theme Editor e validação de contraste — pré-requisito de
segurança para C8/A16), M16, M17 (unificação de raio/sombra), **A3**
(reclassificado nesta data — ver nota abaixo), e a **decisão formal**
(não o rollout) das convenções C3 (indicação de obrigatoriedade) e C4
(exibição de erro inline).

**A3 — Evolução da Component Library para suportar cartões de KPI
compactos com:**
- valor com tom semântico (positivo/negativo/alerta)
- tipografia compatível
- compactação equivalente
- sem perda funcional

Reclassificado para esta fase em 2026-07-30 (decisão do Product Owner,
ver "Histórico de atualizações") após a Wave 1.3 (Fase 1) confirmar, por
auditoria técnica, que não existe hoje migração 1:1 entre os cartões de
estatística de `EscalaPage.jsx` e os componentes oficiais (`Card`/
`KpiCard`) sem perda de tom semântico condicional do valor, tipografia ou
compactação. Nesta fase, o item passa a ser tratado como **evolução da
Component Library** — não mais como migração de consumidor, que só volta
a fazer sentido depois que a extensão existir.

**Atualização 2026-07-30 (mesma data, decisão posterior do PO — ver
"Histórico de atualizações"):** a família a ser estendida passa a ser o
**`BaseKPICard`** (`components/kpi/BaseKPICard.jsx`), não o `KpiCard` do
Design System — `CRMKPICard`/`FinancialKPICard` permanecem
especializações válidas do `BaseKPICard`; o `KpiCard` deixa de ser
considerado o padrão oficial. O escopo técnico de A3 (tom semântico,
tipografia, compactação, sem perda funcional) não muda — só o alvo da
evolução.

**Foco:** esta é a fase de maior investimento e maior alavancagem — todo
item aqui é um primitivo ou uma decisão de convenção que várias telas
vão herdar na Fase 3. Nenhum rollout por domínio começa antes desta fase
estar homologada.

### Fase 3 — UI Polish por domínio

**Itens do backlog:** C5 (`PagamentosPage.jsx`), A1, A7 (depende de C5 e,
a partir de 2026-07-30, também de A3 — reclassificado para a Fase 2, ver
§7 Fase 2), A8, A9, A10, A13, A14, A15, A20, A21 (depende de decisão de
produto já pendente sobre `UsuariosPage.jsx`/`BackupPage.jsx`), M1-M13.

**Nota (2026-07-30):** A3 constava originalmente nesta fase; foi
reclassificado para a Fase 2 (Fundação Visual) por decisão do Product
Owner, após a Wave 1.3 (Fase 1) confirmar que não existe migração 1:1
disponível hoje entre os cartões de `EscalaPage.jsx` e os componentes
oficiais — o item passou a ser tratado como evolução da Component
Library, pré-requisito estrutural, não mais como rollout de domínio.

**Foco:** aplicar as convenções e primitivos definidos na Fase 2 em cada
domínio, na mesma ordem já validada pela Migração DS — Comercial →
Financeiro → Pacientes → Profissionais → Escalas → Documentos →
Administração — com homologação por domínio, não por lote do programa
inteiro. Reaproveita a disciplina de "mini-certificação" onde um domínio
tiver múltiplos arquivos.

### Fase 4 — Dashboards

**Itens do backlog:** achados de Dashboards (§1.1) e Home (§1.2) da
auditoria, mais o fechamento definitivo da fragmentação de "cartão de
KPI" iniciada em A7 (Fase 3) — unificação de `CRMKPICard`/
`FinancialKPICard`/`IndicadoresModulo` num vocabulário visual único onde
fizer sentido. Esta unificação depende, por sua vez, de A3 (Fase 2,
reclassificado em 2026-07-30) — a extensão do `BaseKPICard` (família
canônica de KPIs desde a decisão do PO de 2026-07-30, ver "Histórico de
atualizações"; tom semântico, tipografia, compactação) precisa existir
antes de qualquer consumidor migrar para ele sem perda de comportamento
visual.

**Foco:** Dashboards e Home são tratados numa fase própria porque são as
telas de maior visibilidade executiva do sistema (primeira impressão) e
porque o achado de fragmentação de KPI atravessa todos os domínios — só
faz sentido fechar definitivamente depois que Fase 3 já tiver aplicado a
convenção em cada domínio individualmente.

### Fase 5 — Responsividade

**Itens do backlog:** A11 (grids não-responsivos em formulários,
identificado mas não necessariamente todo executado na Fase 3), mais uma
varredura de responsividade completa em todas as telas já tocadas nas
Fases 1-4 — validação de que Sidebar responsiva (Fase 2) mais os grids
corrigidos (Fase 3) realmente produzem uma experiência coerente em
tablet/mobile, não apenas correções pontuais isoladas.

**Foco:** esta fase é deliberadamente posicionada depois da Fundação
Visual e do Polish por domínio — testar responsividade antes disso
testaria um sistema ainda inconsistente. Inclui também M14 (avaliação de
command palette) apenas como **avaliação de viabilidade**, não
implementação — é modernização, não polish, e uma eventual decisão de
avançar caberia a um programa próprio, futuro.

### Fase 6 — Go Live Readiness

**Itens do backlog:** M18, M6, M9, M10, M13, M15, e finalização de todo
item Médio/Baixo ainda não fechado nas fases anteriores. Mais
especificamente, esta fase inclui itens que **não podem ser
verdadeiramente fechados neste sandbox** e exigem ambiente live:

- QA visual em ambiente com PocketBase ativo, cobrindo os fluxos
 críticos alterados nas Fases 1-5 (mesma limitação já registrada para a
 QA manual de Escalas na Migração DS).
- Teste de contraste renderizado real (não apenas inferido do código) em
 combinações de tema customizadas.
- Teste de responsividade em dispositivos/viewports reais.
- Regressão completa: `ESLint` + `Build` + `Vitest` (baseline mantida) +
 checklist de navegação ponta a ponta pelos 7 domínios.
- Relatório consolidado do programa inteiro (nos moldes do §8 da
 `DS_MIGRATION_MASTER_TRACKER.md`) e homologação final do PO.

**Foco:** é o gate final antes de considerar o programa encerrado — não
introduz novos itens de UI, apenas valida e fecha tudo que as fases
anteriores produziram.

---

## 8. Critérios de homologação de cada fase

| Fase | Critério de homologação específico |
|---|---|
| 0 | Auditoria e este roadmap entregues, MD5 conferido, homologados pelo PO. |
| 1 | 100% dos itens de Hardening Crítico corrigidos ou justificadamente adiados; 0 pontos de exclusão sem confirmação padronizada; `Vitest` baseline mantida; MD5 de cada arquivo conferido. |
| 2 | Família Table desenhada e documentada (ADR próprio, nos moldes do `ADR_DS_011`); Sidebar responsiva validada em pelo menos 3 breakpoints (mobile/tablet/desktop); convenções de obrigatoriedade e erro de campo formalmente decididas e documentadas; nenhum rollout de domínio iniciado antes desta fase fechar. |
| 3 | Cada domínio (Comercial → Administração) certificado individualmente contra os itens do backlog atribuídos à Fase 3, seguindo o mesmo relatório padrão da Migração DS; Tipo B (dívida introduzida por esta fase) = 0 em todos os domínios ao final. |
| 4 | Dashboards e Home certificados; fragmentação de cartão de KPI reduzida a no máximo 1 implementação compartilhada por caso de uso (KPI de módulo vs. KPI de resumo executivo, se a distinção se justificar tecnicamente). |
| 5 | Checklist de responsividade executado e aprovado em todas as telas tocadas pelas Fases 1-4; nenhum grid não-responsivo remanescente nos formulários auditados. |
| 6 | QA em ambiente live executada e aprovada; regressão completa sem novas falhas; relatório consolidado de encerramento do programa entregue e homologado — ver §13. |

---

## 9. Matriz de riscos

| # | Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|---|
| R1 | Alteração visual acidentalmente altera comportamento/lógica de negócio | Média | Alto | Leitura de diff obrigatória antes de cada entrega; `Vitest` executado a cada arquivo alterado; restrição explícita "não alterar lógica" repetida em cada autorização de etapa (mesmo padrão da Migração DS). |
| R2 | Desenho da Família Table (Fase 2) demora além do esperado e bloqueia a Fase 3 inteira | Média | Alto | Fase 3 pode iniciar com os itens que **não** dependem de tabela (ex.: A8, A9, A10, A13) em paralelo, desde que autorizado explicitamente pelo PO; itens dependentes de tabela ficam formalmente bloqueados até a Família Table fechar. |
| R3 | Mudança de token de cor/espaçamento (Fase 2) causa regressão visual em larga escala não detectada sem QA visual real | Média | Alto | Priorizar rollout por domínio pequeno primeiro (não todo o app de uma vez); QA visual complementar recomendada assim que houver ambiente live disponível, mesmo antes da Fase 6. |
| R4 | Decisão de convenção (obrigatoriedade/erro de campo) muda no meio do rollout da Fase 3, forçando retrabalho | Baixa | Médio | Convenção é decidida e documentada formalmente na Fase 2, antes de qualquer rollout — mudança de decisão após isso exige reabertura explícita da Fase 2 pelo PO, não um ajuste silencioso a meio de domínio. |
| R5 | `UsuariosPage.jsx`/`BackupPage.jsx` (pendência de produto já registrada) permanece indefinida e bloqueia A21 indefinidamente | Alta | Baixo | A21 é o único item do backlog com essa dependência; pode ser adiado para o backlog de manutenção contínua sem bloquear o encerramento do programa, mediante decisão explícita do PO. |
| R6 | Ambiente sandbox sem PocketBase ativo impede validar boa parte da Fase 6 dentro deste ambiente de trabalho | Alta | Médio | Mesma mitigação já aplicada à Migração DS: registrar como pendência operacional não-bloqueante para o fechamento de código, mas **bloqueante para o fechamento formal do programa** — Fase 6 só homologa com a validação live de fato executada, por quem tiver acesso a esse ambiente. |
| R7 | Fragmentação de esforço — itens pequenos (Baixo) consomem tempo desproporcional ao impacto, atrasando itens Crítico/Alto | Média | Baixo | Ordem de execução dentro de cada fase sempre prioriza Crítico → Alto → Médio → Baixo; itens Baixo podem ser adiados para depois do encerramento formal do programa sem prejuízo. |
| R8 | Novo primitivo de DS (Família Table, Dropdown/Popover) introduz sua própria dívida técnica não coberta pela Migração DS já encerrada | Baixa | Médio | Todo primitivo novo passa pelo mesmo processo de ADR + Checklist de certificação já usado no restante do DS, antes de ser adotado em produção. |

---

## 10. Dependências

- **Fase 1 → nenhuma dependência externa.** Pode iniciar assim que
 autorizada.
- **Fase 2 → depende da Fase 1 estar homologada** (mesma disciplina de
 não sobrepor trabalho ativo em arquivos que Hardening Crítico ainda
 esteja tocando).
- **Fase 3 → depende da Fase 2 estar homologada** (convenções e
 primitivos precisam existir antes do rollout por domínio; exceção
 parcial documentada em R2).
- **A3 (reclassificado para a Fase 2 em 2026-07-30) → depende apenas da
 Fase 1 estar homologada, como os demais itens de Fase 2.** A partir
 desta reclassificação, A7 (Fase 3) e a unificação de "cartão de KPI"
 (Fase 4) passam a depender também da conclusão de A3 — a extensão do
 `KpiCard` (tom semântico, tipografia, compactação) precisa existir
 antes de `EscalaPage.jsx` ou qualquer outro consumidor poder migrar
 para ele sem perda de comportamento visual. Antes desta data, A3
 dependia apenas da Fase 2 estar homologada (era um item de rollout de
 domínio, Fase 3); a dependência mudou de direção porque o item deixou
 de ser "consumo de primitivo existente" e passou a ser "evolução do
 próprio primitivo".
- **Fase 4 → depende da Fase 3 estar homologada** (a unificação final de
 KPI só faz sentido depois que cada domínio já aplicou a convenção
 individualmente).
- **Fase 5 → depende das Fases 2-4 estarem homologadas** (testar
 responsividade de um sistema ainda inconsistente não produz sinal
 confiável).
- **Fase 6 → depende de todas as fases anteriores estarem homologadas.**
 É o gate final, não uma fase de implementação.
- **Dependência externa transversal:** decisão de produto sobre
 `UsuariosPage.jsx`/`BackupPage.jsx` (já registrada em
 `DS_MIGRATION_MASTER_TRACKER.md` §5) — afeta apenas o item A21 (Fase
 3), não bloqueia nenhuma outra fase.
- **Dependência externa transversal:** acesso a um ambiente com
 PocketBase ativo — afeta apenas o fechamento formal da Fase 6, não
 bloqueia as Fases 1-5, que podem ser inteiramente auditadas e validadas
 por código + regressão automatizada.

---

## 11. Métricas de sucesso

| Métrica | Baseline (auditoria, 2026-07-30) | Meta ao encerrar o programa |
|---|---|---|
| Pontos de exclusão sem confirmação padronizada (`window.confirm`/`AlertDialog` cru) | 4 | 0 |
| Linhagens de markup de tabela coexistindo | 3 (`ui/table.jsx`, HTML cru duplicado, HTML cru fora do wrapper) | 1 (Família Table) |
| Padrões de paginação distintos | 4 | 1 |
| Convenções de indicação de campo obrigatório coexistindo | 3 (incl. 2 arquivos com mistura interna) | 1 |
| Uso da prop `error` do `Field`/`ModalField` | 1 de ~410 usos de `Field` | Adotada nos formulários de maior volume de uso (Comercial, Financeiro, Pacientes, Profissionais, no mínimo) |
| Ocorrências de cor hex hardcoded fora da ferramenta de tema | 44 (`style={{}}`) + ~25 (classes Tailwind arbitrárias) | Reduzido a casos residuais explicitamente justificados e documentados (mesmo tratamento dado aos gaps Tipo C do DS) |
| Sidebar responsiva (breakpoints testados) | 0 | ≥ 3 (mobile/tablet/desktop) validados |
| Reimplementações manuais do controle de aba/segmento | 6 | 0 (todas usando `Tabs` compartilhado) |
| Baseline de testes automatizados | 239/4 arquivos, 3428/8 testes | Mantida idêntica ou melhor — **nenhuma regressão nova em nenhuma fase** |
| Regressão de negócio introduzida pelo programa | — | 0 (validado por leitura de diff + Vitest em toda entrega) |

---

## 12. Estratégia de rollback

Como este programa não envolve migração de dados, schema de banco ou
integrações externas — é estritamente frontend (componentes, CSS,
estrutura visual) — o risco de rollback é estruturalmente baixo, mas o
protocolo é formal:

1. **Rollback por arquivo:** cada arquivo alterado é entregue com MD5
 "antes" e "depois" já registrados no relatório da etapa (mesmo
 protocolo da Migração DS) — reverter é restaurar o conteúdo anterior
 já documentado, sem ambiguidade sobre qual era o estado correto.
2. **Rollback por fase:** cada fase só é declarada homologada depois de
 validação completa (ESLint/Build/Vitest/MD5); se um problema for
 descoberto após a homologação de uma fase, o rollback é escopado a
 essa fase — as fases anteriores, já homologadas e validadas, não são
 afetadas.
3. **Gate de homologação como ponto de rollback natural:** como nenhuma
 fase avança sem homologação explícita do PO, o próprio processo já
 cria pontos de controle onde reverter é barato — nunca há mais de uma
 fase "em risco" simultaneamente.
4. **Primitivos novos (Família Table, Dropdown/Popover) são aditivos, não
 destrutivos:** a estratégia de adoção é criar o primitivo novo e
 migrar consumidores um a um (mesmo padrão "arquivo por arquivo" já
 usado em Documentos/Administração) — o componente legado permanece
 funcional até o último consumidor migrar, então um rollback parcial
 nunca deixa uma tela quebrada.
5. **Sem feature flag de runtime:** por ser um programa de UI Polish
 incremental e homologado por etapa (não um lançamento de uma vez),
 não há necessidade de feature-flagging em produção — o controle de
 risco vem do processo de homologação por fase, não de toggle em
 runtime.
6. **Baseline de testes como rede de segurança contínua:** qualquer
 rollback é validado contra a mesma baseline de `Vitest` usada em toda
 a Migração DS (239/4, 3428/8) — se o rollback não restaurar essa
 baseline exatamente, o rollback em si é tratado como incompleto.

---

## 13. Critérios para considerar o programa encerrado

O UI Polish Program só pode ser declarado oficialmente encerrado quando
**todos** os itens abaixo estiverem satisfeitos:

1. Fases 0 a 6 homologadas individualmente pelo Product Owner, cada uma
 com seu relatório de encerramento (mesmo padrão usado para cada
 domínio da Migração DS).
2. Todas as métricas de sucesso (§11) atingidas, ou explicitamente
 aceitas como parcialmente atingidas com justificativa registrada e
 aprovação do PO (mesmo tratamento dado às "pendências operacionais
 não bloqueantes" da Migração DS).
3. Regressão completa final (ESLint + Build + Vitest) sem nenhuma
 falha nova em relação à baseline original do programa.
4. QA em ambiente live (Fase 6) executada e aprovada — este é o único
 critério que não pode ser satisfeito dentro deste sandbox e depende
 de quem tiver acesso a um ambiente com PocketBase ativo.
5. Nenhuma dívida Tipo B (no sentido do UI Polish — inconsistência
 introduzida ou deixada pela metade por este próprio programa)
 remanescente em nenhuma fase.
6. Relatório consolidado de encerramento do programa entregue —
 nos mesmos moldes do §8 de `DS_MIGRATION_MASTER_TRACKER.md` —
 contendo: itens corrigidos por fase, métricas finais vs. baseline,
 pendências remanescentes (se houver, explicitamente não-bloqueantes),
 e confirmação de que nenhuma lógica de negócio foi alterada em
 nenhuma etapa do programa.
7. Homologação final explícita do Product Owner, documentada no
 histórico deste arquivo (mesmo padrão usado para o encerramento do
 programa de Migração do Design System).

Até que todos os 7 critérios acima sejam satisfeitos, o programa
permanece aberto — nenhuma fase futura reabre automaticamente o que já
foi homologado, mas o programa como um todo não é considerado encerrado.

---

## Histórico de atualizações

- 2026-07-30 — criação do documento, a partir da homologação da
 Auditoria Global de UI/UX Fase 1 pelo Product Owner. Nenhuma fase
 autorizada a iniciar ainda — aguardando nova autorização explícita do
 PO para dar início à Fase 1 (Hardening Crítico).
- 2026-07-30 — **Decisão do Product Owner (Wave 1.3, C10/A3):** C10 homologado (paginação de `EscalaPage.jsx` migrada para `TablePagination` compartilhado). O item A3 deixa de pertencer à Wave 1.3/Fase 1 e passa oficialmente para a Fase 2 (Fundação Visual), onde será tratado como evolução da Component Library (extensão do `KpiCard` com tom semântico, tipografia compatível e compactação equivalente, sem perda funcional) — e não mais como migração de consumidor. Fase 3 atualizada para refletir a remoção de A3 de seu backlog original; dependências de A7 (Fase 3) e da unificação de "cartão de KPI" (Fase 4) atualizadas para refletir a nova dependência em A3 (Fase 2). Nenhum código, componente, CSS, Design System, Component Library, página ou teste foi alterado nesta rodada — exclusivamente este documento de governança.
- 2026-07-30 — **Decisão arquitetural do Product Owner (homologação da
 Sprint 1 — Dashboard, UI Polish):** fica oficialmente definido que a
 **família canônica de KPIs do sistema passa a ser o `BaseKPICard`**
 (`components/kpi/BaseKPICard.jsx`). `CRMKPICard` e `FinancialKPICard`
 permanecem especializações válidas do `BaseKPICard`. O `KpiCard` do
 Design System (`design-system/primitives/Card/KpiCard.jsx`) deixa de
 ser considerado o padrão oficial. A direção futura do sistema passa a
 ser evoluir o `BaseKPICard` — não migrar o Dashboard (nem nenhum outro
 consumidor) para o `KpiCard`. **Efeito sobre este documento:** a
 entrada acima (Wave 1.3, mesma data) descrevia A3 como "extensão do
 `KpiCard` existente" — isso refletia o entendimento vigente NAQUELE
 momento da Wave 1.3 e permanece intocado como registro histórico do que
 foi decidido então; esta nova entrada é quem vale a partir de agora. O
 texto operacional de A3 (§7 Fase 2) e da unificação de cartão de KPI
 (§7 Fase 4) foi atualizado nesta mesma rodada para apontar
 `BaseKPICard`, evitando que quem executar essas fases siga uma
 referência já superada. **Compatibilidade:** decisão não exige nenhuma
 migração de consumidor existente — `KpiCard` continua existindo e
 funcional no DS, só deixa de ser o alvo de evolução futura. Nenhum
 código, componente, CSS, Design System, Component Library, página ou
 teste de produção foi alterado por esta decisão em si — só a
 documentação arquitetural (este arquivo e `UI_POLISH_CORRECTIONS_
 BACKLOG.md`, itens KPI-01/KPI-03/DASH-02).

---

Parando aqui, aguardando homologação do Product Owner.
