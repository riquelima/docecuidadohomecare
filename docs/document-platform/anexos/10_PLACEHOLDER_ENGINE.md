# 10 — PLACEHOLDER ENGINE · Especificação do Motor de Placeholders

> 2026-07-14 · **DDS-0.6 — Specification First** · Somente especificação. Cláusulas: SC-ARQ-03/CT-07 (opera sobre a árvore, nunca sobre HTML — correção do legado `placeholderResolver` sobre string), SC-FUND-02 (empresa só via CompanyTheme), fail-closed.

---

## 1. Papel

O Placeholder Engine substitui `placeholderResolver.js` + `placeholderCatalogService.js` (matriz §1.1/§1.3). Preserva a sintaxe legada — `{{namespace.campo}}`, arrays e índices — e corrige a violação estrutural: no legado a resolução ocorre sobre **string HTML**; na SDP ocorre sobre **nós da árvore semântica** (ADR-011), o que torna a resolução tipada, validável e imune a corrupção de marcação.

## 2. Catálogo de placeholders

- Catálogo **dinâmico e único** (herda o papel do `placeholderCatalogService`; `schemaInspector.js` é artefato morto e não é recriado).
- Cada entrada: `namespace.campo`, tipo de dado, descrição, origem (módulo de negócio), cardinalidade (escalar | array), formatos disponíveis.
- Namespaces previstos: os do contexto legado (paciente, responsavel, cuidadora, contrato, proposta, financeiro, documento…) + `empresa` — este último preenchido **exclusivamente** pelo CompanyTheme (SC-FUND-02; elimina `COMPANY_NAME`/`branding.js` no motor).
- O Studio consome o catálogo (autocomplete do editor) via Document API.
- Template registrado só pode referenciar placeholders existentes no catálogo (validação no registro — `09_TEMPLATE_REGISTRY.md` §3.3).

### 2.1 Versionamento e depreciação do catálogo (G-AR11 — resolução de gate, B8)

> Resolução aditiva (SC-VER-02 MINOR — nenhuma cláusula `SC-*` alterada), autorizada pelo PO em 2026-07-14. Fonte: achado **AR-11** e pendência nomeada em `DDS0_7A_CONSISTENCY_REVIEW.md` §3. Adota literalmente a recomendação já registrada na review.

O catálogo é "dinâmico e único" (§2), mas nenhuma cláusula regia remoção/renomeação de entrada após templates publicados dependerem dela — risco de quebra silenciosa em massa (`ERR_PLACEHOLDER_DESCONHECIDO` na geração, não no registro). Regra fixada:

1. **Entrada de catálogo é aditiva por padrão** — adicionar uma entrada nunca quebra template existente.
2. **Remoção ou renomeação exige varredura de impacto prévia**: o Template Registry já guarda o manifesto de placeholders de cada template publicado (`09` §2) — a análise ("quais templates publicados referenciam `namespace.campo`?") é uma consulta direta a esse manifesto, sem custo adicional de infraestrutura. Mecanismo exposto pelo Registry: `templatesQueReferenciam(chave)`.
3. Enquanto existir ao menos um template **publicado** referenciando a entrada, a remoção/renomeação é bloqueada (fail-closed) para quem administra o catálogo de negócio — decisão e enforcement de UI/workflow cabem ao módulo consumidor (fora da SDP); a SDP fornece apenas o mecanismo de consulta de impacto.
4. Período de depreciação (marcar entrada como `depreciada` antes de remover) é responsabilidade do módulo de negócio dono do campo — o catálogo aceita a entrada normalmente enquanto ela existir; a SDP não impõe estado de depreciação na v1.0 (registrado como possível extensão v1.1+, não bloqueia o B8).

Cobertura: mecanismo de consulta de impacto (`templatesQueReferenciam`) implementado e testado no B8, junto do Template Registry — não é um novo CT dedicado (mesmo padrão do B5: cobertura por testes unitários nomeados, sem entrada própria no mapa CT×bloco do plano).

## 3. Pipeline oficial

```
Resolver → Formatar → Validar → Renderizar
```

