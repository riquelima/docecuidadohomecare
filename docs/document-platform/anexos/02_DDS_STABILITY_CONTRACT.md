# DDS STABILITY CONTRACT — Contrato Arquitetural Oficial da SDP

> 2026-07-14 · **DDS-0.5** (emendas de consistência: DDS-0.7A) · Versão do contrato: **DDS v1.0 — OFICIAL** (congelamento homologado pelo PO em 2026-07-14, após DDS-0.7/0.7A; registro em `DDS0_7A_CONSISTENCY_REVIEW.md`). A partir desta homologação, qualquer edição de cláusula `SC-*` é mudança **MAJOR** (SC-VER-05). Fontes da verdade: `00_INDEX.md` e `DDS0_MATRIZ_DE_IMPACTO.md` (DDS-0 homologada).

Este documento é o **contrato de estabilidade** da Salutis Document Platform (SDP). Toda regra aqui registrada é **vinculante**: não pode ser quebrada sem incremento de versão do DDS (ver §6) e aprovação do PO. As cláusulas são identificadas por código estável (`SC-*`) para referência em ADRs, testes e revisões. Cada cláusula nasce de evidência da DDS-0 — este contrato não cria arquitetura nova; ele **trava** a arquitetura já congelada.

---

## 0. REGRA FUNDAMENTAL

> **"O Document Design System não poderá conter qualquer informação específica de empresa, cliente ou implantação."**

**SC-FUND-01.** O DDS (Design Tokens, Master Layout, Component Library) e o Document Engine são **100% agnósticos à empresa**. Nenhum nome, razão social, CNPJ, logo, endereço, telefone, slug, cor "da marca" ou qualquer dado de implantação pode existir em código, template, componente, token estrutural ou migration da SDP.

**SC-FUND-02.** Toda identidade visual e todo dado institucional entram **exclusivamente** pela **Brand Layer**, materializada em um **CompanyTheme** alimentado por `organization_settings` (única fonte de dados de empresa — DDS-0 §1.7).

**SC-FUND-03.** As violações catalogadas na DDS-0 (logo data-URI e "Doce Cuidado Home Care" no cabeçalho — migs 077/085/116; razão social GWF + CNPJ no rodapé — mig 116:49-50; `COMPANY_NAME` importado de `branding.js` dentro do motor; fixtures hardcoded em `documentPreviewSample.js:72-77`) são o **anti-padrão de referência**: nenhuma delas pode reaparecer na SDP, e sua ausência é protegida por teste executável (CT-03, §7).

Esta regra prevalece sobre qualquer outra cláusula deste contrato em caso de conflito.

---

## 1. Arquitetura

### 1.1 Separação de camadas

**SC-ARQ-01.** A SDP é composta por três camadas com responsabilidades exclusivas e não sobrepostas (hierarquia congelada do `00_INDEX.md`):

| Camada | Responsabilidade exclusiva | Nunca faz |
|---|---|---|
| **DDS** (aparência) | Design Tokens · Master Layout · Component Library · Brand Layer | Lógica de geração, dados, workflow |
| **Document Engine** (inteligência) | Document API · Placeholder · Validation · Formatting · Render | Estilo, aparência, conhecimento de empresa, UI |
| **Document Studio** (interface) | Edição, preview, gestão — **mero consumidor** da Document API | Acesso direto a collections, render próprio, estilo próprio |

Template Registry, Export Engine e Print Engine são módulos de plataforma sob o Engine, com fronteiras próprias (DDS-0 §7).

