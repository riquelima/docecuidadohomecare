# ADR-008 — Biblioteca Corporativa Documental como Fonte Única de Componentes Reutilizáveis

## Architecture Decision Record · Salutis Care OS

| Campo | Valor |
|-------|-------|
| **ID** | ADR-008 |
| **Título** | Biblioteca Corporativa Documental como fonte única de componentes documentais reutilizáveis da plataforma |
| **Status** | ✅ Aceito |
| **Data** | 2026-07-12 |
| **Sprint** | Consolidação da Biblioteca Corporativa Documental (migrations 103–105) |
| **Autor** | Architecture Squad — Salutis Care OS |
| **Revisão** | Permanente — não expira |

---

## Contexto

O Módulo Contratual (Documento Vivo, Bloco D) evoluiu até um Editor Corporativo
completo — versionamento, manifesto, revisão colaborativa, comentários,
sugestões, preview/split view e Workflow Jurídico com aprovações internas
(Bloco D.7). Ao encerrar essa evolução estrutural, a próxima necessidade
identificada não era "Biblioteca de Cláusulas para Contratos", e sim um
problema mais amplo: **toda a plataforma documental** (Propostas, Contratos,
Aditivos, Distratos, Atas, PAD, Evoluções, Relatórios, Memorandos, RH,
Financeiro, Administrativo e futura ISA) precisa de conteúdo reutilizável —
cláusulas, blocos, seções, tabelas, checklists, quadros, assinaturas,
rodapés, cabeçalhos, avisos, callouts, cronogramas, quadros financeiros,
quadros assistenciais e componentes jurídicos — sem duplicar esse conteúdo
em cada editor.

Antes desta decisão, o único mecanismo reutilizável formalizado era o
`placeholder_catalog` (migration 067), que resolve variáveis de dados
(`{{PACIENTE.nome}}`), não blocos de conteúdo. `TemplateFormModal.jsx` e
`ContratoDocumentoEditorModal.jsx` já compartilhavam o mesmo
`RichTextEditor.jsx` (TipTap), o que tornava viável alcançar toda a
plataforma documental com um único novo mecanismo, em vez de construir um
"Documento Vivo" próprio para cada tipo de documento.

---

## Decisão

**A Biblioteca Corporativa Documental (`componentes_documentais` +
`componentes_documentais_versoes`) é o único repositório oficial de
componentes documentais reutilizáveis do Salutis Care OS.**

Todo componente reutilizável nasce nesta Biblioteca — nunca diretamente
dentro de um Template ou de um editor de documento específico:

```
Biblioteca Corporativa Documental (componentes_documentais)
 ↓
 componentesDocumentaisService.js (CRUD, busca, versionamento)
 ↓
 PainelBibliotecaComponentes.jsx (busca + inserção com 1 clique)
 ↓
 RichTextEditor.insertComponente (TipTap, editor compartilhado)
 ↓
 Editor de Modelos (TemplateFormModal) ─┬─ Editor Contratual (ContratoDocumentoEditorModal)
 └─ futuros editores (Propostas, PAD, Relatórios, Atas...)
```

**Nenhum editor pode manter conteúdo reutilizável exclusivo fora da
Biblioteca.** Templates existentes com conteúdo repetido não são migrados
retroativamente por esta ADR (o sistema não possui volume de produção que
justifique migração forçada), mas nenhum Template novo deve introduzir um
bloco que deveria ser um componente da Biblioteca.

### Modelo de dados (migrations 103–105)

