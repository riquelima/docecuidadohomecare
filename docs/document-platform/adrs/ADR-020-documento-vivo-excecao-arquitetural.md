# ADR-020 — Documento Vivo (Editor Contratual) é uma exceção arquitetural legítima, não um consumidor legado a eliminar

> 2026-07-22 · Status: **Aceita**. Série oficial da SDP (`13_ADR/`). Numeração seguinte a **ADR-019 — Document Projection, Única Fonte de Leitura**. Escrita no âmbito da campanha **SDP CUTOVER FINAL** (eliminação do `DocumentEngine`), depois de investigação de código (não suposição) sobre o subsistema `contratos_documento`/`contratos_documento_versoes` (EPIC-CTR-001, Bloco C.2/D).

---

## Contexto

A campanha SDP CUTOVER FINAL exige "nenhuma referência ao motor documental antigo" (`DocumentEngine`) em qualquer parte do projeto. Uma varredura de inventário encontrou um segundo consumidor real do `DocumentEngine`, além dos já migrados (`GerarDocumentoModal.jsx`, `GerarContratoModal.jsx`): `contratoDocumentoService.gerarInicial()`, chamado a partir de `ContratoViewModal.jsx` ("Gerar Contrato" → Documento Vivo), delegava para `DocumentEngine.materializarContratoDocumento()`.

Antes de decidir "migrar" ou "remover", a pergunta certa era: **o que é, de fato, o Documento Vivo?** A resposta não podia vir de suposição — veio de leitura direta de `contratoDocumentoService.js`, `ContratoDocumentoEditorModal.jsx` e das migrations 099–102.

## Achados (evidência de código)

1. **É um editor, não um gerador.** `contratoDocumentoService.js` expõe `salvarNovaVersao`, `restaurarVersao`, `congelar`, um checklist de revisão de 6 itens (`CHECKLIST_REVISAO_PADRAO`), comentários/marcadores (`obterRevisao`/`atualizarRevisao`), aprovações de 4 áreas (`obterAprovacoes`/`atualizarAprovacao`) e um **Workflow Jurídico próprio de 8 estados** (`rascunho → em_revisao_comercial → em_revisao_juridica → aprovado → pronto_para_envio → enviado → assinado → congelado`, `transicionarStatus`). Nenhum desses conceitos existe em `documentos_gerados`/SDP.
2. **Tem persistência própria.** `contratos_documento` (documento atual) + `contratos_documento_versoes` (histórico append-only, migration 100) — collections dedicadas, nunca compartilhadas com `documentos_gerados`/`doc_historico`.
3. **Suporta rascunho, continuar edição, revisão e versionamento antes de publicar.** Confirmado pelas quatro funções acima; `salvarNovaVersao` só é bloqueada depois de `congelar()`.
4. **Nunca produz um artefato final da SDP.** Nenhuma referência a `documentos_gerados`, `gerarDocumentoViaSdp` ou `documento_logico` em `contratoDocumentoService.js`/`ContratoDocumentoEditorModal.jsx`. `conteudo_html` nunca sai de `contratos_documento`/`contratos_documento_versoes`.
5. **Não entra no pipeline Publisher → Documento Gerado → Documento Lógico → Central.** É um sistema paralelo e desconectado — mesmo "assinado"/"congelado", nunca aparece na Central de Documentos.
6. **A dependência do `DocumentEngine` era só de renderização.** Dentro de `materializarContratoDocumento`, o motor legado era usado em exatamente 3 chamadas de baixo nível: `buildContexto()` (de `lib/documentContextBuilder.js`, context builder legado, diferente de `montarContextoDocumental` da SDP), `render()` (resolução de `{{ns.campo}}` em `template.conteudo`, formato de template legado) e `_aplicarLayout()` (Theme/Layout legado). Nenhuma dessas chamadas tocava a arquitetura própria do Editor (versionamento/checklist/aprovações/Workflow Jurídico) — essa lógica sempre viveu, intacta, em `contratoDocumentoService.js`.

## Decisão

**D-01 — O Documento Vivo (Editor Contratual) NÃO é removido nem descaracterizado.** É reconhecido como uma camada de edição independente e legítima, com ciclo de vida próprio (rascunho → versionamento → revisão/aprovação → Workflow Jurídico → congelamento), estruturalmente separada dos artefatos finais da SDP — decisão de arquitetura já registrada em 2026-07-12 (migration 099) e reafirmada aqui.

**D-02 — A dependência do `DocumentEngine` é eliminada por completo, sem exceção.** As 3 chamadas de renderização (`buildContexto`/`render`/`_aplicarLayout`) são substituídas pelos equivalentes render-only da SDP: `montarContextoDocumental` (Context Builder oficial, único em todo o sistema) + `mapper` do template selecionado + `SDP.generate`/`SDP.preview` (mesma fachada pública usada em qualquer preview/geração da SDP, sem persistir em `documentos_gerados` — o Documento Vivo continua com sua própria persistência).

**D-03 — `templates` (legado) deixa de ser origem de verdade para o Documento Vivo.** O "Modelo Jurídico" passa a vir exclusivamente do SDP Template Registry (`sdp_templates`), via `useSdpTemplateRegistry`/`criarRegistryPersistente`, filtrado por `categoria === 'contrato'` — mesmo padrão já usado em `GerarContratoModal.jsx`.

**D-04 — Migração estrutural de schema (migration 152), Opção A (relation real).** `contratos_documento.template_id` (relation obrigatória só para `templates`, migration 099) torna-se opcional — preservado apenas para documentos vivos já existentes, nunca migrados retroativamente. Novo campo `sdp_template_id`: relation real para `sdp_templates` (não um código solto em texto — evita um segundo mecanismo de identidade). A versão do template no momento da materialização continua registrada de forma imutável em `manifesto_documento.template.versao` (JSON já existente), já que `sdp_templates.versao_atual` é mutável (versão corrente, não a histórica).

**D-05 — Fronteira Editor × SDP.** O Editor (versionamento, checklist, comentários, aprovações, Workflow Jurídico, congelamento) é propriedade exclusiva de `contratoDocumentoService.js`/`contratos_documento(_versoes)` — nunca migra para dentro da SDP nem passa a depender dela além da renderização inicial. A SDP não sabe que o Documento Vivo existe; o Documento Vivo consome a SDP só como biblioteca de renderização (`montarContextoDocumental`/`SDP.generate`/`SDP.preview`), exatamente como qualquer outro consumidor.

## Consequências

- Nenhuma regressão funcional esperada no Editor Contratual: `salvarNovaVersao`, `restaurarVersao`, `congelar`, checklist, comentários, aprovações e Workflow Jurídico continuam operando sobre a mesma collection, mesmo schema (exceto os dois campos alterados/adicionados pela migration 152), mesmas regras.
- Documentos vivos criados **antes** desta mudança mantêm `template_id` (FK para `templates`) intacto — nunca reescritos.
- Documentos vivos criados **a partir** desta mudança usam `sdp_template_id` (FK para `sdp_templates`) e nunca mais tocam `DocumentEngine`.
- Isso fecha o Critério de Encerramento da campanha SDP CUTOVER FINAL para este consumidor: zero referência ao `DocumentEngine`, sem remover ou enfraquecer a camada de edição do Documento Vivo.
