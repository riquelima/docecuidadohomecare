# Emendas à Fundação — inconsistências entre capítulos

**DS v1.0.0** · Documento vivo · Criado em 2026-07-26 por determinação do PO
**Governa:** conflitos entre a Fundação (Cap. 1, 2, 12–15) e a especificação individual de componentes (Cap. 3–11)

---

## Regra de precedência

> **A Fundação prevalece sobre a especificação individual dos componentes.**

Quando um capítulo de componente contraria um valor, uma régua ou um piso definido na Fundação, vale a Fundação — e a divergência é registrada aqui como emenda, para que a especificação deixe de se contradizer em vez de a contradição virar folclore.

Esta regra **não** autoriza reinterpretar identidade visual. Ela resolve conflito entre dois trechos congelados; não cria terceira via.

---

## E-01 · Counter — tamanho tipográfico

**Status:** ✅ Aprovado em 2026-07-26 · Fase 3

| Fonte | Diz |
|---|---|
| Cap. 7 / `API_REFERENCE.md` §3 | `Counter` em "mono 11" |
| Cap. 14 (Fundação) | "nada abaixo de 12px, exceto o micro-label de 10px" |
| Cap. 2.4 (Fundação) | onze níveis tipográficos; 11px não é nenhum deles |

**Emenda:** o `Counter` usa `--ds-text-micro` (10px, mono, caixa alta). A exceção de micro-label do Cap. 14 passa a ser a definição oficial do Counter.

**Consequência:** 11px deixa de existir no sistema. Nenhum componente pode reintroduzi-lo sem ADR.

---

## E-02 · Filete de acento lateral — 3px

**Status:** ✅ **Aprovada em 2026-07-27 · Fase 5.2**

| Fonte | Diz |
|---|---|
| Cap. 2.7 (Fundação) | "Borda: 1px sempre — 2px só em foco e em estado ativo de aba" |
| Cap. 5 / `API_REFERENCE.md` §4 | `WarningCard` com "borda esquerda 3px na cor do tom" |
| Cap. 8 / `API_REFERENCE.md` §6 | `Toast` com "borda esquerda 3px no tom" |
| AppShell Turno 4, achado 14 | removeu a barra de 3px **do KPI**, porque "um alerta nunca é maior que o dado que ele qualifica" |

**Leitura:** a regra do Cap. 2.7 trata de **borda de contorno** — a linha que delimita a superfície. O filete de 3px do WarningCard e do Toast é outro dispositivo: um **acento lateral** que marca o tom da mensagem, presente no protótipo congelado em duas famílias distintas. O Turno 4 removeu o acento do KPI, mas o preservou onde a mensagem é o próprio conteúdo.

**Emenda ao Cap. 2.7 — texto oficial:**

> **Borda de contorno.** Delimita a superfície de um componente. **1px sempre**; 2px apenas em foco e em estado ativo de aba.
>
> **Filete de acento lateral.** Qualifica o tom de uma **mensagem**. **3px**, apenas na lateral esquerda, exclusivo de `WarningCard`, `Alert` e `Toast`.
>
> São dispositivos distintos e não se substituem. O filete **nunca** aparece em KPI, card de dado, linha de tabela ou qualquer superfície cujo conteúdo não seja a própria mensagem — regra estabelecida no Turno 4 (achado 14): *um alerta nunca é maior que o dado que ele qualifica.*

**Implementado como:** `--ds-card-accent-width: 3px` (camada 3).

**Verificado por contrato — CT-DS-02, bloco “filete de acento ≠ borda de contorno”:**

1. o acento é classificado como **largura de borda lateral**, nunca como contorno;
2. nenhuma família declara largura de contorno acima de 1px (`border-2`/`border-4` são proibidos na composição);
3. o filete só aparece nas famílias autorizadas pela emenda — ampliar a lista exige nova emenda;
4. o filete nunca coexiste com outra cor na mesma lateral.

A distinção deixou de depender de quem lê a especificação: agora quebra o build.

**Alternativa descartada:** reduzir para 2px, aplicando a regra de precedência ao pé da letra. Foi rejeitada porque o Cap. 2.7 trata de contorno, não de acento — e a redução alteraria o resultado visual congelado em duas famílias sem ganho de consistência real.

---

## E-03 · Família Badges — a quinta forma

**Status:** ✅ **Aprovada em 2026-07-27 · Fase 6.0** · [ADR-DS-003](../adrs/ADR-DS-003-Escala-Categorica-e-Evolucao-Fase-6.md) · D38