**SC-ARQ-02 — Fachada única.** Todo consumo do Document Engine passa **exclusivamente** pela fachada pública da Document API. É proibido `import` (estático ou dinâmico) de módulos internos do Engine e acesso direto às collections documentais **da SDP** (`templates`, `template_versoes`, `componentes_documentais`) por UI, workflow ou services de negócio. Para as collections de registro de negócio fora da SDP (`documentos_gerados`, `doc_historico`, `contratos_documento` — SC-ARQ-08), a regra é assimétrica (DDS-0.7A, resolução do achado AR-02): **escrita exclusivamente pela Document API**; leitura por módulos de negócio é permitida, por serem registro de negócio que a API apenas alimenta. Os bypasses catalogados na DDS-0 §4.1-4.2 (`ContratoViewModal:32`, `PropostaViewModal:29`, `GestaoDocumentosPage:517`, `contratoDocumentoService:44`, `workflowExecutor` ×5 + collections diretas) são o anti-padrão de referência; sua eliminação é obrigatória na migração e sua ausência é protegida por teste (CT-04).

**SC-ARQ-03 — Documento como Árvore Semântica (ADR-011).** A fonte da verdade de todo template e todo documento é a **árvore semântica**. HTML é apenas **um** renderer de projeção — nunca formato de armazenamento, nunca formato de edição, nunca insumo do Placeholder Engine. Evidência que motiva a cláusula: serialização TipTap destruindo classes `doc-*` (incidente mig 119) e `placeholderResolver` operando sobre string HTML (DDS-0 §8, Critério 3). A especificação completa do ADR-011 pertence à DDS-0.6; este contrato trava o princípio.

**SC-ARQ-04 — Engine agnóstico ao renderer.** O Document Engine não conhece nem depende de nenhuma tecnologia de renderização (HTML, PDF, OOXML, print nativo). Renderers são plugáveis nas bordas (Render/Export/Print); a troca ou adição de um renderer não pode exigir mudança no Engine.

**SC-ARQ-05 — Brand Layer obrigatória.** Nenhum documento é renderizado sem uma Brand Layer resolvida. Não existe "documento sem marca": a ausência de CompanyTheme é **erro de geração** (fail-closed), nunca fallback silencioso para valores embutidos.

**SC-ARQ-06 — CompanyTheme obrigatório.** O CompanyTheme é o único portador de identidade visual e dados institucionais, resolvido em tempo de geração/render a partir da Brand Layer. Documentos, templates e componentes referenciam apenas **slots** de marca (ex.: logo, razão social, documento fiscal) — nunca valores.

**SC-ARQ-07 — Ganchos transversais preservados.** A Document API preserva os ganchos existentes com `domainEvents` (`documentoGerado`), o gancho pré `podeGerarDocumento` e `businessRulesEngine` (DDS-0 §4.8). Remover ou contornar esses ganchos é mudança estrutural (exige versão).

> **Nota C26 (PD-03) — a cláusula permanece intacta.** O gancho pré `podeGerarDocumento` é um SLOT injetável da Document API, permissivo por padrão, e continua exatamente onde estava: nada foi removido nem contornado aqui, e nenhuma versão é exigida. O que a decisão PD-03 removeu foi a função `operationalStateEngine.podeGerarDocumento`, que vivia FORA da SDP e nunca foi injetada neste slot — o gate legado era aplicado pelo consumidor, antes de chamar a Document API. Este texto passou a nomear o slot em vez daquela função para não continuar referenciando código que não existe.

### 1.2 Fronteira da SDP

**SC-ARQ-08.** Permanecem **fora** da SDP (decisão DDS-0): o DMS de anexos (`documentos_arquivos`, `documento_vinculos`, `documentos_cuidadoras`), as collections de registro de negócio (`documentos_gerados`, `doc_historico`, `contratos_documento`) — alimentadas pela Document API mas não pertencentes a ela — e o pipeline de relatórios (`RelatorioPDF`/`RelatorioPrint`/etc., unificação registrada em §10). Ampliar a fronteira exige nova versão do DDS.

---

## 2. Design System

**SC-DS-01 — Nenhum template possui CSS próprio.** Templates carregam apenas estrutura semântica e conteúdo. Zero `<style>`, zero folha própria, zero classe definida pelo template. O anti-padrão de referência é o `css_custom` de 17.290 chars acumulado por concatenação de 7 migrations (DDS-0 §1.2, risco 3).

