# 04 — DOCUMENT API · Especificação da Fachada Pública do Document Engine

> 2026-07-14 · **DDS-0.6 — Specification First** · Somente especificação; **nenhuma implementação**. Exemplos são pseudocódigo normativo (ilustram o contrato, não prescrevem sintaxe de linguagem). Cláusulas: SC-ARQ-02 (fachada única), SC-ARQ-03 (árvore semântica), SC-ARQ-07 (ganchos), SC-FUND-01..03.

---

## 1. Papel

A Document API é a **única** porta de entrada do Document Engine (SC-ARQ-02). Consumidores: Document Studio, módulos de negócio (Contratos, Propostas, Pacientes), workflowEngine. Ela substitui a fachada legada `documentEngineService.js` e elimina os bypasses catalogados na DDS-0 §4.1-4.2.

Toda operação da API produz ou manipula **árvore semântica** (ADR-011). Nenhuma operação aceita ou retorna HTML como formato canônico.

## 2. DocumentBuilder

### Finalidade
Construir programaticamente uma árvore semântica de documento válida, nó a nó, sem conhecimento de aparência (tokens/estilo pertencem ao DDS) e sem conhecimento de empresa (marca entra por slots resolvidos na renderização).

### Contrato geral
- O builder é **fluente**: cada operação retorna o próprio builder.
- O builder monta **exclusivamente** nós semânticos tipados; nunca strings HTML/CSS.
- `build()` finaliza e retorna a árvore semântica imutável, executando a validação estrutural (§7). Árvore inválida → erro, nunca árvore parcial (fail-closed).
- O builder não resolve placeholders, não resolve marca e não renderiza — apenas estrutura.
- Nós recebem propriedades **semânticas** (nível, tipo, comportamento de quebra), jamais visuais (`cor`, `px`, fonte).

### Operações

Cada operação abaixo cria um nó do tipo correspondente da Component Library (`05_COMPONENT_LIBRARY.md`). Formato: finalidade · entradas · saídas · contrato · exceções · exemplo.

---

### 2.1 `Header()`

- **Finalidade**: declarar o cabeçalho institucional do documento, presente em todas as páginas (SC-PRT-01).
- **Entradas**: nenhuma obrigatória. Opcional: `variante` (`padrao` | `compacta`), `mostrarSlogan` (bool).
- **Saídas**: nó `DocHeader` na árvore.
- **Contrato**: o conteúdo do cabeçalho (logo, nome, slogan) vem **exclusivamente** dos slots da Brand Layer resolvidos em render (SC-BRD-02); a operação não aceita textos ou imagens literais. Máximo de um `Header()` por documento.
- **Exceções**: `ERR_HEADER_DUPLICADO` (segundo Header); `ERR_PROP_INVALIDA` (variante desconhecida).
- **Exemplo**: `builder.Header({ variante: 'padrao' })`.

### 2.2 `Footer()`

- **Finalidade**: declarar o rodapé institucional, presente e ancorado à base de todas as páginas (SC-PRT-02..03).
- **Entradas**: opcional `mostrarPaginacao` (bool, padrão verdadeiro), `mostrarDadosLegais` (bool, padrão verdadeiro — razão social/CNPJ via slots).
- **Saídas**: nó `DocFooter`.
- **Contrato**: dados legais somente por slots da Brand Layer (anti-padrão de referência: mig 116:49-50). Numeração de páginas é responsabilidade do Print Engine; o nó apenas declara a intenção. Máximo de um `Footer()`.
- **Exceções**: `ERR_FOOTER_DUPLICADO`; `ERR_PROP_INVALIDA`.
- **Exemplo**: `builder.Footer({ mostrarPaginacao: true })`.

### 2.3 `Section(titulo, opções?)`

