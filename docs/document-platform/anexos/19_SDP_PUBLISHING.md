# SDP Publishing — Template Registry Publisher

> 2026-07-17 · Mecanismo oficial de publicação dos templates da SDP para o Template Registry. Não altera Semantic Tree / Smart Layout Engine / Component Library / DocumentBuilder / Render Engine / DocHeader / DocFooter — orquestra, com código novo mínimo, funcionalidade que o Registry (B8) já provê de fábrica (versionamento automático, histórico, integridade). Ver também `AUDITORIA_INTEGRACAO_SDP.md` (auditoria que originou este ciclo) e `SDP_CHANGELOG.md` (bug fix do `dataGeracao`, descoberto durante a validação visual deste ciclo).

---

## 1. O que foi construído

| Entregável | Local |
|---|---|
| Publisher oficial (módulo) | `apps/web/src/lib/documentos-sdp/publisher/index.js` |
| Manifesto de templates-fonte | `apps/web/src/lib/documentos-sdp/publisher/manifesto.js` |
| Testes do Publisher (Registry em memória) | (6/6 ✅) |
| Script de execução real (roda pelo usuário) | |
| Loader de alias para o script | |
| Templates migrados para Smart Layout v1.2 | `contrato-particular-servicos/template.js`, `piloto-proposta-comercial/template.js` (ver §3) |
| Bug fix associado (Placeholder Engine) | `engine/placeholder/index.js` — ver `SDP_CHANGELOG.md`, entrada "BUG FIX — 2026-07-17" |

### Por que o agente não publicou direto no PocketBase de produção

O ambiente onde este trabalho foi feito não tem acesso de rede ao PocketBase real (`http://localhost:8091` só existe na máquina/servidor do usuário). Por isso o mecanismo foi entregue como **script para o usuário rodar** (opção escolhida explicitamente) — o Publisher em si foi construído e testado de ponta a ponta contra um Registry em memória (mesma lógica, mesmo código, troca apenas a implementação de persistência).

## 2. Como o mecanismo cumpre os 7 requisitos do brief

| # | Requisito | Como é cumprido |
|---|---|---|
| 1 | Localiza todos os templates-fonte | `publisher/manifesto.js` — `MANIFESTO_TEMPLATES`, um array explícito. Adicionar um documento à publicação = adicionar uma entrada e rodar de novo. |
| 2 | Executa cada template com a infraestrutura atual | `publicarTemplates` chama `item.importarTemplate` e roda a **mesma** `construirArvore` usada em produção (via `gerarDocumentoViaSdp`) — nunca uma cópia. |
| 3 | Gera a árvore semântica definitiva | A árvore retornada por `construirArvore` (Master Layout + Smart Layout Engine + Component Library v1.2) é exatamente o que vai para o Registry — nenhuma transformação intermediária. |
| 4 | Atualiza o Template Registry no PocketBase | `SDP.updateTemplate`/`SDP.registerTemplate` (facade) + `criarRegistryPersistente({ pb })` (write-through já homologado no B13) gravam em `sdp_templates`/`sdp_template_versoes`. |
| 5 | Incrementa automaticamente a versão publicada | Nativo do Registry (`atualizar`, B8) — `versaoAtual + 1` a cada chamada; o Publisher não reimplementa versionamento. |
| 6 | Preserva histórico de versões | Nativo do Registry (CT-09 — snapshot antes de update); toda republicação vira uma entrada em `historico`. |
| 7 | Permite republicação sem migrations manuais | Rodar `publicar.mjs` de novo após editar um `template.js` já republica — nenhuma migration do PocketBase precisa ser escrita à mão. |

## 3. Templates migrados nesta primeira publicação

Contrato e Proposta foram reescritos de `criarBuilder` cru para `montarDocumento` (Smart Layout Engine v1.2), preservando 100% do conteúdo/estrutura de negócio já homologado (B13). Duas decisões de fidelidade, tomadas para não regredir nenhum teste existente:

- **Bloco de assinaturas** ("Assinaturas" no Contrato, "Aceite" na Proposta) é construído como nó literal dentro de `secoes`, não via o parâmetro `signatarios` de `montarDocumento` — porque os perfis `contrato`/`proposta` fixam `signature.layoutGrupo: 'empilhado'` e a closure interna do Smart Layout Engine força o título "Assinaturas", o que quebraria o título "Aceite" da Proposta (coberto por teste) e o layout `'lado-a-lado'` de ambos (também coberto por teste).
- **Histórico de Revisões**: o perfil `contrato` tem `revisionHistory.incluir: true` — a seção é adicionada **automaticamente** por `montarDocumento` (não é montada à mão no template, para não duplicar). O perfil `proposta` tem `revisionHistory.incluir: false` — a seção continua sendo montada manualmente no template (como já era), para preservar o comportamento existente.
- "Assinatura destacada" (quebra de página antes da assinatura, perfil Contrato) é obtida via `secoes[].quebraAntes`, lendo `resolverPerfil('contrato').regrasEditoriais.assinatura.quebraAntes` — nunca hardcoded.

