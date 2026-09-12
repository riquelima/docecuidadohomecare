# SDP CUTOVER FINAL — Encerramento da Campanha

> 2026-07-22 · Encerramento formal, a pedido do PO, após homologação da Etapa 3 (Desacoplamento definitivo da categorização).

## Status

**✅ CONCLUÍDO**

## Resultado alcançado

- Única plataforma documental ativa: Salutis Document Platform (SDP).
- Motor legado de renderização eliminado dos fluxos operacionais.
- Documento Vivo migrado para renderização SDP preservando sua lógica própria.
- Geração e categorização desacopladas da collection `templates`.
- Fluxos críticos homologados em ambiente real.
- Documentos novos gerados com metadados próprios e independentes do legado.

## Trilha da campanha (referência)

| Etapa | Escopo | Status |
|---|---|---|
| Etapa 1 | Homologação ao vivo do Documento Vivo (Editor Contratual), lifecycle completo em contrato real (CT-21072026-057) | ✅ Concluído — `ETAPA_3_DESACOPLAMENTO_CATEGORIZACAO.md` §8 e sessão anterior |
| Etapa 2 | Regressão completa do fluxo de contratos (Gerar Contrato, Reemitir, Documento Vivo, Gerar PDF/Word, Workflow, Central de Documentos, Contratos Anteriores, Contrato Vigente) | ✅ Concluído e aprovado pelo PO |
| Etapa 3 | Desacoplamento definitivo da categorização (`templates` → `sdp_templates` → `documentos_gerados.categoria_documento`) | ✅ Concluído — `ETAPA_3_DESACOPLAMENTO_CATEGORIZACAO.md` |

## Exceção arquitetural registrada (não é pendência)

Os componentes de Document Projection (`PocketBaseDocumentProjectionProvider`, `DocumentProjection.types`) permanecem utilizando sua própria classificação, conforme ADR-016. Essa dimensão não deriva da categorização documental do Registry SDP e, portanto, não constitui dependência funcional da collection `templates`. Migrá-la exigiria alteração de escopo e não faz parte deste cutover. Ver detalhamento em `ETAPA_3_DESACOPLAMENTO_CATEGORIZACAO.md` §6.

## Risco operacional registrado (não é defeito funcional)

Evento `validation_max_text_constraint` observado entre 17:36–17:42 durante a Etapa 2, já documentado nos relatórios da própria etapa: schema atual correto, erro não reproduzido, todas as homologações posteriores (Etapa 2 e Etapa 3) passaram com sucesso. Mantido como observação de ambiente local, sem ação corretiva pendente.

## Próxima frente recomendada — novo épico (fora desta campanha)

A partir deste ponto, limpeza adicional do legado documental (`templates`, `templatesService`, `useTemplates`, `template_versoes`) não é mais trabalho de cutover arquitetural — é evolução funcional de produto, e deve abrir como projeto próprio:

**EPIC-021 — Registry Management UI** (referência: tarefa #111, já identificada e propositalmente deixada fora do escopo de todas as etapas desta campanha)

Escopo proposto:
- Substituir a aba "Templates" pelo painel do Registry SDP.
- Remover definitivamente o CRUD legado de templates.
- Eliminar `templatesService`.
- Eliminar `useTemplates`.
- Eliminar `template_versoes`.
- Remover a collection `templates` quando não houver mais consumidores funcionais (as duas funções mortas em `documentEngine/index.js` identificadas na Etapa 3 — `generate()` e `materializarContratoDocumento()` — podem ser removidas nesse épico, junto com o restante do arquivo, se confirmado sem outros chamadores).

## Encerramento

A campanha SDP CUTOVER FINAL está encerrada. Recomenda-se congelar este ciclo e seguir para os próximos épicos do Salutis Care OS, incluindo o EPIC-021 quando priorizado.