- **Finalidade**: abrir uma seção numerável de conteúdo com título hierárquico — unidade estrutural básica de Atas, Contratos, PADs.
- **Entradas**: `titulo` (texto ou placeholder), `opções`: `nivel` (1..4, padrão 1), `numerada` (bool), `quebra` (`auto` | `evitar-interna` | `nova-pagina`).
- **Saídas**: nó `Section` que aceita filhos (parágrafos, `Table`, `Field`, `Callout`, subseções).
- **Contrato**: numeração automática hierárquica calculada pelo Render Engine; `quebra` é comportamento **semântico** honrado pelo Print Engine (SC-PRT-04); título nunca separado do primeiro bloco seguinte (SC-PRT-05).
- **Exceções**: `ERR_TITULO_VAZIO`; `ERR_NIVEL_INVALIDO`; `ERR_ANINHAMENTO` (subseção nível ≤ nível do pai).
- **Exemplo**: `builder.Section('Cláusulas Gerais', { nivel: 1, numerada: true, quebra: 'auto' })`.

### 2.4 `Table(definição)`

- **Finalidade**: declarar tabela de dados (valores de proposta, dados clínicos do PAD, itens de recibo).
- **Entradas**: `definição`: `colunas` (lista de `{ chave, rotulo, tipoDado?, alinhamento? }`), `linhas` (dados literais **ou** placeholder de array `{{ns.lista}}`), `variante` (`padrao` | `compacta` | `zebrada`), `totalizadora?` (declaração semântica de linha de total).
- **Saídas**: nó `Table`.
- **Contrato**: zero estilo por célula (SC-DS-02) — `alinhamento` e `tipoDado` são semânticos; formatação de valores (moeda, data) é do Formatting; tabela quebrada entre páginas repete o cabeçalho (SC-PRT-06) sem qualquer ação do consumidor.
- **Exceções**: `ERR_COLUNAS_VAZIAS`; `ERR_LINHA_INCOMPATIVEL` (chave inexistente nas colunas); `ERR_PLACEHOLDER_NAO_ARRAY`.
- **Exemplo**: `builder.Table({ colunas: [{ chave: 'descricao', rotulo: 'Descrição' }, { chave: 'valor', rotulo: 'Valor', tipoDado: 'moeda' }], linhas: '{{proposta.itens}}' })`.

### 2.5 `Field(rotulo, valor, opções?)`

- **Finalidade**: par rótulo–valor (ex.: "Paciente: {{paciente.nome}}"), unidade básica de dados identificados.
- **Entradas**: `rotulo` (texto), `valor` (texto literal ou placeholder), `opções`: `tipoDado?` (`texto` | `data` | `moeda` | `cpfCnpj` | `telefone`…), `obrigatorio?` (bool), `agrupamento?` (id de grupo para renderização em grade).
- **Saídas**: nó `Field`.
- **Contrato**: `tipoDado` orienta o Formatting (`10_PLACEHOLDER_ENGINE.md` §3); `obrigatorio: true` + valor não resolvido = erro de geração (fail-closed), nunca campo vazio silencioso.
- **Exceções**: `ERR_ROTULO_VAZIO`; `ERR_TIPO_DADO_DESCONHECIDO`.
- **Exemplo**: `builder.Field('Paciente', '{{paciente.nome}}', { obrigatorio: true })`.

### 2.6 `Callout(tipo, conteúdo)`

- **Finalidade**: bloco de destaque semântico (aviso, informação, atenção clínica, observação legal).
- **Entradas**: `tipo` (`info` | `atencao` | `critico` | `nota`), `conteúdo` (texto/placeholder ou nós filhos).
- **Saídas**: nó `Callout`.
- **Contrato**: `tipo` é semântico; a aparência de cada tipo é definida uma única vez na Component Library com tokens da família Callouts. Callout evita quebra interna por padrão (SC-PRT-04).
- **Exceções**: `ERR_TIPO_CALLOUT_DESCONHECIDO`; `ERR_CONTEUDO_VAZIO`.
- **Exemplo**: `builder.Callout('atencao', 'Este plano deve ser revisado a cada 90 dias.')`.

### 2.7 `Signature(signatários)`

