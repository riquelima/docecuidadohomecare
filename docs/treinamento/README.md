# Academia Salutis Care OS — Treinamento Institucional

> O material que o aluno consome vive **dentro do sistema**, em `/academia`, com
> progresso, avaliações e certificados por usuário. Arquitetura e governança do
> módulo ficam em [`docs/academia/`](../academia/); este diretório guarda o
> currículo, as trilhas e o conteúdo de origem.

## Objetivo

Capacitar novos usuários e a equipe atual a operar o Salutis Care OS com autonomia:
onboarding, treinamento por perfil, reciclagem, consulta operacional e certificação
interna — **refletindo exclusivamente o comportamento real e verificável do sistema**.

## Comece aqui

1. **Novo colaborador** → [MAPA_DE_TRILHAS.md](MAPA_DE_TRILHAS.md) (Onboarding + sua trilha) e [CURRICULO.md](CURRICULO.md) (ordem e cargas).
2. **Instrutor / gestor** → [MASTER_TRAINING_PLAN.md](MASTER_TRAINING_PLAN.md) (governança do treinamento) e [avaliacoes/](avaliacoes/).
3. **Consulta rápida no dia a dia** → [guias-rapidos/GUIA_RAPIDO.md](guias-rapidos/GUIA_RAPIDO.md) · [faq/FAQ.md](faq/FAQ.md) · [glossario/GLOSSARIO.md](glossario/GLOSSARIO.md).
4. **Mantenedor do material** → [MATRIZ_FUNCIONALIDADES_TREINAMENTO.md](MATRIZ_FUNCIONALIDADES_TREINAMENTO.md) (o que atualizar quando o sistema mudar) e changelog/CHANGELOG.md.

## Documentos mestres

| Documento | Papel |
|---|---|
| [MASTER_TRAINING_PLAN.md](MASTER_TRAINING_PLAN.md) | Documento central: princípios, estrutura, manutenção, certificação |
| [MAPA_DE_TRILHAS.md](MAPA_DE_TRILHAS.md) | Trilhas por perfil real (8 perfis + onboarding) |
| [CURRICULO.md](CURRICULO.md) | Ordem recomendada dos cursos e cargas |
| [MATRIZ_FUNCIONALIDADES_TREINAMENTO.md](MATRIZ_FUNCIONALIDADES_TREINAMENTO.md) | Cobertura funcionalidade × doc/vídeo/screenshot/exercício/avaliação + onde cada ressalva ativa está citada |
| 00-auditoria/TRAIN-AUD-001_AUDITORIA_SISTEMA.md | FASE 1 — auditoria do sistema (fonte de verdade) |
| [00-auditoria/TRAIN-AUD-002_MATRIZ_MESTRA_FUNCIONALIDADES.md](00-auditoria/TRAIN-AUD-002_MATRIZ_MESTRA_FUNCIONALIDADES.md) | Matriz Mestra de Funcionalidades (status por evidência) |
| [00-auditoria/TRAIN-AUD-003_PERFIS_E_PERMISSOES.md](00-auditoria/TRAIN-AUD-003_PERFIS_E_PERMISSOES.md) | Perfis, permissões e responsabilidades |
| RELATORIO_FINAL_TREINAMENTO.md | Relatório final (cobertura, gaps, riscos, status) |
| qa/QA_TREINAMENTO.md | QA do treinamento (segunda auditoria) |

## Estrutura

```
docs/treinamento/
├── 00-auditoria/ # FASE 1–3 (auditoria, matriz mestra, perfis)
├── jornadas/ # 3 jornadas fim a fim (eixo do treinamento)
├── trilhas/ # 00-onboarding + 8 trilhas por perfil (módulos + guias)
├── videos/ # catálogo + 1 roteiro por vídeo (31)
├── screenshots/ # 61 telas reais + índice
├── exercicios/ # exercícios práticos por trilha
├── simulacoes/ # SIM-A/B/C (cenários completos)
├── avaliacoes/ # quizzes por trilha + Certificação Operacional
├── guias-rapidos/ · faq/ · glossario/
├── qa/ · changelog/
└── (mestres na raiz)
```

## Regras deste módulo

- **Fonte de verdade**: Matriz Mestra ([TRAIN-AUD-002](00-auditoria/TRAIN-AUD-002_MATRIZ_MESTRA_FUNCIONALIDADES.md)). Nenhum material ensina o que não está lá.
- **Ressalvas**: comportamento com defeito conhecido (certificação GL-002 21/08/2026) é ensinado com o contorno oficial e marcado ⚠️ — a [matriz de cobertura](MATRIZ_FUNCIONALIDADES_TREINAMENTO.md) lista onde cada ressalva aparece, para remoção quando o defeito for corrigido.
- **Screenshots**: apenas telas reais, dados fictícios de homologação, sem retoque.
- **Versionamento**: toda alteração passa pelo CHANGELOG.
