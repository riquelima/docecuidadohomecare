# Document Center — Definition of Done

> **Formalização (Baseline SDP-4 congelada, 2026-07-18):** decisões arquiteturais em **[ADR-014 — Document Center](../adrs/ADR-014-document-center.md)**; visão funcional (responsabilidades, três planos, máquina de estados, RBAC, navegação, busca, integrações, backlog, critérios de aceite) em **[DOCUMENT_CENTER_BPS.md](DOCUMENT_CENTER_BPS.md)**. Este checklist de DoD permanece o filtro final de conclusão de cada Sprint do módulo.

> 2026-07-17 · Checklist de governança para qualquer Sprint deste módulo, daqui em diante — inclusive se implementada em partes, por pessoas diferentes, ou ao longo de vários ciclos. Nenhum item aqui exige leitura do documento completo (`DOCUMENT_CENTER_SPEC.md`) para ser aplicado, mas toda referência abaixo aponta para lá. Vale a partir do início da Sprint 1 do módulo — ou seja, **após** a Baseline SDP v1.2 estar homologada (`19_SDP_PUBLISHING.md`, Gates 1-5).

Uma tela/funcionalidade do Document Center só é considerada **pronta** quando os 7 blocos abaixo estiverem marcados.

---

## DoD-01 — UX

- [ ] Segue os 8 Princípios de UX (`DOCUMENT_CENTER_SPEC.md` §1, UX-01 a UX-08) — em especial UX-02 (preview antes de exportar) e UX-06 (preview é a tela principal, a lista é só navegação).
- [ ] Nenhum texto, rótulo, tooltip ou mensagem de erro menciona SDP, Publisher, Registry, Smart Layout ou Component Library (UX-08). "Modelo"/"versão do modelo" é o vocabulário de negócio permitido (§5, nota de reconciliação).
- [ ] Ações contextuais mantêm a hierarquia primária/secundária definida (UX-05): Visualizar/Exportar PDF/Exportar Word sempre em destaque; Imprimir/Duplicar/Compartilhar/Histórico um nível abaixo, no mesmo local — nunca em sub-tela separada.
- [ ] Todo documento exibido mostra identidade completa (UX-03): nome, versão do modelo, data, situação.

## DoD-02 — Plataforma (linha vermelha)

- [ ] Não altera Semantic Tree, Smart Layout Engine, Component Library, DocumentBuilder, Render Engine, Placeholder Engine ou Template Registry.
- [ ] Não altera o Publisher oficial (`documentos-sdp/publisher/`).
- [ ] Não cria um segundo caminho de publicação de template — publicar/atualizar template continua exclusivo do Document Studio/Publisher (ADR-DC-02, ADR-DC-06).
- [ ] Não toca no DocumentEngine legado nem nos 5 consumidores aceitos (`B13_ENCERRAMENTO.md`).
- [ ] Qualquer necessidade que pareça exigir um dos itens acima é primeiro um ponto de discussão, não uma implementação — mesma disciplina já usada em toda a SDP (analisar → causa raiz → propor → aprovar → só então alterar).

## DoD-03 — Funcional

Toda tela nova, quando aplicável ao seu contexto, cobre:

- [ ] Preview do documento (não apenas lista/formulário sem visualização).
- [ ] Exportação (PDF sempre; Word com aviso de limitação visível, nunca escondido — §2, jornada "Exportar Word").
- [ ] Estado de erro explícito e em linguagem de negócio (ex.: campo obrigatório faltando — nunca o código do erro cru, ver §6).
- [ ] Estado vazio com ação de saída (ex.: "Gerar o primeiro documento").
- [ ] Estado de carregamento (skeleton/spinner).
- [ ] Comportamento correto por papel, conforme a matriz de permissões (§7) — inclusive o que cada papel NÃO pode ver/fazer.

## DoD-04 — Integração

- [ ] Usa exclusivamente serviços/fachadas já existentes: `gerarDocumentoViaSdp`, `SDP.preview`/`renderizar`, `documentExportService.exportarDocumentoPDF`/`exportarDocumentoDOCX`, `SDP.print`, leitura de `documentos_gerados`, `listarTemplates`/`obterTemplate` (§8).
- [ ] Nenhum contrato novo, nenhuma API nova, nenhum serviço novo — inclusive "Duplicar" (reaproveita `gerarDocumentoViaSdp`) e "Imprimir" (reaproveita `SDP.print`).
- [ ] Todo gap já identificado e não resolvido (campo "gerado por", Compartilhar por envio automático, backend de PAD, acesso de `comercial`/`enfermagem`) permanece fora de escopo até virar uma decisão de produto explícita (§8, ADRs 03/04/05) — nenhuma Sprint resolve um desses "de passagem", sem essa decisão ter sido tomada antes.

## DoD-05 — QA

Toda funcionalidade entregue tem, no mínimo:

- [ ] Teste de navegação (a jornada completa da tela, do ponto de entrada até a ação final).
- [ ] Teste de permissão (cada papel vê/faz exatamente o que a matriz de §7 define — inclusive o que é negado).
- [ ] Teste de renderização (o preview/exportação produz o documento esperado, sem placeholder não resolvido nem dado técnico vazando para a tela).
- [ ] Teste de regressão — confirmação de que nada na SDP, no DocumentEngine legado ou nos 5 consumidores aceitos foi afetado (mesmo rigor já aplicado durante o ciclo SDP Publishing, `19_SDP_PUBLISHING.md` §8).

## DoD-06 — Performance

- [ ] Abertura do preview sem regressão perceptível em relação aos modais atuais (`ContratoViewModal`/`PropostaViewModal`).
- [ ] Nenhuma chamada duplicada ao backend por ação do usuário (ex.: um clique em "Exportar PDF" não deve disparar duas chamadas a `exportarDocumentoPDF`).
- [ ] Lista de documentos (`Meus Documentos`) pagina ou limita resultado — nunca carrega toda a coleção `documentos_gerados` de uma vez.

## DoD-07 — Acessibilidade

- [ ] Navegação completa por teclado (abrir preview, alternar ações primárias/secundárias, fechar).
- [ ] Ordem de foco previsível (segue a ordem visual: identidade → preview → ações primárias → ações secundárias).
- [ ] Contraste adequado nos estados de aviso (ex.: aviso de limitação do Word, UX-08/§5).
- [ ] Todo ícone de ação (⋮, ▾, ⚠) tem label acessível — nunca só o ícone.
- [ ] Atalhos de teclado nas ações primárias (Exportar PDF/Word) documentados, se implementados.

---

## Como usar este checklist

Este documento não substitui `DOCUMENT_CENTER_SPEC.md` — é o filtro final antes de uma tela/funcionalidade ser considerada concluída. Uma Sprint do Document Center está pronta para revisão do PO quando todo item aplicável dos 7 blocos estiver marcado; qualquer item não aplicável a uma tela específica deve ser justificado (ex.: "Publicações (leitura)" não tem ação de exportação, portanto DoD-03 "Exportação" não se aplica a essa tela).
