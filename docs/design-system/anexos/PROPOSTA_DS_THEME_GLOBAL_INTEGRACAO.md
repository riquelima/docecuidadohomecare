# Proposta Arquitetural — Design System × Theme Global × Configuration Engine

**Data:** 2026-07-26 · **Status: aguardando decisão** · **Fase 1 não iniciada**
**Contexto:** Esclarecimento Arquitetural do PO (2026-07-26) · [ADR-DS-001](../adrs/ADR-DS-001-Component-Library-Tokens-v1.md) · Auditoria do handoff

---

## 1. Veredito

A direção é implementável e **não descarta nada do que já foi construído** — nem o Configuration Engine, nem o Theme Global, nem a Fase 0 entregue ontem.

Duas correções de premissa, ambas favoráveis:

1. **O Theme Global já não é um editor de CSS.** Desde o "Tema Global 2.0" (2026-07-25) ele grava custom properties em `document.documentElement` via `root.style.setProperty()`, e os primitivos leem `var(--token, fallback)`. O fluxo desejado — *Configuration Engine → tokens → componentes* — **já é o fluxo real** para Button, Card, Input, Table e Badge. O que existe não é dívida: é a arquitetura alvo, construída sobre um vocabulário de tokens diferente do vocabulário do Design System.
2. **A Fase 0 continua válida integralmente.** Nada do que foi entregue precisa ser refeito. O que falta é uma camada nova, aditiva.

Existe, porém, **um conflito de princípio** entre esta decisão e a especificação congelada, e ele precisa ser ratificado explicitamente antes de qualquer código — porque muda o que o Design System promete. É o item §4.A.

---

## 2. O que existe hoje — medido, não presumido

| Peça | Onde | O que faz |
|---|---|---|
| `applyThemeToDom(theme)` | `lib/configurationEngine.js:530-691` | Grava ~60 custom properties em `:root` por `setProperty`, mais 4 `data-*` |
| `BRANDING_THEME_FIELDS` | `lib/configurationEngine.js:373-415` | **111 campos** de identidade visual |
| `COMFORT_THEME_FIELDS` | idem `:416` | 4 campos de conforto pessoal (mode, fontSize, btnStyle, animationsEnabled) |
| Herança de escopo | `resolveChain()` | Branding resolve de Sistema + Empresa; Conforto resolve de Usuário. Perfil/Usuário nunca sobrescrevem branding |
| UI | `components/theme-editor/` | 13 seções + preview ao vivo + "Restaurar padrão", 1.494 linhas |
| Preview | `themeLivePreview.js` (280 linhas) | Aplicação ao vivo sem persistir |
| Consumo | `ui/button.jsx`, `card.jsx`, `input.jsx`, `table.jsx` | `var(--button-primary-bg, hsl(var(--primary)))` — token com fallback |

Cobertura dos 111 campos: marca, fundo, header (gradiente de 3 paradas, texto, ícone, breadcrumb, avatar), sidebar (fundo, cabeçalho, rodapé, menu em 4 estados × 3 propriedades, tipografia do nome em 7 eixos), botões (4 variantes × 6 propriedades), cards (3 + raio), inputs (6 + raio), tabelas (6), semânticas (4 × 2), raios por elemento (3), sombras (3), velocidade de transição.

**Isto é um editor de Design Tokens.** A responsabilidade que a decisão do PO quer atribuir ao Theme Global é, em grande parte, a que ele já exerce.

### Onde a arquitetura atual realmente diverge do alvo

Dois pontos, e só dois:

**(i) Vocabulário paralelo.** Os tokens que o Theme Global escreve (`--button-primary-bg`, `--card-bg`, `--table-header-bg`, `--primary`, `--radius`) nasceram por necessidade de componente, não da fundação do Design System. Agora existem dois vocabulários: o legado e o `--ds-*` da Fase 0.

**(ii) Sidebar e Header não passam por token.** Documentado no próprio código (`configurationEngine.js:610-613`): esses dois componentes leem `theme.*` diretamente e calculam estilo inline em JS (lógica de contraste, gradiente e hover). São 44 referências em `Sidebar.jsx` e 13 em `Header.jsx`. **Este é o único lugar onde o fluxo proibido — Configuration Engine → JS → estilo inline → tela — realmente acontece.**

