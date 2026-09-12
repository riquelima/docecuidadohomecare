# 09 — TEMPLATE REGISTRY · Especificação do Registro de Templates

> 2026-07-14 · **DDS-0.6 — Specification First** · Somente especificação. Cláusulas: SC-ARQ-01 (Registry como módulo de plataforma), SC-ARQ-03/CT-07 (árvore como registro canônico), CT-09 (snapshot-antes-de-update), SC-DS-01/CT-01 (template sem CSS), SC-DS-05/CT-08 (integridade pós-escrita).

---

## 1. Papel

O Template Registry é o módulo de plataforma responsável por **registrar, versionar, categorizar e autorizar** templates. Herda de `templatesService.js` o invariante fail-closed de snapshot obrigatório antes de qualquer update (matriz §1.3) e substitui as collections legadas `templates`/`template_versoes` como as conhece o código atual (o registro canônico passa a ser a árvore semântica; os 56 templates legados em HTML TipTap serão re-registrados na DDS-1+ — estratégia em aberto, DDS-0 §10.2).

Consumidores: Document API (carga de template para geração), Document Studio (gestão/edição — via API), workflowEngine (via API).

Superfície de operações exposta pela fachada: `04_DOCUMENT_API.md` §3.1 (G-AR04 — resolução de gate do B8: `registrarTemplate`/`atualizarTemplate`/`publicarTemplate`/`arquivarTemplate`/`listarTemplates`/`obterTemplate`/`historicoTemplate`). O Registry nunca é chamado diretamente por consumidor externo (SC-ARQ-02 · CT-04).

## 2. Contrato do template registrado

Todo template no Registry possui obrigatoriamente:

| Atributo | Contrato |
|---|---|
| **Identidade** | identificador estável + nome de exibição |
| **Versão** | versão própria do template (incremental); toda alteração de conteúdo cria versão nova — nunca sobrescrita sem snapshot (CT-09) |
| **Categoria** | referência à taxonomia (`categorias_documento` — compartilhada com o DMS; o Registry a referencia sem possuí-la, matriz §1.3; taxonomia própria × compartilhada é dúvida em aberto DDS-0 §10.3) |
| **Conteúdo canônico** | **árvore semântica** validada (CT-07). Zero HTML, zero CSS, zero classe própria (CT-01) |
| **Componentes** | manifesto dos componentes da Library utilizados (com versão de cada um) — permite análise de impacto quando um componente muda (SC-CMP-06) |
| **Placeholders** | manifesto dos placeholders referenciados (namespace.campo, tipo, obrigatoriedade) — validado contra o catálogo do Placeholder Engine no registro |
| **Permissões** | quem pode visualizar, editar, gerar documentos e publicar o template (papéis do Salutis Care OS); edição de template publicado exige nova versão |
| **Versão do DDS** | versão do DDS contra a qual o template foi registrado/homologado; incompatibilidade MAJOR bloqueia geração até revalidação (`ERR_TEMPLATE_VERSAO_DDS`) |
| **Histórico** | trilha completa: versões, autor, data, motivo, diffs estruturais da árvore |

## 3. Invariantes operacionais

1. **Snapshot-antes-de-update** (CT-09): nenhuma escrita sobre template existente sem snapshot prévio da versão corrente no histórico. Falha no snapshot aborta a escrita (fail-closed — invariante herdado do `templatesService`).
2. **Integridade pós-escrita** (CT-08/SC-DS-05): toda gravação é relida e comparada com o enviado (lição do truncamento `max=0` → 5000 chars).
3. **Validação no registro**: árvore estruturalmente válida (`04_DOCUMENT_API.md` §7) + manifesto de componentes/placeholders consistente + varredura de conteúdo proibido (CT-01..03).
4. **Publicação explícita**: template possui estados (`rascunho` → `publicado` → `arquivado`); só `publicado` gera documentos; arquivamento não apaga histórico.
5. **Rastreabilidade de geração**: todo documento gerado registra template + versão exata usada.
6. **Consulta de impacto do catálogo** (G-AR11, `10_PLACEHOLDER_ENGINE.md` §2.1): o Registry expõe `templatesQueReferenciam(chavePlaceholder)`, varrendo o manifesto de placeholders de todos os templates publicados — mecanismo consumido por quem administra o catálogo de negócio antes de remover/renomear um campo.

## 4. Relação com as fases

DDS-1 inicia com a **Ata v1.0** como primeiro template registrado (primeiro consumidor oficial — `00_INDEX.md`), seguida dos demais sentinelas. O re-registro dos 56 templates legados (conversão assistida × re-autoria) é decisão do PO registrada em aberto (DDS-0 §10.2) — este documento não a antecipa.

## 5. O que o Registry nunca faz

Armazenar HTML/CSS (CT-01/07) · renderizar (Render Engine) · resolver placeholders (Placeholder Engine) · conhecer empresa (CT-03) · ser acessado sem passar pela fachada da Document API (CT-04) · possuir a taxonomia (`categorias_documento` permanece compartilhada).

---

**Validação DDS-0.6**: contrato cobre versão, categoria, componentes, placeholders, permissões, versão do DDS e histórico (todos exigidos); invariantes rastreiam CT-08/09 e a matriz §1.3/§1.7; nenhuma implementação.
