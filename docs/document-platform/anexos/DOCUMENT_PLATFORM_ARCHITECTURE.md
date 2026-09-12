# Document Platform Architecture
## Salutis Care OS — Referência Oficial do Módulo Documental
### v1.0 · 2026-07-11 · ARQUITETURA CONGELADA

> Este documento consolida e substitui, como referência única, as discussões
> de `DOCUMENT_ENGINE_2_0_PROPOSTA.md` e `PLANO_MIGRACAO_DOCUMENT_PLATFORM.md`.
> A partir da conclusão deste documento, a fase de arquitetura do módulo
> documental está **encerrada**. Não haverá novas refatorações estruturais
> deste módulo até que os itens "Pós Go-Live" sejam formalmente reabertos.
> Os próximos trabalhos do projeto passam a focar em implantação operacional:
> homologação de templates, CRM, Financeiro, Operação, Escalas e integração
> da ISA.

---

## 1. Arquitetura Atual

```
templates.conteudo ({{placeholders}}) + pbc_doc_layouts (cabecalho/rodape/css_custom)
 │
 ▼
documentEngine.generate() → resolve placeholders → ACHATA layout+CSS+conteúdo
 │ numa string única
 ▼
documentos_gerados.conteudo_gerado (HTML+CSS congelados juntos)
 │
 ├── Preview em tela → consome o HTML direto
 ├── Export PDF → documentExportService.js + CSS próprio + html2canvas + jsPDF
 ├── Export DOCX → mesmo serviço, wrapper de namespace Word (não é OOXML real)
 └── Impressão → DocumentoViewer.jsx + CSS próprio (terceiro CSS)
```

Componentes reais envolvidos: `documentEngine/index.js` (workflow de 8
estados, versionamento, hash de integridade), `placeholderResolver.js` +
`documentContextBuilder.js` (resolução de `{{namespace.campo}}`),
`placeholder_catalog` (≈60 placeholders catalogados), `layouts_documento`
(um único layout `padrao = true`, sem escopo por empresa), `templates` +
`template_versoes` (versionamento de conteúdo), `RichTextEditor.jsx`
(TipTap, edição de templates), `documentos_gerados` (snapshot completo por
geração).

**Limitações confirmadas nesta fase de arquitetura (achadas no código real,
não hipotéticas):**

- Três sistemas de CSS coexistindo sem coordenação central (Engine na
 geração, `documentExportService.js` no export, `DocumentoViewer.jsx` na
 impressão).
- PDF via `html2canvas` + `jsPDF`: uma única imagem rasterizada fatiada em
 páginas — sem cabeçalho/rodapé repetido de verdade, sem texto selecionável.
- DOCX: HTML embrulhado em namespace do Word, não é OOXML real (débito já
 registrado em `DECISOES_PENDENTES.md`, item 25).
- CSS/tema ficam achatados dentro do HTML persistido — documentos já gerados
 nunca herdam melhorias visuais futuras.
- `layouts_documento` sem escopo por empresa — incompatível, no formato
 atual, com SaaS multiempresa.

---

## 2. Arquitetura Futura (Document Platform)

```
CONTEÚDO (imutável, versionado) → DOCUMENT RENDERER (único dono do Design System)
 │ estrutura em código · tema por empresa no banco
 ▼
 ┌───────────┬───────────┬────────────┬─────────────┬──────────────┐
 Preview PDF DOCX Impressão WhatsApp/Email Assinatura
 (tela) (paged-media (OOXML (anexa o PDF digital
 real, não real) já gerado) (assina o
 html2canvas) PDF real,
 nunca uma
 imagem)
```

Princípios estruturais definitivos:

1. **Conteúdo e tema têm ciclos de vida diferentes e são persistidos
 separadamente.** O conteúdo resolvido (placeholders substituídos) é o
 registro histórico/auditável, imutável por natureza documental. O
 tema/CSS é uma camada que deve poder evoluir sem reescrever histórico.
2. **Um único `DocumentRenderer` é o dono do Design System.** Nenhum
 adaptador de saída (PDF, DOCX, impressão, tela) tem CSS próprio.
