# 05 — COMPONENT LIBRARY · Catálogo Oficial de Componentes da SDP

> 2026-07-14 · **DDS-0.6 — Specification First** · Somente especificação; **nenhuma implementação, nenhum HTML/CSS**. Cláusulas: SC-CMP-01..06, SC-DS-01..04, SC-FUND-01..03. Regra transversal: **nenhum componente conhece documentos específicos** (SC-CMP-02) nem empresa (SC-CMP-03) — recebe dados por contrato de propriedades e marca por slots da Brand Layer.
>
> **Atualizado em 2026-07-17 — DDS v1.1 ("Biblioteca Documental Premium", ADR-012)**: catálogo estendido de 15 para 19 componentes (§6) e implementado em código (`apps/web/src/lib/sdp/dds/component-library/index.js`); a Library deixou de ser somente especificação e passou a ter implementação real a partir do bloco B4 (ver `SDP_CHANGELOG.md`).
>
> **Atualizado em 2026-07-17 — DDS v1.2 ("SDP Configuration — Fase 1")**: `DocHeader`/`DocFooter` (v1.0→v1.1) ganham props opcionais e aditivas para o padrão definitivo de cabeçalho/rodapé (§2.1/§2.2) — extensão pontual autorizada pelo PO diante de um conflito real entre o brief (que pedia colunas que a v1.1 não suportava) e a regra "não alterar a Component Library" (ver `SDP_CHANGELOG.md`, entrada v1.2, e `DECISOES_PENDENTES.md`). 100% retrocompatível — nenhum template existente foi alterado.

---

## 1. Regras do catálogo

1. Todo componente é **semântico**: definição na árvore (ADR-011), aparência definida uma única vez na Library com tokens (SC-DS-03..04).
2. Todo componente é reutilizável em N templates (SC-CMP-01); uso único = conteúdo de template, não componente.
3. Todo componente é documentado (SC-CMP-04 — este catálogo), testável isolado com fixture neutra (SC-CMP-05) e versionado (SC-CMP-06, regeneração da suíte-sentinela).
4. Propriedades aceitam apenas valores **semânticos** (variantes, tipos, comportamentos) — nunca cores, px ou fontes.
5. A collection legada `componentes_documentais` (HTML TipTap, matriz §1.3) é substituída por definições semânticas desta Library.

Formato de cada ficha: finalidade · responsabilidades · propriedades · dependências · tokens utilizados · consumidores · restrições · exemplo.

---

## 2. Componentes estruturais

### 2.1 `DocHeader` (v1.1)
- **Finalidade**: cabeçalho institucional presente em todas as páginas.
- **Responsabilidades**: compor logo, nome da empresa e slogan a partir dos slots de marca; ocupar a área de cabeçalho do Master Layout; v1.1 — identificar o documento (nome/categoria) quando informado.
- **Propriedades**: `variante` (`padrao` | `compacta`), `mostrarSlogan` (bool), `documento?` (v1.1, opcional/aditivo — `{ nome, categoria? }`).
- **Dependências**: slots da Brand Layer (`logo`, `companyName`, `slogan`); Master Layout (área de cabeçalho).
- **Tokens**: famílias Header, Colors (identidade via Brand), Typography, Spacing, Borders.
- **Consumidores**: todos os 5 sentinelas (Ata, Contrato, Proposta, PAD, Recibo); todo template.
- **Restrições**: zero conteúdo literal de empresa (anti-padrão migs 077/085/116); um por documento; repetição por página é do Print Engine (SC-PRT-01); v1.1 — prioriza logotipo/nome do documento/categoria, evita excesso de área colorida (padrão definitivo).
- **Exemplo**: nó `{ tipo: 'DocHeader', props: { variante: 'padrao', documento: { nome: 'Contrato de Prestação de Serviços', categoria: 'Contratual' } } }`.

