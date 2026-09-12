# CHECKLIST PRÉ-ALTERAÇÃO

Antes de realizar qualquer alteração no sistema:

## 1. Analisar Impacto

Avaliar impactos em:

- Escalas
- Financeiro
- Contratos
- Documentos
- Relatórios
- Dashboard
- Integrações

---

## 2. Não Quebrar Funcionalidades Existentes

Garantir retrocompatibilidade.

Toda alteração deve preservar o funcionamento atual do sistema.

---

## 3. Manter Padrões do Projeto

Respeitar:

- Arquitetura existente
- Convenções do sistema
- Padrões de interface
- Regras de negócio

---

## 4. Criar Backup

Antes de alterações estruturais:

- Banco de dados
- Arquivos críticos
- Migrations

---

## 5. Documentar Alterações

Informar:

- Arquivos alterados
- Motivo da alteração
- Impactos esperados
- Possíveis riscos

---

## 6. Sessões Simultâneas

Se houver mais de uma sessão de IA ativa simultaneamente no repositório:

- Verificar o que as outras sessões já estão editando antes de abrir um arquivo.
- Trabalhar em partições de arquivos que não se sobreponham.
- Nunca usar alterações de outra sessão (ex.: de UI/UX) como base para decisão fora do próprio domínio.

---

## Princípio Fundamental

Corrigir a causa raiz do problema.

Evitar correções paliativas ou duplicação de lógica.