**SC-DS-02 — Nenhum componente possui estilos inline.** Zero atributo `style=""` e zero valor visual embutido em componente, template ou saída do Engine. O anti-padrão de referência é o `conteudo_gerado` que embute `<style>` + cabeçalho + rodapé no registro (DDS-0 §4.9).

**SC-DS-03 — Todo estilo reside exclusivamente no Master Layout ou na Component Library.** Não existe terceiro lugar. O Master Layout é único (a seleção de layout por template morre com a DDS — DDS-0 §1.4); a Component Library define a aparência de cada componente uma única vez.

**SC-DS-04 — Todo valor visual é token.** Cores, fontes, tamanhos, espaçamentos, bordas, margens de página: tudo é Design Token nomeado. Nenhum valor literal (`#hex`, `px` solto, nome de fonte) fora da definição dos próprios tokens. Tokens de identidade (cores de marca, logo) são preenchidos pela Brand Layer; tokens estruturais são neutros. A extração parte do **registro vivo** do banco, não das migrations (risco 3 da DDS-0: histórico diverge do estado real).

**SC-DS-05 — Integridade fail-closed.** Todo artefato do DDS gravado em banco tem verificação de integridade pós-escrita. Motivação: truncamento silencioso `max=0` → 5000 chars que corrompeu o layout por 4 migrations (incidente 2026-07-11, DDS-0 risco 2). A função dos extintos `layoutService`/`layoutValidator` renasce aqui como contrato executável, não como código de defesa ad-hoc.

---

## 3. Componentes

**SC-CMP-01 — Reutilizáveis.** Todo componente da Component Library é projetado para uso em N templates. Componente de uso único é conteúdo do template, não componente.

**SC-CMP-02 — Independentes de documentos.** Um componente não conhece o template ou documento que o usa; recebe dados via contrato de propriedades explícito.

**SC-CMP-03 — Independentes da empresa.** Componentes não contêm nem assumem dados institucionais (SC-FUND-01); consomem slots da Brand Layer quando precisam de marca. Anti-padrão de referência: componentes documentais como HTML TipTap (DDS-0 §1.3) — na SDP são definições semânticas.

**SC-CMP-04 — Documentados.** Todo componente registra: propósito, contrato de propriedades, variantes, exemplo de uso e tokens consumidos. Componente sem documentação não entra na Library.

**SC-CMP-05 — Testáveis.** Todo componente é renderizável isoladamente com dados de fixture (fixtures neutras, fornecidas pela Brand Layer de teste — nunca dados reais de empresa) e coberto pelos contratos do §7.

**SC-CMP-06 — Versionados.** Alteração estrutural de componente publicado incrementa a versão do componente e dispara a regeneração da suíte-sentinela (§8).

---

## 4. Impressão

Contratos invioláveis de saída paginada (Print Engine). Motivação: divergência entre os dois pipelines de saída legados (DDS-0 risco 4).

**SC-PRT-01.** Cabeçalho (`DocHeader`) presente em **todas** as páginas. **Exceção única e fechada** (DDS-0.7A, resolução do achado AR-01): documentos com `Cover` institucional podem suprimir o cabeçalho **exclusivamente na primeira página** (a própria `Cover`), desde que a supressão esteja declarada na definição do componente `Cover` na Component Library — nunca pelo template — e seja honrada e validada pelo Print Engine. Qualquer outra exceção é proibida; nova página plena exige emenda desta cláusula (MAJOR).

**SC-PRT-02.** Rodapé presente em **todas** as páginas.

**SC-PRT-03.** Rodapé **ancorado** à base da página — nunca flutuando após o conteúdo.

**SC-PRT-04.** Controle explícito de quebras de página: elementos declaram comportamento de quebra (evitar quebra interna, forçar nova página) semanticamente, e o Print Engine o honra.