---

## 3. A arquitetura proposta

### 3.1 Três camadas de token

```
Camada 1 · PRIMITIVOS --ds-color-teal-700, --ds-space-4, --ds-radius-sm …
 (paleta bruta) entregue na Fase 0 · 152 tokens
 ↓ referencia
Camada 2 · SEMÂNTICOS --ds-semantic-positive-bg, --ds-text-color-primary,
 (papel no produto) --ds-border-surface · entregue na Fase 0
 ↓ referencia
Camada 3 · COMPONENTE --ds-button-primary-bg, --ds-table-row-hover-bg,
 (slot editável) --ds-sidebar-item-active-bg … · A CRIAR
 ↓ consumido por
COMPONENTES Button, Table, Sidebar … só leem camada 3
 ↓
TELAS
```

**Regras da camada 3:**

- todo token de componente **referencia** camada 2 ou 1 — nunca carrega valor literal;
- é a **única** superfície que o Theme Global escreve para componentes;
- criar token de camada 3 exige entrada na fundação (Cap. 15) e ADR (D21).

Sem essa camada, "o administrador edita os botões" só pode acontecer sobrescrevendo `--ds-color-teal-700` — o que repintaria link, foco, filete da interseção e gráfico junto. A camada 3 é o que torna a personalização por componente possível **sem** quebrar o sistema.

### 3.2 Precedência em runtime — sem `!important`, sem CSS gerado

```
1.:root de tokens.css identidade institucional congelada (Fase 0)
2. [data-ds-profile="…"] perfil (Executive ERP, Clinical Premium…)
3. [data-ds-tenant="derived"] white-label derivado de --ds-brand-primary
4. inline em documentElement Theme Global / Configuration Engine (admin)
```

A camada 4 vence por especificidade nativa de estilo inline — **é exatamente o mecanismo que `applyThemeToDom` já usa hoje.** Nenhuma invenção, nenhum `!important`, nenhuma folha de estilo gerada em runtime.

**"Restaurar Tema Oficial"** = remover as propriedades inline da camada 4 → o sistema volta ao `:root` congelado, instantaneamente e sem reload. O "Restaurar padrão" atual já faz isso para os 111 campos; ganha um irmão de escopo total.

### 3.3 Ponte com o legado — sem duplicar campo na interface

Durante a coexistência entre `components/ui/` e `design-system/`, cada token de camada 3 nasce com o legado como primeira opção:

```
--ds-button-primary-bg: var(--button-primary-bg, var(--ds-color-teal-700));
```

Consequência: **um único campo do Theme Global pinta os dois mundos.** O administrador não vê nada mudar, não aparece campo novo, não há decisão dupla. Quando a migração de uma família termina, a ponte é removida em ADR próprio e o campo passa a escrever direto no token `--ds-*`.

Isto resolve, em definitivo, a decisão **D12** que estava pendente.

### 3.4 Sidebar e Header — o único trabalho de conversão real

Converter o cálculo inline em JS para tokens de camada 3, preservando byte a byte a lógica de contraste, gradiente e hover que já existe. É trabalho incremental, componente a componente, **fora da Fase 1** — a Fase 1 não toca em chrome (o próprio handoff exclui AppShell, SidebarBrand e HeaderBar da biblioteca).

---

## 4. Conflitos com a especificação congelada

### A · Princípio 7 e Regra 6 — **BLOQUEANTE, exige ratificação**

**Fundação, Princípio 7:** *"O cliente troca logo, nome e uma cor. Geometria, densidade, tipografia e o gesto da interseção pertencem ao produto e não são configuráveis."* — com a consequência declarada: *"um único token de entrada — `--ds-brand-primary`."*

**Handoff, Regra 6:** *"O único token de entrada do cliente é `--ds-brand-primary` (+ logo e nome). Geometria, densidade e tipografia **não** são configuráveis."*

**Decisão do PO:** o administrador continua podendo alterar cores, gradientes, tipografia, radius, sombras, espaçamentos, alturas, Header, Sidebar, Cards, Botões, Inputs, Tabelas, Badges, Dashboard e Motion.

São incompatíveis como estão escritos. Não é ambiguidade — é direção oposta. Preciso que a emenda seja explícita, porque ela muda o que o Design System promete:

> O Design System define o **padrão institucional** e a **anatomia** dos componentes. Ele não é mais um limite absoluto de configuração: é o default e a referência de qualidade. A personalização ampla é funcionalidade oficial do produto, exercida pelo Theme Global dentro da superfície autorizada.

### B · ADR-DS-001 · D6 — dois modos viram três

D6 (aprovado ontem) prevê Institucional e White-label. A decisão de hoje acrescenta o **Modo Avançado** (override manual arbitrário). Preciso de D6-Rev.2 com os três modos e sua precedência — já desenhada em §3.2.

### C · Invariantes numéricas da fundação — **precisa de política**

A fundação congela e meus contratos travam em build: 7 degraus de espaço (20 e 40 não existem), duas alturas de controle ("nada de 26, 30 ou 34"), 3 cinzas estruturais, 2 sombras, 11 níveis tipográficos, 8 camadas de z-index, teto de 240ms para motion, contraste mínimo 4,5:1.

Se o administrador edita espaçamento, altura, sombra e motion em runtime, **essas invariantes deixam de ser garantidas** — o build continua verde e a tela pode sair do sistema. Não é hipótese: é consequência direta.

Três políticas possíveis, e a escolha é sua:

| Política | O que faz | Custo |
|---|---|---|
| **(a) Validar no editor** | o campo só aceita valor dentro da régua/limite; contraste calculado e bloqueado abaixo de 4,5:1 | nenhuma funcionalidade some, mas o admin não consegue sair do sistema |
| **(b) Avisar sem bloquear** | o editor mostra "fora da régua do Design System" e deixa salvar | liberdade total, o DS vira recomendação |
| **(c) Sem validação** | como hoje | deriva silenciosa, que é exatamente o que o Cap. 15 existe para impedir |

**Recomendo (a) para acessibilidade e densidade** — contraste, alturas de controle, alvo mínimo e teto de motion, que são piso de qualidade e não gosto — **e (b) para o restante** (cor, gradiente, raio, sombra, tipografia). Isso preserva 100% das funcionalidades e da interface: nada é removido, nada desaparece, e o único efeito é impedir uma configuração que quebraria acessibilidade.

### D · D21 — definição × valor

D21 diz que token congelado só muda por ADR. O Theme Global vai mudar valores de token em runtime, por administrador, sem ADR. Precisa de D21-Rev.2 distinguindo:

- **congelado, exige ADR:** existência do token, nome, papel semântico, camada e **valor padrão institucional**;
- **configurável, não exige ADR:** valor efetivo em runtime, dentro da superfície autorizada.

### E · Regra 1 (zero hardcoded) × fallback literal

Os primitivos legados usam `var(--button-primary-bg, hsl(var(--primary)))` — fallback literal embutido, com razão documentada (proteção em teste que não carrega CSS). O contrato CT-DS-01 proíbe literal em componente da biblioteca. Os dois não podem valer juntos.

**Proposta:** na biblioteca nova, `var(--ds-*)` **sem** fallback literal — o valor sempre existe porque `tokens.css` é importado uma vez no documento. O legado permanece como está. Regra 1 fica intacta e o legado não é tocado.

### F · Classe arbitrária do Tailwind

O Button legado usa `bg-[var(--button-primary-bg,…)]` — classe arbitrária, proibida pelo CT-DS-01 na biblioteca nova. Para a biblioteca consumir camada 3 sem classe arbitrária, os tokens de componente precisam entrar no `tailwind.config.js` sob o namespace `ds-*`, como já foi feito para camadas 1 e 2. Aditivo, sem risco — mas é volume de configuração proporcional ao número de slots.

### G · Botões: 6 variantes no DS, 4 no Theme Global

O Design System especifica `primary · secondary · outline · ghost · danger · success`. O Theme Global edita 4 variantes (`primary, secondary, ghost, outline`), sem `danger`/`success` — que hoje vêm das semânticas (`semanticErrorColor`, `semanticSuccessColor`, já editáveis).

**Recomendo ligar `danger` e `success` do DS às semânticas já existentes** — zero campo novo na interface, nenhuma funcionalidade removida, nenhuma duplicação de decisão para o administrador.