- **Finalidade**: bloco de assinaturas (contratos, atas, PADs).
- **Entradas**: lista de `{ nome, papel, documento?, data? }` — literais ou placeholders; opcional `layoutGrupo` (`empilhado` | `lado-a-lado`), `incluirTestemunhas?` (bool).
- **Saídas**: nó `SignatureBlock`.
- **Contrato**: nunca quebra internamente entre páginas (SC-PRT-04); linhas, espaçamento e tipografia vêm da Component Library; a empresa signatária entra por slots da Brand Layer quando `papel: 'empresa'`.
- **Exceções**: `ERR_SIGNATARIOS_VAZIO`; `ERR_SIGNATARIO_SEM_NOME_E_PAPEL`.
- **Exemplo**: `builder.Signature([{ nome: '{{responsavel.nome}}', papel: 'Contratante' }, { papel: 'empresa' }], { layoutGrupo: 'lado-a-lado' })`.

### 2.8 `RevisionHistory(entradas?)`

- **Finalidade**: tabela de histórico de revisões do documento (versão, data, autor, descrição) — obrigatória em documentos controlados (PAD, contratos).
- **Entradas**: lista de `{ versao, data, autor, descricao }` literal, placeholder de array, ou omissa (preenchimento automático pelo histórico do documento materializado via Document API).
- **Saídas**: nó `RevisionHistory`.
- **Contrato**: quando omissa, a fonte é o versionamento oficial do documento (Registry/documento materializado) — nunca dado digitado livre; renderiza como tabela com repetição de cabeçalho (SC-PRT-06).
- **Exceções**: `ERR_ENTRADA_REVISAO_INCOMPLETA`; `ERR_HISTORICO_INDISPONIVEL` (modo automático sem documento materializado).
- **Exemplo**: `builder.RevisionHistory()`.

### 2.9 `PageBreak()`

- **Finalidade**: declarar quebra de página explícita (ex.: capa → corpo em Propostas).
- **Entradas**: nenhuma.
- **Saídas**: nó `PageBreak`.
- **Contrato**: instrução **semântica** honrada pelo Print Engine e pelos renderers paginados; ignorada com registro em renderers não paginados (ex.: HTML contínuo de edição). Nunca gera página totalmente vazia duplicada (quebras consecutivas colapsam).
- **Exceções**: nenhuma.
- **Exemplo**: `builder.PageBreak()`.

---

### 2.10 Exemplo integrado (pseudocódigo normativo)

```
doc = DocumentAPI.builder({ template: 'recibo', categoria: 'financeiro' })
.Header()
.Section('Recibo de Prestação de Serviços', { nivel: 1, numerada: false })
.Field('Pagador', '{{responsavel.nome}}', { obrigatorio: true })
.Field('Valor', '{{financeiro.valor}}', { tipoDado: 'moeda', obrigatorio: true })
.Callout('nota', 'Documento sem valor fiscal.')
.Signature([{ papel: 'empresa' }])
.Footer()
.build()
```

Resultado: árvore semântica validada — sem HTML, sem CSS, sem marca embutida.

## 3. Operações de geração e ciclo de vida

| Operação | Contrato resumido |
|---|---|
| `gerarDocumento(templateRef, contexto, opções)` | Carrega template **publicado** do Registry → gancho pré `podeGerarDocumento` (slot injetável, permissivo por padrão; desde o C26/PD-03 nenhum consumidor o preenche — a função homônima do `operationalStateEngine` foi removida do produto) → Placeholder Engine → validação → **materialização** (tríade G-AR08, ver nota abaixo) → registro em `documentos_gerados` (negócio) → evento `documentoGerado` (SC-ARQ-07). Falha em qualquer etapa aborta a geração (fail-closed) |
| `renderizar(árvore | documentoRef, destino, opções)` | Delega ao Render Engine com CompanyTheme resolvido; sem CompanyTheme → `ERR_BRAND_AUSENTE` (SC-ARQ-05). Nota (DDS-0.7A, achado AR-25): renderizar árvore **não materializada** é operação de projeção/preview — não passa pelos ganchos de `gerarDocumento`, não registra documento e não gera efeitos de negócio |
| `exportar(documentoRef, formato, opções)` | Delega ao Export Engine (`11_EXPORT_ENGINE.md`) |
| `imprimir(documentoRef, opções)` | Delega ao Print Engine (`12_PRINT_ENGINE.md`) |
| `explicar(documentoRef | resultadoGeracao)` | Explicabilidade de geração/transição (herda `explainer` legado — matriz §1.1) |
| Workflow de estados do documento gerado | Preserva o workflow de 8 estados do motor legado; transições disparam `businessRulesEngine` (SC-ARQ-07) |