### 2.2 `DocFooter` (v1.1 — padrão definitivo, 3 colunas)
- **Finalidade**: rodapé institucional ancorado à base de todas as páginas.
- **Responsabilidades**: compor dados legais (razão social, CNPJ, endereço) por slots à esquerda; v1.1 — identificação do documento (nome/código/versão) ao centro; v1.1 — data de geração à direita; declarar paginação (produzida nativamente pelo Print Engine).
- **Propriedades**: `mostrarPaginacao` (bool), `mostrarDadosLegais` (bool), `documento?` (v1.1, opcional/aditivo — `{ nome, codigo?, versao? }`), `dataGeracao?` (v1.1, opcional/aditivo).
- **Dependências**: slots da Brand Layer (`legalName`, `cnpj`, `contacts`, `address`); Master Layout; Print Engine (numeração e ancoragem).
- **Tokens**: famílias Footer, Typography, Colors, Borders, Spacing (nenhum token novo na v1.1 — reaproveitamento total).
- **Consumidores**: todos os sentinelas; todo template.
- **Restrições**: zero dado legal literal (anti-padrão mig 116:49-50); ancoragem à base é inviolável (SC-PRT-03); um por documento; v1.1 — nunca inclui logotipo, altura mínima e constante, fundo branco, apenas um filete superior, sem ícones/caixas/elementos gráficos (padrão definitivo).
- **Exemplo**: `{ tipo: 'DocFooter', props: { mostrarPaginacao: true, documento: { nome: 'Contrato de Prestação de Serviços', codigo: 'CT-2026-001', versao: '1.0' }, dataGeracao: '{{documento.dataGeracao}}' } }`.

### 2.3 `Section` (v1.1)
- **Finalidade**: unidade estrutural numerável com título hierárquico.
- **Responsabilidades**: hierarquia (níveis 1..4), numeração automática, agrupamento de filhos, comportamento de quebra.
- **Propriedades**: `titulo`, `nivel`, `numerada` (bool), `quebra` (`auto` | `evitar-interna` | `nova-pagina`).
- **Dependências**: nenhuma externa; contém filhos (Paragraph, Table, Field, Callout, Section).
- **Tokens**: Typography (escala de títulos), Spacing, Colors (texto/título) + `badges.selo.diametro`/`radius.pleno` (v1.1).
- **Consumidores**: Ata (pauta/deliberações), Contrato (cláusulas), PAD (blocos assistenciais), Proposta.
- **Restrições**: título nunca separado do primeiro bloco seguinte (SC-PRT-05); aninhamento estritamente crescente.
- **Exemplo**: `{ tipo: 'Section', props: { titulo: 'Cláusulas Gerais', nivel: 1, numerada: true }, filhos: [...] }`.
- **v1.1 (DDS v1.1, ADR-012)**: refinamento aditivo — selo numerado circular (extraído do Golden Layout Ata v3.0) substitui o número solto para títulos de **nível 1** quando `numerada: true`; níveis 2-4 mantêm a numeração textual anterior. Mudança de aparência puramente aditiva (SC-CMP-06 — MINOR, sem quebra de contrato de propriedades).

### 2.4 `Paragraph`
- **Finalidade**: bloco de texto corrido (com placeholders inline e ênfases semânticas: `forte`, `enfase`).
- **Responsabilidades**: portar texto e marcas inline semânticas; respeitar widows/orphans.
- **Propriedades**: `conteudo` (texto rico semântico), `alinhamento` (`inicio` | `centro` | `justificado`).
- **Dependências**: Placeholder Engine (inline).
- **Tokens**: Typography (corpo), Spacing, Colors.
- **Consumidores**: todos os templates.
- **Restrições**: ênfases são semânticas — a projeção visual é da Library; controle de widows/orphans é do Print Engine (SC-PRT-05).
- **Exemplo**: `{ tipo: 'Paragraph', props: { conteudo: 'O contratante {{responsavel.nome}} declara…' } }`.