3. **Estrutura vive em código; tema vive em dado.** A "forma" dos
 componentes (tabelas, seções, callouts, assinaturas) é versionada com o
 app. Cor, logo, dados da empresa são configuráveis por registro de
 layout/empresa, sem deploy.
4. **PDF passa a ser gerado por um motor de paged-media real** (texto
 selecionável, paginação nativa, cabeçalho/rodapé repetido de verdade) —
 pré-requisito técnico para assinatura digital de conteúdo (nunca de
 imagem).

---

## 3. Decisões Aprovadas

- Adotar o modelo Conteúdo → `DocumentRenderer` → Adaptadores de saída como
 arquitetura definitiva do módulo documental.
- Estrutura do Design System em código; tema em dado (por layout, futuramente
 por empresa).
- Identificador de negócio do documento (`TIPO-AAAA-NNNNN`, já previsto em
 `PADRAO_DOCUMENTAL.md`) como chave estável para qualquer integração
 externa (ISA, WhatsApp, e-mail, assinatura) — nunca o ID técnico do banco.
- PDF final assinado digitalmente é um artefato binário congelado
 permanentemente; o HTML "vivo" no banco não precisa ficar preso ao tema do
 dia em que foi gerado.
- Paleta e tokens do Design System documental (Navy `#1B3C6F` / Teal
 `#48B0AB` / dourado institucional `#A98547`) mantidos como identidade
 visual oficial de todos os documentos.
- Regra de nome da empresa: documentos internos usam nome fantasia; jurídicos
 usam nome fantasia + razão social + CNPJ.

## 4. Decisões Adiadas

- Escopo de `layouts_documento` por empresa (multiempresa) — adiado até
 existir necessidade real de 2ª empresa.
- Troca do motor de PDF (`html2canvas`+`jsPDF` → paged-media real) — adiado
 para depois do Go-Live; é mudança de infraestrutura, não deve ser
 validada sob pressão de cronograma.
- Geração de DOCX via OOXML real — adiado; exportador atual é funcional o
 suficiente para uso interno imediato.
- Assinatura digital — adiado; depende do motor de PDF novo estar validado
 em produção.
- Integração plena da ISA com o Manifesto de documentos — adiado até o
 Manifesto existir maduro e testado em uso real.
- Separar definitivamente conteúdo e tema na persistência de
 `documentos_gerados` — adiado; é mudança de contrato do Engine, precisa de
 estratégia de migração dos documentos já existentes.

---

## 5. Itens Go-Live

| Item | Descrição | Risco | Esforço |
|---|---|---|---|
| Namespaces `REUNIAO`/`PROXIMA_REUNIAO` | Registrar em `documentContextBuilder.js` — hoje resolvem para string vazia silenciosamente | Baixo | Baixo |
| Configuração da empresa | Preencher `{{EMPRESA.*}}` (CNPJ, telefone, endereço) nas configurações do sistema | Baixo | Baixo |
| CSS estrutural único | Consolidar em uma fonte única versionada em código (resolve a duplicação já identificada 2× nesta fase) | Baixo–Médio | Médio |
| Manifesto (versão parcial) | Campo de metadado (JSON) em `templates`, informativo, não lido por nada ainda — prepara terreno sem mudar comportamento | Baixo | Baixo–Médio |

Todos aditivos, reversíveis, sem mudança de formato de persistência e sem
bloquear o cronograma de implantação da Doce Cuidado.

## 6. Itens Pós Go-Live

- Extrair o `DocumentRenderer` como módulo próprio (wrapper que preserva
 100% do comportamento atual antes de qualquer mudança visível).
- Separar conteúdo e tema na persistência de `documentos_gerados` (com
 estratégia de compatibilidade retroativa para documentos já existentes).
- Trocar o motor de PDF para paged-media real.
- Geração de DOCX via OOXML real.

## 7. Itens Longo Prazo

- Multiempresa em `layouts_documento` (SaaS).
- Assinatura digital de conteúdo.
- Integração plena da ISA via Manifesto como contrato estável de geração
 documental.

---