A API também expõe as portas de consulta que o Studio consome (listar templates via Registry, listar documentos gerados, catálogo de placeholders) — sempre sem expor collections.

### 3.0.1 Materialização do documento gerado (G-AR08 — resolução de gate, B8)

> Resolução aditiva (SC-VER-02 MINOR — nenhuma cláusula `SC-*` alterada), autorizada pelo PO em 2026-07-14. Fonte: achado **AR-08** e pendência nomeada em `DDS0_7A_CONSISTENCY_REVIEW.md` §3. Adota literalmente o caminho já recomendado na review ("snapshot do CompanyTheme por geração é o caminho mais simples e elimina a dependência de re-render histórico").

`gerarDocumento` materializa exatamente a **tríade** abaixo — nunca menos, nunca HTML como fonte (CT-07):

1. **Árvore resolvida imutável** — saída do Placeholder Engine (`10` §3 Etapa 4), já com valores materializados; é o registro canônico do que foi emitido.
2. **Referência de versões** — `{ versaoDDS, template: { id, versao }, marca: { snapshot } }`. A "versão de marca" citada em `07_BRAND_LAYER.md` §3.3 fica definida aqui: é o **snapshot integral e imutável do CompanyTheme resolvido no instante da geração** (não uma referência a `organization_settings`, que muda com o tempo) — elimina a dependência de re-render histórico contra dados que podem já ter mudado. `origem` (`07` §2) é preservada dentro do snapshot para auditoria, mas o conteúdo do snapshot é a fonte de reprodução fiel, não uma segunda leitura futura de `organization_settings`.
3. **Artefato de emissão** — referência ao arquivo exportado (ex.: PDF arquivado). A **produção** do artefato é do Export Engine (B9, fora do escopo do B8); `gerarDocumento` no B8 reserva o campo (`artefatoEmissao: null` até o B9 preencher) sem bloquear a materialização dos itens 1-2.

Esta tríade é o que `registrarDocumentoGerado` (porta injetável do B8 — collections de negócio `documentos_gerados` permanecem fora da SDP, SC-ARQ-08) recebe para persistir; o B8 não grava na collection de negócio diretamente (essa integração real é do B10/Ata, primeiro consumidor).

## 3.1 Operações de ciclo de vida de template e componente (G-AR04 — resolução de gate, B8)

> Resolução aditiva (SC-VER-02 MINOR — nenhuma cláusula `SC-*` alterada), autorizada pelo PO em 2026-07-14 para destravar o B8. Fonte: achado **AR-04** (`DDS0_7_ARCHITECTURE_REVIEW.md`) e pendência nomeada em `DDS0_7A_CONSISTENCY_REVIEW.md` §3 ("primeiro ato da DDS-1"). Transforma a recomendação já homologada em contrato executável — nenhuma decisão arquitetural nova.

O §3 acima especifica geração/renderização/exportação/impressão, mas era omisso quanto à gestão do próprio template — lacuna que atingia o primeiro entregável da DDS-1 (a Ata). As operações abaixo fecham essa lacuna, delegando integralmente ao Template Registry (`09_TEMPLATE_REGISTRY.md`):

