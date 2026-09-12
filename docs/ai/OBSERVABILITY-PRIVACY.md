# OBSERVABILITY PRIVACY — Missão 031

## 1. Objetivo

Resolver o enunciado §10 (SECURITY/PRIVACY, parte "trace NÃO deve registrar texto bruto de
mensagens, secrets, tokens, credenciais, dados sensíveis desnecessários; aplicar minimização") em
DUAS camadas: a disciplina de ESCRITA já existente (Missões 011-030) e uma nova camada de defesa em
profundidade na LEITURA, construída nesta missão.

## 2. Camada 1 (já existente, apenas confirmada — nenhuma mudança): disciplina de escrita

`isaAudit.js`, `channelAudit.js` e `isaWorkflowAudit.js` nunca persistiram o texto bruto da mensagem
do usuário — só metadados derivados (intent, rota, tokens contados, IDs). Confirmado por leitura
direta destes três módulos nesta missão: nenhum deles tem um campo `mensagem`/`texto`/`message` no
`registroCongelado` gravado em `agent_audit`. Isso permanece verdade depois das duas enriquecidas de
metadata desta missão (`nluTokensEntrada/Saida`, `turn`, `referenciasContextoUsadas`, etc. — todos
metadados, nunca conteúdo).

## 3. Camada 2 (NOVA nesta missão): minimização defensiva na CONSULTA

`traceQuery.js::minimizar()` percorre recursivamente QUALQUER objeto antes de ele sair de qualquer
função exportada e remove (substituindo por `"[REDIGIDO]"`) qualquer chave cujo nome (case-insensitive,
comparado após normalizar variações) seja um dos seguintes, não importa o valor ou a profundidade de
aninhamento:

```
mensagem, message, texto, text, token, senha, password, apikey, api_key, secret, credential, credencial
```

Por que uma segunda camada, se a Camada 1 já deveria garantir que esses campos nunca existem? Defesa
em profundidade deliberada: se um bug futuro em algum sink de auditoria vier a gravar um desses
campos por engano (regressão silenciosa), a camada de LEITURA ainda impede que o dado sensível
chegue a quem consulta o trace — sem depender de uma auditoria manual de todo novo campo de metadata
adicionado no futuro. Testado explicitamente (`traceQuery.test.js`, cenário "PRIVACY/minimização") —
o teste injeta deliberadamente um campo proibido no `metadata` de uma linha `agent_audit` do mock e
confirma que ele nunca aparece no objeto retornado por `obterTraceCompleto`.

## 4. O que NÃO é minimizado (e por quê é seguro não ser)

IDs (`correlationId`, `workflowId`, `sessionId`, `agentId`), nomes de tool, status, timestamps,
contagens (tokens, candidatas ambíguas, entidades) e o `businessOutcome` (um enum curto, nunca o
payload de negócio) passam sem alteração — nenhum desses é, por definição de qualquer um dos dois
princípios do enunciado, "texto bruto de mensagem" ou "dado sensível". Continuam sujeitos à Camada 1:
nenhum deles é populado com conteúdo de negócio bruto pelos sinks de escrita (Missão 030 confirmado,
nenhuma mudança aqui).

## 5. Ver também

`OBSERVABILITY-ARCHITECTURE.md`, `TRACE-QUERY.md`, `OBSERVABILITY-SECURITY.md` (autorização — uma
camada diferente e complementar: quem pode consultar vs o que aparece na consulta).
