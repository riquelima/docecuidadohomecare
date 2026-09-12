# 18 — SMART LAYOUT PROFILES · Configuração dos 6 perfis (SDP Configuration — Fase 1)

> 2026-07-17 · **SDP Configuration — Fase 1**. Configuração pura sobre infraestrutura já homologada e congelada (Semantic Tree, Document Engine, DocumentBuilder API, Brand Layer, Master Layout, Component Library v1.1, Smart Layout Engine, Placeholder Engine, Export Engine, Registry). Nenhuma camada arquitetural nova. DDS v1.2 (`version.js`, `SDP_CHANGELOG.md`).

---

## 0. O que esta fase é — e o que ela não é

Esta fase **não desenvolve** a Smart Layout Engine (isso foi a DDS-2 Sprint 2, `17_SMART_LAYOUT_ENGINE.md` — mecanismo, `montarDocumento()`, os 4 gates estruturais e as 3 regras editoriais já existiam). Esta fase **configura** os 6 perfis já suportados pelo mecanismo, ajustando os valores de `PERFIS_LAYOUT` (`platform/smart-layout/index.js`) para refletir as características específicas pedidas por categoria, e formaliza o **padrão definitivo de cabeçalho/rodapé** (extensão aditiva pontual da Component Library, autorizada explicitamente pelo PO — ver §4).

Princípio único: todo documento usa exatamente o mesmo Master Layout, a mesma Brand Layer, a mesma Component Library, o mesmo DocumentBuilder e o mesmo Smart Layout Engine — as diferenças entre categorias existem **somente** na configuração do perfil (`PERFIS_LAYOUT[categoria]`), nunca em código novo por categoria.

Duas peças foram entregues nesta fase:

1. **Padrão definitivo de cabeçalho/rodapé** — extensão aditiva de `DocHeader`/`DocFooter` (DDS v1.1 → v1.2), documentada em `05_COMPONENT_LIBRARY.md` §2.1/§2.2 e `SDP_CHANGELOG.md` (entrada DDS v1.2).
2. **Reconfiguração dos 6 perfis** — ajustes em `PERFIS_LAYOUT`, cobertos por este documento.

## 1. Padrão definitivo de cabeçalho e rodapé

### Cabeçalho (`DocHeader`)

Padrão institucional: logotipo + nome da empresa, com identificação do documento (nome/categoria) quando fornecida — `documento?: { nome, categoria? }` (v1.2, aditivo, opcional). Prioriza logotipo/nome/categoria; evita excesso de área colorida. Sem alteração de geometria (`header.area.height` inalterado).

### Rodapé (`DocFooter`) — 3 colunas, sem logotipo

Regras obrigatórias aplicadas: remoção completa do logotipo do rodapé; altura mínima/constante; fundo branco; um único filete superior (`border.block.subtle`); aparência extremamente discreta (`footer.typography.size` / `color.text.secondary`). Nenhum ícone, caixa ou elemento gráfico.

Layout em 3 colunas:

| Coluna | Conteúdo |
|---|---|
| Esquerda | Razão Social, CNPJ, Endereço (via slots da Brand Layer — `legalName`/`cnpj`/`address`) |
| Centro | Nome do Documento, Código, Versão — `documento?: { nome, codigo?, versao? }` (v1.2, aditivo, opcional) |
| Direita | Data de geração — `dataGeracao?` (v1.2, aditivo, opcional) — e "Página X de Y" (produzida nativamente pelo Print Engine via `@page`/`@bottom-right`, independente desta coluna) |

Endereço estruturado da marca (`CompanyTheme.address` — logradouro/numero/complemento/cidade/uf/cep) é formatado em linha única pelo formatador `endereco` já catalogado no Formatting Engine (`engine/formatting/index.js`), reaproveitado sem duplicação de lógica — nenhum formato novo criado.

### Como o Smart Layout Engine repassa os novos campos

`builder.Header()`/`builder.Footer()` (as 9 operações fluentes congeladas do `DocumentBuilder`, `04_DOCUMENT_API.md` §2) são anteriores à v1.2 e só conhecem `variante`/`mostrarSlogan` e `mostrarPaginacao`/`mostrarDadosLegais` — não foram alteradas (API congelada). `montarDocumento()` já usa o mecanismo de nó literal (`builder.anexar({ tipo, props })`) para os demais nós de raiz (Cover/MetadataBar/Watermark/ConfidentialityBanner); a mesma técnica agora constrói `DocHeader`/`DocFooter`, permitindo repassar `headerOpcoes.documento` e `footerOpcoes.documento`/`footerOpcoes.dataGeracao` quando o chamador os fornece — sem qualquer alteração ao `DocumentBuilder`. A validação continua fail-closed via `validarArvoreOuFalhar()` em `build()`, exatamente como antes.