### 2.5 `ListBlock`
- **Finalidade**: listas ordenadas e não ordenadas.
- **Responsabilidades**: itens aninháveis; numeração/marcadores automáticos.
- **Propriedades**: `ordenada` (bool), `itens` (textos/nós; aninhamento até 3 níveis).
- **Dependências**: nenhuma externa.
- **Tokens**: Typography, Spacing.
- **Consumidores**: Ata, Contrato, PAD.
- **Restrições**: marcador/numeração definidos pela Library, não pelo template.
- **Exemplo**: `{ tipo: 'ListBlock', props: { ordenada: true, itens: ['…', '…'] } }`.

### 2.6 `PageBreak`
- **Finalidade**: quebra de página explícita.
- **Responsabilidades**: instruir o Print Engine/renderers paginados.
- **Propriedades**: nenhuma.
- **Dependências**: Print Engine (honra), renderers não paginados (ignoram com registro).
- **Tokens**: nenhum.
- **Consumidores**: Proposta (capa→corpo), Contrato.
- **Restrições**: quebras consecutivas colapsam; nunca produz página em branco duplicada.
- **Exemplo**: `{ tipo: 'PageBreak' }`.

### 2.7 `Cover`
- **Finalidade**: capa de documento (Proposta e documentos formais): título, subtítulo, destinatário, data, marca.
- **Responsabilidades**: página inicial completa dentro do Master Layout; marca por slots.
- **Propriedades**: `titulo`, `subtitulo?`, `destinatario?`, `data?`, `variante` (`comercial` | `institucional`).
- **Dependências**: Brand Layer (slots), `PageBreak` implícito ao final.
- **Tokens**: Typography (display), Colors (identidade), Spacing, Page.
- **Consumidores**: Proposta (sentinela 3); Contrato opcional.
- **Restrições**: única por documento; sempre a primeira página.
- **Exemplo**: `{ tipo: 'Cover', props: { titulo: 'Proposta de Serviços', destinatario: '{{responsavel.nome}}' } }`.

### 2.8 `Divider`
- **Finalidade**: separador temático entre blocos.
- **Responsabilidades**: separação visual semântica (sem valor decorativo configurável).
- **Propriedades**: `variante` (`padrao` | `sutil`).
- **Dependências**: nenhuma.
- **Tokens**: Borders, Spacing, Colors.
- **Consumidores**: todos os templates.
- **Restrições**: nunca como primeira/última marca de página (Print Engine suprime).
- **Exemplo**: `{ tipo: 'Divider' }`.

---

## 3. Componentes de dados

### 3.1 `Field`
- **Finalidade**: par rótulo–valor identificado.
- **Responsabilidades**: exibir rótulo + valor formatado pelo Formatting conforme `tipoDado`.
- **Propriedades**: `rotulo`, `valor` (literal/placeholder), `tipoDado?`, `obrigatorio?`, `agrupamento?`.
- **Dependências**: Placeholder Engine, Formatting.
- **Tokens**: Typography (rótulo/valor), Spacing, Colors.
- **Consumidores**: Recibo, PAD, Contrato, Ata.
- **Restrições**: valor obrigatório não resolvido = erro de geração (fail-closed); rótulo e valor indissociáveis na quebra de página.
- **Exemplo**: `{ tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{paciente.nome}}', obrigatorio: true } }`.

### 3.2 `FieldGroup`
- **Finalidade**: grade de `Field`s relacionados (ex.: bloco de identificação do PAD).
- **Responsabilidades**: organizar N campos em grade responsiva à página; título de grupo opcional.
- **Propriedades**: `titulo?`, `colunas` (1..3), `campos` (lista de `Field`).
- **Dependências**: `Field`.
- **Tokens**: Spacing, Borders, Typography.
- **Consumidores**: PAD (dados clínicos), Contrato (qualificação das partes).
- **Restrições**: evita quebra interna por padrão (SC-PRT-04).
- **Exemplo**: `{ tipo: 'FieldGroup', props: { titulo: 'Identificação', colunas: 2 }, filhos: [Field…] }`.