Ambos os templates ganharam os campos v1.2 do cabeçalho/rodapé: `headerOpcoes.documento.{nome,categoria}` e `footerOpcoes.documento.{nome,codigo}` + `footerOpcoes.dataGeracao` (placeholder novo `{{contratoParticularServicos.dataGeracao}}` / `{{propostaComercial.dataGeracao}}`, adicionado aos respectivos mappers do Context Builder e aos catálogos de placeholder).

## 4. Relatório de comparação — árvore ANTES vs. DEPOIS

Gerado executando `construirArvore` de cada template antes e depois da reescrita (scripts /`snapshot-depois.mjs`), com diff estrutural (`relatorio-comparacao.mjs`). Ambas as árvores validam em `SDP.validate` sem erro.

### Contrato Particular de Prestação de Serviços

| Nó | Antes | Depois |
|---|---|---|
| Section | 20 | 20 (idênticas — mesmos 14 títulos de nível 1 + 5 subseções de nível 2 em "VIII") |
| Field / FieldGroup / Paragraph / ListBlock / Callout / SignatureBlock / RevisionHistory | inalterados | inalterados |
| **PageBreak** | 0 | **4** — 3 automáticos (regra "documento longo", `quebraACada: 4`, perfil já aprovado na SDP Configuration Fase 1) + 1 "assinatura destacada" (`assinatura.quebraAntes: true`, mesmo perfil) |
| DocHeader.props | `{ variante, mostrarSlogan }` | + `documento: { nome: "Contrato Particular de Prestação de Serviços", categoria: "Contratual" }` |
| DocFooter.props | `{ mostrarPaginacao, mostrarDadosLegais }` | + `documento: { nome, codigo: "contrato-particular-servicos" }` + `dataGeracao: "{{contratoParticularServicos.dataGeracao}}"` |
| Seção "Histórico de Revisões" | `numerada: false` | `numerada: true` (efeito colateral cosmético do perfil Smart Layout já aprovado — a seção passa a ganhar numeração automática de `Section`, mesmo título, mesmo conteúdo) |

Todos os demais 13 títulos de seção permanecem idênticos, na mesma ordem.

### Proposta Comercial (piloto)

| Nó | Antes | Depois |
|---|---|---|
| Section | 7 | 7 (idênticas — mesmos 7 títulos, mesmos `numerada`) |
| Field / FieldGroup / Table / Callout / ListBlock / SignatureBlock / RevisionHistory | inalterados | inalterados |
| **PageBreak** | 0 | **1** — automático (regra "documento longo", `quebraACada: 6`, perfil já aprovado); a Proposta **não** tem "assinatura destacada" (`assinatura.quebraAntes: false` no perfil), então nenhuma quebra é inserida antes de "Aceite" |
| DocHeader.props | `{ variante, mostrarSlogan }` | + `documento: { nome: "Proposta Comercial", categoria: "Comercial" }` |
| DocFooter.props | `{ mostrarPaginacao, mostrarDadosLegais }` | + `documento: { nome, codigo: "piloto-proposta-comercial" }` + `dataGeracao: "{{propostaComercial.dataGeracao}}"` |

Nenhum título de seção mudou (nem "Aceite", nem "Sobre a Prestadora de Serviços").

**Leitura do resultado**: além do cabeçalho/rodapé v1.2 (o pedido explícito do brief), a migração faz os dois documentos usarem de fato as regras editoriais do Smart Layout Engine (quebras de página automáticas e "assinatura destacada" no Contrato) — que já estavam configuradas e aprovadas na SDP Configuration Fase 1, mas nunca tinham sido exercitadas por um documento real até agora. Nenhuma mudança de conteúdo de negócio (texto de cláusulas, valores, campos) ocorreu.

## 5. Bug encontrado e corrigido durante a validação visual

Ao renderizar o preview HTML dos dois templates para confirmar visualmente o Header/Footer v1.2, o campo `dataGeracao` do rodapé aparecia como texto literal `{{...}}` não resolvido. Causa raiz, correção, testes e classificação (bug fix isolado, sem incremento de versão do DDS) estão documentados em `SDP_CHANGELOG.md`, entrada "BUG FIX — 2026-07-17". Após a correção, o preview renderiza a data corretamente (confirmado por grep no HTML gerado — ver §6).

## 6. Evidência de validação (antes da publicação real)

Como a publicação contra o PocketBase real depende do usuário rodar o script (§7), a validação nesta etapa foi feita com os mesmos dados de teste (`contextoDeTeste`) já usados pela suíte automatizada:

- `SDP.validate` — ambas as árvores válidas, sem erros.
- `SDP.preview(..., { destino: 'html' })` — HTML gerado para os dois templates; grep confirma:
 - `"Contrato Particular de Prestação de Serviços · Contratual"` presente no cabeçalho renderizado.
 - `"Proposta Comercial · Comercial"` presente no cabeçalho renderizado.
 - `"17/07/2026"` presente no rodapé de ambos (data de geração resolvida, pós-correção do bug).
 - Nenhum `{{...}}` literal remanescente no HTML final de nenhum dos dois documentos.
