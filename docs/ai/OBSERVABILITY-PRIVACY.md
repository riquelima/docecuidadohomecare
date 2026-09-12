# Observability Privacy

## 1. Objetivo

O trace nunca registra texto bruto de mensagens, secrets, tokens, credenciais ou dado sensível
desnecessário. A minimização acontece em DUAS camadas: a disciplina de ESCRITA nos sinks de
auditoria e uma camada de defesa em profundidade na LEITURA.

## 2. Camada 1: disciplina de escrita

`isaAudit.js`, `channelAudit.js` e `isaWorkflowAudit.js` nunca persistem o texto bruto da mensagem
do usuário — só metadados derivados (intent, rota, tokens contados, IDs). Nenhum dos três tem um
campo `mensagem`/`texto`/`message` no `registroCongelado` gravado em `agent_audit`. Os campos de
metadata da observabilidade (`nluTokensEntrada/Saida`, `turn`, `referenciasContextoUsadas`, etc.)
são todos metadados, nunca conteúdo.

## 3. Camada 2: minimização defensiva na CONSULTA

`traceQuery.js::minimizar()` percorre recursivamente QUALQUER objeto antes de ele sair de qualquer
função exportada e remove (substituindo por `"[REDIGIDO]"`) qualquer chave cujo nome (case-insensitive,
comparado após normalizar variações) seja um dos seguintes, não importa o valor ou a profundidade de
aninhamento:

```
mensagem, message, texto, text, token, senha, password, apikey, api_key, secret, credential, credencial
```

Por que uma segunda camada, se a Camada 1 já deveria garantir que esses campos nunca existem? Defesa em profundidade deliberada: se um bug futuro em algum sink de auditoria vier a gravar um desses campos por engano (regressão silenciosa), a camada de LEITURA ainda impede que o dado sensível chegue a quem consulta o trace — sem depender de uma auditoria manual de todo novo campo de metadata adicionado no futuro.

## 4. O que NÃO é minimizado (e por quê é seguro não ser)

IDs (`correlationId`, `workflowId`, `sessionId`, `agentId`), nomes de tool, status, timestamps,
contagens (tokens, candidatas ambíguas, entidades) e o `businessOutcome` (um enum curto, nunca o
payload de negócio) passam sem alteração — nenhum desses é "texto bruto de mensagem" nem "dado
sensível". Continuam sujeitos à Camada 1: nenhum deles é populado com conteúdo de negócio bruto
pelos sinks de escrita.

## 5. Ver também

`OBSERVABILITY-ARCHITECTURE.md`, `TRACE-QUERY.md`, `OBSERVABILITY-SECURITY.md` (autorização — uma
camada diferente e complementar: quem pode consultar vs o que aparece na consulta).
