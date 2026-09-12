# Document Studio — Encerramento Definitivo da Consolidação

**Documento:** `DOCUMENT_STUDIO_ENCERRAMENTO_DEFINITIVO.md`
**Natureza:** Registro formal de encerramento da wave autônoma **CONSOLIDATION-003 — Encerramento Definitivo do Document Studio (Limpeza Final de Legado, Documentação e Governança)**, executada a pedido explícito do Product Owner, com autonomia total de execução.
**Data:** 2026-08-02.
**Waves que compõem este encerramento:** SDP-CLEANUP-001 (nomenclatura), DECISION-001 (RBAC/UX/navegação), HOMOLOGAÇÃO-RBAC-001 (validação e homologação), CONSOLIDATION-003 (este documento — limpeza final e congelamento).

---

## 1. Declaração oficial

**O Document Studio possui um único fluxo oficial.** Não existe, em nenhuma condição de perfil, nenhuma tela, rota, menu ou RBAC paralelo. "Publicações" não é — e não volta a ser — um módulo independente.

### Fluxo oficial

```
Modelos
 ↓
Selecionar Modelo
 ↓
Preencher Dados
 ↓
Gerar Documento
 ↓
Documento Gerado
 ↓
Anexo
```

Implementação: `pages/DocumentStudioPage.jsx` (tela "Modelos", rota `/document-studio`) cobre da seleção à geração; o documento gerado fica disponível em "Gerados" (`/documentos-central/todos`) e, quando anexado a uma entidade (paciente/contrato/profissional), em "Anexos" (`/documentos-central/anexos`). As três telas formam o mesmo grupo de navegação "Documentos": **Novo → Modelos → Gerados → Anexos**.

---

## 2. RBAC homologado

Fonte de verdade única: `capacidadesModelos(role)` (`apps/web/src/lib/roles.js`). Todos os 6 perfis com acesso documental (Administrador, Coordenação, RH, Financeiro, Comercial, Enfermagem) acessam exatamente a mesma tela — a única diferença é a capacidade visível dentro dela, nunca uma tela separada:

| Perfil | Criar/Editar/Publicar/Arquivar | Ver histórico | Preview |
|---|---|---|---|
| Administrador | ✅ | ✅ | ✅ |
| Coordenação | ✅ | ✅ | ✅ |
| RH | ✅ | ✅ | ✅ |
| Financeiro | ❌ | ✅ | ✅ |
| Comercial | ❌ | ✅ | ✅ |
| Enfermagem | ❌ | ❌ | ✅ |

Homologado formalmente em `HOMOLOGACAO-RBAC-001_RELATORIO_FINAL.md` (2026-08-02), com confirmação explícita do PO sobre os dois pontos que divergiam do texto do ticket de homologação (RH mantém gestão completa; Enfermagem não tem histórico) — ambos confirmados como corretos, não pendências.

---

## 3. O que foi eliminado definitivamente

- `pages/DocumentCenterPublicacoesPage.jsx` e seu teste — removidos do repositório.
- Rota `/documentos-central/publicacoes` — não é mais uma tela; é um redirect permanente para `/document-studio`.
- Entrada de menu "Publicações" (`lib/menuConfig.js`) — removida (não apenas ocultada condicionalmente, como na consolidação anterior).
- `ROUTE_ROLES['/documentos-central/publicacoes']` (`lib/roles.js`) — removida; a rota não tem mais RBAC próprio (é só um redirect).
- Mecanismo `hiddenWhenAlsoHas` (`Sidebar.jsx`) — código morto após a remoção acima (só existia para esconder condicionalmente o item "Publicações"), removido.
- Comentários de código que narravam o processo de migração em andamento ("DECISION-001 — ETAPA X", múltiplas camadas de "wave anterior fazia Y, esta wave faz Z") — condensados para o estado atual e seu porquê, sem a narrativa histórica passo a passo (preservada nos relatórios finais de cada wave, não no código).

## 4. O que foi confirmado como corretamente preservado (não é legado)

- Publisher, Registry, Projection, Document API (`lib/sdp/`, `lib/documentos-sdp/registry-persistencia`, `geracao-consumidor`, `publisher`) — nenhuma linha alterada em nenhuma das quatro waves desta consolidação.
- Coleções `sdp_templates`/`sdp_template_versoes`/`documentos_gerados`/`doc_historico`/`documentos_logicos` — vivas, motor atual.
- Coleções `templates`/`template_versoes` (registro legado, antecessor do Document Studio) — confirmadamente dormentes (zero consumidor em runtime), mantidas por decisão explícita do PO (ver `SDP_CLEANUP_001_CONSOLIDACAO.md` §4) até uma decisão futura sobre dado histórico; **não fazem parte do escopo desta limpeza** (são dado, não vestígio de código/navegação do fluxo Publicações).
- Rótulos "(legado)" em `lib/moduleRegistry.js`/`ResetSistemaDialog.jsx` para essas duas coleções — permanecem exatamente como estão: são identificação factual e permanente de uma coleção de dados legada, não uma nota de migração transitória.

---

## 5. Auditoria — resultado

Busca completa por vestígios do fluxo Publicações (rota, componente, item de menu, RBAC) no código-fonte de produção (`apps/web/src`, excluindo suítes de teste, que legitimamente referenciam o termo para provar sua ausência): **zero ocorrências ativas**. As únicas menções restantes ao termo "Publicações" em código de produção são comentários históricos explicando, em passado, que a tela foi removida — nenhuma trata "Publicações" como módulo existente ou dá qualquer instrução de compatibilidade temporária.

Ver (addendum) para o detalhamento de como o estado descrito naquele documento (visibilidade condicional via `hiddenWhenAlsoHas`) foi superado pela remoção física em DECISION-001.

---

## 6. Congelamento e governança futura

Este documento formaliza:

- **Migração encerrada.** Não existe mais trabalho de transição pendente entre "Publicações" e "Modelos" — a transição está concluída.
- **Consolidação encerrada.** Nomenclatura, navegação e RBAC do Document Studio estão unificados e auditados.
- **RBAC homologado.** Matriz completa validada com testes automatizados e confirmação do PO (`HOMOLOGACAO-RBAC-001_RELATORIO_FINAL.md`).
- **Document Studio estabilizado.** Uma única tela, um único fluxo, uma única arquitetura oficial.

> **Alterações futuras ao Document Studio (RBAC, navegação, capacidades por perfil, novas ações) deverão ser tratadas como evolução funcional — um novo ticket de produto, com sua própria análise de impacto — e não mais como continuação de uma migração.**

Este congelamento cobre exclusivamente a camada de apresentação/navegação/RBAC do Document Studio. Não encerra, altera nem antecipa o encerramento das fases de engine/DDS da SDP (`SDP_ENCERRAMENTO_OFICIAL.md`, escopo independente) nem qualquer decisão futura sobre as coleções legadas dormentes (`templates`/`template_versoes`, dado — não código/navegação).
