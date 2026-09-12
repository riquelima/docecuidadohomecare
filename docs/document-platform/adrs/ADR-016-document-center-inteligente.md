# ADR-016 — Document Center Inteligente (Fase 3)

> 2026-07-19 · Status: **Proposta — aguardando aprovação** (nenhuma cláusula desta ADR está em vigor até aprovação explícita). Numeração seguinte a ADR-015 (Document Studio). Visão funcional completa em `FASE_3_DOCUMENT_CENTER_INTELIGENTE.md` — esta ADR registra apenas as decisões arquiteturais vinculantes, sem repetir a visão funcional. **Nenhuma linha de código, migration ou collection foi criada por esta ADR.**
>
> Cláusulas afetadas: nenhuma cláusula de ADR-014 ou ADR-015 é alterada. O Plano B/Artefato (ADR-014 D-03), o write-path (Hardening B-10) e a separação Templates×Documentos (ADR-014 D-02, ADR-015 D-02) são **respeitados**, não modificados.

## Contexto

O Sprint Técnico 2 (B-10) fechou a fundação estrutural do Documento Lógico (identidade, versionamento 1:1, Tags, Favoritos, RBAC de `comercial`). Com essa fundação estável, o Document Center passa a ter dado suficiente para oferecer organização, busca e navegação inteligentes — capacidade que o próprio `DOCUMENT_CENTER_BPS.md` (§9 Busca) já previa, mas marcava como indisponível por falta de metadado estruturado. Esta ADR decide como essa camada de metadado e busca se organiza, sem tocar a base já congelada.

## Problema

Sem uma decisão explícita sobre (a) onde mora cada nova dimensão de metadado, (b) se ela é escrita ou computada, e (c) como se relaciona com conceitos que já existem sob nomes parecidos (Publicações de Template vs. Status de Documento Lógico) — qualquer implementação futura corre o risco de: duplicar a taxonomia já existente (`categorias_documento`), reintroduzir o mesmo tipo de gap de dado não-estruturado já documentado (`dados_snapshot._meta.motor`), ou confundir dois conceitos de "publicado" que pertencem a planos de estado diferentes (ADR-014 D-03).

## Decisão

Adota-se o **Document Center Inteligente** como uma camada de metadado, busca e navegação **read-side**, sem nova máquina de estados e sem nova arquitetura de permissões, formalizada nas decisões abaixo.

**D-01 — Metadado estruturado é propriedade da identidade lógica, não da versão.** As dimensões Tipo, Origem e Status (categoria de metadado nova desta fase) pertencem a `documentos_logicos`, nunca a cada `documentos_gerados` individual — porque não variam entre versões de uma mesma identidade (ADR-014 D-05/D-06). Nenhuma dimensão desta fase duplica dado por versão.

**D-02 — Sem taxonomia paralela.** A dimensão "Categoria" continua sendo, exclusivamente, a taxonomia compartilhada `categorias_documento` já existente (ADR-014 D-09) — o Center não cria nem cria segunda tabela de categorias. "Tipo" (Contrato/Proposta/POP/etc.) é uma dimensão nova e ortogonal a "Categoria" (área de negócio) — as duas nunca se fundem em um único campo.

**D-03 — Valor de metadado é sempre derivado na criação, nunca editável livremente.** `tipo` deriva de `template_id` (mapeamento Template→Tipo mantido pelo Center); `origem` deriva do motor que gerou o documento (`_meta.motor`); nenhum dos dois é um campo de texto livre nem editável arbitrariamente pela UI depois de criado — mitiga a classe de risco já vista no gap de `dados_snapshot` (R-02/R-06 da matriz de riscos).

**D-04 — "Status" (metadado de produto) é disjunto do Plano B/Artefato.** A dimensão "Status" (rascunho/ativo/publicado/arquivado/revogado) é uma **projeção de leitura** sobre o Plano B/Artefato (ADR-014 D-03) e sobre o `status` de negócio por tipo (BPS §6.2) — nunca uma nova máquina de estados, nunca uma transição escrita diretamente. A máquina de estados do Artefato (Gerado/Substituído/Arquivado + Bloqueado) permanece a única fonte de verdade sobre o ciclo de vida do artefato; "Status" apenas a lê e a combina com o `status` de negócio para fins de busca/painel.

**D-05 — Nenhuma sobreposição com o Plano A/Template.** O termo "Publicado" da dimensão Status (D-04) refere-se exclusivamente ao Documento Lógico (instância de negócio), nunca ao estado de publicação de um Template (Plano A, ADR-014 D-03 / ADR-015 D-03). Essa distinção deve ser resolvida por nomenclatura de produto antes de qualquer implementação (pendência registrada, não decidida por esta ADR) — nenhum código desta fase deve reaproveitar a tela "Publicações" existente para exibir Status de Documento Lógico.

**D-06 — Busca Global é extensão aditiva do mecanismo de filtro já existente.** A Pesquisa Global usa exclusivamente o operador `~` (LIKE) já suportado pelo PocketBase, combinando múltiplos campos por disjunção (`||`), dentro da mesma função `montarFiltro`/`listarDocumentosCentro` já existente — nenhum motor de busca novo (FTS, Elasticsearch, Meilisearch) é adotado por esta ADR. Paginação obrigatória (DoD-06 do BPS) é reafirmada, nunca contornada.

