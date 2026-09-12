# ADR-DS-002 — Theme Global como editor de tokens (ponte com a Camada 3)

**Status:** Aceita (reconstrução documental — ver nota de proveniência ao final)
**Contexto:** Fundação do Design System · Design System v1.0.0 (anterior à declaração de GA em 2026-07-27; data exata: Informação não recuperável nesta cópia do projeto)
**Relacionada:** ADR-DS-001 (três camadas de token)

## Contexto

A ADR-DS-001 estabeleceu que todo componente lê exclusivamente da Camada 3 (tokens de componente), e que essa camada nunca carrega valor literal — sempre referencia a Camada 1 (primitivos) ou a Camada 2 (semânticos). Essa regra resolve o problema de "quem consome", mas deixa em aberto o problema de "quem escreve": o produto já tem um mecanismo de configuração visual em runtime — o Theme Global (`configurationEngine.js`) — que precisa alterar o valor resolvido dessas camadas sem que cada componente saiba que isso está acontecendo.

## Problema

Como o Theme Global (edição de identidade visual pelo próprio usuário administrador, em runtime, sem rebuild) altera tokens de Design System sem: (a) exigir um campo de configuração novo por componente, (b) quebrar a fronteira de camadas já estabelecida pela ADR-DS-001, ou (c) permitir que o Theme Global escreva em qualquer lugar do CSS, inclusive fora da superfície de tokens.

## Decisão

O Theme Global é a **ponte** com a Camada 3 — nunca um segundo sistema de estilo paralelo (evidência: `apps/web/src/lib/configurationEngine.js`, comentário "Ponte Theme Global ↔ Design System (ADR-DS-002 · D26)"):

1. **A ponte é módulo-folha.** `configurationEngine.js` conhece a existência das custom properties de Camada 3, mas não duplica a lógica de resolução de tokens — apenas escreve o valor que o Design System já sabe ler (D26).
2. **Sem campo de configuração novo por componente** (D27): o Theme Global reutiliza a mesma superfície de tokens que qualquer componente já consome — não é criado um mecanismo de tema paralelo por família.
3. **Valores Institucionais Default** (D31, ver `Field.classes.js`): a configuração parte sempre de um conjunto de valores padrão do modo Institucional, e o Theme Global só sobrescreve o que o administrador altera explicitamente — nunca substitui a fundação inteira.
4. **O Theme Global muda a aparência resolvida, nunca a anatomia** — layout, espaçamento estrutural e comportamento de componente permanecem fora do alcance do Theme Global; apenas cor/identidade (Camada 3) é editável.

## Justificativa

Sem esta ponte formalizada, o caminho mais fácil para "deixar o administrador mudar a cor do sistema" seria escrever CSS ad hoc por tela ou por componente — o que romperia a garantia central da ADR-DS-001 (Camada 3 como único ponto de leitura) e tornaria impossível auditar, de forma centralizada, tudo que o Theme Global pode ou não alterar. Tratar o Theme Global como consumidor-escritor da mesma Camada 3 que os componentes já leem mantém uma única fonte de verdade nos dois sentidos (leitura e escrita).

## Impactos

- `apps/web/src/lib/configurationEngine.js` é o único módulo autorizado a escrever tokens de Camada 3 em nome do usuário administrador.
- Badges, Cards e Field herdam automaticamente qualquer alteração feita pelo Theme Global, sem código específico de tema em cada família (evidência: `Badge.docs.md`, `Card.docs.md`, `Field.classes.js`, `Field.docs.md` citam esta ADR).
- `configurationEngine.dsBridge.test.js` é o contrato que verifica esta ponte (D26 — a ponte em si; D27 — ausência de campo novo; D22 — o que o Theme Global pode mudar).

## Alternativas descartadas

Informação não recuperável nesta cópia do projeto — os comentários de código registram a decisão vigente e os três D-numbers que a sustentam (D26, D27, D31), mas não preservam texto sobre alternativas de implementação consideradas (por exemplo, um sistema de tema por CSS-in-JS ou por variável de componente individual) e por que foram descartadas.

## Consequências

- Qualquer nova família de componente que precise ser "editável" pelo Theme Global automaticamente se qualifica, desde que consuma tokens de Camada 3 corretamente (ADR-DS-001) — não exige trabalho adicional de integração com o Theme Global.
- Uma eventual necessidade de o Theme Global alterar algo fora da Camada 3 (ex.: espaçamento estrutural) exigiria revisão desta ADR, não uma extensão silenciosa do `configurationEngine.js`.

## Referências

- `apps/web/src/lib/configurationEngine.js` (comentários "Ponte Theme Global ↔ Design System (ADR-DS-002 · D26)")
- (D26, D27, D22)
- `apps/web/src/design-system/primitives/Field/Field.classes.js` (D31 — Valores Institucionais Default)
- `apps/web/src/design-system/README.md` (§"Três camadas de token", "Theme Global" referenciado no fluxo de camadas)
- `apps/web/src/design-system/primitives/Badge/Badge.docs.md`, `Card/Card.docs.md`, `Field/Field.docs.md`

---

**Nota de proveniência (Etapa 5, 2026-07-31):** este documento é uma reconstrução controlada, autorizada pelo Product Owner após as Etapas 1 e 2 desta consolidação documental terem confirmado que `ADR-DS-002` é citada por 6 arquivos do projeto mas não existe como arquivo nesta cópia do repositório. O conteúdo acima foi derivado exclusivamente dos comentários de código, do README do Design System e do padrão de escrita já estabelecido por `ADR-DS-008` a `ADR-DS-011`. Nenhuma decisão nova foi criada; nenhuma arquitetura foi reinterpretada.
