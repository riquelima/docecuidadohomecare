# DOCUMENT_PLATFORM_GUIDE.md — Guia Oficial da Plataforma Documental

## Salutis Care OS

| Campo | Valor |
|-------|-------|
| **Tipo** | Guia de referência arquitetural (não é ADR — complementa ADR-001 e ADR-008) |
| **Escopo** | Toda a Plataforma Documental: Templates, DocumentEngine, Documento Vivo (Contratos), Workflow Jurídico, Biblioteca Corporativa Documental |
| **Data** | 2026-07-12 |
| **Autor** | Architecture Squad — Salutis Care OS |
| **Status** | Documento vivo — deve ser atualizado a cada evolução estrutural da Plataforma Documental |
| **Revisão** | Sem data de expiração — revisar sempre que uma peça listada aqui mudar |

> Este documento é a referência única para entender a Plataforma Documental sem
> precisar ler migrations, services e componentes individualmente. Se algo
> aqui divergir do código, o código está correto e este guia deve ser
> atualizado na mesma sprint que introduzir a divergência.

---

## 1. Visão Geral

A Plataforma Documental do Salutis Care OS nasceu para um problema específico
(gerar contratos e propostas a partir de templates com placeholders) e evoluiu,
em sprints sucessivas, para uma arquitetura em camadas com quatro
responsabilidades bem separadas:

1. **Conteúdo reutilizável** — `componentes_documentais` (Biblioteca
 Corporativa Documental, ver ADR-008): cláusulas, blocos, tabelas,
 checklists etc. que qualquer editor pode inserir com um clique.
2. **Modelos** — `templates`: a estrutura completa de um tipo de documento
 (Proposta, Contrato, Ata, etc.), com placeholders e, opcionalmente,
 componentes já inseridos.
3. **Motor de geração** — `DocumentEngine` (`apps/web/src/lib/documentEngine`):
 resolve placeholders, aplica layout/identidade visual, e persiste o
 resultado. É a única porta de entrada para transformar Template + Dados em
 Documento.
4. **Estado do documento**:
 - `documentos_gerados` — artefato **final** (Proposta, Recibo, Declaração
 etc.), snapshot imutável no momento da geração.
 - `contratos_documento` — documento **vivo** e editável (o Contrato em
 Rascunho até ser Assinado/Congelado), com seu próprio Editor Corporativo,
 versionamento, revisão colaborativa e Workflow Jurídico.

Todas essas peças compartilham a mesma infraestrutura de baixo nível
(`placeholderResolver.js`, `documentContextBuilder.js`, `layouts_documento`,
`placeholder_catalog`), o que evita reimplementar geração de documento para
cada novo tipo — um novo tipo de documento normalmente significa **um novo
Template + eventual novo namespace no Context Builder**, nunca um motor novo.

### Como as peças conversam entre si (visão executiva)

```
categorias_documento ──┐
 ├─→ organiza → templates ──→ componentes_documentais
placeholder_catalog ────┤ │ │
 │ │ usa (insere HTML) │
layouts_documento ──────┘ ↓ ↓
 DocumentEngine.generate RichTextEditor
 │ (Templates + Documento Vivo)
 ↓
 ┌─────────────────┴──────────────────┐
 ↓ ↓
 documentos_gerados contratos_documento
 (artefato final, (documento vivo, editável,
 imutável) versionado, com Workflow Jurídico)
 │
 ↓
 contratos_documento_versoes
 (histórico append-only)
```

---

## 2. Fluxo completo — da Jornada Comercial à Operação

O fluxo abaixo é a jornada de negócio oficial (ver `USER_JOURNEYS.md`,
`ESTUDO_COMERCIAL.md`, `DOMAIN_MODEL_CRM.md`) na parte em que ela toca a
Plataforma Documental. Cada seta marcada com `[DOC]` é um ponto onde a
Plataforma Documental é acionada.