Retrocompatibilidade: chamadas sem os novos campos produzem árvore idêntica à v1.1 (testes em `platform/smart-layout/index.test.js`, `engine/render/renderers/html.test.js`, `dds/component-library/index.test.js`).

## 2. Perfis reconfigurados — características por categoria

### 2.1 Contrato

Leitura contínua, foco jurídico. `MetadataBar` completa (código/versão/categoria). `ApprovalBlock` habilitado. `Watermark` permitido — usado apenas quando aplicável (ex.: estado "rascunho"; decisão do chamador, não do perfil). Assinatura **destacada**: página própria, via nova regra editorial `regrasEditoriais.assinatura.quebraAntes: true` — o Smart Layout insere um `PageBreak` automático imediatamente antes da Section de Assinaturas (mesmo mecanismo de `PageBreak` já usado para documento longo/anexos — nenhuma operação nova). Anexos sempre a partir de nova página (já existente desde a Sprint 2 — `PageBreak` antes da Section "Anexos"). Tabelas longas repetem cabeçalho nativamente (`<thead>`, Print Engine SC-PRT-06 — comportamento do componente `Table`, não do perfil). Índice/sumário automático: **adiado por decisão do PO** — exige componente novo (`DECISOES_PENDENTES.md` item 34).

### 2.2 Proposta Comercial

Capa institucional (`Cover` obrigatório). Sem `Watermark`/`ConfidentialityBanner`/`ApprovalBlock`/`RevisionHistory` — Proposta não é documento de workflow interno. Assinatura comercial sem quebra forçada (`assinatura.quebraAntes: false`) — leitura fluida do início ao fim.

**Escopo explicitamente limitado nesta fase**: o brief describe elementos visuais de conteúdo (Hero de abertura, bloco "Sobre a Doce Cuidado", cards de serviço, callouts de diferenciais, bloco de múltiplos cenários comerciais, CTA final) que dependem de **componentes novos** não existentes na Component Library v1.1 (não há `Hero`/`ServiceCard` no catálogo de 19 componentes) — construí-los agora violaria a restrição desta fase ("não criar novas camadas arquiteturais", "não alterar a Component Library"). O próprio brief instrui: *"nesta etapa apenas configurar o perfil. Não alterar ainda o conteúdo da proposta."* Essa reestruturação está corretamente reservada para a fase de negócio já prevista no roadmap do PO ("2 — Reestruturação da Proposta Comercial Premium, múltiplos cenários comerciais"). O que **é** configuração pura e foi entregue: os gates estruturais (`Cover`/`MetadataBar`/anexos permitidos; conformidade formal não aplicável) e a tabela de investimento/tabelas de cenário já funcionam com o componente `Table` existente, sujeitas à mesma regra de tabela extensa do perfil.

### 2.3 PAD (Plano de Atendimento Domiciliar)

Identificação do paciente destacada — via `MetadataBar` (permitido, posicionado no topo do documento pelo chamador). Alertas clínicos e observações — via `Callout` (componente existente, tons/tipos já cobertos pela Component Library). Cronologia e tabelas assistenciais — via `Table`, com limite de linha mais baixo que os demais perfis (8, vs. 10-12) refletindo tabelas clínicas tipicamente mais densas. Responsáveis — via `FieldGroup`/`Table`. `ConfidentialityBanner` habilitado (dado de saúde, LGPD). Assinatura posicionada **logo após a Aprovação** (`signature.posicao: 'apos-aprovacao'`, decisão clínica e assinatura do responsável técnico lidas em sequência) — por isso **sem** quebra automática antes da assinatura (`assinatura.quebraAntes: false`), o que a separaria da aprovação.

### 2.4 Recibo

Minimalista/compacto: nenhum componente de identidade/workflow (`Cover`/`MetadataBar`/`Watermark`/`ConfidentialityBanner`/`ApprovalBlock`/`RevisionHistory` — todos `permitido: false`), documento de página única (`documentoLongo.quebraACada: null`, `anexos.permitido: false`). Dados financeiros via `Table`/`Field`. Assinatura sem quebra (`assinatura.quebraAntes: false` — página única, nunca quebra).

### 2.5 Declaração

Texto central (`Paragraph`/`ListBlock`, componentes existentes), assinatura ao final, autenticidade sinalizada por `Watermark` (permitido — útil em vias de rascunho antes da emissão final). Sem workflow de aprovação (`approvalBlock`/`confidencialidade`: `false`) nem anexos (declarações não têm anexos por definição documental). Sem quebra automática antes da assinatura — documento curto, lido em sequência.

### 2.6 Aditivo Contratual

Derivado do perfil Contrato, reaproveitando o máximo possível de sua configuração: mesmos valores de `documentoLongo.quebraACada` (4), `tabelaExtensa` (limite 10, variante zebrada) e `assinatura.quebraAntes` (`true` — mesma assinatura destacada do Contrato, já que um aditivo é, por natureza, uma extensão formal de um contrato existente). Único gate que difere do Contrato: `cover.permitido: false` (aditivos não têm capa própria) e o título da seção de anexos (`"Anexos do Aditivo"`, refletindo que os anexos pertencem à alteração, não ao contrato original).

