# TRILHA GESTÃO — TRAIN-GES (módulos 01–02 + guia)

| Metadados | |
|---|---|
| Código / Versão / Data | TRAIN-GES · 1.0.0 · 21/08/2026 |
| Perfil | admin (visão integral) · visualizacao (leitura) · direção |
| Pré-requisitos | Trilha 00 · leitura executiva das 3 [jornadas](../../jornadas/) |
| Avaliação | [AVAL-GES](../../avaliacoes/AVAL-GES.md) · [EX-GES](../../exercicios/EX-GES.md) |

## TRAIN-GES-01 — Dashboard (1h)

**Tela:** `Gerencial → Dashboard` (SCR-GES-001/002/003) — três visões:

- **Dashboard Executivo**: cartões-resumo do período (Margem Operacional,
 Competências em Apuração, Contratos Ativos, Propostas Abertas) + "Visão por
 área" (Comercial: nº propostas, abertas, aprovadas, taxa de conversão, valores;
 Leads no funil; Contratos; Financeiro), gráficos de conversão e um aviso-síntese
 no topo ("A operação fecha o período com margem…"). Filtros por período;
 **Atualizar** e **Exportar**.
- **Dashboard Operacional**: recorte da operação (escala/cobertura/atendimentos).
- **Minha Empresa Hoje**: fotografia do dia.

Leitura recomendada da direção (rotina diária de 5 min): aviso-síntese → margem →
competências em apuração (o financeiro está rodando?) → funil comercial → alertas.
Clique nos cartões para ir ao módulo correspondente. Confiabilidade: os números
centrais (contratos, A Receber/A Pagar, margem) foram validados contra o banco na
certificação de 21/08; os widgets "previstos" do **topo** (Smart Header) é que têm
ressalva de rótulo — use o Dashboard/Fluxo de Caixa, não o ticker, para números.

## TRAIN-GES-02 — Relatórios e Histórico (45 min)

**Telas:** `Gerencial → Relatórios` (SCR-GES-004/005) · `Gerencial → Histórico`
(SCR-GES-006).

### GUIA-GES-001 — Emitir um relatório
1. `Relatórios`: escolha o **tipo** — **Resumo Mensal**, **Por Paciente** ou **Por
 Profissional** — e o **mês** (para os dois últimos, selecione também a pessoa).
2. **Gerar** → o preview aparece na própria tela.
3. Imprima/exporte (impressão/PDF/Excel) conforme a necessidade.
 *Erro comum:* gerar "Por Paciente" sem selecionar o paciente (o sistema avisa).

**Histórico**: entradas × saídas por mês, histórico por paciente e por
profissional, e **Top 5 profissionais por plantões** — contagem pela regra de ouro
(Cuidadora+Data+Turno). ⚠️ A soma "ativos + inativos" pode não bater com o total
(estados extras não exibidos — GL002-UX-002); use os números individuais, não a
soma implícita.

**Acompanhamento executivo complementar:** Alertas (com as limitações descritas em
TRAIN-OPS-07), Pendências e Saúde do Sistema (visão admin — TRAIN-ADM-03) fecham o
circuito de governança de dados.
