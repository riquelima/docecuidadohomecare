# 17 — SMART LAYOUT ENGINE · Camada de Composição entre Master Layout e Templates

> 2026-07-17 · **DDS-2 Sprint 2**. Especificação + implementação (`apps/web/src/lib/sdp/platform/smart-layout/index.js`). Cláusulas: SC-ARQ-01 (módulo de plataforma), SC-CMP-01/02 (reaproveita a Component Library v1.1 sem alterá-la), SC-DS-03 (zero valor visual — módulo é 100% seleção/ordem/regra editorial), SC-ARQ-02/CT-04 (consumo externo só via fachada `@/lib/sdp`).

---

## 1. Papel

Entre o Master Layout (geometria única de página — `dds/master-layout`) e os Templates (conteúdo de negócio registrado no Template Registry — `platform/template-registry`) existia uma lacuna deliberada: nenhum dos dois sabe o que é um "Contrato" ou uma "Proposta" (SC-CMP-02 — nenhum componente conhece documento específico). Até esta sprint, essa lacuna era preenchida à mão, arquivo a arquivo, por quem escrevia cada template em `lib/documentos-sdp/*` — cada sentinela (Ata, Contrato, Proposta, PAD, Recibo) decidindo por conta própria, dentro do seu `template.js`, a ordem de `Header`/`Cover`/`Section`/`Signature`/`RevisionHistory` e onde inserir `PageBreak`.

O Smart Layout Engine formaliza essa decisão como **perfis de layout declarativos**, um por categoria documental, e expõe uma função (`montarDocumento`) que aplica o perfil escolhido usando **exclusivamente** o `DocumentBuilder` já congelado (`04_DOCUMENT_API.md` §2) e o mecanismo de nó literal já em uso pelos 5 sentinelas (`builder.anexar()`, mesmo padrão de `lib/documentos-sdp/contrato/template.js`). Nenhuma operação nova no Builder, nenhum nó novo na árvore semântica, nenhum token novo, nenhuma aparência nova — apenas **orquestração** do que já existe (os 19 componentes da Component Library v1.1, `05_COMPONENT_LIBRARY.md`).

## 2. O que este módulo nunca faz

1. Nunca define aparência — isso continua exclusivo da Component Library (B4).
2. Nunca resolve marca ou placeholder — isso continua com a Brand Layer/Placeholder Engine.
3. Nunca persiste nem altera um template já registrado — `montarDocumento()` apenas **produz** uma árvore semântica; se o chamador quiser registrá-la, chama `registrarTemplate()` normalmente (Template Registry intocado).
4. Nunca inventa conteúdo de negócio — todo texto/dado de seção vem do chamador (`secoes[].conteudo`, `metadados`, `aprovadores`, etc.); este módulo decide apenas **estrutura, ordem e regra editorial**.
5. Nunca altera a árvore semântica (`node-types.js`), a Validation ou o Document Engine — consome-os como estão, congelados desde a DDS v1.0/v1.1.

## 3. Perfis de layout por categoria (critério de aceite)

Seis perfis, um por categoria documental pedida no brief (`CATEGORIAS_SMART_LAYOUT`): `contrato`, `proposta`, `pad`, `recibo`, `declaracao`, `aditivo`. Cada perfil declara **quais** dos componentes fechamento/identidade (Cover, MetadataBar, Watermark, ConfidentialityBanner, ApprovalBlock, RevisionHistory) se aplicam e **como** o conteúdo é composto editorialmente.

| Categoria | Cover | MetadataBar | Watermark | ConfidentialityBanner | ApprovalBlock | RevisionHistory | Posição da assinatura | Anexos |
|---|---|---|---|---|---|---|---|---|
| **Contrato** | opcional | sim | sim | sim | sim | sim | fim do documento | sim |
| **Proposta** | sim (capa comercial) | sim | não | não | não | não | fim do documento | sim |
| **PAD** | não | sim | não | sim | sim | sim | **após aprovação** | sim |
| **Recibo** | não | não | não | não | não | não | fim do documento | não |
| **Declaração** | não | sim | sim | não | não | não | fim do documento | não |
| **Aditivo** | não | sim | sim | sim | sim | sim | fim do documento | sim |

Justificativa por categoria:

- **Contrato**: `Watermark` (estado "rascunho") é o único caso em que o perfil trata o componente como parte estrutural esperada — uma minuta de contrato não deve circular sem essa sinalização (mesma decisão de negócio já registrada em `ADR-012`/`MATRIZ_SENTINELA`). `Cover` fica opcional — um contrato particular não exige capa comercial (`05_COMPONENT_LIBRARY.md` §2.7).
- **Proposta**: `Cover` é o elemento central (capa comercial obrigatória por natureza do documento); nenhum componente de conformidade/aprovação se aplica — Proposta não é documento de workflow interno.
- **PAD**: único perfil com `signature.posicao: 'apos-aprovacao'` — a aprovação clínica (enfermagem/coordenação) deve ficar visualmente adjacente à assinatura do responsável técnico, não separada por um Histórico de Revisões no meio. `ConfidentialityBanner` é tratado como parte estrutural esperada — dado de saúde do paciente (LGPD).
- **Recibo**: perfil deliberadamente mínimo — nenhum componente de identidade/workflow, nunca `Cover`/`PageBreak`/anexos, para preservar a regra de negócio já homologada (CT-11, SC-GLD-03: "Recibo — documento CURTO de página única, sem Cover/PageBreak").
- **Declaração**: perfil simples — `MetadataBar` (rastreabilidade) e `Watermark` (útil para declarações emitidas em rascunho antes da via final), sem workflow de aprovação nem anexos (declarações não costumam ter anexos por definição documental).
- **Aditivo**: tratado como uma extensão leve do perfil de Contrato — herda `Watermark`/`ApprovalBlock`/`RevisionHistory`/anexos (um aditivo referencia o contrato original e frequentemente anexa documentação de suporte), mas sem `Cover` (aditivos não têm capa própria).

## 4. Regras editoriais

Três regras editoriais parametrizáveis por perfil, todas aplicadas em `montarDocumento()` sem tocar o conteúdo fornecido pelo chamador:

1. **Quebra de página automática para documento longo** (`regrasEditoriais.documentoLongo.quebraACada`): a cada N seções de conteúdo (N por perfil — 4 para Contrato/PAD/Aditivo, 6 para Proposta, 8 para Declaração, `null` — nunca — para Recibo), o Smart Layout insere um `PageBreak` automaticamente antes da seção seguinte, além de qualquer `quebraAntes: true` explícito que o chamador tenha marcado numa seção específica. `PageBreak`s consecutivos colapsam nativamente (`DocumentBuilder.PageBreak()`, 04 §2.9) — nenhuma duplicação possível.
2. **Tratamento de tabela extensa** (`regrasEditoriais.tabelaExtensa`): toda `Table` de conteúdo fornecida pelo chamador com `linhas` literal (array) maior que o limite do perfil (12 para Recibo/Declaração, 10 para Contrato/Proposta/Aditivo, 8 para PAD — tabelas clínicas costumam ser as mais densas) recebe automaticamente `variante: 'zebrada'` (ou `'padrao'` para Recibo/Declaração), **a menos que o chamador já tenha definido uma variante explícita** — nesse caso a escolha do chamador prevalece sempre.
3. **Anexos** (`regrasEditoriais.anexos`): quando o perfil permite (`estrutura.anexos.permitido`) e o chamador fornece `anexos` (lista de `{ titulo, conteudo }`), o Smart Layout insere um `PageBreak` seguido de uma `Section` de nível 1 com o título padrão do perfil (`"Anexos"`, `"Anexos Clínicos"` no PAD, `"Anexos do Aditivo"` no Aditivo), contendo cada anexo como subseção de nível 2.

Posicionamento de assinatura é a quarta regra editorial, coberta na tabela da seção 3 (`signature.posicao`).

## 5. Contrato da função `montarDocumento`