## 3. Matriz de configuração

| Perfil | Header (v1.2) | Footer (v1.2) | Componentes habilitados | Regras editoriais |
|---|---|---|---|---|
| **Contrato** | padrão + `documento` opcional | 3 colunas + `documento`/`dataGeracao` opcionais | Cover (opcional), MetadataBar, Watermark (condicional), ConfidentialityBanner, ApprovalBlock, RevisionHistory, Anexos | quebra a cada 4 seções · tabela extensa >10 linhas → zebrada · anexos em nova página · **assinatura destacada (quebra antes)** |
| **Proposta** | padrão + `documento` opcional | 3 colunas + `documento`/`dataGeracao` opcionais | Cover (capa comercial), MetadataBar, Anexos | quebra a cada 6 seções · tabela extensa >10 linhas → zebrada · sem quebra antes da assinatura |
| **PAD** | padrão + `documento` opcional | 3 colunas + `documento`/`dataGeracao` opcionais | MetadataBar, ConfidentialityBanner, ApprovalBlock, RevisionHistory, Anexos | quebra a cada 4 seções · tabela extensa >8 linhas → zebrada · assinatura logo após aprovação (sem quebra) |
| **Recibo** | padrão + `documento` opcional | 3 colunas + `documento`/`dataGeracao` opcionais | — (nenhum componente de identidade/workflow) | nunca quebra automática · tabela extensa >12 linhas → padrão · sem quebra antes da assinatura |
| **Declaração** | padrão + `documento` opcional | 3 colunas + `documento`/`dataGeracao` opcionais | MetadataBar, Watermark | quebra a cada 8 seções · tabela extensa >12 linhas → padrão · sem quebra antes da assinatura |
| **Aditivo** | padrão + `documento` opcional | 3 colunas + `documento`/`dataGeracao` opcionais | MetadataBar, Watermark, ConfidentialityBanner, ApprovalBlock, RevisionHistory, Anexos | idêntico ao Contrato (derivado) · **assinatura destacada (quebra antes)** |

(Linha "Header/Footer" idêntica nas 6 categorias por design — é o mesmo padrão definitivo institucional em todos os documentos; os campos `documento`/`dataGeracao` são opcionais e preenchidos pelo chamador via `headerOpcoes`/`footerOpcoes`, não pelo perfil.)

## 4. Checklist de aderência

- [x] Nenhum perfil define aparência, token ou valor visual literal (`Zero duplicação`, teste automatizado em `platform/smart-layout/index.test.js`).
- [x] Todos os 6 perfis reaproveitam integralmente o Master Layout, a Brand Layer, a Component Library v1.1/v1.2 e o `DocumentBuilder` — nenhum componente novo, nenhum token novo, nenhuma operação nova no builder.
- [x] A extensão de `DocHeader`/`DocFooter` é aditiva e opcional — árvore idêntica à v1.1 quando os novos campos não são fornecidos (retrocompatibilidade testada).
- [x] A única adição de código nesta fase (`regrasEditoriais.assinatura.quebraAntes`) reaproveita o mesmo mecanismo de `PageBreak` já usado por `documentoLongo`/`anexos` — nenhuma operação nova, nenhum nó novo.
- [x] Nenhuma alteração em Semantic Tree, Document Engine, Master Layout, Print Engine, Template Registry ou Placeholder Engine.
- [x] Proposta: conteúdo visual (Hero/cards/cenários) explicitamente fora de escopo desta fase, por instrução do próprio brief — registrado, não implementado.
- [x] Índice automático (Contrato): adiado por decisão explícita do PO — registrado em `DECISOES_PENDENTES.md` item 34.
- [x] Suíte de regressão completa (467 testes em `engine`/`dds`/`platform`, mais os 13 contratos CT-01..13 do harness) verde após as alterações — nenhuma quebra.
- [x] Compatibilidade Preview/PDF/Print verificada via os mesmos pipelines já homologados (Render Engine → Print Engine → Export Engine, nenhum novo). Export DOCX segue como MVP conhecido (`DECISOES_PENDENTES.md` item 25) — não é regressão desta fase.

## 5. Referências

- `17_SMART_LAYOUT_ENGINE.md` — mecanismo e contrato de `montarDocumento()` (DDS-2 Sprint 2, inalterado nesta fase além da regra `assinatura.quebraAntes`).
- `05_COMPONENT_LIBRARY.md` §2.1/§2.2 — especificação completa de `DocHeader`/`DocFooter` v1.1→v1.2.
- `SDP_CHANGELOG.md` — entrada DDS v1.2, registro de implementação desta fase.
- `DECISOES_PENDENTES.md` — item 34 (índice automático, adiado) e item 25 (exportação DOCX, MVP pré-existente).