### Etapa 1 — Resolver
- **Contrato**: recebe árvore validada + contexto por namespaces; localiza nós/propriedades com placeholders; resolve cada `{{ns.campo}}` (incl. arrays `{{ns.lista}}` para `Table`/`RevisionHistory` e índices `{{ns.lista.0.campo}}`) para **valores tipados brutos**.
- **Saídas**: árvore anotada com valores brutos + mapa de resolução (resolvido/ausente por placeholder).
- **Regras**: resolução sobre nós, nunca sobre projeção (CT-07); ausência ainda não é erro nesta etapa (o mapa alimenta a validação); nenhuma transformação de valor aqui.

### Etapa 2 — Formatar
- **Contrato**: aplica formatação por `tipoDado` (data, moeda, cpfCnpj, telefone…) e locale (pt-BR padrão), usando o módulo Formatting do Engine.
- **Saídas**: valores de exibição tipados.
- **Regras**: formatação é **de dado, não de estilo** (aparência é do DDS); formatos são nomeados e centralizados — nenhum formato ad-hoc em template; formatação determinística (mesma entrada → mesma saída).
- **Entradas inválidas** (contrato explícito DDS-0.7A, achado AR-05): valor **ausente** ou de **tipo incompatível** com o `tipoDado` atravessa esta etapa **intocado**, apenas marcado no mapa de resolução — a Etapa 2 nunca formata, mascara nem lança erro sobre entrada inválida; o veredito é exclusivo da Etapa 3 (Validar), único árbitro de obrigatoriedade e tipo.

### Etapa 3 — Validar
- **Contrato**: confronta o mapa de resolução com as obrigatoriedades (`Field.obrigatorio`, manifesto do template) e os tipos esperados (`ERR_PLACEHOLDER_TIPO`).
- **Saídas**: veredito fail-closed — qualquer obrigatório não resolvido ou tipo incompatível aborta a geração (`ERR_PLACEHOLDER_NAO_RESOLVIDO`), nunca documento com lacuna silenciosa. Opcionais não resolvidos seguem a política declarada do nó (omitir nó | valor vazio explícito), sempre registrada no relatório de geração (explicabilidade).
- **Regras**: relatório integra o `explicar()` da Document API.

### Etapa 4 — Renderizar
- **Contrato**: materializa os valores formatados nos nós da árvore, produzindo a **árvore resolvida** entregue ao Render Engine.
- **Saídas**: árvore resolvida imutável + relatório de resolução.
- **Regras**: esta etapa não projeta HTML/PDF — "renderizar" aqui significa materializar valores na árvore; a projeção visual é exclusiva do Render Engine (`08_RENDER_ENGINE.md`).

## 4. Contratos transversais

1. **Pureza**: o pipeline não acessa collections; o contexto chega pronto da Document API (módulo de contexto, herdeiro do `documentContextBuilder` sem o acoplamento de empresa).
2. **Determinismo**: mesma árvore + mesmo contexto + mesmo catálogo → mesma árvore resolvida (base da suíte-sentinela).
3. **Segurança de conteúdo**: valores resolvidos entram como **dados** na árvore — nunca interpretados como marcação (imunidade a injeção de HTML pelo dado).
4. **Preview**: o Studio usa o mesmo pipeline com contexto de fixture (Brand Layer de teste — SC-BRD-03); não existe segundo caminho de resolução para preview.

## 5. Exceções

`ERR_PLACEHOLDER_DESCONHECIDO` (fora do catálogo) · `ERR_PLACEHOLDER_NAO_RESOLVIDO` (obrigatório sem valor) · `ERR_PLACEHOLDER_TIPO` (tipo incompatível) · `ERR_PLACEHOLDER_NAO_ARRAY` (escalar onde se exige array) · `ERR_FORMATO_DESCONHECIDO` (formato não catalogado no Formatting).

---

**Validação DDS-0.6**: pipeline Resolver→Formatar→Validar→Renderizar especificado com contratos por etapa; opera exclusivamente sobre a árvore (ADR-011); empresa apenas via CompanyTheme; nenhuma implementação.