### 3.3 `Table`
- **Finalidade**: dados tabulares (valores, itens, dados clínicos estruturados).
- **Responsabilidades**: colunas tipadas, linhas literais ou de placeholder-array, linha totalizadora semântica, variantes visuais definidas na Library.
- **Propriedades**: `colunas` (`{ chave, rotulo, tipoDado?, alinhamento? }`), `linhas`, `variante` (`padrao` | `compacta` | `zebrada`), `totalizadora?`.
- **Dependências**: Placeholder Engine (arrays), Formatting (células tipadas).
- **Tokens**: família Tables (+ Typography, Colors, Borders, Spacing).
- **Consumidores**: Proposta e Recibo (valores), PAD (tabelas complexas), `RevisionHistory` (composição).
- **Restrições**: repetição de cabeçalho em quebra é inviolável (SC-PRT-06); zero estilo por célula (SC-DS-02).
- **Exemplo**: ver `04_DOCUMENT_API.md` §2.4.

### 3.4 `Badge`
- **Finalidade**: etiqueta de status semântico (ex.: status do documento, criticidade clínica).
- **Responsabilidades**: mapear tom semântico → aparência única da Library.
- **Propriedades**: `texto`, `tom` (`neutro` | `sucesso` | `atencao` | `critico` | `info`).
- **Dependências**: nenhuma.
- **Tokens**: família Badges (+ Colors, Typography, Radius).
- **Consumidores**: PAD, Ata, listagens renderizadas.
- **Restrições**: `tom` é semântico; nenhuma cor direta.
- **Exemplo**: `{ tipo: 'Badge', props: { texto: 'Vigente', tom: 'sucesso' } }`.

### 3.5 `Callout`
- **Finalidade**: bloco de destaque (aviso, informação, atenção clínica, nota legal).
- **Responsabilidades**: mapear `tipo` → aparência única; portar conteúdo rico.
- **Propriedades**: `tipo` (`info` | `atencao` | `critico` | `nota`), `titulo?`, `conteudo`.
- **Dependências**: Placeholder Engine (conteúdo).
- **Tokens**: família Callouts (+ Colors, Borders, Radius, Spacing).
- **Consumidores**: PAD (alertas clínicos), Contrato (avisos legais), Recibo (nota fiscal).
- **Restrições**: evita quebra interna (SC-PRT-04); tipos fechados — novo tipo = versão MINOR do DDS.
- **Exemplo**: `{ tipo: 'Callout', props: { tipo: 'atencao', conteudo: '…' } }`.

---

## 4. Componentes de fechamento

### 4.1 `SignatureBlock`
- **Finalidade**: bloco de assinaturas.
- **Responsabilidades**: linhas de assinatura com nome/papel/documento/data; signatário `empresa` resolvido por slots.
- **Propriedades**: `signatarios` (`{ nome?, papel, documento?, data? }`), `layoutGrupo` (`empilhado` | `lado-a-lado`), `incluirTestemunhas?`.
- **Dependências**: Brand Layer (signatário empresa), Formatting (datas/documentos).
- **Tokens**: Typography, Spacing, Borders (linha de assinatura).
- **Consumidores**: Contrato, Ata, PAD, Recibo.
- **Restrições**: **nunca** quebra internamente entre páginas (SC-PRT-04); dados da empresa jamais literais.
- **Exemplo**: ver `04_DOCUMENT_API.md` §2.7.