### H · Perfil "Dark" — lacuna, não conflito

Perfis são conjuntos de tokens: arquitetura compatível, sem objeção. Mas o perfil **Dark** exige uma escala escura que **não existe** na fundação v1.0 — o pacote de design declara modo escuro explicitamente fora do 1.0. Não bloqueia nada agora; entra como rodada própria de design quando for a hora.

---

## 5. Impacto concreto na Fase 1 (Botões)

O que muda em relação ao plano aprovado:

| | Antes | Com esta decisão |
|---|---|---|
| Origem do valor | `bg-ds-teal-700` (camada 1) | `bg-ds-button-primary-bg` (camada 3) |
| Tokens novos | nenhum | ~30 de camada 3 para a família Botões |
| Theme Global | não participava | passa a repintar o Button do DS pelo mesmo campo que já repinta o legado |
| Teste de Tema Global | trocar `--ds-brand-primary` repinta o fundo | **mais forte:** trocar `--ds-button-primary-bg` repinta só o botão; trocar `--ds-brand-primary` repinta a cadeia inteira |
| Aceite | 14 testes | 14 + os de camada 3 e ponte |

O escopo de arquivos da Fase 1 não muda: `design-system/` + a extensão aditiva do `tailwind.config.js`. **Nenhuma tela, nenhum componente legado é alterado.**

---

## 6. O que NÃO muda

- Nada é removido do Theme Global, do Configuration Engine, do preview, do branding, do white-label ou das feature flags.
- Nenhum dos 111 campos sai da interface.
- A herança de escopo (Sistema/Empresa para branding, Usuário para conforto) permanece.
- Nenhum módulo paralelo de configuração é criado — a camada 3 é consumida pelo `applyThemeToDom` que já existe.
- A Fase 0 entregue permanece válida; a camada 3 é aditiva sobre ela.

---

## 7. Decisões que preciso

| # | Assunto | Recomendação |
|---|---|---|
| **D22** | Ratificar a emenda ao Princípio 7 / Regra 6: o DS passa a ser default institucional e referência de qualidade, não limite absoluto de configuração | ratificar — é o que a decisão do PO implica |
| **D23** | Criar a **camada 3** (tokens de componente) na fundação, com entrada por ADR | aprovar — sem ela não há personalização por componente sem quebrar o sistema |
| **D24** | Política de validação das invariantes (§4.C) | **(a)** para contraste, alturas, alvo mínimo e teto de motion; **(b)** para o resto |
| **D25** | D21-Rev.2 — definição congelada × valor configurável | aprovar como redigido em §4.D |
| **D26** | Ponte legado ↔ DS: um campo do Theme Global pinta os dois mundos (resolve D12) | aprovar |
| **D27** | `danger` e `success` do Button ligados às semânticas já editáveis | aprovar — zero campo novo |
| **D28** | Conversão de Sidebar/Header do inline JS para tokens: fase própria, **depois** da biblioteca | aprovar o adiamento |

Continuam pendentes da auditoria, agora com peso maior: **D9** (teste em navegador real — com personalização em runtime, verificar repintura de verdade deixa de ser opcional) e **D10** (`jest-axe`).

**D13 fica resolvida por esta decisão**, e no sentido oposto ao que eu havia recomendado: a biblioteca **não** será imune à personalização — ela será o alvo oficial dela. Registro a mudança explicitamente para que não fique um resíduo contraditório na auditoria.

---

## 8. Plano incremental proposto

| Etapa | Entrega | Toca tela? |
|---|---|---|
| **0** ✅ | Fundação de tokens (camadas 1 e 2) | não |
| **0.1** | Camada 3 para a família Botões + ponte + mapeamento Tailwind | não |
| **1** | `Button` consumindo camada 3, com os 7 critérios de aceite | não |
| **1.1** | `ButtonsSection` do Theme Global passa a escrever também o token DS (um campo, dois mundos) | só o editor |
| **2…9** | Demais famílias, mesmo ciclo | não |
| **10** | Conversão de Sidebar/Header do inline JS para tokens | sim — fase própria, com ADR |
| **11** | Perfis prontos + "Restaurar Tema Oficial" | só o editor |

Aguardando D22–D28 para iniciar a Etapa 0.1.