| Fonte | Diz |
|---|---|
| Cap. 7 / `API_REFERENCE.md` §3 | "quatro formas, quatro significados, nunca trocados" |
| Wave 1 · achado 1 | oito grupos de coleções em `BackupPage` sem escala de cor que os represente |

**Leitura:** a regra do Cap. 7 protege contra **trocar** as formas — usar chip onde cabe badge, badge onde cabe ponto. Ela não fecha a família em quatro; fecha o pareamento forma↔significado. Um significado que o capítulo não previu (**categoria**, que classifica em vez de qualificar) exige forma própria justamente para não violar o pareamento.

A alternativa — acrescentar `category` ao `Badge` — violaria a regra de verdade: o mesmo componente passaria a significar duas coisas conforme a prop recebida.

**Emenda ao Cap. 7 — texto oficial:**

> **Cinco formas, cinco significados, nunca trocados.**
>
> `Badge` (estado de entidade) · `Chip` (filtro aplicado) · `Counter` (contagem em navegação) · `StatusDot` (presença e status) · `Tag` (**categoria**).
>
> As quatro primeiras **qualificam** — dizem o que o dado significa. `Tag` **classifica** — diz a que grupo o dado pertence, e não afirma nada sobre ele. É por isso que `Tag` usa a escala categórica ordinal e **nunca** os cinco papéis semânticos.
>
> `Tag` divide a altura de 20px com o `Badge` para conviverem na mesma linha; a distinção fica no raio (4 contra 2) e na tipografia (sans caixa normal contra mono caixa alta). **É a forma que separa os dois sistemas de cor aos olhos de quem lê.**

**Implementado como:** `DS_BADGE_FORMS` com cinco entradas · `--ds-tag-*` (camada 3) · `--ds-categorical-1..8-{bg,fg}` (camada 2).

**Verificado por contrato:**

1. `DS_BADGE_FORMS` tem exatamente cinco entradas — a sexta exige nova emenda;
2. `Tag` e `Badge` partilham a altura e **nunca** o raio;
3. nenhum degrau categórico coincide com um par semântico;
4. os oito degraus são distintos entre si e todos passam AA (≥ 4,5:1);
5. `tone` e `category` não têm nenhum termo em comum (CT-DS-03).

---

## E-04 · Cabeçalho de card — segunda forma, de duas linhas

**Status:** ✅ **Aprovada em 2026-07-27 · Fase 6.0** · [ADR-DS-003](../adrs/ADR-DS-003-Escala-Categorica-e-Evolucao-Fase-6.md) · D39

| Fonte | Diz |
|---|---|
| Cap. 5 / `API_REFERENCE.md` §4 | cabeçalho de **36px** com hairline |
| Wave 1 · achado 2 | o cabeçalho "título + linha de apoio" é o mais comum do ERP e não cabe em 36px |

**Leitura:** a faixa de 36 é a anatomia do cabeçalho **simples**, e continua sendo. O que a Fase 6.0 acrescenta é uma **segunda forma**, escolhida pelo conteúdo e não pelo chamador — sem alterar a primeira.

**Emenda ao Cap. 5 — texto oficial:**

> **Cabeçalho simples.** Faixa de **36px** com hairline. Título e, no máximo, uma ação. Anatomia inalterada.
>
> **Cabeçalho de duas linhas.** Quando — e somente quando — há `description`, o cabeçalho empilha título e linha de apoio, e a altura passa a ser dada por padding vertical. Continua com hairline e continua admitindo **no máximo uma ação**.
>
> As duas formas são alternativas e **nunca se compõem**: altura fixa e padding vertical jamais aparecem juntos.

**Implementado como:** `CARD_HEADER_EMPILHADO` · `--ds-card-header-stack-padding-y` · `--ds-card-header-description`.

**Verificado por contrato:** sem `description`, a marcação é byte a byte a de antes; com `description`, a altura fixa some; as duas nunca coexistem (CT-DS-02).

---

## E-05 · Cabeçalho de card — duas ações ⏳

**Status:** ⏳ **Proposta — aguardando ratificação do PO** · Fase 6.0

| Fonte | Diz |
|---|---|
| Cap. 5 / `API_REFERENCE.md` §4 | "no máximo uma ação no cabeçalho" |
| Escopo da Fase 6.0 | "Permitir: title, description, **actions**" |

