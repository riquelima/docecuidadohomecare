# MASTER TRAINING PLAN — Academia Salutis Care OS

| | |
|---|---|
| **Código / Versão / Data** | TRAIN-MTP-001 · 1.0.0 · 21/08/2026 |
| **Sistema de referência** | Salutis Care OS — árvore de trabalho de 21/08/2026 (PocketBase 0.38.0, 286 migrations, 77 collections) |
| **Status do treinamento** | v1.0 — produzido sobre auditoria completa (TRAIN-AUD-001); sistema em homologação pré-Go-Live |
| **Responsável** | PO (William) · Produção: equipe de treinamento assistida por IA |

## 1. Propósito

Capacitar qualquer colaborador da Doce Cuidado Home Care a operar o Salutis Care OS
com autonomia e segurança: entender o propósito do sistema, navegar, executar as
atividades do seu perfil, compreender as integrações entre módulos, executar processos
completos de ponta a ponta, reconhecer alertas e inconsistências e saber o que **não**
fazer. Serve como onboarding, treinamento inicial, reciclagem, consulta operacional e
base de certificação interna.

## 2. Princípios (invioláveis)

1. **Nada inventado** — todo conteúdo rastreia a funcionalidade real auditada
 (Matriz Mestra [TRAIN-AUD-002](00-auditoria/TRAIN-AUD-002_MATRIZ_MESTRA_FUNCIONALIDADES.md)).
2. **Processo + sistema** — ensina o *porquê* de cada ação e suas consequências nos
 outros módulos, não apenas cliques.
3. **Ressalvas declaradas** — comportamento com bug conhecido (certificação GL-002) é
 ensinado com o procedimento de contorno oficial; o treinamento não mascara o produto.
4. **Telas reais** — screenshots capturados do sistema real com dados fictícios de
 homologação (nunca dados reais de paciente).
5. **Versionado e rastreável** — códigos TRAIN-/GUIA-/VIDEO-/EX-/AVAL-/SIM- ligam
 funcionalidade → material → avaliação (changelog).

## 3. Estrutura da Academia

| Camada | O que é | Onde |
|---|---|---|
| **Onboarding** | 4 módulos comuns a todos os perfis (navegação, conceitos, governança/LGPD, arquitetura funcional) | [trilhas/00-onboarding/](trilhas/00-onboarding/) |
| **Trilhas por perfil** | 8 trilhas espelhando os perfis reais do sistema | [MAPA_DE_TRILHAS.md](MAPA_DE_TRILHAS.md) |
| **Jornadas fim a fim** | 3 processos completos (Comercial, Operacional, Financeira) — o eixo principal do treinamento | [jornadas/](jornadas/) |
| **Guias de procedimento** | Passo a passo por tarefa (GUIA-*) dentro de cada trilha | trilhas/*/GUIAS_*.md |
| **Vídeos** | 31 vídeos curtos (3–8 min) com roteiro completo e narração institucional | [videos/CATALOGO_VIDEOS.md](videos/CATALOGO_VIDEOS.md) |
| **Screenshots** | Evidências visuais reais numeradas, reutilizadas por guias/roteiros | screenshots/ + screenshots/INDICE_SCREENSHOTS.md |
| **Exercícios** | Práticos, por módulo, com critérios de aprovação | [exercicios/](exercicios/) |
| **Simulações** | 3 cenários completos (Novo Cliente; Cobertura de Falta; Fechamento de Competência) | [simulacoes/](simulacoes/) |
| **Avaliações** | Quiz por trilha + avaliação prática + Certificação Operacional | [avaliacoes/](avaliacoes/) |
| **Consulta rápida** | Guia rápido, FAQ, Glossário oficial | [guias-rapidos/](guias-rapidos/) · [faq/](faq/) · [glossario/](glossario/) |
| **Governança do treinamento** | Auditoria-fonte, matriz de cobertura, QA, changelog, relatório final | [00-auditoria/](00-auditoria/) · [MATRIZ_FUNCIONALIDADES_TREINAMENTO.md](MATRIZ_FUNCIONALIDADES_TREINAMENTO.md) · qa/ · changelog/ |

## 4. Formato e portal

O treinamento vive em **`docs/treinamento/`** (Markdown versionado no repositório),
seguindo o padrão documental oficial do projeto (START_HERE / MODULE_INDEX) — decisão
de sustentabilidade: mesmo fluxo de manutenção do restante da documentação, sem nova
aplicação. Integração futura recomendada (sem mudança estrutural): preencher
`_meta.docsUrl`/`videoUrl` do sistema de ajuda contextual (`lib/helpContent.js`) com
links para estes materiais (TRAINING_UX_OPPORTUNITY-01).

Os vídeos desta versão são entregues como **roteiros prontos para gravação**
(metadados + roteiro em 8 seções + narração), com o passo a passo espelhado em
screenshots reais — a gravação em si é etapa de produção audiovisual posterior.

## 5. Papéis e manutenção

| Papel | Responsabilidade |
|---|---|
| **PO** | Aprova conteúdo, decide ressalvas de negócio, autoriza publicação de novas versões |
| **Mantenedor do treinamento** | A cada mudança de sistema: consultar a [Matriz Funcionalidade × Treinamento](MATRIZ_FUNCIONALIDADES_TREINAMENTO.md) para localizar materiais afetados; atualizar; registrar no CHANGELOG |
| **Gestores de área** | Aplicam exercícios/simulações e atestam a avaliação prática |

**Gatilhos de atualização obrigatória:** correção dos bugs GL-002 citados como
ressalva (retirar o aviso do material correspondente — a matriz de cobertura lista
exatamente onde cada ressalva aparece); mudança de menu/rotas; novo módulo; mudança de
regra financeira; go-live (revisar TRAIN-ONB e status geral).

## 6. Certificação

Cada trilha tem quiz + exercícios + cenário prático com critérios objetivos
([avaliacoes/](avaliacoes/)). A **Certificação Operacional Salutis Care OS**
(avaliacoes/CERTIFICACAO_OPERACIONAL.md)
atesta que o colaborador executa, sem ajuda, as atividades essenciais do seu perfil.

## 7. Estado desta versão (v1.0.0 — 21/08/2026)

- Cobertura: 100% das funcionalidades críticas ativas mapeadas na Matriz Mestra têm
 material (documentação + vídeo-roteiro + exercício); detalhe em
 [MATRIZ_FUNCIONALIDADES_TREINAMENTO.md](MATRIZ_FUNCIONALIDADES_TREINAMENTO.md).
- Screenshots: capturados do sistema real em 21/08/2026 (réplica funcional com massa
 fictícia de homologação).
- Limitações e riscos: ver RELATORIO_FINAL_TREINAMENTO.md.