## 8. Pipeline Documental Definitivo

```
┌─────────────────────────────────────────────────────────────────────┐
│ 1. CONTEÚDO — imutável, versionado │
│ templates.conteudo + placeholderResolver + documentContextBuilder │
│ resolve {{placeholders}}. NÃO aplica CSS. NÃO conhece layout. │
└─────────────────────────────────────────────────────────────────────┘
 │
┌─────────────────────────────────────────────────────────────────────┐
│ 2. DOCUMENT RENDERER — único dono do Design System │
│ Estrutura (código, versionada) + Tema (dado, por layout/empresa) │
│ Monta header + footer + componentes + conteúdo + CSS final │
└─────────────────────────────────────────────────────────────────────┘
 │
 ┌──────────┬──────────┬───────────┬────────────┬─────────────┐
 Preview PDF DOCX Impressão WhatsApp/ Assinatura
 (paged-media (OOXML E-mail digital
 real) real) (anexa PDF) (assina PDF
 real)
```

## 9. Fluxo de Geração dos Documentos

1. Usuário (ou ISA) solicita geração de um documento a partir de um
 `template` + dados de contexto (paciente, contrato, reunião etc.).
2. `documentEngine` resolve placeholders via `placeholderResolver` +
 `documentContextBuilder`, produzindo conteúdo final resolvido — sem CSS.
3. Conteúdo resolvido é persistido em `documentos_gerados`, versionado, com
 referência ao `layout_id`/tema usado (não o CSS embutido).
4. Workflow segue os 8 estados já existentes (rascunho → gerado → em
 revisão → aprovado → pdf_gerado → assinado → arquivado/cancelado).
5. Quando um output é solicitado (preview, PDF, DOCX, impressão,
 WhatsApp/e-mail), o `DocumentRenderer` monta a árvore final aplicando
 estrutura (código) + tema (dado) e entrega ao adaptador correspondente.
6. Adaptadores de saída não têm lógica visual própria — apenas convertem o
 que o Renderer entrega para o formato final.

---

## 10. Estratégia — Migração PocketBase → PostgreSQL

- Nenhuma lógica de renderização deve depender de sintaxe de consulta
 específica do PocketBase (`findRecordsByFilter`, operadores `~` etc.); o
 `DocumentRenderer` recebe dados já carregados, nunca faz suas próprias
 queries.
- IDs de 15 caracteres do PocketBase são tratados como strings opacas em
 toda a aplicação — nenhuma lógica de negócio assume esse formato.
- CSS/tema permanecem como texto/JSON simples nos campos — migram para
 PostgreSQL sem fricção; nunca depender de mecanismos de arquivo binário
 específicos do PocketBase para isso.
- O identificador de negócio (`TIPO-AAAA-NNNNN`) é a chave estável para
 qualquer integração externa — desacopla a migração de banco do resto do
 sistema.
- `empresa_id` deve ser adicionado cedo (mesmo com valor único fixo hoje) —
 migration trivial agora, migration de risco alto depois de haver dados de
 produção relacionados.
- O motor de PDF (quando trocado) deve ser um serviço/processo
 independente, desacoplado tanto do PocketBase quanto do futuro
 PostgreSQL.

## 11. Estratégia — Futura Arquitetura SaaS (Multiempresa)

- `layouts_documento` (tema) ganha escopo por `empresa_id` quando a
 necessidade real surgir — estrutura do Design System (código) permanece
 compartilhada entre todas as empresas; apenas cor/logo/dados institucionais
 variam por tenant.
- Esse é o padrão de theming padrão de SaaS: componente compartilhado +
 tokens de tema injetados por tenant no momento da renderização.
- Pré-condição: `empresa_id` já existente nas tabelas relevantes (ver seção
 10), evitando migration de risco alto no momento da ativação.

## 12. Estratégia — Integração com a ISA

- A ISA nunca deve gerar ou manipular HTML/CSS diretamente.
- A interface estável entre ISA e o módulo documental é o **Manifesto** de
 cada template (código, categoria, layout, tema, placeholders, workflow,
 versão) — a ISA escolhe template + fornece dados de contexto; o
 `DocumentRenderer` cuida do resto.