```js
import { montarDocumento } from '@/lib/sdp'; // via fachada única (SC-ARQ-02 · CT-04)

const arvore = montarDocumento('contrato', {
 template: 'contrato-prestacao-servicos',
 metadados: { codigo: 'CT-2026-001', versao: '1.0', categoria: 'Contratual' },
 watermarkTexto: 'rascunho',
 secoes: [
 { titulo: 'Objeto', conteudo: [{ tipo: 'Paragraph', props: { conteudo: '...' } }] },
 //... demais seções, construídas pelo chamador exatamente como hoje
 ],
 aprovadores: [{ nome: '{{responsavel.nome}}', papel: 'Jurídico', status: 'aprovado' }],
 signatarios: '{{contrato.signatarios}}',
 anexos: [{ titulo: 'Anexo I — Termo de Ciência', conteudo: [...] }],
});
// arvore é uma árvore semântica válida e imutável — segue o mesmo caminho de
// sempre (registrarTemplate → publicarTemplate → gerarDocumento → imprimir/exportar).
```

Fail-closed: `resolverPerfil()` rejeita categoria fora do domínio (`ERR_SMART_LAYOUT_CATEGORIA_DESCONHECIDA`); `montarDocumento()` rejeita dado fornecido para um componente que o perfil da categoria não admite (`ERR_SMART_LAYOUT_COMPONENTE_NAO_PERMITIDO`) — por exemplo, fornecer `watermarkTexto` para `'proposta'` (perfil não admite `Watermark`) falha explicitamente em vez de ser silenciosamente ignorado.

## 6. Ordem estrutural produzida

Independentemente da categoria, `montarDocumento()` sempre produz a árvore na seguinte ordem (componentes ausentes do perfil/sem dado fornecido são simplesmente omitidos, sem afetar os demais):

`DocHeader → Cover? → MetadataBar? → Watermark? → ConfidentialityBanner? → [Sections do chamador, com PageBreak conforme regra editorial] → Section "Aprovação" (ApprovalBlock)? → Section "Assinaturas" (SignatureBlock)? → Section "Histórico de Revisões" (RevisionHistory)? → Section "Anexos" (com PageBreak antes)? → DocFooter`

(a posição relativa de "Aprovação"/"Assinaturas"/"Histórico" é invertida para PAD, conforme `signature.posicao: 'apos-aprovacao'` — seção 3/4).

`Cover`, quando presente, é sempre o primeiro nó de **conteúdo** (excluindo `DocHeader`/`DocFooter`) — restrição estrutural já existente da própria Component Library (`ERR_ARVORE_COVER_POSICAO`, `05_COMPONENT_LIBRARY.md` §2.7), respeitada automaticamente pela ordem acima. `MetadataBar`/`Watermark`/`ConfidentialityBanner` são nós de raiz (irmãos de `DocHeader`/`DocFooter`/`Cover` — não estão em `CONTEUDO_DE_SECAO`), por isso só podem ser anexados antes de qualquer `Section` ser aberta — é exatamente o que a ordem acima garante.

## 7. Fronteira e consumo

Módulo interno da SDP, camada `platform` (par de `template-registry`/`print-engine`/`export-engine`). Reexportado pela Document API (`engine/document-api/index.js`) e pela fachada pública (`sdp/index.js` — `montarDocumento`, `resolverPerfil`, `CATEGORIAS_SMART_LAYOUT`, `PERFIS_LAYOUT`; agrupamento ergonômico `SDP.buildDocumentFromLayout`/`SDP.smartLayoutProfile`). Consumo externo (`lib/documentos-sdp/*`, futuro Document Studio) somente via `@/lib/sdp` — import direto de `platform/smart-layout` fora da SDP é violação de SC-ARQ-02, coberta pelo CT-04 já existente (o teste varre exatamente os caminhos `lib/sdp/(engine|dds|platform)/`).

## 8. Testes

`platform/smart-layout/index.test.js` cobre: os 6 perfis produzindo árvore estruturalmente válida (`validarArvore`); posição do `Cover` como primeiro conteúdo; `MetadataBar`/`Watermark`/`ConfidentialityBanner` como nós de raiz únicos (`maxPorDocumento: 1`, herdado da Validation); quebra de página automática por documento longo; aplicação/preservação de variante de tabela extensa; posicionamento de assinatura padrão vs. `apos-aprovacao` (PAD); anexos com `PageBreak` + subseções; ambos os fail-closed (categoria desconhecida, componente não permitido pelo perfil). Suíte completa `__contracts__` (CT-01 a CT-13 + harness) reexecutada sem alteração — zero regressão, pois nenhum arquivo de `engine/dds` foi tocado nesta sprint.