```
Lead
 │
 ↓
Estudo Comercial ──[DOC: Simulações / Memória de Cálculo — não gera documento formal]
 │
 ↓
Visita Técnica ──→ Avaliação Técnica
 │
 ↓
Proposta ──[DOC] DocumentEngine.generate(templateId=Proposta, propostaId)
 │ → documentos_gerados (artefato final: PDF/HTML da Proposta)
 ↓
Aceite da Proposta
 │
 ↓
Contrato (Rascunho) ──[DOC] DocumentEngine.materializarContratoDocumento
 │ → contratos_documento (documento vivo, v1)
 ↓
Documento Vivo (Editor Corporativo)
 │ - Edição via RichTextEditor (TipTap)
 │ - Inserção de componentes da Biblioteca Corporativa
 │ - Nova versão a cada alteração relevante → contratos_documento_versoes
 │ - Revisão colaborativa (comentários/sugestões/marcadores/checklist)
 ↓
Workflow Jurídico
 │ rascunho → em_revisao_comercial → em_revisao_juridica → aprovado
 │ → pronto_para_envio → enviado → assinado → congelado
 │ Aprovações internas: Comercial / Jurídico / Financeiro / Coordenação
 ↓
Envio ──[DOC] gate: checklist completo + zero pendências + aprovações concluídas
 │
 ↓
Assinatura (fora do escopo desta plataforma hoje — ver Roadmap §8, Longo Prazo)
 │
 ↓
Contrato (Vigente) ──→ Cliente nasce (ADR-D031)
 │
 ↓
Paciente
 │
 ↓
Implantação (Plano Assistencial, Avaliação Técnica copiada — Bloco B)
 │
 ↓
Operação (Escalas, Atendimentos, Financeiro)
```

Pontos importantes deste fluxo:

- **Proposta é um artefato final** (`documentos_gerados`) — uma vez emitida,
 é imutável; uma nova versão da Proposta gera um novo registro, não edita o
 existente.
- **Contrato é um documento vivo** (`contratos_documento`) — nasce de um
 Template (Modelo Jurídico), mas a partir da materialização não depende
 mais do Template: toda edição futura ocorre em `contratos_documento` e é
 versionada em `contratos_documento_versoes`.
- **Assinatura digital não está implementada.** O Workflow Jurídico prepara
 o documento até o estado `enviado`; a transição para `assinado` hoje é
 manual/administrativa, sem integração com um provedor de assinatura.

---

## 3. Mapa dos componentes

| Collection / Módulo | Papel | Quem usa |
|---|---|---|
| `categorias_documento` (`pbc_cat_documento`) | 6 bibliotecas documentais configuráveis (comercial, contratual, assistencial, financeiro, rh, administrativo) — eixo de organização compartilhado. | `templates.categoria_id`, `componentes_documentais.categoria_id` |
| `templates` (`pbc_doc_templates`) | Modelo completo de um tipo de documento: conteúdo HTML com placeholders, categoria, layout vinculado, versão atual. | `DocumentEngine.generate`, `materializarContratoDocumento`, `TemplateFormModal.jsx` |
| `template_versoes` (`pbc_tpl_versoes`) | Histórico imutável de versões de `templates` — toda edição de conteúdo gera uma versão antes de sobrescrever. | `DocumentEngine.criarVersaoTemplate`, tela de histórico do Template |
| `layouts_documento` (`pbc_doc_layouts`) | Identidade visual separada do conteúdo: cabeçalho, rodapé, CSS. Um Template referencia um layout; se não referenciar, usa o layout `padrao = true`. | `DocumentEngine._aplicarLayout` (interno) |
| `placeholder_catalog` (`pbc_ph_catalog`) | Catálogo central de variáveis disponíveis (`{{NAMESPACE.CAMPO}}`), com tipo, origem no banco, exemplo, e categorias onde é aplicável. | UI de inserção de placeholders (`AbaPlaceholders`), documentação de referência para quem escreve Templates |
| `documentos_gerados` (`pbc_doc_gerados`) | Artefato **final** gerado a partir de um Template + contexto — snapshot completo (`dados_snapshot`), imutável, com workflow próprio de 8 estados (rascunho→...→arquivado/cancelado). | `DocumentEngine.generate`, Propostas, Recibos, Declarações |
| `contratos_documento` (`pbc_contratos_documento`) | Documento **vivo** e editável do Contrato — cópia independente do Template no momento da materialização, com Workflow Jurídico próprio (8 estados) e manifesto de origem. | `DocumentEngine.materializarContratoDocumento`, `ContratoDocumentoEditorModal.jsx`, `contratoDocumentoService.js` |
| `contratos_documento_versoes` | Histórico append-only de versões do Documento Vivo do Contrato — nunca reaproveita `template_versoes`. | `contratoDocumentoService.salvarNovaVersao`/`restaurarVersao` |
| `componentes_documentais` | Biblioteca Corporativa Documental — conteúdo reutilizável (cláusula, bloco, seção, tabela, checklist, quadro, assinatura, rodapé, cabeçalho, aviso, callout, cronograma, quadro financeiro, quadro assistencial, componente jurídico), com código único, aplicabilidade por tipo de documento, dependências sugeridas. Ver ADR-008. | `PainelBibliotecaComponentes.jsx`, `RichTextEditor.insertComponente`, `TemplateFormModal.jsx`, `ContratoDocumentoEditorModal.jsx` |
| `componentes_documentais_versoes` | Histórico append-only de versões de componentes da Biblioteca. | `componentesDocumentaisService.salvarNovaVersao` |