**Situação:** o escopo da fase citou `actions` no plural. `title` e `description` foram implementados; a plural **não**.

**Motivo da não implementação:** o Cap. 5 congela a ação única, e o próprio enunciado da fase determina *não alterar anatomia já congelada sem justificativa arquitetural*. A justificativa teria de vir de uso medido, e a Wave 1 não produziu nenhum: o achado registrado foi título + descrição, e nenhuma tela auditada pediu duas ações no cabeçalho.

Alargar a anatomia com base no enunciado do pedido, e não no uso medido, inverteria o método que produziu todas as demais decisões deste sistema. Por isso a proposta é registrada aqui em vez de implementada em silêncio.

**Se ratificada:** `action` passa a aceitar array, o Cap. 5 é emendado para "no máximo duas ações no cabeçalho", e o contrato correspondente é ampliado. Custo estimado: uma linha de componente, uma de tipo, um teste.

**Enquanto não for:** `action` (singular) permanece inalterada.

---

## E-06 · Rótulo de campo — a exceção de 10px não se aplica

**Status:** ✅ **Aprovada em 2026-07-29 · Ratificada pelo PO/PMO** · Hotfix de tipografia

| Fonte | Diz |
|---|---|
| Cap. 4 / `API_REFERENCE.md` §2 | rótulo de campo em "micro 10 / 0,12em, mono, caixa alta" |
| Cap. 14 (Fundação) | "nada abaixo de 12px, **exceto o micro-label** de 10px" |
| Cap. 2.4 (Fundação) | `small` = 12px, sans, peso 400 |

**Situação:** o rótulo do campo usava a exceção de micro-label. Dois defeitos vieram daí, e o segundo é o que motiva a emenda.

O primeiro é legibilidade: a forma serve rótulo de uma palavra, e o ERP tem rótulos de quatro. "RESPONSÁVEL FINANCEIRO E-MAIL" a 10px com 0,12em de tracking deixa de ser palavra e vira faixa.

O segundo é mais sério: **caixa alta apaga a informação que a capitalização carrega.** Enquanto o rótulo era renderizado em caixa alta, um erro de humanização produzia o mesmo pixel que o acerto — `dataEmissao` e `Data Emissao` eram indistinguíveis na tela. Foi assim que `DATAEMISSAO` chegou à produção e sobreviveu a revisões. A caixa alta não causou o defeito; ela o tornou invisível.

**Emenda:** o rótulo de campo usa `--ds-text-small` (12px, sans) com peso 500 e caixa natural. Peso, tinta (`--ds-field-label`) e espaçamento vertical permanecem os do Cap. 4.

**Por que o tamanho subiu junto — e por que isso não é escopo excedido.** A exceção do Cap. 14 é concedida à **forma**, não ao componente: são a caixa alta, o mono e o tracking largo que compensam os 10px e mantêm o texto legível. Removida a forma, não há exceção a invocar e o piso de 12px volta a valer. Manter 10px em sans caixa natural contrariaria o mesmo capítulo que autoriza o 10.

O enunciado do hotfix pedia "manter: tamanho". Cumpri-lo ao pé da letra exigiria violar a Fundação, que prevalece por regra de precedência deste documento. Registro a divergência em vez de resolvê-la em silêncio: **reverter para 10px é trocar `text-ds-small` por `text-ds-micro` em uma linha** de `Field.classes.js`.

**Alcance:** o rótulo de grupo do `Select` acompanhou, por já ser declaradamente "a mesma tipografia do rótulo de campo".

**O que NÃO acompanhou:** `Badge` e `Counter` mantêm micro 10 em caixa alta. Neles o texto **é** o dado — termo único de vocabulário fechado, escaneado numa coluna —, não o nome de um controle. E-01 permanece integralmente em vigor.

**Consequência:** o micro-label deixa de ser tipografia de rótulo e passa a ser tipografia de dado curto. Um teste de arquitetura (`design-system/__tests__/tipografia-rotulos.test.jsx`) mantém a lista de quem pode impor caixa alta e falha se ela crescer.

---

## Como usar este documento

1. Encontrou conflito entre capítulos durante a implementação? **Pare, registre aqui, recomende, e siga com a recomendação.**
2. Nenhuma emenda entra sem aprovação do PO — as marcadas ⏳ estão implementadas sob recomendação declarada e podem ser revertidas em uma linha, porque vivem em token.
3. Emenda aprovada vira regra: o contrato automatizado passa a impedir a volta do valor antigo.