| Campo | Papel |
|---|---|
| `codigo` | Identificador funcional único (`PREFIXO-NNN`, ex.: `CLA-001`, `TAB-015`). Obrigatório, gerado automaticamente por tipo, com sobrescrita manual restrita a `role === 'admin'` e retry automático em colisão. |
| `tipo` | Um dos 15 tipos de componente (cláusula, bloco, seção, tabela, checklist, quadro, assinatura, rodapé, cabeçalho, aviso, callout, cronograma, quadro financeiro, quadro assistencial, componente jurídico). |
| `categoria_id` | Relação com `categorias_documento` (mesmo eixo usado por `templates.categoria_id`). |
| `conteudo_html` | Conteúdo renderizado, inserido tal como está no editor de destino. |
| `conteudo_texto` | Extração literal de texto puro do `conteudo_html`, regenerada automaticamente a cada alteração — nunca editada manualmente. Preparação para busca/indexação/embeddings futuros; não é extração semântica. |
| `descricao_funcional` | Descrição em linguagem natural do propósito do componente (ex.: "Cláusula de reajuste anual pelo IPCA"), preparação para busca semântica futura pela ISA. |
| `aplicavel_em` | Lista de tipos de documento onde o componente é aplicável. **Regra oficial: vazio ou nulo = aplicável a todos os documentos.** Nunca usado para ocultar componentes já existentes. |
| `obrigatorio` | Sinaliza componentes institucionais/legais (ex.: cláusula LGPD, rodapé institucional). Exibe selo visual e exige confirmação administrativa explícita para inativar. Não bloqueia remoção do documento onde já foi inserido — regra futura, não implementada nesta ADR. |
| `depends_on` | Lista de componentes relacionados (ex.: Tabela Financeira → Memória de Cálculo), usada apenas para sugerir componentes relacionados na inserção. Sem validação de ciclo e sem bloqueio de inserção — limitação conhecida e aceita. |
| `versao_minima_template` / `versao_maxima_template` | Estrutura preparatória para compatibilidade futura de versão de Modelo Jurídico. Sem validação ativa nesta ADR. |

### Integração com o DocumentEngine

**Nenhuma.** `DocumentEngine` e
`placeholderResolver.js` permanecem inalterados. Um componente inserido é
apenas HTML concatenado ao conteúdo do editor de destino — se contiver
`{{PLACEHOLDERS}}`, estes são resolvidos pelo mecanismo genérico de
passagem única já existente, sem nenhuma lógica nova. A Biblioteca é uma
fonte de conteúdo, não um novo motor de renderização.

### Integração com a ISA (futura)

`descricao_funcional` e `conteudo_texto` existem especificamente para
permitir, no futuro, que a ISA busque e sugira componentes por significado
(não apenas por nome/tag). Esta ADR apenas prepara a estrutura de dados —
nenhuma integração de IA é implementada agora.

### Versionamento

`componentes_documentais_versoes` segue o mesmo padrão *append-only* já
validado em `contratos_documento_versoes` (Bloco C.1): coleção própria,
`cascadeDelete: false` (histórico sobrevive à exclusão do componente),
nunca reaproveita a tabela de versões de outra família de documento.

### Reutilização

Toda inserção de componente passa por `PainelBibliotecaComponentes.jsx` →
`RichTextEditor.insertComponente`. O painel filtra por `aplicavel_em`
para não exibir, por exemplo, um componente financeiro dentro do editor de
PAD — mas essa filtragem é apenas de conveniência de busca, nunca de
controle de acesso: qualquer componente pode ser inserido em qualquer
editor que use o `RichTextEditor` compartilhado.

### Governança

- Toda estrutura documental reutilizável da plataforma nasce nesta
 Biblioteca — nenhum novo Template deve conter conteúdo reutilizável
 exclusivo daqui em diante.
- Contratos, Propostas, PAD, Relatórios, Atas e documentos futuros devem
 consumir componentes desta Biblioteca em vez de recriar conteúdo
 equivalente localmente.
- Esta é a fonte única oficial de componentes documentais reutilizáveis do
 Salutis Care OS, no mesmo espírito do Princípio da Fonte Oficial Única
 (ADR-D027).

---

## Regras

### É PROIBIDO:

```
❌ Criar conteúdo reutilizável exclusivo de um Template novo (deve nascer na Biblioteca)
❌ Duplicar `componentesDocumentaisService.js` ou `PainelBibliotecaComponentes.jsx` por tipo de documento
❌ Editar `conteudo_texto` manualmente (é sempre derivado de `conteudo_html`)
❌ Usar `aplicavel_em` para ocultar/desativar componentes já existentes
❌ Alterar DocumentEngine, placeholderResolver ou o versionamento do Documento Vivo por causa da Biblioteca
❌ Bloquear a inserção de um componente por causa de `depends_on` não resolvido
```