| Operação | Contrato resumido |
|---|---|
| `registrarTemplate(definicao, opcoes)` | Recebe árvore semântica já validada (`04` §7) + metadados (`codigo`, `nome`, `categoria`, `permissoes`, `autor`); executa validação de registro (`09` §3.3: estrutura + manifesto de componentes/placeholders + versão do DDS); cria o template em estado `rascunho`, versão 1; integridade pós-escrita (CT-08). Falha em qualquer etapa aborta sem persistir (fail-closed) |
| `atualizarTemplate(id, definicao, opcoes)` | Snapshot-antes-de-update obrigatório (CT-09) da versão corrente no histórico; nova versão incremental; editar um template `publicado` cria nova versão em `rascunho` — nunca sobrescreve a versão publicada em uso; `arquivado` não aceita edição (`ERR_TEMPLATE_ESTADO_INVALIDO`) |
| `publicarTemplate(id, opcoes)` | Transição `rascunho → publicado`; revalida a árvore antes de publicar; só a partir daqui o template pode ser referenciado por `gerarDocumento` |
| `arquivarTemplate(id, opcoes)` | Transição `rascunho\|publicado → arquivado`; preserva histórico integralmente (nunca apaga); idempotente se já arquivado |
| `listarTemplates(filtro)` | Consulta por `estado`/`categoria`/permissão do papel solicitante — nunca expõe a collection, apenas o contrato do `09` §2 |
| `obterTemplate(id, opcoes)` | Template completo (árvore + metadados) por id; respeita permissão `visualizar` |
| `historicoTemplate(id)` | Trilha completa de versões (autor, data, motivo, snapshot) — insumo de `explicar()` |

Permissões (`09` §2): cada operação acima checa o papel do solicitante contra `permissoes` do template (`visualizar`/`editar`/`gerar`/`publicar`); ausência de permissão é `ERR_PERMISSAO_NEGADA`, fail-closed — nunca acesso silenciosamente ampliado. Gestão de **componentes** (versionamento SC-CMP-06) permanece leitura — a Component Library é catálogo fechado da v1.0 (`05`); a Document API apenas expõe `VERSOES_COMPONENTES` via `explicar()`/manifesto do template, sem operação de escrita (não há "registrar componente" na v1.0 — divergência a avaliar em v1.1+ se o PO decidir abrir a Library a extensões dinâmicas).

## 4. O que a API nunca faz

Aceitar/retornar HTML como fonte da verdade (CT-07) · aplicar estilo (SC-DS-02) · conhecer empresa (CT-03) · expor internals (CT-04) · gerar sem Brand Layer resolvida (SC-ARQ-05) · gravar sem verificação de integridade pós-escrita (SC-DS-05) · atualizar template sem snapshot prévio (CT-09).

## 5. Entradas e saídas canônicas

- **Entrada de dados**: `contexto` estruturado por namespaces (paciente, responsavel, contrato, financeiro, empresa…) montado pelo módulo de contexto (herda `documentContextBuilder` — matriz §1.1), onde o namespace `empresa` é preenchido **exclusivamente** pelo CompanyTheme (SC-FUND-02).
- **Saída canônica**: árvore semântica (persistência) e `DocumentoRenderizavel` (árvore + CompanyTheme + versão do DDS) para os renderers.

## 6. Exceções — catálogo geral

Herda e reorganiza `errorCodes.js` (matriz §1.1). Famílias: `ERR_TEMPLATE_*` (não encontrado, versão incompatível com DDS), `ERR_ARVORE_*` (nó inválido, aninhamento, duplicidade Header/Footer), `ERR_PLACEHOLDER_*` (não resolvido obrigatório, tipo incompatível), `ERR_BRAND_*` (CompanyTheme ausente/incompleto), `ERR_PERMISSAO_*`, `ERR_INTEGRIDADE_*` (pós-escrita, SC-DS-05), `ERR_ESTADO_*` (gancho operacional negou). Toda exceção carrega código estável + contexto explicável (`explicar`).

## 7. Validação estrutural (Validation)

Executada em `build()`, no registro de template e antes de todo render: árvore bem formada (um Header/Footer no máximo, aninhamento válido) · propriedades semânticas dentro do domínio · placeholders sintaticamente válidos e existentes no catálogo · campos `obrigatorio` cobertos pelo contexto na geração · ausência de conteúdo proibido (HTML/CSS embutido, valores visuais, padrões de empresa — espelha CT-01..03).

---

**Validação DDS-0.6**: nenhuma implementação; todas as operações exigidas especificadas com finalidade/entradas/saídas/contrato/exceções/exemplo; coerência com SC-ARQ-02/03/05/07, SC-DS-01..05, SC-PRT-01..07 e matriz §1.1.
