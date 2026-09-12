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

## 6. Sessões Simultâneas (múltiplas instâncias Claude)

_Adicionado em 03/08/2026 (GOVERNANCE-001)._

Se houver mais de uma sessão de IA ativa simultaneamente no repositório:

- Consultar `WORK_LOCKS.md` e `ACTIVE_WAVES.md` antes de editar.
- Seguir `PROTOCOLO_CONCORRENCIA_CLAUDE.md` integralmente.
- Nunca usar alterações de outra sessão (ex.: de UI/UX) como base para decisão fora do próprio domínio.

Ver também: `PROTOCOLO_EXECUCAO_CLAUDE.md`.

---

## Princípio Fundamental

Corrigir a causa raiz do problema.

Evitar correções paliativas ou duplicação de lógica.