**SC-PRT-05.** Controle de **widows/orphans**: nenhuma linha isolada de parágrafo no fim ou início de página; títulos nunca separados do primeiro bloco de conteúdo seguinte.

**SC-PRT-06.** Tabelas **nunca iniciam página sem cabeçalho**: toda tabela quebrada entre páginas repete a linha de cabeçalho na continuação.

**SC-PRT-07.** A saída impressa/paginada é responsabilidade exclusiva do Print Engine; a exportação de arquivo é do Export Engine. Nenhum outro módulo (Studio incluído) implementa caminho próprio de saída — anti-padrão de referência: `DocumentoViewer` concentrando print nativo e PDF html2canvas (DDS-0 §1.4). A definição do caminho oficial por formato é decisão de homologação da DDS-1 (conforme risco 4); este contrato trava apenas a **separação**.

---

## 5. Brand Layer

**SC-BRD-01 — REGRA FUNDAMENTAL (registro formal).** O DDS não poderá conter qualquer informação específica de empresa. Toda identidade visual deverá ser fornecida exclusivamente pela Brand Layer. (Íntegra e cláusulas derivadas no §0.)

**SC-BRD-02.** A Brand Layer é a **única** ponte entre dados institucionais e documentos: resolve `organization_settings` → CompanyTheme → tokens de identidade + slots de marca do Master Layout.

**SC-BRD-03.** Fixtures, previews e dados de exemplo do Studio também obtêm marca pela Brand Layer (anti-padrão: `documentPreviewSample.js` hardcoded — DDS-0 §1.1).

**SC-BRD-04.** Trocar a empresa (rebranding ou nova implantação) altera **apenas** dados em `organization_settings`/Brand Layer — zero mudança em código, template, componente ou token estrutural. Este é o teste conceitual de aceitação da agnosticidade.

---

## 6. Versionamento

**SC-VER-01.** O DDS possui versionamento próprio, iniciando em **DDS v1.0** no congelamento pós-DDS-0.7 (este documento nasce como v1.0-draft).

**SC-VER-02.** Esquema de versão `MAJOR.MINOR`:

| Mudança | Exemplos | Versão |
|---|---|---|
| **Estrutural / quebra de contrato** | alterar ou remover cláusula `SC-*`; mudar fronteira de camada; alterar contrato de componente publicado; remover token; mudar semântica da árvore (ADR-011) | **MAJOR** |
| **Aditiva compatível** | novo componente; novo token; nova variante; novo renderer; melhoria do §10 promovida | **MINOR** |

**SC-VER-03.** Toda alteração estrutural **deverá incrementar a versão** — sem exceção e antes do merge. Alteração estrutural sem incremento de versão é violação de contrato e deve ser bloqueada por trava executável (CT-06).

**SC-VER-04.** Toda mudança de versão exige: aprovação do PO, entrada no `SDP_CHANGELOG.md` (formato definido no `00_INDEX.md`: versão · data · alterações · ADRs afetados · componentes · tokens · contratos modificados · impacto em templates · compatibilidade) e regeneração integral da suíte-sentinela (§8).

**SC-VER-05.** Este próprio documento segue a regra: qualquer edição de cláusula `SC-*` após o congelamento é mudança MAJOR do DDS.

---

## 7. Testes Executáveis

Todo contrato abaixo deverá ser protegido por **teste automático** na DDS-1+ (implementação dos testes ocorre junto com a implementação da plataforma — nenhum teste é criado nesta fase). Falha em qualquer um bloqueia merge (fail-closed, mesmo princípio do snapshot de `templatesService`).

