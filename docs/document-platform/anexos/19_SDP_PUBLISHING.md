# SDP Publishing — Template Registry Publisher

> 2026-07-17 · Mecanismo oficial de publicação dos templates da SDP para o Template Registry. Não altera Semantic Tree / Smart Layout Engine / Component Library / DocumentBuilder / Render Engine / DocHeader / DocFooter — orquestra, com código novo mínimo, funcionalidade que o Registry (B8) já provê de fábrica (versionamento automático, histórico, integridade). Ver também `AUDITORIA_INTEGRACAO_SDP.md` (auditoria que originou este ciclo) e `SDP_CHANGELOG.md` (bug fix do `dataGeracao`, descoberto durante a validação visual deste ciclo).

---

## 1. As peças

| Peça | Local |
|---|---|
| Publisher oficial (módulo) | `apps/web/src/lib/documentos-sdp/publisher/index.js` |
| Manifesto de templates-fonte | `apps/web/src/lib/documentos-sdp/publisher/manifesto.js` |
| Templates migrados para Smart Layout v1.2 | `contrato-particular-servicos/template.js`, `piloto-proposta-comercial/template.js` (ver §3) |
| Bug fix associado (Placeholder Engine) | `engine/placeholder/index.js` — ver `SDP_CHANGELOG.md`, entrada "BUG FIX — 2026-07-17" |

### Por que o agente não publicou direto no PocketBase de produção

O ambiente onde este trabalho foi feito não tem acesso de rede ao PocketBase real (`http://localhost:8091` só existe na máquina/servidor do usuário). Por isso o mecanismo foi entregue como **script para o usuário rodar** (opção escolhida explicitamente) — o Publisher em si foi construído e testado de ponta a ponta contra um Registry em memória (mesma lógica, mesmo código, troca apenas a implementação de persistência).

## 2. O que o mecanismo garante

| # | Requisito | Como é cumprido |
|---|---|---|
| 1 | Localiza todos os templates-fonte | `publisher/manifesto.js` — `MANIFESTO_TEMPLATES`, um array explícito. Adicionar um documento à publicação = adicionar uma entrada e rodar de novo. |
| 2 | Executa cada template com a infraestrutura atual | `publicarTemplates` chama `item.importarTemplate` e roda a **mesma** `construirArvore` usada em produção (via `gerarDocumentoViaSdp`) — nunca uma cópia. |
| 3 | Gera a árvore semântica definitiva | A árvore retornada por `construirArvore` (Master Layout + Smart Layout Engine + Component Library v1.2) é exatamente o que vai para o Registry — nenhuma transformação intermediária. |
| 4 | Atualiza o Template Registry no PocketBase | `SDP.updateTemplate`/`SDP.registerTemplate` (facade) + `criarRegistryPersistente({ pb })` (write-through já homologado no B13) gravam em `sdp_templates`/`sdp_template_versoes`. |
| 5 | Incrementa automaticamente a versão publicada | Nativo do Registry (`atualizar`, B8) — `versaoAtual + 1` a cada chamada; o Publisher não reimplementa versionamento. |
| 6 | Preserva histórico de versões | Nativo do Registry (CT-09 — snapshot antes de update); toda republicação vira uma entrada em `historico`. |
| 7 | Permite republicação sem migrations manuais | Rodar `publicar.mjs` de novo após editar um `template.js` já republica — nenhuma migration do PocketBase precisa ser escrita à mão. |

## 3. Templates que o manifesto publica

Contrato e Proposta foram reescritos de `criarBuilder` cru para `montarDocumento` (Smart Layout Engine v1.2), preservando 100% do conteúdo/estrutura de negócio já homologado (B13). Duas decisões de fidelidade, tomadas para não regredir nenhum teste existente:

- **Bloco de assinaturas** ("Assinaturas" no Contrato, "Aceite" na Proposta) é construído como nó literal dentro de `secoes`, não via o parâmetro `signatarios` de `montarDocumento` — porque os perfis `contrato`/`proposta` fixam `signature.layoutGrupo: 'empilhado'` e a closure interna do Smart Layout Engine força o título "Assinaturas", o que quebraria o título "Aceite" da Proposta (coberto por teste) e o layout `'lado-a-lado'` de ambos (também coberto por teste).
- **Histórico de Revisões**: o perfil `contrato` tem `revisionHistory.incluir: true` — a seção é adicionada **automaticamente** por `montarDocumento` (não é montada à mão no template, para não duplicar). O perfil `proposta` tem `revisionHistory.incluir: false` — a seção continua sendo montada manualmente no template (como já era), para preservar o comportamento existente.
- "Assinatura destacada" (quebra de página antes da assinatura, perfil Contrato) é obtida via `secoes[].quebraAntes`, lendo `resolverPerfil('contrato').regrasEditoriais.assinatura.quebraAntes` — nunca hardcoded.

Ambos os templates ganharam os campos v1.2 do cabeçalho/rodapé: `headerOpcoes.documento.{nome,categoria}` e `footerOpcoes.documento.{nome,codigo}` + `footerOpcoes.dataGeracao` (placeholder novo `{{contratoParticularServicos.dataGeracao}}` / `{{propostaComercial.dataGeracao}}`, adicionado aos respectivos mappers do Context Builder e aos catálogos de placeholder).

## 4. Procedimento de publicação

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

### Etapa 3 — Validação visual

1. Gere um Contrato pelo sistema (mesmo fluxo real de sempre — `ContratoViewModal.jsx`/`workflowExecutor.gerarDocumentoContratoWF`, que já chamam `gerarDocumentoViaSdp('contrato-particular-servicos',...)`).
2. Gere uma Proposta pelo sistema (`PropostaViewModal.jsx`/`workflowExecutor.gerarDocumentoPropostaWF`, código `piloto-proposta-comercial`).
3. Confirme visualmente, em ambos:
 - Cabeçalho mostra o nome do documento e a categoria (ex.: "Contrato Particular de Prestação de Serviços · Contratual").
 - Rodapé em 3 colunas: dados legais (esquerda) · identificação do documento (centro) · data de geração (direita, deve mostrar a data real, não `{{...}}`).
 - Contrato: a seção "Assinaturas" começa em página própria (quebra antes dela).
 - Ambos: nenhuma cláusula, campo ou valor de negócio mudou em relação ao documento gerado antes desta publicação.

### Republicação

Editar `template.js` de Contrato ou Proposta e rodar o mesmo comando da Etapa 1 de novo. O Registry detecta a mudança, incrementa a versão automaticamente e preserva a versão anterior no histórico — nenhuma migration manual do PocketBase é necessária.
