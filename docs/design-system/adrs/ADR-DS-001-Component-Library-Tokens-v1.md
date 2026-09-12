# ADR-DS-001 — Fundação de Tokens da Component Library v1

**Status:** Aceita (reconstrução documental — ver nota de proveniência ao final)
**Contexto:** Fundação do Design System · Design System v1.0.0 (GA declarado em 2026-07-27 — esta decisão é necessariamente anterior a essa data; data exata: Informação não recuperável nesta cópia do projeto)
**Relacionada:** ADR-DS-002 (Theme Global como editor de tokens), ADR-DS-003 (quarto qualificador `category`)

## Contexto

A Component Library precisa que cor, espaço, raio e movimento sejam decisões de um único lugar — nunca escolhas repetidas componente a componente. Sem essa fundação, cada família reintroduziria sua própria escala de cor e espaçamento, e o Theme Global (mecanismo de repintura em runtime) não teria uma superfície estável para atuar.

## Problema

Onde vive o valor visual literal (hex, px, ms, cubic-bezier) de um sistema de design que precisa: (a) ser consumido por dezenas de componentes sem duplicação, (b) permitir repintura em runtime sem rebuild, (c) suportar um modo institucional (identidade fixa) e um modo white-label (derivado), e (d) impedir que um componente "invente" um valor fora da escala aprovada.

## Decisão

Estabelecer três camadas de token, com regra de acesso estrita entre elas (evidência: `tokens.css`, `apps/web/src/design-system/README.md`, §"Três camadas de token"):

```
Camada 1 · Primitivos --ds-color-teal-700, --ds-space-4 tokens.css
Camada 2 · Semânticos --ds-semantic-*, --ds-text-color-* tokens.css
Camada 3 · Componente --ds-button-primary-bg components.css
```

Regras vinculantes desta decisão:

1. **`tokens.css` é o único arquivo da biblioteca onde valor visual literal é permitido** — qualquer hex, px, ms ou cubic-bezier fora dele é violação de contrato, verificada por `ct-ds-01-zero-valor-cru.test.js`.
2. **Componente consome token, nunca cria um novo.** Falta de valor sobe para revisão de fundação; não é decisão de componente (D21).
3. **Componente lê só da Camada 3.** É o que permite ao Theme Global repintar um componente sem repintar link, foco e gráfico junto — a Camada 3 nunca carrega valor literal, sempre referencia a Camada 1 ou 2 (D22–D23).
4. **Dois modos de operação** (D6): Institucional (padrão, valores literais, identidade congelada — nenhuma cor de marca derivada matematicamente) e White-label (opt-in via `data-ds-tenant="derived"`, `--ds-brand-primary` vira origem de escala). Nenhum componente pode depender implicitamente do modo derivado.
5. **Namespace `ds-*`** para toda classe/variável do sistema (D3).
6. **`loadingLabel` obrigatório em estado de carregamento** — o texto de progresso é o que comunica o estado a quem usa leitor de tela (D11).
7. **Governança de token**: tokens congelados na versão 1.0.0; renomear, remover ou alterar valor exige ADR próprio; adicionar token novo exige revisão de fundação — Cap. 15 (D21, reafirmado nesta reconstrução).

## Justificativa

Centralizar o valor visual em três camadas, com acesso unidirecional (componente → Camada 3 → Camadas 1/2), é o que torna o Theme Global tecnicamente possível sem reescrever componente algum: repintar é trocar o valor resolvido de uma custom property, nunca uma prop de componente. A alternativa — cada componente com sua própria constante de cor — inviabilizaria tanto o white-label quanto qualquer alteração de marca futura sem regressão.

## Impactos

- Todo componente da Component Library (Botões, Campos, Badges, Cards, Select, Dialog, DatePicker e demais) depende desta fundação — é a primeira ADR da série, e todas as outras (002–011) pressupõem esta estrutura de camadas.
- `tokens.js` existe apenas como espelho de leitura para consumidor em JavaScript puro que não resolve custom property (ex.: Recharts, canvas) — não é uma segunda fonte de verdade.
- `ct-ds-01-zero-valor-cru.test.js`, `tokens.parity.test.js` e `tokens.contract.test.js` são os contratos executáveis que travam esta decisão.

## Alternativas descartadas

Informação não recuperável nesta cópia do projeto — os comentários de código registram a decisão final e a regra de governança (D1–D8, D21), mas não preservam um registro textual das alternativas consideradas e rejeitadas para a estrutura de camadas. Diferente de ADR-DS-008/009/010/011 (que têm seção "Alternativas consideradas" explícita no próprio texto), nenhum arquivo-fonte localizado nesta auditoria transcreve as opções descartadas para esta decisão fundacional.

## Consequências

- Toda nova família de componente nasce obrigada a consumir tokens de Camada 3 — nunca valor cru — sob pena de falhar `ct-ds-01`.
- Uma eventual quarta camada, ou uma exceção de acesso direto à Camada 1/2 por um componente, exigiria uma nova ADR, pelo mesmo princípio que rege as demais decisões desta série (nenhuma mudança estrutural sem registro).
- O modo white-label permanece opt-in e nunca é acionado pelo produto padrão (Salutis Care OS usa exclusivamente o modo Institucional).

## Referências

- `apps/web/src/design-system/tokens/tokens.css` (cabeçalho e comentários D1–D8, D21)
-, `tokens.parity.test.js`, `components.contract.test.js`
- `apps/web/src/design-system/README.md` (§"Três camadas de token", §"Regras invioláveis")
- `apps/web/src/design-system/primitives/Button/Button.jsx` (cabeçalho, D3/D11/D22–23/D27)
- `apps/web/src/design-system/primitives/Field/Field.classes.js` (D31)

---

**Nota de proveniência (Etapa 5, 2026-07-31):** este documento é uma reconstrução controlada, autorizada pelo Product Owner após as Etapas 1 e 2 desta consolidação documental terem confirmado que `ADR-DS-001` é citada por 12 arquivos do projeto (código-fonte e testes) mas não existe como arquivo nesta cópia do repositório. O conteúdo acima foi derivado exclusivamente dos comentários de código, do README do Design System e do padrão de escrita já estabelecido por `ADR-DS-008` a `ADR-DS-011`. Nenhuma decisão nova foi criada; nenhuma arquitetura foi reinterpretada.