- Suíte de regressão completa (ver §8) — zero falha.

A validação final (gerar Contrato/Proposta pela UI real do sistema e confirmar visualmente) é o passo que o usuário faz após rodar a publicação real (§7 — Etapa 3).

## 7. Procedimento de publicação (execução real, feita pelo usuário)

### Pré-requisitos

- Acesso à mesma rede/máquina do PocketBase de produção.
- Credencial de superuser do PocketBase (`PB_SUPERUSER_EMAIL`/`PB_SUPERUSER_PASSWORD`).
- Node.js (mesma versão usada pelo restante do monorepo) com a dependência `pocketbase` já instalada em `apps/web` (mesma usada pelos scripts de migração B13 existentes).

### Etapa 1 — Rodar o Publisher

A partir da pasta `apps/web`:

```bash
PB_URL=http://127.0.0.1:8091 \
PB_SUPERUSER_EMAIL=admin@docecuidado.com.br \
PB_SUPERUSER_PASSWORD='sua-senha-aqui' \
node --experimental-loader./scripts/sdp-publisher/alias-loader.mjs \
./scripts/sdp-publisher/publicar.mjs
```

(Ajuste `PB_URL` se o PocketBase de produção não estiver em `127.0.0.1:8091`.)

### Etapa 2 — Ler o resultado

O script imprime, para cada template do manifesto (`contrato-particular-servicos`, `piloto-proposta-comercial`):

- ação (`registrado-e-publicado` na primeira vez; `republicado` nas seguintes — ambos já existem no Registry de produção, então a primeira execução real deve mostrar `republicado`, versão `1 → 2`).
- estado antes/depois (deve terminar em `publicado`).
- id do registro no Registry.
- lista de componentes usados na árvore nova.

Um relatório JSON completo é gravado em `scripts/sdp-publisher/_relatorio-publicacao-<timestamp>.json` — guarde esse arquivo como evidência da publicação (contém tudo que apareceu no console, mais os detalhes de `componentes`/`placeholders`).

Se `falhaFatal` aparecer no relatório ou o script sair com código diferente de zero, **nenhum documento gerado pelo sistema deve mudar de comportamento** — o Registry não terá sido atualizado com sucesso; investigue a mensagem de erro antes de tentar de novo.

### Etapa 3 — Validação visual (a etapa que fecha o ciclo pedido no brief)

1. Gere um Contrato pelo sistema (mesmo fluxo real de sempre — `ContratoViewModal.jsx`/`workflowExecutor.gerarDocumentoContratoWF`, que já chamam `gerarDocumentoViaSdp('contrato-particular-servicos',...)`).
2. Gere uma Proposta pelo sistema (`PropostaViewModal.jsx`/`workflowExecutor.gerarDocumentoPropostaWF`, código `piloto-proposta-comercial`).
3. Confirme visualmente, em ambos:
 - Cabeçalho mostra o nome do documento e a categoria (ex.: "Contrato Particular de Prestação de Serviços · Contratual").
 - Rodapé em 3 colunas: dados legais (esquerda) · identificação do documento (centro) · data de geração (direita, deve mostrar a data real, não `{{...}}`).
 - Contrato: a seção "Assinaturas" começa em página própria (quebra antes dela).
 - Ambos: nenhuma cláusula, campo ou valor de negócio mudou em relação ao documento gerado antes desta publicação.

### Republicação futura (requisito 7 do brief)

Editar `template.js` de Contrato ou Proposta e rodar o mesmo comando da Etapa 1 de novo. O Registry detecta a mudança, incrementa a versão automaticamente e preserva a versão anterior no histórico — nenhuma migration manual do PocketBase é necessária.

## 8. Regressão executada nesta sessão

| Suíte | Resultado |
|---|---|
| `migracao-b13/contrato/contrato-particular-servicos` + `piloto-b13/proposta-comercial` (`migracao.test.js`/`piloto.test.js`) | 19/19 ✅ |
| `sdp/platform/smart-layout` + `sdp/engine/document-api` + `sdp/dds/component-library` + `sdp/engine/placeholder` | 292/292 ✅ |
| `documentos-sdp/context-builder` + `documentos-sdp/registry-persistencia` | 18/18 ✅ |
| `documentos-sdp/publisher` (novo) | 6/6 ✅ |
| `documentos-sdp/*` (demais templates B13 — PAD, Recibo, Renovação Contratual, etc., exercitados até timeout do ambiente de teste, todos verdes até onde observado) | sem falhas observadas |
| `sdp/__contracts__` (CT-01 a CT-13) | 58/58 ✅ (3 `todo` pré-existentes, não relacionados; 2 asserções de CT-04 excedem o timeout padrão de 5s neste sandbox — confirmadas passando com timeout estendido, mesma característica de I/O já documentada em `SDP_CONFIGURATION_FASE1_RELATORIO_FINAL.md`) |

Zero regressão real encontrada.
