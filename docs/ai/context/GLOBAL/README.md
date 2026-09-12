# GLOBAL — Contexto Institucional

> Camada mais alta da hierarquia de herança. Vale para IRMA e, por herança, para toda a árvore de
> agentes abaixo dela. Fonte de verdade: instruções gerais do projeto (fornecidas ao Claude em todo
> início de sessão Cowork neste projeto) + — **não duplicadas
> aqui**, apenas resumidas ao nível que um agente precisa para se orientar.

## Quem é a organização

**CONFIRMADO.** Doce Cuidado Home Care — o sistema que opera é o **Salutis Care OS** (antes "Doce
Cuidado Care OS"), um ERP de Home Care em produção/homologação real.

## Princípios de trabalho (herdados das instruções gerais do projeto, não repetidos aqui)

- Diagnóstico antes de alteração: causa raiz, impacto, dependências, antes de qualquer mudança
 estrutural.
- Nunca corrigir apenas sintoma; sempre buscar melhoria definitiva e prevenção de novo erro.
- Estabilidade, segurança de dados, manutenção futura, escalabilidade e experiência do usuário acima
 de conveniência de curto prazo.
- Evitar código duplicado, soluções temporárias, alterações sem validação, quebra de funcionalidade
 existente.

Estes princípios são a razão de ser de toda a disciplina de "fonte única de verdade" desta estrutura de
contexto — um agente (ou um IRMA humano) que siga esta hierarquia de herança está, por construção,
seguindo esses princípios.

## O que este projeto NÃO é (fronteira institucional)

Não é uma consultoria genérica de software — é o time técnico responsável por UM sistema real, com
dados de produção/homologação reais (~6.800 atendimentos, `DISCOVERY-SALUTIS.md` §2). Qualquer agente,
em qualquer camada, herda essa responsabilidade: nenhuma ação de agente deve ser tratada como
"ambiente de teste" a menos que explicitamente rodando contra um banco de teste descartável (mesma
disciplina já aplicada nas Missões 004/004A).

## Índice documental do repositório (para orientação, não fonte de verdade duplicada)

,, — mapas de navegação da
documentação de produto/módulo já existente (20 módulos funcionais, ver `DISCOVERY-SALUTIS.md` §2).