| ID | Contrato protegido | O teste falha se… | Cláusula |
|---|---|---|---|
| **CT-01** | Template sem CSS | qualquer template registrado contiver `<style>`, folha própria ou classe própria | SC-DS-01 |
| **CT-02** | Ausência de estilos inline / valores fora de token | (a) qualquer **artefato-fonte** (árvore, componente, template) contiver `style=""` ou valor visual literal; (b) a **saída** do Render Engine contiver valor visual não rastreável ao mapa de tokens resolvidos emitido no registro de renderização (`08_RENDER_ENGINE.md` §3.7) — redação DDS-0.7A, resolução do achado AR-06 (a saída contém, por definição, tokens resolvidos; o verificável é a rastreabilidade, não a ausência de valores) | SC-DS-02, SC-DS-04 |
| **CT-03** | Ausência de hardcodes de empresa | código, tokens estruturais, templates, componentes ou fixtures da SDP contiverem nome de empresa, CNPJ, razão social, logo embutido ou qualquer dado de implantação (lista de padrões derivada das violações da DDS-0 §8) | SC-FUND-01..03 |
| **CT-04** | Ausência de bypass do Document Engine | existir import (estático **ou dinâmico** — lição da DDS-0 §4.1) de módulo interno do Engine, acesso direto a collection documental da SDP, **escrita** direta em collection de registro de negócio fora da fachada, ou caminho próprio de saída/print fora de Print/Export (extensão DDS-0.7A — cobre também SC-PRT-07) | SC-ARQ-02, SC-PRT-07 |
| **CT-05** | Componentes independentes | componente referenciar documento, template ou empresa; ou não renderizar isolado com fixture neutra; ou não possuir documentação mínima | SC-CMP-01..05 |
| **CT-06** | Trava de versionamento | alteração em artefato estrutural do DDS sem incremento de versão correspondente + entrada no changelog | SC-VER-03 |
| **CT-07** | Fonte da verdade semântica | template ou documento for persistido como HTML em vez de árvore semântica | SC-ARQ-03 |
| **CT-08** | Integridade pós-escrita | artefato do DDS gravado em banco divergir do valor enviado (detecção de truncamento) | SC-DS-05 |
| **CT-09** | Snapshot-antes-de-update | escrita de template sem snapshot prévio em versionamento (invariante herdado do `templatesService` fail-closed) | SC-ARQ-01 (Registry) |
| **CT-10** | Contratos de impressão | saída paginada da suíte-sentinela violar SC-PRT-01..06 (respeitada a exceção fechada da `Cover` no SC-PRT-01). Teste **híbrido** (DDS-0.7A): asserções automáticas de composição (presença de cabeçalho/rodapé por página, repetição de cabeçalho de tabela, ancoragem) + homologação visual | SC-PRT-01..06 |
| **CT-11** | Suíte-sentinela regenerada | mudança em componente/token/Master Layout sem regeneração e comparação dos 5 documentos sentinela | §8 |
| **CT-12** | Engine agnóstico ao renderer | análise de dependências detectar import de tecnologia de renderização (HTML/PDF/OOXML/print) em módulo do núcleo do Engine (fora das portas Render/Export/Print) — adicionado na DDS-0.7A (achado AR-09) | SC-ARQ-04 |
| **CT-13** | Fail-closed de marca | geração/render sem CompanyTheme resolvido ou com campo obrigatório ausente não retornar `ERR_BRAND_AUSENTE`/`ERR_BRAND_INCOMPLETO` (teste funcional) — adicionado na DDS-0.7A (achado AR-09) | SC-ARQ-05..06 |

Cobertura não-automatizável (registro DDS-0.7A): SC-ARQ-07 (ganchos) e SC-PRT-07 (exclusividade de saída) são verificados por CT-04 estendido a caminhos de saída + review; SC-BRD-04 permanece **teste conceitual de aceitação** (rebranding só-dados), exercitado em homologação de implantação — não é teste de esteira.

Os testes-sentinela legados que leem código-fonte por regex (DDS-0 risco 7) serão **re-apontados** para estes contratos na DDS-1+, sem perda dos invariantes que protegem.

---

## 8. Golden Flow Documental

**SC-GLD-01.** Ficam oficialmente definidos como **documentos sentinela** da SDP:

| # | Sentinela | O que valida |
|---|---|---|
| 1 | **Ata** | primeiro consumidor da DDS-1 (00_INDEX); estrutura formal, numeração, assinaturas |
| 2 | **Contrato** | documento longo multipágina, cláusulas, quebras, materialização jurídica |
| 3 | **Proposta** | documento comercial, capa, tabelas de valores |
| 4 | **PAD** (Plano de Atendimento Domiciliar) | documento assistencial, dados clínicos estruturados, tabelas complexas |
| 5 | **Recibo** | documento curto de página única, dados financeiros, ancoragem de rodapé |

**SC-GLD-02.** A suíte-sentinela é **regenerada a cada mudança** de componente, token ou Master Layout (princípio vinculante do `00_INDEX.md`) e comparada com a última versão homologada. Divergência não aprovada = bloqueio (CT-11).

**SC-GLD-03.** Os cinco sentinelas cobrem obrigatoriamente os contratos de impressão do §4 (multipágina no Contrato/PAD; página única no Recibo; tabelas quebradas no PAD/Proposta).

**SC-GLD-04.** A homologação visual dos sentinelas segue o processo definido no `00_INDEX.md` (via Chrome, por fase da DDS-1+), com dados de fixture neutros fornecidos pela Brand Layer de teste.

---

## 9. Melhorias Futuras (SDP v1.1+)

Registro oficial do backlog identificado na DDS-0 (§9 da matriz + débitos correlatos). **Nada desta lista integra o escopo da v1.0**; promoção de item exige versão MINOR e aprovação do PO.

1. Unificação do pipeline de relatórios (`RelatorioPDF`, `RelatorioPrint`, `PrintFinancialReport`, `RelatorioPreview`, `ExcelExport*`) sob o Export/Print Engine.
2. Export Word **OOXML real** em substituição ao ".doc" Word-HTML com `achatarVariaveisCSS` (débito DECISOES_PENDENTES item 24).
3. Re-apontamento definitivo dos testes-sentinela legados baseados em leitura de fonte para os contratos executáveis do §7.
4. Backup/restore dirigido por metadados — eliminar listas hardcoded de collections em `BackupPage`/`ConfiguracoesPage`.
5. Correção da inversão de camada `workflowService` → hook `useContratoDocumentos`.
6. Remoção do arquivo `d` da raiz do repositório (lixo de git).

Dúvidas arquiteturais em aberto para decisão do PO (DDS-0 §10, sem proposta de mudança): destino do versionamento de `contratos_documento`; estratégia de re-registro dos 56 templates (conversão assistida × re-autoria); taxonomia do Template Registry × `categorias_documento`.

---

## 10. Validação de coerência com a DDS-0

| Verificação | Resultado |
|---|---|
| Hierarquia de camadas idêntica à congelada no `00_INDEX.md` | ✔ (§1.1) |
| Todos os princípios vinculantes do `00_INDEX.md` cobertos por cláusula | ✔ Specification First (processo de fases), template sem CSS (SC-DS-01), valor visual = token (SC-DS-04), SDP nunca conhece empresa (§0), árvore semântica (SC-ARQ-03), Regra de Ouro (fora do escopo deste doc — regra da matriz), versionamento com trava (§6, CT-06), suíte-sentinela (§8) |
| Cada cláusula rastreável a evidência da matriz (incidentes/violações/dependências) | ✔ referências inline por seção |
| Nenhuma decisão arquitetural nova, componente, HTML, CSS ou código | ✔ documento normativo apenas |
| Escopos da DDS-0.6 respeitados (ADR-011 completo, docs 03–12) | ✔ apenas princípios travados; especificação remetida à DDS-0.6 |

---

**FIM DA DDS-0.5.** Entrega única: este documento. Nenhuma implementação realizada. Aguardando aprovação do PO para abertura da **DDS-0.6** (especificação completa, docs 03–12 + 11 ADRs).
