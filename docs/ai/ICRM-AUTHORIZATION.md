# ICRM-AUTHORIZATION.md — Missão 019 (ICRM Foundation), Domain Authorization

## 1. Princípio (enunciado, seção 4)

"Nunca permitir consulta ou exposição de lead/cliente apenas por nome, telefone ou texto. Exigir
identidade + autorização comprovável." `icrmAuthorization.js::autorizarAcessoComercial` é o único
ponto de decisão — nunca lança, sempre devolve `{ permitido, nivel, motivo }` estruturado (mesma
filosofia de `iconAuthorization.js`/`ipadAuthorization.js`).

## 2. Matriz de autorização por tipo de identidade × tipo de entidade

| Identidade | `lead` | `estudo_comercial` | `proposta` |
|---|---|---|---|
| usuário interno (`colaborador`/`sistema`) | **INTERNO** (permitido) | **INTERNO** (permitido) | **INTERNO** (permitido) |
| cliente | NEGADO (sem vínculo indexado) | NEGADO (sem vínculo indexado) | NEGADO (`cliente_id`/`lead_id` são texto, não relation) |
| paciente | NEGADO (sem vínculo indexado) | NEGADO (sem vínculo indexado) | **PROPRIO** se `proposta.paciente_id === identidade.id`; senão NEGADO |
| cuidadora / profissional | NEGADO (sem vínculo indexado) | NEGADO (sem vínculo indexado) | NEGADO (sem vínculo indexado) |
| agente (chamada agente→agente) | segue a identidade repassada, nunca uma identidade própria de "agente" | idem | idem |
| identidade externa não reconhecida / não confirmada | NEGADO sempre | NEGADO sempre | NEGADO sempre |

## 3. Por que `lead`/`estudo_comercial` são 100% internos

Nenhuma identidade externa pode, estruturalmente, alcançar PROPRIO nestas duas entidades — não é
uma escolha conservadora, é uma consequência do schema real (`CRM-DOMAIN-MAP.md` §6): nenhum campo
de `leads`/`estudos_comerciais` é uma relation indexada para `pacientes`/`clientes`/qualquer
collection de identidade, e não existe tipo de identidade `'lead'` em `isaIdentity.js`. Inventar
uma correspondência por `nome`/`telefone`/`e-mail`/texto seria exatamente o que o enunciado proíbe.

## 4. Por que `proposta` é a única exceção

`propostas.paciente_id` (migration 007, `rel_pr_pacid`) é uma relation real e indexada para
`pacientes` — o único vínculo confiável de todo o domínio comercial. Uma identidade `tipo:
'paciente'` cujo `id` seja igual a esse campo tem uma correspondência comprovável, 1 hop, sem
ambiguidade — mesmo padrão já usado por `iconAuthorization.js` para `contratos.paciente_id`.
`propostas.cliente_id`/`lead_id` (migration 046) são texto livre — por isso `cliente` continua
NEGADO mesmo em `proposta`.

## 5. Zero bypass — cenários testados (`icrmAuthorization.test.js`, 15 testes)

Identidade ausente/não confirmada/tipo não reconhecido; interno permitido nos 3 tipos; externo
(paciente/cliente/cuidadora) negado em `lead`/`estudo_comercial`; PROPRIO permitido em `proposta`
quando o id bate; cross-domain negado em `proposta` quando o id não bate; `cliente` negado mesmo em
`proposta`; entidade não encontrada (`null`) negada; `tipoEntidade` inválido negado com motivo
explícito.

## 6. O que este módulo NÃO faz

Não re-resolve identidade (consome exclusivamente o resultado já confirmado por `isaIdentity.js`);
não infere identidade a partir de conteúdo de mensagem; não abre uma segunda consulta a
`pacientes`/`clientes` para "tentar" achar um vínculo — compara apenas o campo já presente no
registro já carregado.
