# 11 — EXPORT ENGINE · Especificação do Motor de Exportação

> 2026-07-14 · **DDS-0.6 — Specification First** · Somente especificação. Cláusulas: SC-PRT-07 (Export ≠ Print; nenhum outro módulo tem caminho próprio de saída), SC-ARQ-04 (renderers plugáveis). Herda `documentExportService.js` + o botão PDF do `DocumentoViewer` (matriz §1.1/§1.4/§7).

---

## 1. Papel

O Export Engine é o módulo de plataforma responsável por **produzir e entregar arquivos/conteúdos exportados** a partir das projeções do Render Engine. Ele encerra a era dos dois pipelines divergentes (html2canvas+jsPDF × impressão nativa — risco 4 da DDS-0): a saída **paginada** é do Print Engine; a produção de **arquivo/entrega** é do Export Engine; nenhuma UI implementa saída própria (anti-padrão `DocumentoViewer`).

## 2. Contrato geral

1. Entrada canônica: `documentoRef` (documento gerado/materializado) ou árvore resolvida + formato de destino + opções.
2. O Export **não renderiza**: solicita a projeção ao Render Engine (e, para formatos paginados, a projeção paginada ao Print Engine) e a empacota/entrega.
3. Fidelidade entre formatos: o mesmo documento exportado por formatos diferentes representa o mesmo conteúdo — divergências visuais são limitadas às restrições declaradas de cada destino (tabela §3). A definição do **caminho oficial por formato** é decisão de homologação da DDS-1 (risco 4); este documento especifica destinos e contratos.
4. Toda exportação é registrada (documento, formato, versão do template/DDS, solicitante) — trilha de auditoria.
5. Falha em qualquer etapa → erro explícito com código (`ERR_EXPORT_*`); nunca arquivo parcial entregue.

## 3. Destinos previstos

| Destino | Contrato | Observações vinculantes |
|---|---|---|
| **PDF** | arquivo paginado A4 fiel à saída do Print Engine (mesma paginação, cabeçalho/rodapé por página) | substitui html2canvas+jsPDF (screenshot sem paginação real). PDF é derivado da projeção **paginada**, não de captura de tela |
| **HTML** | documento autocontido para visualização; estilos derivados de tokens resolvidos | nunca formato de persistência (CT-07) |
| **DOCX** | **OOXML real** como alvo da SDP | substitui ".doc" Word-HTML + `achatarVariaveisCSS` (débito DECISOES_PENDENTES item 24; promoção registrada em Melhorias Futuras §9.2 do Stability Contract — o contrato aqui especifica o alvo; o cronograma de adoção é decisão de fase) |
| **Print** | delegação integral ao Print Engine (`12_PRINT_ENGINE.md`) | o Export apenas roteia; contratos SC-PRT-* aplicam-se lá |
| **Email** | corpo HTML de e-mail + anexos opcionais (ex.: PDF); metadados de envio (destinatário, assunto) vêm do chamador | restrições de HTML de e-mail são declaradas pelo renderer; dados de remetente institucional via CompanyTheme |
| **WhatsApp** | entrega de arquivo (PDF) + mensagem de acompanhamento via integração externa (Evolution API/n8n — integração futura do Care OS) | o Export define o contrato de entrega; a integração de transporte é externa à SDP |
| **API** | entrega programática: árvore semântica (canônica) ou projeção solicitada, com metadados (versões, marca) | porta para consumidores externos e automações (agentes de IA) |

## 4. Estrutura interna (portas de exportação)

Cada destino é um **exporter plugável** com contrato uniforme: `suporta(formato)` · `exportar(DocumentoRenderizavel, opções) → ArtefatoExportado (conteúdo + tipo + metadados)`. Adicionar destino = novo exporter (MINOR do DDS quando expõe contrato novo), sem mudança no Engine (SC-ARQ-04). Restrições declaradas por destino (ex.: e-mail sem determinado comportamento visual) são **explícitas** no contrato do exporter — nunca degradação silenciosa.

## 5. O que o Export Engine nunca faz

Renderizar por conta própria · capturar tela como técnica de exportação · aplicar estilo próprio (CT-02) · conhecer empresa fora do CompanyTheme (CT-03) · paginar (Print Engine) · ser contornado por UI com caminho próprio de saída (SC-PRT-07).

## 6. Fora do escopo v1.0 (registro)

Unificação do pipeline de relatórios (`RelatorioPDF`, `RelatorioPrint`, `PrintFinancialReport`, `RelatorioPreview`, `ExcelExport*`) sob o Export/Print Engine — Melhoria Futura §9.1 do Stability Contract; exige MINOR + aprovação do PO.

---

**Validação DDS-0.6**: os 7 destinos exigidos especificados (PDF, HTML, DOCX, Print, Email, WhatsApp, API); separação Export×Print coerente com SC-PRT-07; débitos legados referenciados sem promoção antecipada; nenhuma implementação.
