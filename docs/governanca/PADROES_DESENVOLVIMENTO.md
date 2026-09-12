# PADRÕES DE DESENVOLVIMENTO

## Objetivo

Garantir padronização, escalabilidade, segurança e manutenção do Salutis Care OS.

---

## Princípios Obrigatórios

Toda nova funcionalidade deve considerar:

- Escalabilidade
- Performance
- Segurança
- Integridade dos dados
- Usabilidade
- Auditoria
- Rastreabilidade

---

## Regra de Ouro

Nenhuma alteração estrutural poderá ser implementada sem avaliar impacto em:

- Pacientes
- Profissionais
- Escalas
- Financeiro
- Contratos
- Documentos
- Relatórios

---

## Padrão de Nomenclatura

### Componentes

PascalCase

Exemplo:

PacienteForm.jsx
EscalaModal.jsx
FinanceiroDashboard.jsx

---

### Funções

camelCase

Exemplo:

calcularMargem()
gerarEscala()
buscarPaciente()

---

### Collections

snake_case

Exemplo:

pacientes
profissionais
escalas
contratos
financeiro

---

## Versionamento

Formato:

MAJOR.MINOR.PATCH

Exemplos:

v1.0.0
v1.1.0
v1.2.0
v2.0.0

---

## Regras de Commit

Padrão obrigatório:

feat:
nova funcionalidade

fix:
correção

refactor:
reestruturação

docs:
documentação

style:
layout e visual

Exemplos:

feat: módulo de contratos
fix: cálculo de faturamento
docs: atualização roadmap
style: ajustes dashboard

---

## Banco de Dados

Toda alteração deve prever:

- migração futura para PostgreSQL
- suporte mínimo para 1000 pacientes
- suporte mínimo para 500 profissionais

---

## Logs

Toda ação crítica deverá gerar histórico:

- inclusão
- edição
- exclusão
- aprovação
- assinatura
- faturamento

---

## IA ISA

A ISA nunca poderá alterar dados sem confirmação do usuário.

A ISA apenas sugere, analisa e automatiza fluxos autorizados.
