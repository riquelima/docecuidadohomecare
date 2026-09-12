# PADRÃO_TEMPLATE_CORPORATIVO — Documento Corporativo Premium (DS v3)

> 2026-07-13 · Diretriz do product owner: nenhum documento da plataforma pode lembrar um formulário de Word. A **Ata de Reunião v3 (mig 112)** é o template de referência; este documento define o padrão que TODOS os templates seguem. Base: Theme oficial v2 (mig 085, congelado) + extensão v3 print premium (mig 111). Regra-mãe mantida: **nenhum template declara cor, fonte, margem ou CSS próprio** — só consome componentes do Theme.

## 1. Estrutura canônica (ordem obrigatória)

| # | Bloco | Componente | Obrigatório |
|---|---|---|---|
| 0 | Cabeçalho institucional | layout (`.doc-header` — logo, fileta navy/dourada, empresa, nome do doc) | ✅ automático (layout padrão) |
| 1 | Título + subtítulo editorial | `.doc-title` + `.doc-subtitle` | ✅ |
| 2 | **Barra de identificação** | `.doc-idbar` (`data-ds3="idbar"`): Código · Versão · Categoria · Classificação · Responsável · Emissão | ✅ (mig 113 aplica a todos) |
| 3 | Seções numeradas | `.doc-section` + `.doc-section__band` + selo `.doc-section__number` — **nunca título solto** | ✅ |
| 4 | Conteúdo semântico | tabelas `.doc-table--{operacional,decisoes,plano-acao,cadastro,riscos}` · `.doc-5w2h` · `.doc-callout--{info,obs,alerta,sucesso}` · `.doc-badge--*` · `.doc-checklist` · `.doc-timeline` | conforme o domínio |
| 5 | Encerramento institucional | `.doc-closing` (texto jurídico-administrativo) | documentos formais |
| 6 | Assinaturas premium | `.doc-sign-grid` + `.doc-qr-slot` (QR/assinatura digital — placeholders futuros) | documentos assinados |
| 7 | **Histórico de Revisões** | `.doc-table--revisoes` (`data-ds3="revisoes"`) — auditoria/ISO | ✅ (mig 113 aplica a todos) |
| 8 | Rodapé institucional | layout (`.doc-footer` — logo, slogan, contatos, CNPJ) | ✅ automático |

## 2. Identidade visual (congelada — mig 085)

Paleta: Navy `#1B3C6F` (azul institucional) · Teal `#48B0AB` (verde) · Dourado `#A98547` · branco · cinza claríssimo `#F7F8FA`. **Nunca preto puro** (tinta = `#232A35`). Sempre via tokens `var(--doc-*)` — hex solto em template é violação. Tipografia: serif editorial (títulos) + sans (corpo), escala oficial de 7 níveis (`--doc-fs-*`).

## 3. Pipeline de saída (decisão 2026-07-13 — reabertura da mig 085)

| Caminho | Mecanismo | Entrega |
|---|---|---|
| **Imprimir / PDF paginado (OFICIAL)** | `handleImprimir` → janela nativa; Theme embutido no `conteudo_gerado`; `@page` A4 + margin boxes | Paginação real · **"Página X de Y"** + classificação no pé de página (Chromium recente) · cabeçalho/rodapé repetidos por página (`position:fixed` em `@media print`) · quebras controladas (`break-inside:avoid`) |
| Exportar PDF (rápido) | html2canvas+jsPDF (inalterado) | Imagem fatiada — sem paginação semântica; conveniência |
| Word (.doc) | export com CSS achatado (inalterado) | Compatibilidade MVP |

Nota: margin boxes de `@page` exigem Chromium recente; em navegador antigo o PDF sai correto, apenas sem o "Página X de Y" automático.

## 4. Placeholders oficiais (somente os RESOLVÍVEIS)

Universais: `{{EMPRESA.NOME_FANTASIA}}` `{{EMPRESA.RAZAO_SOCIAL}}` (e demais `EMPRESA.*` do documentContextBuilder) · `{{DATA.HOJE}}` · `{{DATA.HOJE_EXTENSO}}` · `{{SISTEMA.USUARIO_ATUAL}}`. Por domínio: `{{REUNIAO.*}}` (TITULO/NUMERO/TIPO/DATA/STATUS/HORA_INICIO/HORA_FIM/DURACAO/MODALIDADE/LOCAL/LINK/FACILITADOR/SECRETARIO/SOLICITANTE/DEPARTAMENTO/PROJETO/OBJETIVO) · `{{PROXIMA_REUNIAO.*}}` · `{{PROPOSTA.*}}` `{{CONTRATO.*}}` `{{PACIENTE.*}}` etc. (painel lateral do Studio lista todos). **Proibido inventar placeholder sem registrá-lo no documentContextBuilder** — placeholder não resolvido imprime cru no documento do cliente. Mapeamentos do spec: `{{USUARIO.NOME}}` → usar `{{SISTEMA.USUARIO_ATUAL}}`; `{{DATA.EXTENSO}}` → `{{DATA.HOJE_EXTENSO}}`; `{{DOCUMENTO.CODIGO}}` no cabeçalho compartilhado é irresolvível (registro só existe após o render) — identificação vive na `.doc-idbar` de cada template.

## 5. Regras de construção (Code Review documental)

1. Zero `<style>`/CSS inline de aparência no `conteudo` (só `width` de coluna).
2. Só tags que sobrevivem ao round-trip TipTap no corpo (`table/thead/tbody/tr/th/td`, `h1–h3`, `p`, `div` de componente do Theme).
3. Toda seção com faixa numerada; toda tabela com variante semântica; status sempre `.doc-badge`.
4. `.doc-idbar` e Histórico de Revisões presentes (marcadores `data-ds3` — a mig 113 é idempotente por eles).
5. Componentes novos nascem no Theme (migration de CSS) + linha neste documento — nunca dentro de um template.

## 6. Como reutilizar em outros documentos

Copiar a estrutura da **Ata v3** e trocar apenas: título/subtítulo, código (DOC-XXX-NNN), seções de domínio (ex.: Proposta = escopo/valores/condições; Contrato = cláusulas com `h3` + `.doc-closing` jurídico; Relatório assistencial = `.doc-5w2h` do paciente + evolução; Financeiro = tabelas `--operacional` com totais). Encerramento e assinaturas variam por biblioteca; identificação e revisões nunca variam. Roadmap de redesenho profundo por biblioteca (pós-homologação da Ata v3): Comercial → Contratual → Assistencial → Financeiro → RH → Operacional.