### Quem utiliza quem (dependências)

```
categorias_documento ←── templates.categoria_id
 ←── componentes_documentais.categoria_id

placeholder_catalog (referência de leitura — não é relation, é catálogo de nomes)

layouts_documento ←── templates.layout_id (opcional; fallback = layout padrao=true)

templates ←── documentos_gerados.template_id (cascadeDelete: false)
 ←── contratos_documento.template_id (cascadeDelete: false — só na materialização)
 ←── template_versoes.template_id (cascadeDelete: false)

contratos_documento ←── contratos_documento_versoes.contrato_documento_id
 ──→ contratos.id (relation 1:1, cascadeDelete: true — documento some se o Contrato for excluído)

componentes_documentais ←── componentes_documentais_versoes.componente_id
 ←→ componentes_documentais.depends_on (auto-referência, sugestão apenas)
 (inserido como HTML dentro de templates.conteudo OU contratos_documento.conteudo_html
 — não é relation, é cópia de HTML no momento da inserção)
```

Ponto arquitetural importante: um componente inserido de `componentes_documentais`
**não é referenciado por relation** dentro de `templates`/`contratos_documento`
— o HTML é copiado no momento da inserção (mesmo modelo de `placeholder_catalog`,
que também não é uma relation, é um dicionário consultado por nome). Isso é
deliberado: o documento final não deve mudar retroativamente se o componente
de origem for editado depois.

---

## 4. Papel de cada módulo (responsabilidades diferentes)

```
Template
 ↓ (estrutura completa de um tipo de documento + placeholders)
Componente
 ↓ (bloco reutilizável, inserido dentro de um Template ou de um Documento Vivo)
Documento Vivo
 ↓ (cópia editável e versionada de um Template materializado — hoje só Contratos)
Documento Gerado
 ↓ (artefato final imutável, snapshot completo — Propostas, Recibos, etc.)
Documento Assinado
 (estado terminal do Workflow Jurídico — hoje sem integração de assinatura digital)
```

| Módulo | É editável depois de criado? | Tem versionamento próprio? | Onde vive |
|---|---|---|---|
| **Template** | Sim, livremente (é o Modelo Master) | Sim (`template_versoes`) | `templates` |
| **Componente** | Sim, livremente (é fonte reutilizável) | Sim (`componentes_documentais_versoes`) | `componentes_documentais` |
| **Documento Vivo** | Sim, até ser `congelado` (Workflow Jurídico) | Sim (`contratos_documento_versoes`) | `contratos_documento` |
| **Documento Gerado** | Não — é snapshot imutável no momento da geração | Não (uma nova geração cria um novo registro) | `documentos_gerados` |
| **Documento Assinado** | Não (estado terminal) | N/A — herda o histórico do Documento Vivo que o originou | Estado (`congelado`) dentro de `contratos_documento` |

---

## 5. Fluxo do DocumentEngine

```
Placeholder Resolver (placeholderResolver.js)
 │ - Parser de caminho: {{namespace.campo}}, {{lista[0].campo}}, notação de ponto aninhada
 │ - Não tem mais catálogo estático embutido — consulta é dinâmica
 ↓
Context Builder (documentContextBuilder.js → buildContexto)
 │ - Constrói o objeto de namespaces (EMPRESA, PACIENTE, RESPONSAVEL, CONTRATO,
 │ PROPOSTA, PROFISSIONAL, ENFERMEIRO, DOCUMENTO, DATA, LEAD...) a partir dos
 │ IDs recebidos (pacienteId, contratoId, propostaId, leadId, padId...)
 │ - Genérico: nenhuma regra de negócio específica de tipo de documento aqui
 ↓
Render (DocumentEngine.render → resolverPlaceholders(conteudo, contexto))
 │ - Substitui os placeholders do Template (ou do Documento Vivo) pelo
 │ contexto resolvido — passagem única, sem lógica condicional por tipo
 ↓
Theme / Layout (DocumentEngine._aplicarLayout)
 │ - Carrega layouts_documento (vinculado ao Template ou o padrao=true)
 │ - Valida o layout via layoutValidator.js ANTES de usar (pós-incidente
 │ 2026-07-11: layout truncado por limite de campo passou 4 migrations
 │ em silêncio — hoje isso propaga erro claro em vez de gerar sem identidade visual)
 │ - Resolve placeholders também no cabeçalho/rodapé do layout
 │ - Envolve: <style>{css}</style>{cabecalho}{conteudoRenderizado}{rodape}
 ↓
Documento Final
 - generate → persiste em documentos_gerados (snapshot + hash de integridade)
 - materializarContratoDocumento → persiste em contratos_documento (v1)
 + contratos_documento_versoes (v1) + manifesto_documento
```