**D-07 — Timeline documental é agrupamento por entidade compartilhada, não uma nova relação de negócio.** Na ausência de um vínculo estruturado documento-a-documento (não confirmado existir), a Timeline agrupa `documentos_gerados` pela mesma entidade vinculada (`contrato_id`/`paciente_id`), ordenados cronologicamente — não representa, nem a UI deve sugerir, uma cadeia de sucessão de negócio verificada (Proposta→Contrato→Aditivo) enquanto esse vínculo não existir estruturalmente.

**D-08 — Nenhuma dimensão desta fase introduz nova arquitetura de permissões.** RBAC de leitura/filtro/busca reusa integralmente `ROUTE_ROLES`/`roles.js` já existentes (mesmo princípio de ADR-014 D-10 e ADR-015 D-11) — nenhuma permissão nova por dimensão de metadado.

**D-09 — Gaps de relacionamento não confirmados ficam bloqueados, não inferidos.** Onde um relacionamento estruturado (Cliente, Proposta, Workflow) não foi confirmado como campo existente, o filtro/dimensão correspondente permanece indisponível na UI ("em breve") até confirmação ou migration — nunca implementado por inferência frágil sobre `dados_snapshot` (mesma classe de dívida técnica do gap D-001 já documentado em `documentCenterService.js`).

## Consequências

- **Nenhum risco ao Sprint B-10.** Todas as decisões acima são read-side; a máquina de estados do Artefato, o write-path e o Documento Lógico permanecem exatamente como o Hardening B-10 os deixou.
- **Taxonomia única, sem duplicação.** D-02 fecha, por regra, o risco de o Center um dia manter uma segunda lista de categorias divergente de `categorias_documento`.
- **Ambiguidade "Publicado" tratada por escrito, não silenciada.** D-04/D-05 nomeiam explicitamente a colisão com "Publicações" e a deixam como pendência de nomenclatura a resolver antes da implementação — em vez de deixar a ambiguidade implícita até virar bug de UX.
- **Busca e Timeline com expectativa correta.** D-06 e D-07 impedem que a implementação futura prometa (ranking de busca, cadeia de negócio verificada) o que o dado atual não sustenta.
- **Extensibilidade sem nova migration imediata.** Boa parte da Fase 3.3 (filtros por Paciente, Contrato, Responsável, Período, Versão) pode avançar usando exclusivamente o que já existe hoje em `montarFiltro`, sem esperar por nenhuma das migrations futuras mencionadas em D-01/D-03.

## Alternativas descartadas

1. **Guardar Tipo/Origem/Status em cada `documentos_gerados` (por versão).** Descartada (D-01): duplicaria um valor que não muda entre versões da mesma identidade lógica, reintroduzindo o tipo de inconsistência que o próprio Documento Lógico foi criado para eliminar.
2. **Fundir "Tipo" dentro de `categorias_documento`.** Descartada (D-02): misturaria duas taxonomias com propósitos diferentes (área de negócio vs. espécie de documento), quebrando o princípio "taxonomia compartilhada, não duplicada" da ADR-014 D-09.
3. **Adotar um motor de busca full-text (FTS5/Elasticsearch/Meilisearch) diretamente nesta fase.** Descartada (D-06): nenhuma dessas infraestruturas existe hoje no projeto; introduzi-la é uma decisão de produto/infraestrutura maior, mapeada como opção futura não default, não decidida por esta ADR.
4. **Inferir Cliente/Proposta/Workflow por parsing best-effort de `dados_snapshot` para "destravar" os filtros mais cedo.** Descartada (D-09): repete a mesma causa-raiz do gap D-001 já documentado — dado não-estruturado tratado como se fosse estruturado é a origem do problema, não a solução.
5. **Reaproveitar a tela "Publicações" existente para também exibir o Status do Documento Lógico.** Descartada (D-05): colapsaria dois planos de estado que a ADR-014 D-03 definiu como propositalmente distintos (Template × Documento).

## Compatibilidade

**Com a ADR-014 (Document Center).** Respeita D-02 (separação de catálogos), D-03 (três planos de estado — nenhum plano novo é criado, apenas uma projeção de leitura sobre os existentes), D-05/D-06 (versionamento e idempotência do Documento Lógico, intocados), D-09 (taxonomia compartilhada, reafirmada por D-02 desta ADR), D-10 (RBAC pelo mecanismo existente, reafirmado por D-08).

**Com a ADR-015 (Document Studio).** A fronteira Templates×Documentos (D-02 da ADR-015) é preservada — "Publicações" continua sendo leitura do Plano A/Template; esta ADR apenas nomeia, por escrito, o risco de confundi-la com o novo "Status" de Documento Lógico (D-05).

**Com o Hardening B-10 (Documento Lógico, write-path, RBAC de `comercial`).** Nenhuma cláusula do B-10 é alterada; D-01/D-03 desta ADR dependem estruturalmente de `documentos_logicos` e do write-path já existentes, sem modificá-los.

**Com `DOCUMENT_CENTER_BPS.md` (§8 Navegação, §9 Busca).** Esta ADR formaliza arquiteturalmente o que aquele BPS já previa como pendente ("filtros dependentes de dado inexistente") — não introduz um escopo funcional novo além do que o BPS já registrava como backlog aprovado (Fase 3: B-09/B-10/B-11, já concluída) e sua extensão natural.