- A ISA referencia documentos pelo identificador de negócio
 (`TIPO-AAAA-NNNNN`), nunca pelo ID técnico do banco.
- Integração plena depende do Manifesto estar maduro e validado em uso real
 (item de Longo Prazo) — a versão parcial do Manifesto (Go-Live) já deixa a
 estrutura de dados pronta para isso, sem ativar a integração ainda.

## 13. Estratégia — Assinatura Digital

- Assinatura sempre sobre o PDF real gerado pelo motor de paged-media —
 nunca sobre uma imagem rasterizada (`html2canvas`), que não garante
 integridade verificável do conteúdo.
- Pré-requisito obrigatório: motor de PDF novo (paged-media real) validado
 em produção antes de qualquer trabalho de assinatura.
- Uma vez assinado, o PDF é um artefato binário imutável — nunca
 regenerado silenciosamente; qualquer alteração posterior de tema/layout
 não afeta documentos já assinados.

## 14. Estratégia — PDF, DOCX, Preview, HTML, WhatsApp e E-mail

| Saída | Mecanismo atual | Mecanismo alvo | Momento |
|---|---|---|---|
| Preview em tela | HTML direto no container | `DocumentRenderer` montado diretamente em componente React | Pós Go-Live |
| PDF | `html2canvas` + `jsPDF` (imagem fatiada) | Motor de paged-media real (texto selecionável, paginação nativa) | Pós Go-Live |
| DOCX | Wrapper de namespace Word sobre HTML | Geração OOXML real | Pós Go-Live |
| Impressão | CSS próprio em `DocumentoViewer.jsx` | Mesma saída do `DocumentRenderer` usada no preview | Pós Go-Live |
| WhatsApp | Não implementado | Anexa o PDF já gerado pelo pipeline — não é um renderer novo | Longo Prazo |
| E-mail | Não implementado | Anexa o PDF já gerado pelo pipeline — não é um renderer novo | Longo Prazo |

Nenhuma dessas mudanças de mecanismo ocorre antes do Go-Live da Doce
Cuidado — os mecanismos atuais (mesmo com suas limitações conhecidas)
permanecem em uso até a operação estar estável.

---

## Decisões Arquiteturais Congeladas

Estas decisões não devem ser alteradas durante o período de Go-Live. Qualquer
exceção requer novo registro arquitetural formal, fora do escopo desta fase.

1. **O pipeline de export PDF (`html2canvas` + `jsPDF`) permanece inalterado
 até o Go-Live estar concluído e estável.**
2. **O pipeline de export DOCX (wrapper de namespace Word) permanece
 inalterado até o Go-Live.**
3. **O formato de persistência de `documentos_gerados` (CSS achatado junto
 ao conteúdo) permanece inalterado até o Go-Live** — a separação
 conteúdo/tema é mudança de contrato do Engine, não é feita sob pressão de
 cronograma.
4. **`layouts_documento` permanece como registro único (`padrao = true`),
 sem escopo por empresa, até que exista necessidade real de multiempresa.**
5. **Nenhuma nova refatoração estrutural do módulo documental é iniciada
 durante o Go-Live.** Apenas os quatro itens Go-Live (seção 5) são
 implementados nesta fase.
6. **Estrutura do Design System em código, tema em dado** — princípio válido
 desde já e não sujeito a reversão.
7. **Identificador de negócio (`TIPO-AAAA-NNNNN`) como chave estável para
 toda integração externa** — não substituir por ID técnico em nenhuma
 integração futura, incluindo ISA.
8. **Assinatura digital nunca incide sobre imagem rasterizada** — pré-
 condição obrigatória e não negociável para qualquer trabalho futuro de
 assinatura.

---

*Arquitetura documental congelada em 2026-07-11. A partir deste documento,
os próximos trabalhos do projeto focam exclusivamente em implantação
operacional: homologação de templates, CRM, Financeiro, Operação, Escalas e
integração da ISA. Alterações a este documento exigem novo ciclo de
aprovação arquitetural.*