Regra arquitetural gravada no cabeçalho do próprio `documentEngine/index.js`
(não é interpretação, é comentário oficial no código):

> "Todo documento deve ser gerado exclusivamente por `DocumentEngine.generate`.
> Nenhum componente de interface pode montar placeholders diretamente.
> Nenhuma regra específica por tipo de documento neste arquivo."

`materializarContratoDocumento` reaproveita integralmente o mesmo pipeline
(`buildContexto` → `render` → `_aplicarLayout`) — não é um motor paralelo,
apenas persiste em uma collection diferente porque a responsabilidade é
diferente (documento editável vs. artefato final, ver §4).

---

## 6. Biblioteca Corporativa Documental — registro oficial

> **Nenhum novo componente reutilizável deverá nascer diretamente em
> Templates ou em um editor de documento específico. Sempre deverá ser
> cadastrado primeiro na Biblioteca Corporativa Documental
> (`componentes_documentais`) e depois reutilizado por inserção.**

Isso vale para todos os tipos de documento da plataforma — Propostas,
Contratos, Aditivos, Distratos, Atas, PAD, Evoluções, Relatórios,
Memorandos, RH, Financeiro, Administrativo, e futuros documentos gerados
pela ISA. Ver ADR-008 para o detalhamento completo do modelo de dados, das
regras de `codigo`/`aplicavel_em`/`obrigatorio`/`depends_on`, e das
limitações conhecidas.

Esta regra é prospectiva, não retroativa: Templates já existentes com
conteúdo repetido não precisam ser migrados para a Biblioteca por esta
consolidação — mas nenhum Template novo deve introduzir conteúdo que
deveria ser um componente reutilizável.

---

## 7. Governança — boas práticas obrigatórias

- **Nunca duplicar HTML.** Se o mesmo bloco de conteúdo aparece (ou vai
 aparecer) em mais de um Template ou documento, ele deve nascer como
 componente na Biblioteca Corporativa Documental, não ser copiado e colado.
- **Nunca copiar cláusulas manualmente entre Templates ou Contratos.** Usar
 o `PainelBibliotecaComponentes` para inserir — garante rastreabilidade
 (`codigo`) e possibilidade de sugestão de dependências.
- **Nunca criar componentes reutilizáveis fora da Biblioteca** — nem dentro
 de `templates.conteudo`, nem dentro de `contratos_documento.conteudo_html`
 diretamente como "padrão interno" de um único documento.
- **Nunca criar placeholders fora do `placeholder_catalog`.** Se um dado
 novo precisa aparecer em um documento, o namespace/campo deve ser
 registrado no catálogo (mesmo padrão dos 10 namespaces já existentes:
 EMPRESA, PACIENTE, RESPONSAVEL, RESP_FINANCEIRO, CONTRATO, PROPOSTA,
 PROFISSIONAL, ENFERMEIRO, DOCUMENTO, DATA), nunca inventado ad-hoc dentro
 de um Template.
- **Nunca alterar migrations antigas.** Toda evolução de schema é aditiva
 (nova migration, nunca editar uma já aplicada) — mesmo padrão seguido em
 toda a Biblioteca Corporativa (migrations 103–105 nunca tocaram 099–102).
- **Sempre versionar.** Qualquer alteração de conteúdo relevante em
 `templates`, `contratos_documento` ou `componentes_documentais` deve
 gerar uma entrada na respectiva collection de versões antes de
 sobrescrever o registro atual.
- **Nunca criar um segundo Document Engine.** `DocumentEngine` é o único
 motor de geração/renderização — qualquer novo tipo de documento consome
 `buildContexto`/`render`/`_aplicarLayout` existentes, nunca reimplementa
 resolução de placeholder ou aplicação de layout.