### 4.2 `RevisionHistory`
- **Finalidade**: histórico de revisões de documento controlado.
- **Responsabilidades**: compor `Table` padronizada (versão, data, autor, descrição) a partir das `entradas` recebidas por propriedade — o componente é **puro** e nunca busca dados (emenda DDS-0.7A, achado AR-07: preserva SC-CMP-02/05 e a alternativa rejeitada 3 do ADR-009).
- **Propriedades**: `entradas?` (lista/placeholder; quando omissa, a **Document API** materializa as entradas a partir do versionamento oficial **antes** da renderização e as injeta como propriedade — contrato em `04_DOCUMENT_API.md` §2.8; `ERR_HISTORICO_INDISPONIVEL` é erro da API, não do componente), `titulo?`.
- **Dependências**: `Table`.
- **Tokens**: herda família Tables (+ Typography).
- **Consumidores**: PAD, Contrato, Ata.
- **Restrições**: modo automático exige documento materializado; nunca dados digitados livres sem origem declarada.
- **Exemplo**: `{ tipo: 'RevisionHistory' }`.

---

## 6. Componentes adicionados na DDS v1.1 — Biblioteca Documental Premium (ADR-012)

> 2026-07-17 · Extração de identidade visual do Golden Layout (Ata de Reunião v3.0) sobre o catálogo já homologado. Os 4 componentes abaixo são construídos como nós literais da árvore semântica, sem estender as 9 operações congeladas do `DocumentBuilder` (`04_DOCUMENT_API.md §2`) — mesmo precedente de `Badge`/`Divider`/`Cover`/`Paragraph`/`ListBlock`/`FieldGroup`. Ver `DDS2_COMPONENT_GAP_ANALYSIS.md` para a análise completa de reaproveitamento que precedeu esta decisão.

### 6.1 `MetadataBar`
- **Finalidade**: faixa fixa de identidade do documento — código, versão, categoria, classificação, responsável, emissão. Sempre a primeira peça de conteúdo após o cabeçalho/capa.
- **Responsabilidades**: exibir os campos de metadado em faixa única com acento lateral de identidade.
- **Propriedades**: `codigo` (obrigatório), `versao` (obrigatório), `categoria?`, `classificacao?`, `responsavel?`, `emissao?`, `ultimaRevisao?`, `status?`.
- **Dependências**: nenhuma externa.
- **Tokens**: família Tables (cabeçalho reaproveitado), Typography, Borders (`border.brand.accent`), Colors (identidade via Brand).
- **Consumidores**: Ata (obrigatório), Contrato (obrigatório), PAD (obrigatório); Proposta e Recibo (opcional).
- **Restrições**: único por documento; zero dado literal de empresa (nome/razão social ficam em `DocHeader`/`DocFooter`).
- **Exemplo**: `{ tipo: 'MetadataBar', props: { codigo: 'DOC-ADM-001', versao: '3.0', categoria: 'Administrativo', classificacao: 'Uso Interno', responsavel: '{{responsavel.nome}}', emissao: '{{documento.dataEmissao}}' } }`.

### 6.2 `ApprovalBlock`
- **Finalidade**: estado de aprovação de workflow (pendente/aprovado/rejeitado) por aprovador — distinto de `SignatureBlock` (assinatura física/eletrônica, não estado de workflow).
- **Responsabilidades**: listar aprovadores com papel, status e data; mapear status → aparência (mesmos tons semânticos de `Badge`).
- **Propriedades**: `aprovadores` (lista `{ nome, papel, status: pendente|aprovado|rejeitado, data? }`, obrigatório ≥1), `titulo?`.
- **Dependências**: Formatting (datas).
- **Tokens**: família Badges (reaproveitados para o status), Typography, Spacing, Borders.
- **Consumidores**: PAD (obrigatório); Ata e Contrato (opcional); não se aplica a Proposta/Recibo.
- **Restrições**: status é domínio fechado — novo status = versão MINOR do DDS; não substitui `SignatureBlock` (documentos que exigem os dois usam ambos).
- **Exemplo**: `{ tipo: 'ApprovalBlock', props: { aprovadores: [{ nome: '{{responsavel.nome}}', papel: 'Coordenação', status: 'aprovado', data: '{{documento.dataAprovacao}}' }] } }`.

