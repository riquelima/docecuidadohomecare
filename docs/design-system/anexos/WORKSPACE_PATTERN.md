# Conceito de Workspace do Salutis Care OS

> ADR-D035. Este documento registra o conceito de **Workspace** —
> adotado oficialmente a partir do Workspace do Paciente — como
> referência conceitual para futuros Workspaces do sistema. **Não é uma
> abstração de código.** Nenhum componente/hook/layout compartilhado é
> criado por este documento — só quando um segundo Workspace real for
> construído é que qualquer extração de código será avaliada (mesmo
> critério de `DEC-008`: 2+ consumidores reais antes de generalizar).
>
> Versão: 1.0.0 · Criado em: 2026-07-14

## O que é um Workspace

Um **Workspace** é a página central de operação de uma entidade que é
"o centro operacional" de um processo do negócio — não um cadastro, não
um formulário de captura de dados. Diferença explícita:

| | Formulário/Modal | Workspace |
|---|---|---|
| Objetivo | Capturar ou editar um registro | Operar um registro no dia a dia |
| Vida útil da tela | Segundos/minutos (abre, salva, fecha) | Longa (fica aberta enquanto se trabalha o caso) |
| Container | `BaseModal`/`WizardLayout` | Página própria, rota dedicada |
| Navegação | Não tem — some ao fechar | Compartilhável, com histórico, breadcrumb |
| Exemplo | `PacienteFormModal`, `PlanoFormModal` | Workspace do Paciente |

Operações rápidas (CRUD, edição, anexos, configurações) continuam em
modais — o Workspace não substitui isso, ele **orquestra e contextualiza**
essas operações ao redor da entidade central.

## Estrutura de referência (do Workspace do Paciente)

1. **Barra de Ações Operacionais** — identidade da entidade + ações
 rápidas do dia a dia (não é um header decorativo).
2. **Faixa de KPIs** — persistente, visível em qualquer aba, os números
 que importam para decidir algo agora.
3. **Abas priorizadas por uso diário** — a primeira aba é sempre um
 "Resumo" operacional, nunca um formulário de dados cadastrais.
4. **Coluna lateral persistente** — Alertas (o que precisa de atenção) e
 Atividade recente/Timeline (histórico, clicável, navega para os
 módulos relacionados) — sempre visíveis, independente da aba ativa.
5. **Navegação com preservação de contexto** — URL limpa e compartilhável
 (`/entidade/:id`, sem query params); origem de navegação carregada via
 `location.state` do React Router (não polui a URL, não quebra o link
 direto).

## Workspaces previstos (não implementados, referência futura)

| Workspace | Status | Nota |
|---|---|---|
| **Paciente** | 🟢 aprovado, em implementação (Fase B) | Primeiro e referência dos demais |
| Profissional | ⚪ planejado | Cuidadora como centro operacional — escalas, disponibilidade, pagamentos |
| Contrato | ⚪ planejado | Contrato como centro jurídico/financeiro — aditivos, renovações, faturamento |
| PAD (Plano Assistencial) | ⚪ planejado | Plano como centro assistencial — versões, itens, indicadores clínicos |
| ISA | ⚪ planejado | Painel operacional da futura assistente de IA |

**Regra de governança**: nenhum desses Workspaces futuros deve começar
copiando código do Workspace do Paciente por padrão — cada um levanta
primeiro o que já existe no seu domínio, e só reaproveita este documento
como referência estrutural, não como template de código a duplicar.

## Referências

- O Workspace do Paciente é a primeira — e, por ora, única — aplicação do
  padrão.
- `DEC-008` é o critério de quando generalizar: 2+ consumidores reais antes
  de extrair código compartilhado.