---

## 8. Roadmap

### Concluído

- Motor de geração genérico (`DocumentEngine.generate`), com workflow de 8
 estados para `documentos_gerados`.
- Catálogo de placeholders (`placeholder_catalog`, 10 namespaces, ~50 chaves).
- Categorias documentais configuráveis (`categorias_documento`, 6 categorias).
- Layouts/identidade visual separados do conteúdo (`layouts_documento`),
 com validador anti-truncamento (`layoutValidator.js`).
- Versionamento de Templates (`template_versoes`).
- Documento Vivo do Contrato (`contratos_documento` +
 `contratos_documento_versoes`), com Editor Corporativo (TipTap),
 manifesto de origem, indicador de salvamento, painel lateral
 (Estrutura/Placeholders/Informações/Versões/Manifesto).
- Revisão colaborativa: comentários, sugestões, marcadores, checklist,
 relatório de pendências, preview/split view.
- Workflow Jurídico: 8 estados (rascunho →... → congelado), aprovações
 internas (Comercial/Jurídico/Financeiro/Coordenação), histórico de
 transições, gate de envio por checklist + pendências + aprovações.
- Biblioteca Corporativa Documental (`componentes_documentais` +
 `componentes_documentais_versoes`), com código funcional único,
 aplicabilidade por tipo de documento, componentes obrigatórios,
 dependências sugeridas, busca estendida, CRUD administrativo, painel de
 inserção reutilizável plugado em Templates e no Editor Contratual.
- ADR-001 (Configuration Engine) e ADR-008 (Biblioteca Corporativa
 Documental) formalizadas.

### Próxima Sprint (previstos, não iniciados)

- Migração retroativa avaliativa: identificar Templates existentes com
 conteúdo repetido que compensa promover para componentes da Biblioteca
 (avaliação, não execução automática).
- Extensão do Documento Vivo (hoje exclusivo de Contratos) para Propostas,
 caso a jornada comercial exija edição colaborativa antes do envio.
- Consolidação do foco em módulos operacionais (ver recomendação estratégica
 do usuário, 2026-07-12): CRM Comercial → Implantação → Escalas →
 Financeiro → ISA.

### Longo Prazo

- Busca semântica de componentes e placeholders via ISA (embeddings sobre
 `conteudo_texto`/`descricao_funcional`).
- Validação de ciclo e integridade referencial em `depends_on`.
- Assinatura digital (integração com DocuSign, Autentique ou equivalente) —
 hoje o Workflow Jurídico para no estado `enviado`/`assinado` administrativo,
 sem provedor externo.
- Colaboração em tempo real no Editor Corporativo (hoje a revisão é
 assíncrona: comentários/sugestões/marcadores persistidos, não presença
 simultânea).
- Comentários multiusuário com notificação/menção.
- Aprovação paralela (hoje as 4 áreas de aprovação interna são
 independentes mas não têm orquestração de notificação/lembrete).

---

## 9. Dívidas técnicas (documentadas conscientemente)

| Dívida | Onde | Motivo aceito | Não deve ficar esquecido porque... |
|---|---|---|---|
| `depends_on` sem validação de ciclo | `componentes_documentais` | Escopo da Biblioteca (ADR-008) foi sugestão, não integridade referencial | Se o número de componentes com dependências crescer, um ciclo não detectado pode gerar sugestões circulares na UI |
| `conteudo_texto` derivado do HTML por regex, não semântico | `componentesDocumentaisService.extrairTextoDeHtml` | Infraestrutura preparatória para IA, não IA em si | Busca por `conteudo_texto` hoje é literal — não deve ser confundida com busca semântica quando a ISA for integrada |
| Comentários/sugestões/marcadores armazenados no `manifesto_documento` (JSON), não em collection própria | `contratos_documento.manifesto_documento` | Decisão do Bloco D.6: persistência leve, sem migration nova, para não expandir schema antes de validar o formato de revisão colaborativa | Se o volume de comentários por documento crescer muito, JSON dentro de um único campo pode virar gargalo de tamanho/performance — candidato a virar collection própria (`contratos_documento_comentarios`) no futuro |
| Filtro de `aplicavel_em` feito no cliente (pós-fetch), não via sintaxe de filtro do PocketBase | `componentesDocumentaisService.listar` | Sintaxe de "vazio-ou-contém" em array JSON é frágil no PocketBase; seguro na escala atual (centenas de componentes) | Precisa migrar para índice de busca dedicado (ou reestruturar `aplicavel_em`) antes de a Biblioteca chegar a milhares de registros |
| `layouts_documento` não tem campo de versão próprio | `layouts_documento` | Não identificado como necessário até agora — `manifesto_documento.theme.atualizado_em` usa `updated`/`created` como proxy | Se dois usuários editarem o mesmo layout quase simultaneamente, não há como saber qual versão exata um documento antigo usou, além do proxy de data |
| `versao_minima_template`/`versao_maxima_template` sem validação ativa | `componentes_documentais` | Estrutura preparatória (Diretriz Adicional do usuário, 2026-07-12) — só schema, sem lógica ainda | Se um componente for editado de forma incompatível com um Template antigo, hoje nada impede a inserção |
| `obrigatorio` não bloqueia remoção de um componente já inserido em um documento | `componentes_documentais` / editores | Decisão explícita do usuário: badge + confirmação administrativa ao inativar, mas não bloquear remoção de documento — regra de negócio futura | Cláusulas institucionais/legais (ex.: LGPD) podem ser removidas de um documento específico sem aviso hoje |