### 6.3 `Watermark`
- **Finalidade**: marca d'água diagonal de estado do documento (rascunho, cópia, cancelado, confidencial) — nunca decorativa, sempre um estado fechado.
- **Responsabilidades**: declarar visualmente o estado do documento sem interferir na leitura.
- **Propriedades**: `texto` (domínio fechado: `rascunho | copia | cancelado | confidencial`, obrigatório).
- **Dependências**: nenhuma.
- **Tokens**: família Page (`page.watermark.opacidade`, `page.watermark.rotacao`), Typography (`typography.size.display`), Colors (`color.state.neutral`/`color.state.critical`).
- **Consumidores**: Contrato (obrigatório — minuta não assinada nunca circula sem estado "rascunho" visível); demais sentinelas (opcional).
- **Restrições**: único por documento; estados fechados — novo estado = MINOR do DDS; nunca reduz o contraste do conteúdo abaixo do mínimo de leitura.
- **Exemplo**: `{ tipo: 'Watermark', props: { texto: 'rascunho' } }`.

### 6.4 `ConfidentialityBanner`
- **Finalidade**: faixa de destaque para o nível de classificação do documento — dado de saúde do paciente exige sinalização forte além do campo "classificação" do `MetadataBar`.
- **Responsabilidades**: mapear nível de confidencialidade → aparência única.
- **Propriedades**: `nivel` (domínio fechado: `publico | uso-interno | confidencial | restrito`, obrigatório).
- **Dependências**: nenhuma.
- **Tokens**: família Badges (reaproveitados), Typography (`typography.size.caption`), Colors.
- **Consumidores**: PAD (obrigatório — dado de saúde/LGPD); demais sentinelas (opcional).
- **Restrições**: único por documento; níveis fechados — novo nível = MINOR do DDS.
- **Exemplo**: `{ tipo: 'ConfidentialityBanner', props: { nivel: 'confidencial' } }`.

---

## 7. Matriz componente × sentinela (cobertura mínima)

| Componente | Ata | Contrato | Proposta | PAD | Recibo |
|---|---|---|---|---|---|
| DocHeader / DocFooter | ● | ● | ● | ● | ● |
| Section / Paragraph | ● | ● | ● | ● | ● |
| ListBlock | ● | ● | ○ | ● | — |
| Cover | — | ○ | ● | — | — |
| Field / FieldGroup | ● | ● | ○ | ● | ● |
| Table | ○ | ○ | ● | ● | ● |
| Badge | ○ | — | — | ● | — |
| Callout | ○ | ● | ○ | ● | ○ |
| SignatureBlock | ● | ● | ○ | ● | ● |
| RevisionHistory | ○ | ● | — | ● | — |
| PageBreak / Divider | ○ | ● | ● | ○ | — |
| MetadataBar (v1.1) | ● | ● | ○ | ● | ○ |
| ApprovalBlock (v1.1) | ○ | ○ | — | ● | — |
| Watermark (v1.1) | ○ | ● | ○ | ○ | ○ |
| ConfidentialityBanner (v1.1) | ○ | ○ | ○ | ● | ○ |

● obrigatório na suíte-sentinela · ○ opcional · — não se aplica. Todo componente possui ao menos um sentinela consumidor (SC-CMP-01).

---

**Validação DDS-0.6**: 15 componentes, todos com as 8 seções exigidas; nenhum conhece documento específico ou empresa; todos os tokens referenciados existem em `06_DESIGN_TOKENS.md`; nenhuma implementação.

**Validação DDS v1.1 (2026-07-17)**: 19 componentes (15 + 4 novos, §6); catálogo agora implementado em código e coberto por CT-02, CT-05, CT-06, CT-11 (65 testes verdes, zero regressão da v1.0); zero duplicação de nome/aparência com o catálogo v1.0 (ADR-012); zero token/família nova além dos 3 pontuais listados em `SDP_CHANGELOG.md`.
