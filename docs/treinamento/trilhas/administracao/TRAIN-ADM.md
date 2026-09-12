# TRILHA ADMINISTRAÇÃO — TRAIN-ADM (módulos 01–03 + guias)

| Metadados | |
|---|---|
| Código / Versão / Data | TRAIN-ADM · 1.0.0 · 21/08/2026 |
| Perfil | admin (exclusivo) |
| Pré-requisitos | Trilha 00 · leitura de [TRAIN-AUD-003](../../00-auditoria/TRAIN-AUD-003_PERFIS_E_PERMISSOES.md) |
| Avaliação | [AVAL-ADM](../../avaliacoes/AVAL-ADM.md) · [EX-ADM](../../exercicios/EX-ADM.md) |

**Tela-mãe:** `Administração → Configurações` (`/configuracoes`) com 8 abas:
**Usuários · Sistema · Perfis · Módulos · Auditoria · Backup/Restauração · Motor de
Escalas · Personalizar** (SCR-ADM-001..006). Complementos: **Saúde do Sistema**
(SCR-ADM-007) e **Pendências** (trilha OPS).

## TRAIN-ADM-01 — Usuários e perfis (1h)

### GUIA-ADM-001 — Criar e gerir usuários
1. `Configurações → aba Usuários` → **Novo usuário**: nome, e-mail, **perfil**
 (as descrições oficiais de cada papel aparecem no formulário), senha inicial.
2. Aplique o **menor privilégio**: o perfil da função, não "admin por
 conveniência". Casos especiais: `visualizacao` para consulta (diretoria/apoio);
 `cuidador` hoje vê apenas o Dashboard (módulo próprio ainda não implementado).
3. Desligamento: **desative** o usuário imediatamente (não exclua — a autoria
 histórica se preserva).
4. Troca de papel = mudança de função formalizada; o guard do servidor impede
 auto-promoção de perfil (só admin altera papéis).

## TRAIN-ADM-02 — Configurações do sistema (1h30)

- **Aba Sistema**: dados da empresa e **Tema Global** (identidade visual única —
 cores, tipografia, sidebar; vale para todos). A hierarquia é: Tema Global
 (branding, admin) × **Personalizar** (conforto individual de cada usuário) —
 preferências individuais nunca mudam a identidade da empresa.
- **Aba Perfis**: permissões, módulos e comportamentos operacionais por papel
 (não controla tema).
- **Aba Módulos**: liga/desliga módulos da instalação.
- **Aba Motor de Escalas** (GUIA-ADM-004): catálogos estruturais da operação —
 **turnos**, **tipos de atendimento** (modalidades), **tipos de escala**,
 **regras de escala**. Mudanças aqui alteram o comportamento da geração de escala
 para a empresa inteira — trate como mudança de processo (comunicar + treinar).
 ⚠️ A variante **24x48** existe no catálogo mas o gerador não a implementa
 (OPS-005) — não a utilize/ofereça até correção.

## TRAIN-ADM-03 — Auditoria, Backup e Saúde (1h)

- **Aba Auditoria**: trilha das ações administrativas — revise periodicamente
 (quem criou/alterou usuários, mudanças de configuração).
- **Aba Backup/Restauração** (GUIA-ADM-002): gere backups regulares e **guarde o
 hábito de testar a restauração** em ambiente de homologação (o procedimento
 completo de backup+restore foi certificado — BKP-000). Antes de qualquer
 operação de risco (reset, migração), backup primeiro. Restauração é ação
 destrutiva: somente com plano e janela.
- **Saúde do Sistema** (GUIA-ADM-003, `Administração → Saúde do Sistema`): motor
 de **17 verificações de integridade de dados** (contratos sem config, órfãos,
 inconsistências) com severidade. Rode semanalmente e após grandes movimentações;
 trate os achados via Pendências/áreas responsáveis.
 ⚠️ Entenda o escopo: é auditor de **dados**, não monitor de infraestrutura
 (GL002-SAU-001) e subconta acima de 500 registros por check (SAU-003/004) — em
 base grande, trate os números como amostra sinalizadora, não como censo.

## O que NÃO fazer (consolidado)

1. Conceder admin como atalho ("depois eu tiro").
2. Excluir usuários com histórico (desativar).
3. Alterar catálogos do Motor de Escalas sem comunicar/treinar a operação.
4. Restaurar backup fora de janela/plano.
5. Tratar a Saúde do Sistema como monitor de servidor (é integridade de dados).
6. Compartilhar a credencial de admin — nunca, com ninguém.
