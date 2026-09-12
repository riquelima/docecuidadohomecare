# ADR-012 — Biblioteca Documental Premium (DDS v1.1): reaproveitamento antes de criação

> 2026-07-17 · Status: **Aceito** (sprint "DDS 2.0 — Biblioteca Documental Premium", homologado nesta sessão). Cláusulas: SC-CMP-01..06, SC-DS-02..04, SC-VER-02 · Testes: CT-02, CT-05, CT-06, CT-11 · Especificações: `05_COMPONENT_LIBRARY.md`, `06_DESIGN_TOKENS.md`, `SDP_CHANGELOG.md` (entrada DDS v1.1).

## Contexto

O PO solicitou a evolução do DDS para um padrão de "Document Design System" de nível corporativo, usando como referência visual oficial três artefatos (logo Doce Cuidado, Cartão CNPJ, e um "Golden Layout" — Ata de Reunião v3.0). O brief listava ~19 nomes de componente desejados (DocumentHeader, MetadataBar, DocumentTitle, SectionHeader, InfoGrid, InfoCard, Table, Timeline, Callout, Alert, SignatureBlock, ApprovalBlock, RevisionHistory, Footer, PageBreak, Watermark, ConfidentialityBanner, StatusBadge), com a instrução explícita de nunca duplicar/colidir com o catálogo já homologado. O catálogo v1.0 já possuía 15 componentes com fichas, matriz-sentinela e tokens próprios. Sem uma análise deliberada, o risco concreto era recriar sob nome novo aquilo que já existe (ex.: um "Alert" que é, na prática, um `Callout`; um "StatusBadge" que é um `Badge`), violando SC-DS-03 (aparência definida uma única vez por componente) e inflando o catálogo sem necessidade.

## Decisão

Toda solicitação de componente nesta sprint passa primeiro por uma checagem de reaproveitamento (`DDS2_COMPONENT_GAP_ANALYSIS.md`) antes de qualquer criação. Resultado da checagem:

1. **10 nomes reaproveitados** sem alteração de contrato — o nome do brief mapeia 1:1 (ou por composição de propriedades) a um componente v1.0 já existente: DocumentHeader→`DocHeader`, DocumentTitle/SectionHeader→`Section`, InfoGrid/InfoCard→`FieldGroup`/`Field`, Alert→`Callout`, StatusBadge→`Badge`, Footer→`DocFooter`, PageBreak→`PageBreak`, Table→`Table`.
2. **1 refinamento aditivo** (não nova versão de contrato, apenas aparência estendida): `Section` ganha um selo numerado circular (extraído do Golden Layout) para títulos de nível 1 — SC-CMP-06 tratou como MINOR por ser puramente aditivo e opcional (`numerada: true` + `nivel: 1`).
3. **4 componentes genuinamente novos** — sem equivalente semântico no catálogo v1.0: `MetadataBar` (faixa fixa de metadados do documento — nenhum componente v1.0 expõe código/versão/categoria/classificação/responsável/emissão como bloco único), `ApprovalBlock` (estado de workflow de aprovação por aprovador — distinto de `SignatureBlock`, que é assinatura, não estado), `Watermark` (marca d'água de estado do documento) e `ConfidentialityBanner` (faixa de nível de classificação).
4. **1 item adiado** — `Timeline`: sem evidência de uso no Golden Layout nem em nenhum dos 5 sentinelas; registrado como débito de backlog em vez de construído especulativamente (evita SC-CMP-01 nominal sem consumidor real).
5. Nenhuma família de token nova foi criada — a paleta e a tipografia do Golden Layout já estavam cobertas pelos `brand_colors`/`brand_typography` de produção; apenas 3 tokens pontuais foram adicionados a famílias existentes (`page.watermark.opacidade`, `page.watermark.rotacao`, `badges.selo.diametro`).
6. Os 4 componentes novos são construídos como nós literais da árvore semântica, sem estender as 9 operações congeladas do `DocumentBuilder` (`04_DOCUMENT_API.md §2`) — mesmo precedente já usado por `Badge`/`Divider`/`Cover`/`Paragraph`/`ListBlock`/`FieldGroup`.

## Consequências

- O catálogo cresce de 15 para 19 componentes (DDS v1.0 → v1.1, MINOR), com zero duplicação de aparência/nome — SC-DS-03 preservado.
- `MetadataBar` e `ConfidentialityBanner` receberam consumidor sentinela obrigatório (Contrato e PAD, respectivamente, pela natureza real do documento — minuta de contrato precisa de estado "rascunho" visível; PAD carrega dado de saúde e exige sinalização de confidencialidade) — SC-CMP-01 satisfeito com justificativa de negócio, não arbitrária.
- A biblioteca de templates por categoria (Comercial/Contratual/Assistencial/Financeiro/RH/Administrativo, ~25 tipos nomeados no brief) **não** foi construída nesta sprint — os 4 componentes ficam disponíveis para uso, mas a autoria dos templates em si é débito registrado no roadmap, não nesta ADR.
- QR code de validação de assinatura eletrônica e hash em `RevisionHistory` não foram implementados — dependem de decisão de schema/endpoint fora do escopo puramente aditivo desta sprint (registrado em `DECISOES_PENDENTES.md`).

## Alternativas rejeitadas

1. **Criar todos os ~19 nomes do brief literalmente** — teria duplicado 10 componentes já existentes sob nomes novos, violando SC-DS-03 e dobrando a superfície de manutenção sem ganho visual real.
2. **Renomear componentes v1.0 para os nomes do brief** — quebraria a API pública e todo template já registrado contra v1.0 (mudança MAJOR desnecessária); o brief pedia evolução, não substituição.
3. **Implementar `Timeline` preventivamente** — sem consumidor real, violaria SC-CMP-01 e adicionaria superfície não testável de forma significativa.