---

## 10. Checklist de Desenvolvimento — Plataforma Documental

Todo desenvolvedor (humano ou IA) que for alterar qualquer peça desta
plataforma deve confirmar, antes de abrir a alteração:

```
[ ] Este novo conteúdo reutilizável nasce na Biblioteca Corporativa
 Documental (componentes_documentais), não direto em um Template
 ou editor específico?
[ ] Este novo dado dinâmico precisa de um placeholder? Se sim, foi
 registrado no placeholder_catalog (namespace + chave + tipo +
 origem), não hardcoded no Template?
[ ] A geração/renderização passa exclusivamente por
 DocumentEngine.generate ou.materializarContratoDocumento?
 Nenhuma interface monta HTML de documento "na mão"?
[ ] Alguma migration antiga (099-105, 066-089, 020-023) foi alterada?
 Se sim, PARE — toda evolução de schema documental deve ser
 aditiva (nova migration).
[ ] Alguma alteração de conteúdo relevante gera uma nova versão
 (template_versoes / contratos_documento_versoes /
 componentes_documentais_versoes) antes de sobrescrever o
 registro atual?
[ ] Existe algum service duplicado sendo criado quando já existe um
 (componentesDocumentaisService.js, contratoDocumentoService.js,
 templateService/useTemplates)? Se sim, reaproveitar, não duplicar.
[ ] O RichTextEditor.jsx compartilhado continua funcionando para
 TODOS os consumidores atuais (TemplateFormModal,
 ContratoDocumentoEditorModal) depois da alteração?
[ ] Se a alteração toca layouts_documento (cabecalho/rodape/css_custom) em
 runtime (fora de migration), chame `DocumentEngine.invalidateLayouts`
 logo após salvar, para não esperar o TTL de 60s do cache
 (`documentEngine/constants.js`) — ver arquitetura em
 `documentEngine/layoutService.js`.
[ ] Este guia (DOCUMENT_PLATFORM_GUIDE.md) ou a ADR relevante
 (ADR-001, ADR-008) precisam ser atualizados para refletir a
 mudança na mesma sprint?
```

---

## Referências

- `docs/configuracoes/ADR-001-Configuration-Engine.md`
- `docs/document-platform/adrs/ADR-008-Biblioteca-Corporativa-Documental.md`
-
-
- `docs/crm/anexos/USER_JOURNEYS.md`
- `docs/crm/anexos/ESTUDO_COMERCIAL.md`
-
-
- `apps/web/src/lib/placeholderResolver.js`
- `apps/web/src/lib/documentContextBuilder.js`
- (regra pura por-registro)
- (cache/dedupe/orquestração)
- (acesso a dados)
- (TTL e demais valores ajustáveis)
- `apps/web/src/services/contratoDocumentoService.js`
- `apps/web/src/services/componentesDocumentaisService.js`
- `apps/web/src/components/RichTextEditor.jsx`
- `apps/web/src/components/ContratoDocumentoEditorModal.jsx`
-
- `apps/web/src/components/PainelBibliotecaComponentes.jsx`

---

*Este documento é a principal referência da Plataforma Documental do Salutis
Care OS e deve ser mantido em sincronia com as ADRs existentes. Qualquer
evolução estrutural da Plataforma Documental deve atualizar este guia na
mesma sprint.*