### É OBRIGATÓRIO:

```
✅ Gerar `codigo` automaticamente por tipo (prefixo + sequencial), com retry em colisão
✅ Regenerar `conteudo_texto` a cada alteração de `conteudo_html`
✅ Exibir selo visual para componentes `obrigatorio` e exigir confirmação explícita para inativá-los
✅ Considerar código/nome/categoria/tipo/tags/descrição/descrição funcional/conteúdo textual/placeholders na busca
✅ Tratar `aplicavel_em` vazio ou nulo como "aplicável a todos os documentos"
```

---

## Limitações conhecidas (aceitas nesta ADR)

| Limitação | Motivo | Plano futuro |
|---|---|---|
| `conteudo_texto` é extração literal (regex), não semântica | Infraestrutura para IA, não IA em si | Substituir por embeddings quando a ISA for integrada |
| `depends_on` não valida ciclos nem bloqueia inserção | Escopo desta ADR é sugestão, não integridade referencial | Avaliar validação de ciclo se o volume de dependências crescer |
| Filtro de `aplicavel_em` é feito no cliente (pós-fetch), não via sintaxe de filtro do PocketBase | Sintaxe de "vazio-ou-contém" em JSON array é frágil no PocketBase; seguro na escala atual (centenas, não milhões) | Migrar para índice de busca dedicado se o volume crescer |
| `obrigatorio` não bloqueia remoção do componente de um documento já gerado | Regra de negócio futura, fora do escopo desta ADR | Definir em ADR futura quando a necessidade for concreta |
| `versao_minima_template`/`versao_maxima_template` não têm validação ativa | Estrutura preparatória apenas | Implementar validação quando o versionamento de Modelo Jurídico existir |

---

## Consequências

### Positivas
- **Fonte única**: elimina o risco de conteúdo reutilizável divergente entre Templates e editores de documento
- **Alcance imediato**: por reaproveitar o `RichTextEditor` compartilhado, a Biblioteca já alcança Templates (todas as categorias) e o Editor Contratual sem exigir um "Documento Vivo" próprio por tipo de documento
- **Auditável e versionado**: mesmo padrão *append-only* já validado em Contratos
- **Preparação para IA**: separação `conteudo_html`/`conteudo_texto`/`descricao_funcional` pronta para busca semântica futura sem exigir migração de schema
- **100% aditivo**: nenhuma migration 099–104 alterada, nenhum service duplicado, nenhuma quebra de compatibilidade

### Negativas (trade-offs aceitos)
- Filtro de `aplicavel_em` no cliente tem custo de escala limitado (aceito até crescer para milhares de componentes)
- `depends_on` sem validação de ciclo é uma lacuna de integridade aceita conscientemente, não uma falha a corrigir silenciosamente

---

## Referências

- `apps/pocketbase/pb_migrations/1782900037_103_created_componentes_documentais.js`
- `apps/pocketbase/pb_migrations/1782900038_104_created_componentes_documentais_versoes.js`
- `apps/pocketbase/pb_migrations/1782900039_105_componentes_documentais_biblioteca_corporativa.js`
- `apps/web/src/services/componentesDocumentaisService.js`
- `apps/web/src/components/PainelBibliotecaComponentes.jsx`
- `apps/web/src/components/ComponenteBibliotecaFormModal.jsx`
- `apps/web/src/pages/BibliotecaComponentesPage.jsx`
- `apps/web/src/components/RichTextEditor.jsx` (`insertComponente`)
- (não alterado)
- `apps/web/src/lib/placeholderResolver.js` (não alterado)

---

## Próximas ADRs planejadas

| ID | Título | Status |
|----|--------|--------|
| ADR-009 | Busca semântica de componentes via ISA (embeddings sobre `conteudo_texto`/`descricao_funcional`) | Planejado |
| ADR-010 | Validação de ciclo e integridade referencial em `depends_on` | Planejado |

---

*Este documento é uma decisão arquitetural permanente.*
*Qualquer alteração requer aprovação explícita e nova data de revisão.*
